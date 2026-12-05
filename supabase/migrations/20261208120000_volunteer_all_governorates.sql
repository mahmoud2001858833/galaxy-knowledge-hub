-- «كل المحافظات» لمبادرات التطوع والجهات (ملاحظة المدقق 1).
-- قبل: 12 محافظة بس، والتطوع عن بعد كان ينحفظ «عمّان» بصمت.
alter table public.volunteer_initiatives drop constraint if exists volunteer_initiatives_governorate_check;
alter table public.volunteer_initiatives add constraint volunteer_initiatives_governorate_check
  check (governorate in ('all', 'amman', 'irbid', 'zarqa', 'balqa', 'mafraq', 'jerash', 'ajloun', 'madaba', 'karak', 'tafilah', 'maan', 'aqaba'));

-- المبادرات اللي انحفظت «عمّان» وهي عن بعد، تصير «كل المحافظات»
update public.volunteer_initiatives set governorate = 'all' where remote and governorate = 'amman';
