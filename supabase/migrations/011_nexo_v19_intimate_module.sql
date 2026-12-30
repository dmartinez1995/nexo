-- ============================================================================
-- Nexo v19: Módulo «Íntimo» opt-in sincronizado con Ciclo y Bienestar
-- ============================================================================

-- 1. Configuración opt-in, tono, modo discreto y privacidad en `cycle_configs`
alter table public.cycle_configs
  add column if not exists intimate_enabled boolean not null default false,
  add column if not exists intimate_tone text not null default 'sensual',
  add column if not exists intimate_discreet boolean not null default true,
  add column if not exists share_intimate_signal boolean not null default true;

alter table public.cycle_configs
  drop constraint if exists cycle_configs_intimate_tone_check;

alter table public.cycle_configs
  add constraint cycle_configs_intimate_tone_check
  check (intimate_tone in ('soft', 'sensual', 'bold'));

-- 2. Proteger `share_intimate_signal` para que solo la persona propietaria pueda cambiarlo
create or replace function public.protect_cycle_privacy_flags()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and (
    new.share_symptoms is distinct from old.share_symptoms
    or new.share_notes is distinct from old.share_notes
    or new.share_intimate_signal is distinct from old.share_intimate_signal
  ) and not public.is_cycle_owner(new.household_id) then
    raise exception 'Solo la persona propietaria del ciclo puede cambiar la privacidad.';
  end if;
  return new;
end;
$$;

-- 3. Tabla de señal diaria «¿Cómo estoy hoy?» (`cycle_intimate_logs`)
create table if not exists public.cycle_intimate_logs (
  household_id uuid not null references public.households(id) on delete cascade,
  log_date date not null,
  desire_level text check (desire_level is null or desire_level in ('rest', 'cuddles', 'open', 'high')),
  updated_at timestamptz not null default now(),
  primary key (household_id, log_date)
);

alter table public.cycle_intimate_logs enable row level security;

grant select, insert, update, delete on public.cycle_intimate_logs to authenticated;

drop policy if exists cycle_intimate_logs_select on public.cycle_intimate_logs;
create policy cycle_intimate_logs_select on public.cycle_intimate_logs
  for select using (
    public.is_household_member(household_id)
    and (
      public.is_cycle_owner(household_id)
      or exists (
        select 1 from public.cycle_configs cc
        where cc.household_id = cycle_intimate_logs.household_id
          and cc.intimate_enabled = true
          and cc.share_intimate_signal = true
      )
    )
  );

drop policy if exists cycle_intimate_logs_insert on public.cycle_intimate_logs;
create policy cycle_intimate_logs_insert on public.cycle_intimate_logs
  for insert with check (
    public.is_household_member(household_id)
    and public.is_cycle_owner(household_id)
  );

drop policy if exists cycle_intimate_logs_update on public.cycle_intimate_logs;
create policy cycle_intimate_logs_update on public.cycle_intimate_logs
  for update using (
    public.is_household_member(household_id)
    and public.is_cycle_owner(household_id)
  ) with check (
    public.is_household_member(household_id)
    and public.is_cycle_owner(household_id)
  );

drop policy if exists cycle_intimate_logs_delete on public.cycle_intimate_logs;
create policy cycle_intimate_logs_delete on public.cycle_intimate_logs
  for delete using (
    public.is_household_member(household_id)
    and public.is_cycle_owner(household_id)
  );

do $$
begin
  alter publication supabase_realtime add table public.cycle_intimate_logs;
exception when duplicate_object then
  null;
end $$;

notify pgrst, 'reload schema';
