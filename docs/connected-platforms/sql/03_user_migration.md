# Moving the users and data of مستقبل الطلاب and مُدام into the main project

Draft. Nothing here has been run. Every step that writes to the main project needs the owner's approval first.

## Principle

- Each platform keeps one account per person: their ذروة العلم account.
- An old account is matched **by email**.
- Passwords cannot be copied between Supabase projects. A user who is new to the main project gets a link to set a password, or signs in with Google.
- Ids change between projects, so every `user_id` column is remapped (old id → new id) before the rows are copied.

## 1. Export from the old projects (read-only)

Run on each old project (students-future, smart-upcycling-platform) as the project owner in the SQL editor, and save each result as CSV:

```sql
-- users
select id as old_id, lower(email) as email, raw_user_meta_data->>'full_name' as full_name, created_at
from auth.users where email is not null;

-- data (students-future)
select * from public.user_roles;
select * from public.data_overrides;  select * from public.pending_changes;
select * from public.change_log;      select * from public.major_reviews;
select * from public.sources;         select * from public.link_checks;
-- scan_runs / security_alerts: history only; copy if wanted, otherwise skip

-- data (مُدام)
select * from public.profiles;  select * from public.saved_projects;  select * from public.certificates;
-- usage_events / generated_projects: usage history; not needed for users to keep working
```

## 2. Create the missing accounts in the main project

For each exported email that has no account in the main `auth.users`:

- Create it with the Admin API, `auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name } })`, run by a one-off script with the service role key on the owner's machine.
- Send `auth.admin.generateLink({ type: 'recovery', email })` (or a normal "reset password" email) so the user sets a password.
- Users who signed in with Google need nothing: the same Google email signs them in.

## 3. Remap and copy (one transaction per platform)

Load the CSVs into temporary tables (`tmp_old_users`, `tmp_profiles`, …). Then:

```sql
BEGIN;
CREATE TEMP TABLE id_map AS
  SELECT o.old_id, u.id AS new_id
  FROM tmp_old_users o JOIN auth.users u ON lower(u.email) = o.email;

INSERT INTO public.mudam_profiles (id, email, full_name, avatar_url, role, school,
  environmental_points, completed_projects, co2_saved_kg, created_at, updated_at)
SELECT m.new_id, p.email, p.full_name, p.avatar_url, p.role, p.school,
  p.environmental_points, p.completed_projects, p.co2_saved_kg, p.created_at, p.updated_at
FROM tmp_profiles p JOIN id_map m ON m.old_id = p.id
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.mudam_saved_projects (id, user_id, title, description, difficulty, estimated_time,
  materials, steps, lca_metrics, image_url, created_at)
SELECT s.id, m.new_id, s.title, s.description, s.difficulty, s.estimated_time,
  s.materials, s.steps, s.lca_metrics, s.image_url, s.created_at
FROM tmp_saved_projects s JOIN id_map m ON m.old_id = s.user_id
ON CONFLICT (id) DO NOTHING;

-- mudam_certificates: the same pattern
-- future_*: the tables are platform content, not per-user, so copy them straight across;
--           only future_user_roles and future_pending_changes.decided_by need id_map
-- Check the counts (rows read vs rows written) before COMMIT; ROLLBACK if anything is off.
COMMIT;
```

Rows whose user has no match in `id_map` are skipped. List them before committing, so nobody is lost silently.

## 4. Cut-over order

1. ~~Create the tables~~ — done 2026-12-05 (`supabase/migrations/20261209100*`).
2. ~~Deploy `platform-ai`~~ — done (routes `/`, `/sso`, `/mudam`).
3. Copy the data (step 3) and re-check the counts.
4. Merge each platform's branch and point its domain at the new build.
5. Keep each old project read-only for 30 days, then pause it.
