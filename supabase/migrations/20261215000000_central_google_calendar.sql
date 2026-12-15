-- Kasa Hub uses one shared company Google Calendar connection.
ALTER TABLE public.google_calendar_connections
  ADD COLUMN IF NOT EXISTS connection_scope TEXT NOT NULL DEFAULT 'company';

UPDATE public.google_calendar_connections
SET google_account_email = 'relacionamentokasa@gmail.com',
    connection_scope = 'company';

CREATE UNIQUE INDEX IF NOT EXISTS google_calendar_company_scope_idx
  ON public.google_calendar_connections (connection_scope)
  WHERE connection_scope = 'company';

COMMENT ON COLUMN public.google_calendar_connections.connection_scope IS
  'company means the shared central Kasa calendar, not an individual employee calendar';
COMMENT ON COLUMN public.google_calendar_connections.google_account_email IS
  'The single authorized company account: relacionamentokasa@gmail.com';

-- Everyone authenticated can read the central connection status, but only the
-- configured owner can change or remove it. Tokens must remain server-side.
DROP POLICY IF EXISTS "Users can manage their own google calendar connection"
  ON public.google_calendar_connections;

CREATE POLICY "Authenticated users can view company calendar connection"
  ON public.google_calendar_connections FOR SELECT TO authenticated
  USING (connection_scope = 'company');

CREATE POLICY "Only company owner can manage calendar connection"
  ON public.google_calendar_connections FOR ALL TO authenticated
  USING (
    auth.uid() = user_id
    AND lower(coalesce(auth.jwt() ->> 'email', '')) = 'relacionamentokasa@gmail.com'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND lower(coalesce(auth.jwt() ->> 'email', '')) = 'relacionamentokasa@gmail.com'
  );
