-- Schedule bi-weekly survey reminders (every 14 days)
-- This runs every 14 days at 9:00 AM UTC
SELECT cron.schedule(
  'send-survey-reminders-biweekly',
  '0 9 */14 * *',
  $$
  SELECT
    net.http_post(
      url := 'https://nnnjvselzrlwnnytpjvd.supabase.co/functions/v1/send-survey-reminders',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.settings.service_role_key') || '"}'::jsonb,
      body := '{}'::jsonb
    ) as request_id;
  $$
);