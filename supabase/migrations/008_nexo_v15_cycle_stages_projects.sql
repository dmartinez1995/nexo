-- ============================================================================
-- Nexo v15 — Etapas del ciclo / bienestar (Perimenopausia, Menopausia, Pausado)
--            y módulo "Proyectos / Decisiones futuras" en Planes
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- ============================================================================

-- 1. Etapa del módulo Ciclo / Bienestar en `cycle_configs`
alter table public.cycle_configs
  add column if not exists stage text not null default 'regular';

alter table public.cycle_configs
  drop constraint if exists cycle_configs_stage_check;
alter table public.cycle_configs
  add constraint cycle_configs_stage_check
  check (stage in ('regular', 'perimenopause', 'menopause', 'paused'));

-- 2. Tabla de Proyectos / Decisiones futuras (Planes)
create table if not exists public.future_projects (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  category text not null default 'viaje'
    check (category in ('viaje', 'remodelacion', 'compra', 'hogar', 'experiencia', 'otro')),
  emoji text not null default '✈️',
  status text not null default 'exploring'
    check (status in ('exploring', 'approved', 'saving', 'in_progress', 'done', 'discarded')),
  horizon text not null default 'this_year'
    check (horizon in ('soon', 'this_year', 'later')),
  description text not null default '',
  budget_min numeric(12,2),
  budget_ideal numeric(12,2),
  saved_amount numeric(12,2) not null default 0,
  monthly_target numeric(12,2),
  votes jsonb not null default '{}'::jsonb,
  pros jsonb not null default '[]'::jsonb,
  cons jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  maps_url text,
  place_name text,
  target_date date,
  created_by text not null default 'A' check (created_by in ('A', 'B')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);

create index if not exists idx_future_projects_household_status
  on public.future_projects (household_id, status, updated_at desc);

-- 3. RLS por hogar (mismo patrón seguro que bucket_items / important_dates)
alter table public.future_projects enable row level security;

drop policy if exists "future_projects_member_select" on public.future_projects;
create policy "future_projects_member_select" on public.future_projects
  for select using (is_household_member(household_id));

drop policy if exists "future_projects_member_insert" on public.future_projects;
create policy "future_projects_member_insert" on public.future_projects
  for insert with check (is_household_member(household_id));

drop policy if exists "future_projects_member_update" on public.future_projects;
create policy "future_projects_member_update" on public.future_projects
  for update
  using (is_household_member(household_id))
  with check (is_household_member(household_id));

drop policy if exists "future_projects_member_delete" on public.future_projects;
create policy "future_projects_member_delete" on public.future_projects
  for delete using (is_household_member(household_id));

-- 4. Publicación Realtime idempotente
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['future_projects'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $$;
