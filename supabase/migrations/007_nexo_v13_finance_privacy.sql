-- ============================================================================
-- Nexo v13 — Privacidad real en gastos personales, reembolsos, subcategorías
--            y días de pago en gastos frecuentes
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- Refuerza RLS en `expenses` para aislar gastos personales privados (`is_private`)
-- al usuario propietario (`owner_auth_id = auth.uid()`).
-- ============================================================================

-- 1. Nuevas columnas en `expenses`
alter table public.expenses
  add column if not exists expense_scope text not null default 'household';

alter table public.expenses
  drop constraint if exists expenses_scope_check;
alter table public.expenses
  add constraint expenses_scope_check
  check (expense_scope in ('household', 'personal'));

alter table public.expenses
  add column if not exists is_private boolean not null default false;

alter table public.expenses
  add column if not exists owner_auth_id uuid;

alter table public.expenses
  add column if not exists subcategory text;

alter table public.expenses
  add column if not exists reimbursement_mode text not null default 'none';

alter table public.expenses
  drop constraint if exists expenses_reimbursement_mode_check;
alter table public.expenses
  add constraint expenses_reimbursement_mode_check
  check (reimbursement_mode in ('none', 'extra', 'reimburse', 'deduct_next_month'));

alter table public.expenses
  add column if not exists reimbursement_status text not null default 'none';

alter table public.expenses
  drop constraint if exists expenses_reimbursement_status_check;
alter table public.expenses
  add constraint expenses_reimbursement_status_check
  check (reimbursement_status in ('none', 'pending', 'settled'));

alter table public.expenses
  add column if not exists deduct_month text;

create index if not exists idx_expenses_scope_private
  on public.expenses (household_id, expense_scope, is_private, expense_date desc);

create index if not exists idx_expenses_deduct_month
  on public.expenses (household_id, deduct_month)
  where deduct_month is not null;

-- 2. Día habitual de pago en `recurring_expenses`
alter table public.recurring_expenses
  add column if not exists due_day int;

alter table public.recurring_expenses
  drop constraint if exists recurring_expenses_due_day_check;
alter table public.recurring_expenses
  add constraint recurring_expenses_due_day_check
  check (due_day is null or (due_day between 1 and 31));

-- 3. Trigger para asignar `owner_auth_id` automáticamente al insertar
create or replace function public.set_expense_owner_auth_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_auth_id is null then
    new.owner_auth_id := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_expenses_owner_auth_id on public.expenses;
create trigger trg_expenses_owner_auth_id
  before insert on public.expenses
  for each row execute function public.set_expense_owner_auth_id();

-- 4. RLS reforzado en `expenses` (los gastos privados solo los ve/edita su dueño)
alter table public.expenses enable row level security;

drop policy if exists "expenses_member_select" on public.expenses;
create policy "expenses_member_select" on public.expenses
  for select using (
    is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists "expenses_member_insert" on public.expenses;
create policy "expenses_member_insert" on public.expenses
  for insert with check (
    is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists "expenses_member_update" on public.expenses;
create policy "expenses_member_update" on public.expenses
  for update
  using (
    is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  )
  with check (
    is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists "expenses_member_delete" on public.expenses;
create policy "expenses_member_delete" on public.expenses
  for delete using (
    is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );
