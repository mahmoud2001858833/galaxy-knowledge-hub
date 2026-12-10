-- مكتبة الصور التعليمية: المعلم ينشئ صفوفاً وحصصاً ويرفع صور كل حصة (إلى Cloudflare R2)، والطالب ينضم برمز الصف
-- ويشاهد حصص صفه وصورها. الكتابة على الصور تمر عبر دالة reference-books (روابط R2 الموقّعة)، والباقي عبر RLS.

create table if not exists public.vl_classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  grade text not null default '' check (char_length(grade) <= 40),
  subject text not null default '' check (char_length(subject) <= 60),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);
create index if not exists vl_classes_teacher_idx on public.vl_classes (teacher_id);

create table if not exists public.vl_class_members (
  class_id uuid not null references public.vl_classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
create index if not exists vl_class_members_student_idx on public.vl_class_members (student_id);

create table if not exists public.vl_lessons (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.vl_classes(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  lesson_date date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists vl_lessons_class_idx on public.vl_lessons (class_id, lesson_date desc);

create table if not exists public.vl_images (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.vl_lessons(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  storage_key text not null unique,
  caption text not null default '' check (char_length(caption) <= 200),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 15 * 1024 * 1024),
  status text not null default 'uploading' check (status in ('uploading', 'ready')),
  created_at timestamptz not null default now()
);
create index if not exists vl_images_lesson_idx on public.vl_images (lesson_id, created_at);

alter table public.vl_classes enable row level security;
alter table public.vl_class_members enable row level security;
alter table public.vl_lessons enable row level security;
alter table public.vl_images enable row level security;

-- helpers (security definer so policies don't recurse through each other)
create or replace function public.vl_is_class_teacher(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.vl_classes c where c.id = p_class and c.teacher_id = auth.uid());
$$;
create or replace function public.vl_is_class_member(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.vl_class_members m where m.class_id = p_class and m.student_id = auth.uid());
$$;

-- classes: the teacher manages them; members can read their class (the join code is only useful to the teacher)
drop policy if exists vl_classes_teacher_all on public.vl_classes;
create policy vl_classes_teacher_all on public.vl_classes for all to authenticated
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
drop policy if exists vl_classes_member_read on public.vl_classes;
create policy vl_classes_member_read on public.vl_classes for select to authenticated
  using (public.vl_is_class_member(id));

-- members: the teacher sees and removes members of their class; a student sees and leaves their own memberships.
-- Joining only happens through vl_join_class (needs the code).
drop policy if exists vl_members_teacher on public.vl_class_members;
create policy vl_members_teacher on public.vl_class_members for select to authenticated
  using (public.vl_is_class_teacher(class_id));
drop policy if exists vl_members_teacher_delete on public.vl_class_members;
create policy vl_members_teacher_delete on public.vl_class_members for delete to authenticated
  using (public.vl_is_class_teacher(class_id));
drop policy if exists vl_members_self_read on public.vl_class_members;
create policy vl_members_self_read on public.vl_class_members for select to authenticated
  using (student_id = auth.uid());
drop policy if exists vl_members_self_leave on public.vl_class_members;
create policy vl_members_self_leave on public.vl_class_members for delete to authenticated
  using (student_id = auth.uid());

-- lessons: the class teacher writes; teacher and members read
drop policy if exists vl_lessons_teacher_all on public.vl_lessons;
create policy vl_lessons_teacher_all on public.vl_lessons for all to authenticated
  using (public.vl_is_class_teacher(class_id)) with check (public.vl_is_class_teacher(class_id));
drop policy if exists vl_lessons_member_read on public.vl_lessons;
create policy vl_lessons_member_read on public.vl_lessons for select to authenticated
  using (public.vl_is_class_member(class_id));

-- images: read for teacher and members (ready ones for members); writes go through the edge function (service role).
-- The teacher may edit a caption.
drop policy if exists vl_images_read on public.vl_images;
create policy vl_images_read on public.vl_images for select to authenticated
  using (exists (
    select 1 from public.vl_lessons l
    where l.id = lesson_id
      and (public.vl_is_class_teacher(l.class_id) or (status = 'ready' and public.vl_is_class_member(l.class_id)))
  ));
drop policy if exists vl_images_caption on public.vl_images;
create policy vl_images_caption on public.vl_images for update to authenticated
  using (exists (select 1 from public.vl_lessons l where l.id = lesson_id and public.vl_is_class_teacher(l.class_id)))
  with check (exists (select 1 from public.vl_lessons l where l.id = lesson_id and public.vl_is_class_teacher(l.class_id)));

-- create a class with a fresh unique code
create or replace function public.vl_create_class(p_name text, p_grade text default '', p_subject text default '')
returns public.vl_classes
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_row public.vl_classes;
begin
  if auth.uid() is null then raise exception 'سجّل الدخول أولاً'; end if;
  if (select count(*) from public.vl_classes where teacher_id = auth.uid()) >= 40 then
    raise exception 'وصلت الحد الأعلى للصفوف (40)';
  end if;
  loop
    v_code := upper(substr(translate(md5(random()::text || clock_timestamp()::text), '01', ''), 1, 6));
    exit when char_length(v_code) = 6 and not exists (select 1 from public.vl_classes where join_code = v_code);
  end loop;
  insert into public.vl_classes (teacher_id, name, grade, subject, join_code)
  values (auth.uid(), trim(p_name), trim(coalesce(p_grade, '')), trim(coalesce(p_subject, '')), v_code)
  returning * into v_row;
  return v_row;
end;
$$;

-- join a class by its code; returns the class (without the code)
create or replace function public.vl_join_class(p_code text)
returns table (id uuid, name text, grade text, subject text)
language plpgsql security definer set search_path = public as $$
declare
  v_class public.vl_classes;
begin
  if auth.uid() is null then raise exception 'سجّل الدخول أولاً'; end if;
  select * into v_class from public.vl_classes c where c.join_code = upper(trim(p_code));
  if v_class.id is null then raise exception 'الرمز غير صحيح'; end if;
  if v_class.teacher_id = auth.uid() then raise exception 'هذا صفّك أنت كمعلم'; end if;
  insert into public.vl_class_members (class_id, student_id) values (v_class.id, auth.uid())
  on conflict do nothing;
  return query select v_class.id, v_class.name, v_class.grade, v_class.subject;
end;
$$;

revoke all on function public.vl_create_class(text, text, text) from public, anon;
revoke all on function public.vl_join_class(text) from public, anon;
grant execute on function public.vl_create_class(text, text, text) to authenticated;
grant execute on function public.vl_join_class(text) to authenticated;
revoke all on function public.vl_is_class_teacher(uuid) from public, anon;
revoke all on function public.vl_is_class_member(uuid) from public, anon;
grant execute on function public.vl_is_class_teacher(uuid) to authenticated;
grant execute on function public.vl_is_class_member(uuid) to authenticated;

-- clients may only change an image's caption (storage_key/status are set by the edge function; letting a client
-- rewrite storage_key would let it presign someone else's R2 object)
revoke insert, update, delete on public.vl_images from anon, authenticated;
grant select on public.vl_images to authenticated;
grant update (caption) on public.vl_images to authenticated;
-- class codes and ownership are set by vl_create_class only
revoke insert on public.vl_classes from anon, authenticated;
revoke update on public.vl_classes from anon, authenticated;
grant update (name, grade, subject) on public.vl_classes to authenticated;
revoke insert on public.vl_class_members from anon, authenticated;
