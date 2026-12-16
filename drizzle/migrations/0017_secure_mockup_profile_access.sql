DROP POLICY IF EXISTS "Public can read shared mockup profiles" ON public.mockup_profiles;
DROP POLICY IF EXISTS "Team can manage mockup profiles" ON public.mockup_profiles;
DROP INDEX IF EXISTS public.idx_mockup_profiles_client_id;
CREATE OR REPLACE FUNCTION public.set_mockup_profiles_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;