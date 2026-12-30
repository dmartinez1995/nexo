-- ============================================================================
-- Nexo v17 — Cuidados personalizables (editar, ordenar, tratamientos/vacunas
--            periódicos) y recurrencia flexible en Fechas clave
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- ============================================================================

-- 1. Extensiones en `public.care_tasks`
alter table public.care_tasks
  add column if not exists sort_order integer not null default 0;

alter table public.care_tasks
  add column if not exists frequency text not null default 'daily';

alter table public.care_tasks
  drop constraint if exists care_tasks_frequency_check;
alter table public.care_tasks
  add constraint care_tasks_frequency_check
  check (frequency in ('daily', 'interval'));

alter table public.care_tasks
  add column if not exists interval_value integer not null default 1;

alter table public.care_tasks
  drop constraint if exists care_tasks_interval_value_check;
alter table public.care_tasks
  add constraint care_tasks_interval_value_check
  check (interval_value between 1 and 365);

alter table public.care_tasks
  add column if not exists interval_unit text not null default 'days';

alter table public.care_tasks
  drop constraint if exists care_tasks_interval_unit_check;
alter table public.care_tasks
  add constraint care_tasks_interval_unit_check
  check (interval_unit in ('days', 'weeks', 'months', 'years'));

alter table public.care_tasks
  add column if not exists next_due_date date;

alter table public.care_tasks
  add column if not exists note text;

-- 2. Extensiones en `public.important_dates`
alter table public.important_dates
  add column if not exists recurrence_unit text not null default 'none';

alter table public.important_dates
  drop constraint if exists important_dates_recurrence_unit_check;
alter table public.important_dates
  add constraint important_dates_recurrence_unit_check
  check (recurrence_unit in ('none', 'days', 'weeks', 'months', 'years'));

alter table public.important_dates
  add column if not exists recurrence_interval integer not null default 1;

alter table public.important_dates
  drop constraint if exists important_dates_recurrence_interval_check;
alter table public.important_dates
  add constraint important_dates_recurrence_interval_check
  check (recurrence_interval between 1 and 365);

-- Backfill seguro de fechas anuales existentes
update public.important_dates
  set recurrence_unit = 'years', recurrence_interval = 1
  where recurring_yearly = true and recurrence_unit = 'none';

-- 3. Asegurar permisos completos al rol authenticated
grant select, insert, update, delete
  on public.care_tasks, public.important_dates
  to authenticated;

grant all
  on public.care_tasks, public.important_dates
  to service_role;

-- 4. Recargar esquema de PostgREST
notify pgrst, 'reload schema';
