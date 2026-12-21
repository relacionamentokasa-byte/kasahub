CREATE OR REPLACE FUNCTION public.fn_dispatch_push_on_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM net.http_post(
    url := COALESCE(
      NULLIF(current_setting('app.push_dispatch_url', true), ''),
      'https://kasahub.app/api/public/hooks/dispatch-push'
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Kasa-Hook-Secret', current_setting('app.push_hook_secret', true)
    ),
    body := jsonb_build_object('notification_id', NEW.id)
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Push dispatch request failed for notification %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.fn_dispatch_push_on_notification() IS
  'Asynchronously dispatches public.notificacoes rows to the configured authenticated Web Push endpoint.';
