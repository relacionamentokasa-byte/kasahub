-- Consolidate the former Nutriex Profissional client under Equilibrium.
-- The operation is intentionally idempotent and preserves both client rows.
DO $$
DECLARE
  source_id uuid;
  target_id uuid;
  source_count integer;
  target_count integer;
  relation record;
  unique_relation record;
  has_collision boolean;
  collision_predicate text;
BEGIN
  SELECT count(*)
    INTO source_count
    FROM public.clients
   WHERE lower(trim(coalesce(name, ''))) = 'nutriex profissional'
      OR lower(trim(coalesce(company, ''))) = 'nutriex profissional';

  IF source_count = 0 THEN
    RETURN;
  END IF;

  IF source_count > 1 THEN
    RAISE EXCEPTION
      'Não foi possível migrar Nutriex Profissional: existem % registros de origem.',
      source_count;
  END IF;

  SELECT id
    INTO source_id
    FROM public.clients
   WHERE lower(trim(coalesce(name, ''))) = 'nutriex profissional'
      OR lower(trim(coalesce(company, ''))) = 'nutriex profissional'
   ORDER BY created_at, id
   LIMIT 1;

  SELECT count(*)
    INTO target_count
    FROM public.clients
   WHERE lower(trim(coalesce(name, ''))) = 'equilibrium distribuidora de medicamentos'
      OR lower(trim(coalesce(company, ''))) = 'equilibrium distribuidora de medicamentos'
      OR lower(trim(coalesce(name, ''))) = 'equilibrium'
      OR lower(trim(coalesce(company, ''))) = 'equilibrium';

  IF target_count > 1 THEN
    RAISE EXCEPTION
      'Não foi possível migrar Nutriex Profissional: existem % registros de destino Equilibrium.',
      target_count;
  END IF;

  IF target_count = 0 THEN
    UPDATE public.clients
       SET name = 'Equilibrium Distribuidora de Medicamentos'
     WHERE id = source_id;

    IF to_regclass('public.proposals') IS NOT NULL THEN
      UPDATE public.proposals
         SET client_name = 'Equilibrium Distribuidora de Medicamentos'
       WHERE client_id = source_id
          OR lower(trim(client_name)) = 'nutriex profissional';
    END IF;

    RETURN;
  END IF;

  SELECT id
    INTO target_id
    FROM public.clients
   WHERE lower(trim(coalesce(name, ''))) = 'equilibrium distribuidora de medicamentos'
      OR lower(trim(coalesce(company, ''))) = 'equilibrium distribuidora de medicamentos'
      OR lower(trim(coalesce(name, ''))) = 'equilibrium'
      OR lower(trim(coalesce(company, ''))) = 'equilibrium'
   ORDER BY created_at, id
   LIMIT 1;

  IF source_id = target_id THEN
    UPDATE public.clients
       SET name = 'Equilibrium Distribuidora de Medicamentos'
     WHERE id = source_id;

    IF to_regclass('public.proposals') IS NOT NULL THEN
      UPDATE public.proposals
         SET client_name = 'Equilibrium Distribuidora de Medicamentos'
       WHERE client_id = source_id
          OR lower(trim(client_name)) = 'nutriex profissional';
    END IF;

    RETURN;
  END IF;

  -- Keep the target's portal identity when present, otherwise carry over the source one.
  UPDATE public.clients AS target
     SET portal_user_id = coalesce(target.portal_user_id, source.portal_user_id)
    FROM public.clients AS source
   WHERE target.id = target_id
     AND source.id = source_id;

  -- Proposals also keep a denormalized client name in addition to client_id.
  IF to_regclass('public.proposals') IS NOT NULL THEN
    UPDATE public.proposals
       SET client_name = 'Equilibrium Distribuidora de Medicamentos'
     WHERE client_id = source_id
        OR lower(trim(client_name)) = 'nutriex profissional';
  END IF;

  -- Abort before changing anything if a composite unique constraint would merge rows.
  FOR unique_relation IN
    SELECT DISTINCT
           ns.nspname AS schema_name,
           tbl.relname AS table_name,
           idx.relname AS index_name,
           array_agg(att.attname ORDER BY keys.ordinality) AS key_columns
      FROM pg_index AS ind
      JOIN pg_class AS idx ON idx.oid = ind.indexrelid
      JOIN pg_class AS tbl ON tbl.oid = ind.indrelid
      JOIN pg_namespace AS ns ON ns.oid = tbl.relnamespace
      CROSS JOIN LATERAL unnest(ind.indkey) WITH ORDINALITY AS keys(attnum, ordinality)
      JOIN pg_attribute AS att
        ON att.attrelid = tbl.oid
       AND att.attnum = keys.attnum
     WHERE ns.nspname = 'public'
       AND ind.indisunique
       AND array_position(ind.indkey, 0) IS NULL
       AND EXISTS (
         SELECT 1
           FROM unnest(ind.indkey) AS key_columns(attnum)
          WHERE key_columns.attnum = (
            SELECT attnum
              FROM pg_attribute
             WHERE attrelid = tbl.oid
               AND attname = 'client_id'
               AND attnum > 0
          )
       )
     GROUP BY ns.nspname, tbl.relname, idx.relname
  LOOP
    collision_predicate := (
      SELECT string_agg(format('source.%I = target.%I', column_name, column_name), ' AND ')
        FROM unnest(unique_relation.key_columns) AS column_name
       WHERE column_name <> 'client_id'
    );

    IF collision_predicate IS NULL THEN
      EXECUTE format(
        'SELECT EXISTS (SELECT 1 FROM public.%I WHERE client_id = $1) AND EXISTS (SELECT 1 FROM public.%I WHERE client_id = $2)',
        unique_relation.table_name,
        unique_relation.table_name
      ) INTO has_collision USING source_id, target_id;
    ELSE
      EXECUTE format(
        'SELECT EXISTS (SELECT 1 FROM public.%I AS source JOIN public.%I AS target ON %s WHERE source.client_id = $1 AND target.client_id = $2)',
        unique_relation.table_name,
        unique_relation.table_name,
        collision_predicate
      ) INTO has_collision USING source_id, target_id;
    END IF;

    IF has_collision THEN
      RAISE EXCEPTION
        'Não foi possível migrar: a tabela %.% possui conflito na restrição única %.',
        unique_relation.schema_name,
        unique_relation.table_name,
        unique_relation.index_name;
    END IF;
  END LOOP;

  -- Move every public table that stores a client_id, including tables added later.
  FOR relation IN
    SELECT c.table_name
      FROM information_schema.columns AS c
      JOIN information_schema.tables AS t
        ON t.table_schema = c.table_schema
       AND t.table_name = c.table_name
     WHERE c.table_schema = 'public'
       AND c.column_name = 'client_id'
       AND t.table_type IN ('BASE TABLE', 'PARTITIONED TABLE')
  LOOP
    EXECUTE format(
      'UPDATE public.%I SET client_id = $1 WHERE client_id = $2',
      relation.table_name
    ) USING target_id, source_id;
  END LOOP;

  -- Retain the old row for auditability without leaving it active as a second client.
  UPDATE public.clients
     SET status = 'inactive',
         portal_user_id = NULL,
         notes = CASE
                   WHEN coalesce(notes, '') ILIKE '%migrado para Equilibrium%' THEN notes
                   WHEN coalesce(notes, '') = '' THEN 'Migrado para Equilibrium.'
                   ELSE notes || E'\nMigrado para Equilibrium.'
                 END
   WHERE id = source_id;
END $$;
