ALTER TABLE public.google_calendar_connections
  ADD COLUMN IF NOT EXISTS access_token TEXT,
  ADD COLUMN IF NOT EXISTS refresh_token TEXT,
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS oauth_scope TEXT;

COMMENT ON COLUMN public.google_calendar_connections.refresh_token IS
  'Sensitive OAuth token; never expose through client-side selects.';

REVOKE SELECT (access_token, refresh_token, token_expires_at, oauth_scope)
  ON public.google_calendar_connections FROM authenticated;
