-- ============================================================================
-- Nexo v12 — Import batches (deshacer lotes) y metadatos de lugar en Fechas
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- NO altera ninguna política RLS existente: `household_id` sigue aislando
-- `expenses` e `important_dates`.
-- ============================================================================

-- 1. Lote de importación y flag de cascada en `expenses`
alter table public.expenses
  add column if not exists import_batch_id text;

alter table public.expenses
  add column if not exists counts_toward_waterfall boolean;

create index if not exists idx_expenses_import_batch
  on public.expenses (household_id, import_batch_id)
  where import_batch_id is not null;

-- 2. Campos opcionales de lugar en `important_dates` (Google Maps práctico)
alter table public.important_dates
  add column if not exists place_name text;

alter table public.important_dates
  add column if not exists place_zone text;
