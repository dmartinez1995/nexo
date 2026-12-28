-- ============================================================================
-- Nexo v11 — Cuenta conjunta Revolut (fondo común) y origen de gasto
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- NO altera ninguna política RLS existente: `household_id` sigue aislando
-- `households.finance_prefs`, `expenses`, `recurring_expenses` y `household_contributions`.
-- ============================================================================

-- 1. Origen del gasto ('personal' | 'joint') en `expenses`
alter table public.expenses
  add column if not exists funding_source text not null default 'personal';

alter table public.expenses
  drop constraint if exists expenses_funding_source_check;
alter table public.expenses
  add constraint expenses_funding_source_check
  check (funding_source in ('personal', 'joint'));

create index if not exists idx_expenses_funding_source
  on public.expenses (household_id, funding_source, expense_date desc);

-- 2. Origen del gasto ('personal' | 'joint') en `recurring_expenses`
alter table public.recurring_expenses
  add column if not exists funding_source text not null default 'personal';

alter table public.recurring_expenses
  drop constraint if exists recurring_expenses_funding_source_check;
alter table public.recurring_expenses
  add constraint recurring_expenses_funding_source_check
  check (funding_source in ('personal', 'joint'));
