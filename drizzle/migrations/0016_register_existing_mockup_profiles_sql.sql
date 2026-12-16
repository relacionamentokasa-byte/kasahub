CREATE TABLE IF NOT EXISTS public.mockup_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
  posts jsonb NOT NULL DEFAULT '[]'::jsonb,
  share_token_hash text UNIQUE,
  share_expires_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mockup_profiles_client_id ON public.mockup_profiles(client_id);
ALTER TABLE public.mockup_profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mockup_profiles TO authenticated;
REVOKE ALL ON public.mockup_profiles FROM anon;
GRANT ALL ON public.mockup_profiles TO service_role;
DROP POLICY IF EXISTS "Team can manage mockup profiles" ON public.mockup_profiles;
CREATE POLICY "Team can manage mockup profiles" ON public.mockup_profiles
  FOR ALL TO authenticated USING (public.is_team_member(auth.uid()))
  WITH CHECK (public.is_team_member(auth.uid()));
DROP POLICY IF EXISTS "Public can read shared mockup profiles" ON public.mockup_profiles;
CREATE POLICY "Public can read shared mockup profiles" ON public.mockup_profiles
  FOR SELECT TO anon USING (share_token_hash IS NOT NULL AND share_expires_at > now());

CREATE OR REPLACE FUNCTION public.set_mockup_profiles_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS mockup_profiles_updated_at ON public.mockup_profiles;
CREATE TRIGGER mockup_profiles_updated_at BEFORE UPDATE ON public.mockup_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_mockup_profiles_updated_at();
