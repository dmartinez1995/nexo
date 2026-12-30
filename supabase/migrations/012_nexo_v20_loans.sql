-- ============================================================================
-- Nexo v20: Préstamos, créditos personales y tarjetas de crédito (con RLS)
-- ============================================================================

create table if not exists public.finance_loans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  name text not null,
  lender text,
  loan_type text not null default 'personal_loan'
    check (loan_type in ('personal_loan', 'credit_card', 'auto_loan', 'mortgage', 'installment', 'family_loan')),
  scope text not null default 'personal'
    check (scope in ('personal', 'household')),
  is_private boolean not null default true,
  owner_slot text not null default 'A'
    check (owner_slot in ('A', 'B')),
  owner_auth_id uuid,
  funding_source text not null default 'personal'
    check (funding_source in ('personal', 'joint')),
  initial_amount numeric(12,2) not null,
  remaining_balance numeric(12,2) not null,
  annual_interest_rate numeric(6,3) not null default 0,
  monthly_payment numeric(12,2) not null,
  payment_day int not null default 1
    check (payment_day between 1 and 31),
  statement_day int
    check (statement_day is null or (statement_day between 1 and 31)),
  credit_limit numeric(12,2),
  start_date date not null,
  total_installments int,
  paid_installments int not null default 0,
  last_paid_date date,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);

create index if not exists idx_finance_loans_hh_private
  on public.finance_loans (household_id, scope, is_private);

create or replace function public.set_loan_owner_auth_id()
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

drop trigger if exists trg_finance_loans_owner_auth_id on public.finance_loans;
create trigger trg_finance_loans_owner_auth_id
  before insert on public.finance_loans
  for each row execute function public.set_loan_owner_auth_id();

alter table public.finance_loans enable row level security;

grant select, insert, update, delete on public.finance_loans to authenticated;

drop policy if exists finance_loans_select on public.finance_loans;
create policy finance_loans_select on public.finance_loans
  for select using (
    public.is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists finance_loans_insert on public.finance_loans;
create policy finance_loans_insert on public.finance_loans
  for insert with check (
    public.is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists finance_loans_update on public.finance_loans;
create policy finance_loans_update on public.finance_loans
  for update
  using (
    public.is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  )
  with check (
    public.is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

drop policy if exists finance_loans_delete on public.finance_loans;
create policy finance_loans_delete on public.finance_loans
  for delete using (
    public.is_household_member(household_id)
    and (not is_private or owner_auth_id is null or owner_auth_id = auth.uid())
  );

do $$
begin
  alter publication supabase_realtime add table public.finance_loans;
exception when duplicate_object then
  null;
end $$;

notify pgrst, 'reload schema';
