-- 014_nexo_v30_period_end.sql
-- Añade fecha de fin de sangrado (end_date) y duración real de sangrado (period_days) a cycle_periods
alter table public.cycle_periods
  add column if not exists end_date date,
  add column if not exists period_days smallint
    check (period_days is null or period_days between 1 and 15);
