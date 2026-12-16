CREATE TABLE IF NOT EXISTS public.mockup_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
  posts jsonb NOT NULL DEFAULT '[]'::jsonb,
  share_token_hash text UNIQUE,
  share_expires_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mockup_profiles TO authenticated;
REVOKE ALL ON public.mockup_profiles FROM anon;
GRANT ALL ON public.mockup_profiles TO service_role;
ALTER TABLE public.mockup_profiles ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_mockup_profiles_created_by ON public.mockup_profiles(created_by);
CREATE POLICY "Team can read mockup profiles" ON public.mockup_profiles FOR SELECT TO authenticated USING ((select public.is_team_member((select auth.uid()))));
CREATE POLICY "Team can create mockup profiles" ON public.mockup_profiles FOR INSERT TO authenticated WITH CHECK ((select public.is_team_member((select auth.uid()))));
CREATE POLICY "Team can update mockup profiles" ON public.mockup_profiles FOR UPDATE TO authenticated USING ((select public.is_team_member((select auth.uid())))) WITH CHECK ((select public.is_team_member((select auth.uid()))));
CREATE POLICY "Team can delete mockup profiles" ON public.mockup_profiles FOR DELETE TO authenticated USING ((select public.is_team_member((select auth.uid()))));
CREATE OR REPLACE FUNCTION public.set_mockup_profiles_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER mockup_profiles_updated_at BEFORE UPDATE ON public.mockup_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_mockup_profiles_updated_at();