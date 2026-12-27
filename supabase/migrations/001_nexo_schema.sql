-- ============================================================================
-- Nexo v5/v6 — Esquema completo para Supabase (PostgreSQL + RLS + Realtime)
-- ============================================================================
-- Este script es IDEMPOTENTE: puedes ejecutarlo más de una vez en el
-- SQL Editor de Supabase sin que produzca errores por objetos existentes.
--
-- Principios de seguridad:
-- 1. Un hogar por cuenta (`household_members.user_id` es PRIMARY KEY).
-- 2. Aislamiento estricto por hogar (`household_id`) en todas las tablas.
-- 3. Privacidad selectiva del ciclo menstrual REAL en base de datos:
--    síntomas (`cycle_day_symptoms`) y notas (`cycle_day_notes`) viven en
--    tablas separadas protegidas por RLS y por un trigger que impide que
--    la pareja cambie los interruptores de privacidad.
-- 4. Migración local -> nube sin duplicados usando `UNIQUE (household_id, client_id)`.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Función genérica para actualizar `updated_at`
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tablas principales (17 tablas)
-- ----------------------------------------------------------------------------

-- 2.1 Hogares (aislamiento por pareja o grupo de prueba)
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nuestro Hogar',
  invite_code text not null unique,
  invite_code_created_at timestamptz not null default now(),
  default_split_percent_a smallint not null default 50 check (default_split_percent_a between 0 and 100),
  currency_code text not null default 'EUR',
  currency_symbol text not null default '€',
  currency_position text not null default 'after' check (currency_position in ('before', 'after')),
  has_pets boolean not null default false,
  has_kids boolean not null default false,
  household_configured boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 Miembros del hogar (1 solo hogar por cuenta; preferencias privadas por usuario)
create table if not exists public.household_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  slot text not null check (slot in ('A', 'B')),
  is_admin boolean not null default false,
  locale text not null default 'es-VE' check (locale in ('es-VE', 'es-ES', 'en')),
  dark_mode boolean not null default false,
  notifications jsonb not null default '{"enabled":false,"shoppingAlerts":true,"careReminders":true,"cycleAlerts":true,"questionPrompts":true,"planReminders":true,"questionFrequencyDays":3}'::jsonb,
  last_question_prompt_date date,
  gdpr_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, slot)
);
create index if not exists idx_household_members_household on public.household_members (household_id);

-- 2.3 Perfiles visibles para la pareja y favoritos/tallas
create table if not exists public.household_profiles (
  household_id uuid not null references public.households(id) on delete cascade,
  slot text not null check (slot in ('A', 'B')),
  display_name text not null,
  role_label text not null,
  avatar_emoji text not null default '🙂',
  accent_color text not null default '#5E8B7E',
  email text,
  onboarding_done boolean not null default false,
  favorites jsonb not null default '{"clothingSize":"","shoeSize":"","deliveryOrder":"","allergiesAndPrefs":"","giftIdeas":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (household_id, slot)
);

-- 2.4 Mascotas y bebés/niños del hogar
create table if not exists public.household_dependents (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  group_type text not null check (group_type in ('pet', 'kid')),
  name text not null,
  emoji text not null default '🐾',
  kind text check (kind is null or kind in ('perro', 'gato', 'otro', 'bebe', 'nino')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_household_dependents_household on public.household_dependents (household_id);

-- 2.5 Recordatorios diarios de cuidados (Benito / mascotas / bebés)
create table if not exists public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  emoji text not null default '🐾',
  target_type text not null check (target_type in ('pet', 'kid')),
  target_name text not null default '',
  time_label text,
  last_done_date date,
  done_by text check (done_by is null or done_by in ('A', 'B')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_care_tasks_household on public.care_tasks (household_id);

-- 2.6 Lista de la compra visual (estilo Bring!)
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  name text not null,
  emoji text not null default '🛒',
  category text not null default 'despensa' check (category in ('fruta_verdura', 'lacteos', 'despensa', 'carniceria', 'farmacia', 'bebes', 'mascotas', 'limpieza', 'otros')),
  note text not null default '',
  in_cart boolean not null default false,
  added_by text not null default 'A' check (added_by in ('A', 'B')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_shopping_items_household on public.shopping_items (household_id);

-- 2.7 Finanzas compartidas y liquidaciones
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'otros' check (category in ('supermercado', 'alquiler', 'suministros', 'ocio', 'otros')),
  paid_by text not null check (paid_by in ('A', 'B')),
  split_type text not null default '50_50' check (split_type in ('50_50', 'proportional', '100_other')),
  split_percent_a smallint not null default 50 check (split_percent_a between 0 and 100),
  expense_date date not null default current_date,
  is_settlement boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_expenses_household_date on public.expenses (household_id, expense_date desc);

-- 2.8 Estado de ánimo actual (múltiples emociones y personalizadas)
create table if not exists public.moods (
  household_id uuid not null references public.households(id) on delete cascade,
  slot text not null check (slot in ('A', 'B')),
  mood_id text not null default 'energia',
  mood_ids text[] not null default array['energia']::text[],
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (household_id, slot)
);

-- 2.9 Banco de respuestas / Trivia de pareja
create table if not exists public.question_answers (
  household_id uuid not null references public.households(id) on delete cascade,
  slot text not null check (slot in ('A', 'B')),
  question_id text not null,
  category text not null check (category in ('comida', 'gustos', 'romance', 'suenos', 'trivia', 'rutina')),
  answer text not null,
  selected_options text[] not null default '{}'::text[],
  updated_at timestamptz not null default now(),
  primary key (household_id, slot, question_id)
);
create index if not exists idx_question_answers_household on public.question_answers (household_id);

-- 2.10 Configuración general del ciclo menstrual (compartido por defecto, editable en privacidad)
create table if not exists public.cycle_configs (
  household_id uuid primary key references public.households(id) on delete cascade,
  enabled boolean not null default true,
  owner_slot text not null default 'B' check (owner_slot in ('A', 'B')),
  last_period_start date not null default (current_date - 14),
  cycle_length smallint not null default 28 check (cycle_length between 20 and 45),
  period_length smallint not null default 5 check (period_length between 2 and 10),
  share_symptoms boolean not null default true,
  share_notes boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.11 Historial de inicios de periodo
create table if not exists public.cycle_periods (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  start_date date not null,
  length_days smallint check (length_days is null or length_days between 15 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, start_date)
);
create index if not exists idx_cycle_periods_household on public.cycle_periods (household_id, start_date desc);

-- 2.12 Días marcados como periodo
create table if not exists public.cycle_period_days (
  household_id uuid not null references public.households(id) on delete cascade,
  log_date date not null,
  is_period_day boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (household_id, log_date)
);

-- 2.13 Tabla SEPARADA para síntomas (privacidad RLS en origen)
create table if not exists public.cycle_day_symptoms (
  household_id uuid not null references public.households(id) on delete cascade,
  log_date date not null,
  symptoms text[] not null default '{}'::text[],
  updated_at timestamptz not null default now(),
  primary key (household_id, log_date)
);

-- 2.14 Tabla SEPARADA para notas privadas (privacidad RLS en origen)
create table if not exists public.cycle_day_notes (
  household_id uuid not null references public.households(id) on delete cascade,
  log_date date not null,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (household_id, log_date)
);

-- 2.15 Fechas clave y cuentas atrás
create table if not exists public.important_dates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  event_date date not null,
  emoji text not null default '💛',
  date_type text not null default 'cita' check (date_type in ('aniversario', 'cumple', 'viaje', 'cita', 'otro')),
  recurring_yearly boolean not null default false,
  note text,
  location text,
  maps_url text,
  extra_url text,
  budget text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_important_dates_household on public.important_dates (household_id, event_date asc);

-- 2.16 Bucket list / Planes futuros
create table if not exists public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  category text not null default 'restaurantes' check (category in ('restaurantes', 'escapadas', 'pelis_series', 'en_casa', 'aventura')),
  emoji text not null default '🍜',
  completed boolean not null default false,
  completed_at date,
  memory_note text,
  location text,
  maps_url text,
  extra_url text,
  budget text,
  created_by text not null default 'A' check (created_by in ('A', 'B')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_bucket_items_household on public.bucket_items (household_id);

-- 2.17 Match de planes y cenas (swipe)
create table if not exists public.match_ideas (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  client_id text not null,
  title text not null,
  description text not null default '',
  category text not null default 'cenas' check (category in ('cenas', 'finde', 'en_casa')),
  emoji text not null default '🍽️',
  vote_a text check (vote_a is null or vote_a in ('like', 'pass')),
  vote_b text check (vote_b is null or vote_b in ('like', 'pass')),
  matched_at timestamptz,
  saved_to_bucket boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, client_id)
);
create index if not exists idx_match_ideas_household on public.match_ideas (household_id);

-- ----------------------------------------------------------------------------
-- 3. Triggers de `updated_at`
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'households',
    'household_members',
    'household_profiles',
    'household_dependents',
    'care_tasks',
    'shopping_items',
    'expenses',
    'moods',
    'question_answers',
    'cycle_configs',
    'cycle_periods',
    'cycle_period_days',
    'cycle_day_symptoms',
    'cycle_day_notes',
    'important_dates',
    'bucket_items',
    'match_ideas'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl,
      tbl
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Funciones auxiliares SECURITY DEFINER (evitan recursión en RLS)
-- ----------------------------------------------------------------------------
create or replace function public.my_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id
  from public.household_members
  where user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.household_members
    where household_id = p_household_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_household_admin(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.household_members
    where household_id = p_household_id
      and user_id = auth.uid()
      and is_admin = true
  );
$$;

-- Propietaria/o del ciclo: quien ocupa `owner_slot`.
-- Si ese puesto aún no se ha unido (solo está el Admin probando o migrando),
-- el Admin del hogar puede gestionarlo temporalmente hasta que su pareja entre.
create or replace function public.is_cycle_owner(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.cycle_configs cc
    join public.household_members hm
      on hm.household_id = cc.household_id
     and hm.user_id = auth.uid()
    where cc.household_id = p_household_id
      and (
        hm.slot = cc.owner_slot
        or not exists (
          select 1
          from public.household_members owner_hm
          where owner_hm.household_id = cc.household_id
            and owner_hm.slot = cc.owner_slot
        )
      )
  );
$$;

create or replace function public.can_read_cycle_symptoms(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_cycle_owner(p_household_id)
    or (
      public.is_household_member(p_household_id)
      and exists (
        select 1
        from public.cycle_configs cc
        where cc.household_id = p_household_id
          and cc.share_symptoms = true
      )
    );
$$;

create or replace function public.can_read_cycle_notes(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_cycle_owner(p_household_id)
    or (
      public.is_household_member(p_household_id)
      and exists (
        select 1
        from public.cycle_configs cc
        where cc.household_id = p_household_id
          and cc.share_notes = true
      )
    );
$$;

-- Impide a nivel de base de datos que la pareja modifique los interruptores de privacidad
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
  ) and not public.is_cycle_owner(new.household_id) then
    raise exception 'Solo la persona propietaria del ciclo puede cambiar la privacidad.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_cycle_privacy_flags on public.cycle_configs;
create trigger trg_protect_cycle_privacy_flags
  before update on public.cycle_configs
  for each row execute function public.protect_cycle_privacy_flags();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS) estricto en las 17 tablas
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'households',
    'household_members',
    'household_profiles',
    'household_dependents',
    'care_tasks',
    'shopping_items',
    'expenses',
    'moods',
    'question_answers',
    'cycle_configs',
    'cycle_periods',
    'cycle_period_days',
    'cycle_day_symptoms',
    'cycle_day_notes',
    'important_dates',
    'bucket_items',
    'match_ideas'
  ] loop
    execute format('alter table public.%I enable row level security', tbl);
  end loop;
end $$;

-- households
drop policy if exists households_select_member on public.households;
create policy households_select_member on public.households
  for select to authenticated
  using (public.is_household_member(id));

drop policy if exists households_update_member on public.households;
create policy households_update_member on public.households
  for update to authenticated
  using (public.is_household_member(id))
  with check (public.is_household_member(id));

drop policy if exists households_delete_admin on public.households;
create policy households_delete_admin on public.households
  for delete to authenticated
  using (public.is_household_admin(id));

-- household_members (solo el propio usuario lee/actualiza sus preferencias personales)
drop policy if exists household_members_select_own on public.household_members;
create policy household_members_select_own on public.household_members
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists household_members_update_own on public.household_members;
create policy household_members_update_own on public.household_members
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Tablas compartidas por hogar (SELECT / INSERT / UPDATE / DELETE)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'household_profiles',
    'household_dependents',
    'care_tasks',
    'shopping_items',
    'expenses',
    'moods',
    'question_answers',
    'cycle_configs',
    'cycle_periods',
    'cycle_period_days',
    'important_dates',
    'bucket_items',
    'match_ideas'
  ] loop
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

-- Privacidad selectiva: cycle_day_symptoms
drop policy if exists cycle_day_symptoms_select on public.cycle_day_symptoms;
drop policy if exists cycle_day_symptoms_insert_owner on public.cycle_day_symptoms;
drop policy if exists cycle_day_symptoms_update_owner on public.cycle_day_symptoms;
drop policy if exists cycle_day_symptoms_delete_owner on public.cycle_day_symptoms;

create policy cycle_day_symptoms_select on public.cycle_day_symptoms
  for select to authenticated
  using (public.can_read_cycle_symptoms(household_id));

create policy cycle_day_symptoms_insert_owner on public.cycle_day_symptoms
  for insert to authenticated
  with check (public.is_cycle_owner(household_id));

create policy cycle_day_symptoms_update_owner on public.cycle_day_symptoms
  for update to authenticated
  using (public.is_cycle_owner(household_id))
  with check (public.is_cycle_owner(household_id));

create policy cycle_day_symptoms_delete_owner on public.cycle_day_symptoms
  for delete to authenticated
  using (public.is_cycle_owner(household_id));

-- Privacidad selectiva: cycle_day_notes
drop policy if exists cycle_day_notes_select on public.cycle_day_notes;
drop policy if exists cycle_day_notes_insert_owner on public.cycle_day_notes;
drop policy if exists cycle_day_notes_update_owner on public.cycle_day_notes;
drop policy if exists cycle_day_notes_delete_owner on public.cycle_day_notes;

create policy cycle_day_notes_select on public.cycle_day_notes
  for select to authenticated
  using (public.can_read_cycle_notes(household_id));

create policy cycle_day_notes_insert_owner on public.cycle_day_notes
  for insert to authenticated
  with check (public.is_cycle_owner(household_id));

create policy cycle_day_notes_update_owner on public.cycle_day_notes
  for update to authenticated
  using (public.is_cycle_owner(household_id))
  with check (public.is_cycle_owner(household_id));

create policy cycle_day_notes_delete_owner on public.cycle_day_notes
  for delete to authenticated
  using (public.is_cycle_owner(household_id));

-- ----------------------------------------------------------------------------
-- 6. Funciones RPC seguras (crear hogar, unirse por código, código nuevo, RGPD)
-- ----------------------------------------------------------------------------

create or replace function public.generate_nexo_invite_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i integer;
  exists_flag boolean;
begin
  loop
    code := 'NEXO-';
    for i in 1..4 loop
      code := code || substr(alphabet, floor(random() * length(alphabet) + 1)::int, 1);
    end loop;
    select exists (select 1 from public.households where invite_code = code) into exists_flag;
    exit when not exists_flag;
  end loop;
  return code;
end;
$$;

create or replace function public.create_household_with_admin(
  p_household_name text default 'Nuestro Hogar',
  p_display_name text default 'Usuario A',
  p_locale text default 'es-VE'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_existing public.household_members%rowtype;
  v_household_id uuid;
  v_invite_code text;
  v_safe_locale text := case when p_locale in ('es-VE', 'es-ES', 'en') then p_locale else 'es-VE' end;
  v_clean_home text := coalesce(nullif(trim(p_household_name), ''), 'Nuestro Hogar');
  v_clean_name text := coalesce(nullif(trim(p_display_name), ''), 'Usuario A');
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  -- Idempotencia: si ya pertenece a un hogar, devolverlo
  select * into v_existing from public.household_members where user_id = v_uid limit 1;
  if found then
    return jsonb_build_object(
      'household_id', v_existing.household_id,
      'slot', v_existing.slot,
      'is_admin', v_existing.is_admin,
      'already_member', true
    );
  end if;

  select email into v_email from auth.users where id = v_uid;
  v_invite_code := public.generate_nexo_invite_code();

  insert into public.households (name, invite_code, created_by)
  values (v_clean_home, v_invite_code, v_uid)
  returning id into v_household_id;

  insert into public.household_members (user_id, household_id, slot, is_admin, locale)
  values (v_uid, v_household_id, 'A', true, v_safe_locale);

  insert into public.household_profiles (household_id, slot, display_name, role_label, avatar_emoji, accent_color, email, onboarding_done)
  values
    (v_household_id, 'A', v_clean_name, 'Él', '🧔🏻', '#5E8B7E', v_email, false),
    (v_household_id, 'B', 'Mi pareja', 'Ella', '👩🏻‍🦱', '#D96B4F', null, false);

  insert into public.moods (household_id, slot, mood_id, note)
  values
    (v_household_id, 'A', 'energia', ''),
    (v_household_id, 'B', 'mimoso', '');

  insert into public.cycle_configs (household_id, enabled, owner_slot, last_period_start, cycle_length, period_length, share_symptoms, share_notes)
  values (v_household_id, true, 'B', current_date - 14, 28, 5, true, false);

  -- Ideas iniciales acogedoras para Match (sin gastos ni deudas inventadas)
  insert into public.match_ideas (household_id, client_id, title, description, category, emoji)
  values
    (v_household_id, 'm-seed-1', 'Noche de arepas y reina pepiada', 'Cocinando juntos con salsita de ajo y música sabrosa.', 'cenas', '🫓'),
    (v_household_id, 'm-seed-2', 'Paseo al atardecer y helado', 'Dejar el celular una hora y caminar sin apuro.', 'finde', '🍦'),
    (v_household_id, 'm-seed-3', 'Tequeños, tabla de quesos y vino', 'Velas en la sala, playlist tranquila y cero pantallas.', 'en_casa', '🧀'),
    (v_household_id, 'm-seed-4', 'Sushi en el sitio favorito', 'Pedir para llevar o cenar sin mirar reloj.', 'cenas', '🍣'),
    (v_household_id, 'm-seed-5', 'Juegos de mesa y cotufas', 'Revancha pendiente y premio sorpresa.', 'en_casa', '🎲'),
    (v_household_id, 'm-seed-6', 'Desayuno criollo el domingo', 'Arepas, perico, queso blanco y café recién colado.', 'finde', '☕'),
    (v_household_id, 'm-seed-7', 'Cine en casa con fuerte de almohadas', 'Peli elegida a suerte, manta y chocolate caliente.', 'en_casa', '🎬'),
    (v_household_id, 'm-seed-8', 'Picnic en el parque', 'Manta, frutas frescas y tarde de sol.', 'finde', '🧺');

  return jsonb_build_object(
    'household_id', v_household_id,
    'slot', 'A',
    'is_admin', true,
    'invite_code', v_invite_code
  );
end;
$$;

create or replace function public.join_household_by_code(
  p_invite_code text,
  p_display_name text default 'Mi pareja',
  p_locale text default 'es-VE'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_existing public.household_members%rowtype;
  v_household public.households%rowtype;
  v_slot_taken boolean;
  v_clean_code text := upper(trim(coalesce(p_invite_code, '')));
  v_safe_locale text := case when p_locale in ('es-VE', 'es-ES', 'en') then p_locale else 'es-VE' end;
  v_clean_name text := coalesce(nullif(trim(p_display_name), ''), 'Mi pareja');
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select * into v_existing from public.household_members where user_id = v_uid limit 1;
  if found then
    return jsonb_build_object(
      'household_id', v_existing.household_id,
      'slot', v_existing.slot,
      'is_admin', v_existing.is_admin,
      'already_member', true
    );
  end if;

  select * into v_household
  from public.households
  where upper(invite_code) = v_clean_code
  limit 1;

  if not found then
    raise exception 'INVALID_INVITE_CODE';
  end if;

  select exists (
    select 1 from public.household_members
    where household_id = v_household.id and slot = 'B'
  ) into v_slot_taken;

  if v_slot_taken then
    raise exception 'HOUSEHOLD_FULL';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.household_members (user_id, household_id, slot, is_admin, locale)
  values (v_uid, v_household.id, 'B', false, v_safe_locale);

  update public.household_profiles
  set display_name = v_clean_name,
      email = v_email,
      onboarding_done = false
  where household_id = v_household.id and slot = 'B';

  return jsonb_build_object(
    'household_id', v_household.id,
    'slot', 'B',
    'is_admin', false,
    'invite_code', v_household.invite_code
  );
end;
$$;

create or replace function public.regenerate_invite_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hm public.household_members%rowtype;
  v_new_code text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select * into v_hm from public.household_members where user_id = v_uid limit 1;
  if not found or not v_hm.is_admin then
    raise exception 'ADMIN_ONLY';
  end if;

  v_new_code := public.generate_nexo_invite_code();
  update public.households
  set invite_code = v_new_code,
      invite_code_created_at = now()
  where id = v_hm.household_id;

  return v_new_code;
end;
$$;

create or replace function public.delete_my_account_and_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hm public.household_members%rowtype;
  v_member_count integer;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select * into v_hm from public.household_members where user_id = v_uid limit 1;
  if found then
    select count(*) into v_member_count
    from public.household_members
    where household_id = v_hm.household_id;

    if v_member_count <= 1 or v_hm.is_admin then
      delete from public.households where id = v_hm.household_id;
    else
      delete from public.question_answers where household_id = v_hm.household_id and slot = v_hm.slot;
      delete from public.moods where household_id = v_hm.household_id and slot = v_hm.slot;
      if exists (
        select 1 from public.cycle_configs
        where household_id = v_hm.household_id and owner_slot = v_hm.slot
      ) then
        delete from public.cycle_day_notes where household_id = v_hm.household_id;
        delete from public.cycle_day_symptoms where household_id = v_hm.household_id;
        delete from public.cycle_period_days where household_id = v_hm.household_id;
        delete from public.cycle_periods where household_id = v_hm.household_id;
      end if;
      update public.household_profiles
      set display_name = 'Mi pareja', email = null, onboarding_done = false,
          favorites = '{"clothingSize":"","shoeSize":"","deliveryOrder":"","allergiesAndPrefs":"","giftIdeas":[]}'::jsonb
      where household_id = v_hm.household_id and slot = v_hm.slot;
      delete from public.household_members where user_id = v_uid;
    end if;
  end if;

  begin
    delete from auth.users where id = v_uid;
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

grant execute on function public.generate_nexo_invite_code() to authenticated;
grant execute on function public.create_household_with_admin(text, text, text) to authenticated;
grant execute on function public.join_household_by_code(text, text, text) to authenticated;
grant execute on function public.regenerate_invite_code() to authenticated;
grant execute on function public.delete_my_account_and_data() to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Supabase Realtime (postgres_changes) y Replica Identity
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'shopping_items',
    'expenses',
    'important_dates',
    'bucket_items',
    'match_ideas',
    'care_tasks',
    'household_dependents',
    'cycle_periods',
    'cycle_period_days',
    'cycle_day_symptoms',
    'cycle_day_notes'
  ] loop
    execute format('alter table public.%I replica identity full', tbl);
  end loop;
end $$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'households',
    'household_profiles',
    'household_dependents',
    'care_tasks',
    'shopping_items',
    'expenses',
    'moods',
    'question_answers',
    'cycle_configs',
    'cycle_periods',
    'cycle_period_days',
    'cycle_day_symptoms',
    'cycle_day_notes',
    'important_dates',
    'bucket_items',
    'match_ideas'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 8. Permisos mínimos explícitos (Postgres 17 / Supabase endurecido)
--    - `anon`: sin acceso a tablas de negocio.
--    - `authenticated`: acceso controlado estrictamente por RLS y RPCs.
-- ----------------------------------------------------------------------------
grant usage on schema public to authenticated;
revoke all on all tables in schema public from anon;

grant select, update, delete on table public.households to authenticated;
grant select, update on table public.household_members to authenticated;

grant select, insert, update, delete on table
  public.household_profiles,
  public.household_dependents,
  public.care_tasks,
  public.shopping_items,
  public.expenses,
  public.moods,
  public.question_answers,
  public.cycle_configs,
  public.cycle_periods,
  public.cycle_period_days,
  public.cycle_day_symptoms,
  public.cycle_day_notes,
  public.important_dates,
  public.bucket_items,
  public.match_ideas
to authenticated;

