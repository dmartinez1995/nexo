-- ============================================================================
-- Nexo v10 — Paquete Integral (Estética, Lugares, Cadenas ES/Costco, Economía)
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- Mantiene aislamiento estricto por hogar (`household_id`) y privacidad del ciclo.
-- ============================================================================

-- 1. Ajustes de comercios personalizados y preferencias de economía en `households`
alter table public.households
  add column if not exists custom_stores text[] not null default '{}'::text[];

alter table public.households
  add column if not exists finance_prefs jsonb not null default '{"discreetMode":false,"prorateCostco":false,"categoryBudgets":{"supermercado":450,"alquiler":950,"suministros":150,"ocio":200,"otros":120}}'::jsonb;

-- 2. Comercios, urgencia, formato grande e historial determinista en `shopping_items`
alter table public.shopping_items
  add column if not exists store text;

alter table public.shopping_items
  add column if not exists urgency text not null default 'normal';

alter table public.shopping_items
  drop constraint if exists shopping_items_urgency_check;
alter table public.shopping_items
  add constraint shopping_items_urgency_check
  check (urgency in ('normal', 'alta'));

alter table public.shopping_items
  add column if not exists is_bulk_restock boolean not null default false;

alter table public.shopping_items
  add column if not exists buy_count integer not null default 0;

alter table public.shopping_items
  add column if not exists last_bought_at timestamptz;

alter table public.shopping_items
  add column if not exists avg_interval_days numeric(6, 2);

alter table public.shopping_items
  add column if not exists buy_history text[] not null default '{}'::text[];

-- 3. Comercio, marca Costco y prorrateo opcional en `expenses`
alter table public.expenses
  add column if not exists merchant text;

alter table public.expenses
  add column if not exists is_costco boolean not null default false;

alter table public.expenses
  add column if not exists prorate_months smallint not null default 1;

alter table public.expenses
  drop constraint if exists expenses_prorate_months_check;
alter table public.expenses
  add constraint expenses_prorate_months_check
  check (prorate_months between 1 and 12);

-- 4. Orden y bloque estructurado de lugar/Maps en `bucket_items`
alter table public.bucket_items
  add column if not exists sort_order integer not null default 0;

alter table public.bucket_items
  add column if not exists place_name text;

alter table public.bucket_items
  add column if not exists place_zone text;

alter table public.bucket_items
  add column if not exists place_category text;

alter table public.bucket_items
  add column if not exists place_note text;

-- 5. Nueva tabla: Gastos frecuentes / recurrentes
create table if not exists public.recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'suministros' check (category in ('supermercado', 'alquiler', 'suministros', 'ocio', 'otros')),
  paid_by text not null default 'A' check (paid_by in ('A', 'B')),
  split_type text not null default '50_50' check (split_type in ('50_50', 'proportional', '100_other')),
  split_percent_a smallint not null default 50 check (split_percent_a between 0 and 100),
  frequency text not null default 'monthly' check (frequency in ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly')),
  next_due_date date not null default current_date,
  active boolean not null default true,
  is_costco boolean not null default false,
  prorate_months smallint not null default 1 check (prorate_months between 1 and 12),
  note text,
  last_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);

create index if not exists idx_recurring_expenses_household
  on public.recurring_expenses (household_id, next_due_date asc);

drop trigger if exists trg_recurring_expenses_updated_at on public.recurring_expenses;
create trigger trg_recurring_expenses_updated_at
  before update on public.recurring_expenses
  for each row execute function public.set_updated_at();

-- 6. Nueva tabla: Aportaciones al fondo común (separadas del saldo de liquidación)
create table if not exists public.household_contributions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  user_slot text not null check (user_slot in ('A', 'B')),
  amount numeric(12, 2) not null check (amount > 0),
  contribution_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);

create index if not exists idx_household_contributions_household
  on public.household_contributions (household_id, contribution_date desc);

drop trigger if exists trg_household_contributions_updated_at on public.household_contributions;
create trigger trg_household_contributions_updated_at
  before update on public.household_contributions
  for each row execute function public.set_updated_at();

-- 7. RLS estricto por hogar en las 2 nuevas tablas
alter table public.recurring_expenses enable row level security;
alter table public.household_contributions enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['recurring_expenses', 'household_contributions'] loop
    execute format('drop policy if exists %I_member_select on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_member_insert on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_member_update on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_member_delete on public.%I', tbl, tbl);

    execute format(
      'create policy %I_member_select on public.%I for select to authenticated using (public.is_household_member(household_id))',
      tbl, tbl
    );
    execute format(
      'create policy %I_member_insert on public.%I for insert to authenticated with check (public.is_household_member(household_id))',
      tbl, tbl
    );
    execute format(
      'create policy %I_member_update on public.%I for update to authenticated using (public.is_household_member(household_id)) with check (public.is_household_member(household_id))',
      tbl, tbl
    );
    execute format(
      'create policy %I_member_delete on public.%I for delete to authenticated using (public.is_household_member(household_id))',
      tbl, tbl
    );
  end loop;
end $$;

-- 8. Añadir las 2 nuevas tablas a Supabase Realtime de forma idempotente
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['recurring_expenses', 'household_contributions'] loop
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
