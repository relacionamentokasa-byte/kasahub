DO $$
DECLARE
  src uuid := 'acc59203-3646-4eb7-9169-9ade262c1e58';
  dst uuid := '7f4aeb0e-f469-46dd-b712-9df601fab361';
  t text;
BEGIN
  FOR t IN SELECT c.table_name FROM information_schema.columns c
    JOIN information_schema.tables tb ON tb.table_name=c.table_name AND tb.table_schema='public' AND tb.table_type='BASE TABLE'
    WHERE c.table_schema='public' AND c.column_name='client_id'
  LOOP
    EXECUTE format('UPDATE public.%I SET client_id = $1 WHERE client_id = $2', t) USING dst, src;
  END LOOP;
  UPDATE public.clients SET status='inactive' WHERE id=src;
END $$;