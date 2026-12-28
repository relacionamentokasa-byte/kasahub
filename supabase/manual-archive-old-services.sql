-- Arquiva serviços que não fazem parte do catálogo atual da planilha.
-- Não apaga registros, histórico de preços, jobs ou relacionamentos.

UPDATE public.services
SET is_active = false,
    archived_at = COALESCE(archived_at, now())
WHERE price_origin <> 'workbook'
   OR price_origin IS NULL;

NOTIFY pgrst, 'reload schema';

SELECT name, is_active, archived_at, price_origin
FROM public.services
ORDER BY is_active DESC, order_index, name;
