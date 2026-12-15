CREATE TABLE public.google_oauth_credentials (
  id text PRIMARY KEY CHECK (id IN ('central')),
  account_email text,
  refresh_token text,
  access_token text,
  access_token_expires_at timestamptz,
  oauth_state text,
  oauth_state_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.google_oauth_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.google_oauth_credentials FROM anon, authenticated;
GRANT ALL ON public.google_oauth_credentials TO service_role;