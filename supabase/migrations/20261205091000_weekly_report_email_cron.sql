-- Apply only after the weekly-report-email function is deployed.
-- Friday 14:10 Amman time (11:10 UTC), ten minutes after build_weekly_reports() fills weekly_reports.
DO $$
BEGIN
  PERFORM cron.unschedule('weekly-parent-report-emails') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'weekly-parent-report-emails');
  PERFORM cron.schedule('weekly-parent-report-emails', '10 11 * * 5', $job$
    SELECT net.http_post(
      url := 'https://esifpjjehdnpkhyilctv.supabase.co/functions/v1/weekly-report-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        -- public anon key (the same one shipped in the web app)
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzaWZwamplaGRucGtoeWlsY3R2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDUxNzQ5NDYsImV4cCI6MjA2MDc1MDk0Nn0.xfaLcyAgvZx2yKsNAdf94cuNZQfXPGQcAYb1xiSYI7k'
      ),
      body := '{"scheduled": true}'::jsonb
    )
  $job$);
END $$;
