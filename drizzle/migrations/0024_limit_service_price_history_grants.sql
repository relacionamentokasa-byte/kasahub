REVOKE ALL ON public.service_price_history FROM anon, authenticated;
GRANT SELECT, INSERT ON public.service_price_history TO authenticated;
GRANT ALL ON public.service_price_history TO service_role;