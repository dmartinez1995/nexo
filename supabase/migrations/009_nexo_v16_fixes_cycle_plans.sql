-- ============================================================================
-- Nexo v16 — Grants faltantes (future_projects, recurring_expenses,
--            household_contributions), intensidad de flujo en ciclo,
--            iconos lechosa/yuca/comida húmeda y catálogo ampliado de planes
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez en Supabase SQL Editor.
-- ============================================================================

-- 1. Corregir permisos PostgreSQL faltantes (causa raíz de Proyectos no guardándose)
grant select, insert, update, delete
  on public.future_projects, public.recurring_expenses, public.household_contributions
  to authenticated;

grant all
  on public.future_projects, public.recurring_expenses, public.household_contributions
  to service_role;

-- 2. Intensidad de flujo en `cycle_period_days`
alter table public.cycle_period_days
  add column if not exists flow_level text;

alter table public.cycle_period_days
  drop constraint if exists cycle_period_days_flow_level_check;
alter table public.cycle_period_days
  add constraint cycle_period_days_flow_level_check
  check (flow_level is null or flow_level in ('spotting', 'light', 'medium', 'heavy'));

-- 3. Actualizar iconos de productos existentes en `shopping_items`
update public.shopping_items
  set emoji = 'svg:lechosa'
  where client_id = 'cat-lechosa' and emoji = '🥭';

update public.shopping_items
  set emoji = 'svg:yuca'
  where client_id = 'cat-yuca' and emoji = '🥔';

update public.shopping_items
  set emoji = 'svg:comida-humeda-perro'
  where client_id = 'cat-comida-humeda-perro' and emoji = '🥫';

-- 4. Reemplazar cliché "reina pepiada" y ampliar catálogo curado de planes (24 ideas)
update public.match_ideas
  set
    title = 'Arepas con queso blanco y perico',
    description = 'Arepitas crujientes recién hechas con queso rallado, mantequilla y café.'
  where client_id = 'm-seed-1'
    and title = 'Noche de arepas y reina pepiada';

do $$
declare
  hh record;
begin
  for hh in select id from public.households loop
    insert into public.match_ideas (household_id, client_id, title, description, category, emoji)
    values
      (hh.id, 'm-seed-9',  'Cachapas con queso de mano', 'Bien doraditas, con bastante mantequilla y papelón frío.', 'cenas', '🌽'),
      (hh.id, 'm-seed-10', 'Noche de tapas y vino', 'Tres platitos ricos para compartir, buena charla y cero apuro.', 'cenas', '🍷'),
      (hh.id, 'm-seed-11', 'Pasta casera desde cero', 'Hacer la salsa juntos, parmesano recién rallado y música tranquila.', 'cenas', '🍝'),
      (hh.id, 'm-seed-12', 'Tacos y guacamole casero', 'Preparar los toppings en la mesa y armar los tacos al gusto.', 'cenas', '🌮'),
      (hh.id, 'm-seed-13', 'Ramen o comida asiática', 'Caldo calentito o gyozas en un sitio nuevo del barrio.', 'cenas', '🍜'),
      (hh.id, 'm-seed-14', 'Hamburguesas caseras gourmet', 'Pan brioche, queso fundido, patatas gajo y película después.', 'cenas', '🍔'),
      (hh.id, 'm-seed-15', 'Pizza casera desde cero', 'Cada uno diseña su mitad con ingredientes favoritos.', 'cenas', '🍕'),
      (hh.id, 'm-seed-16', 'Brunch casero de domingo', 'Tostadas de aguacate, huevos, fruta fresca y café de especialidad.', 'finde', '🥞'),
      (hh.id, 'm-seed-17', 'Café de especialidad y caminata', 'Probar una cafetería nueva y caminar sin rumbo fijo.', 'finde', '☕'),
      (hh.id, 'm-seed-18', 'Ruta de miradores al atardecer', 'Llevar agua o termo y disfrutar la vista con calma.', 'finde', '🌅'),
      (hh.id, 'm-seed-19', 'Excursión a un pueblo cercano', 'Mañana de paseo, mercado local y almuerzo rico.', 'finde', '🏡'),
      (hh.id, 'm-seed-20', 'Museo o exposición + postre', 'Plan cultural distinto y cerrar con algo dulce.', 'finde', '🎨'),
      (hh.id, 'm-seed-21', 'Spa y masajes en casa', 'Velas, aceite aromático, música suave y turnos de 20 minutos.', 'en_casa', '🕯️'),
      (hh.id, 'm-seed-22', 'Cata de quesos, frutas y vino', 'Montar una tabla bonita en la sala sin pantallas.', 'en_casa', '🍇'),
      (hh.id, 'm-seed-23', 'Noche de karaoke o trivia en pareja', 'Canciones nostálgicas y preguntas divertidas con premio.', 'en_casa', '🎤'),
      (hh.id, 'm-seed-24', 'Hornear postre juntos', 'Brownies, galletas o tarta de limón para toda la semana.', 'en_casa', '🍪')
    on conflict (household_id, client_id) do nothing;
  end loop;
end $$;

-- 5. Actualizar `create_household_with_admin` para nuevos hogares (24 planes auténticos)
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

  insert into public.moods (household_id, slot, mood_id, mood_ids, note)
  values
    (v_household_id, 'A', 'energia', array['energia'], ''),
    (v_household_id, 'B', 'mimoso', array['mimoso'], '');

  insert into public.cycle_configs (household_id, enabled, stage, owner_slot, last_period_start, cycle_length, period_length, share_symptoms, share_notes)
  values (v_household_id, true, 'regular', 'B', current_date - 14, 28, 5, true, true);

  perform public.seed_default_shopping_catalog(v_household_id);

  insert into public.match_ideas (household_id, client_id, title, description, category, emoji)
  values
    (v_household_id, 'm-seed-1',  'Arepas con queso blanco y perico', 'Arepitas crujientes recién hechas con queso rallado, mantequilla y café.', 'cenas', '🫓'),
    (v_household_id, 'm-seed-2',  'Paseo al atardecer y helado', 'Dejar el celular una hora y caminar sin apuro.', 'finde', '🍦'),
    (v_household_id, 'm-seed-3',  'Tequeños, tabla de quesos y vino', 'Velas en la sala, playlist tranquila y cero pantallas.', 'en_casa', '🧀'),
    (v_household_id, 'm-seed-4',  'Sushi en el sitio favorito', 'Pedir para llevar o cenar sin mirar reloj.', 'cenas', '🍣'),
    (v_household_id, 'm-seed-5',  'Juegos de mesa y cotufas', 'Revancha pendiente y premio sorpresa.', 'en_casa', '🎲'),
    (v_household_id, 'm-seed-6',  'Desayuno criollo el domingo', 'Arepas, perico, queso blanco y café recién colado.', 'finde', '☕'),
    (v_household_id, 'm-seed-7',  'Cine en casa con fuerte de almohadas', 'Peli elegida a suerte, manta y chocolate caliente.', 'en_casa', '🎬'),
    (v_household_id, 'm-seed-8',  'Picnic en el parque', 'Manta, frutas frescas y tarde de sol.', 'finde', '🧺'),
    (v_household_id, 'm-seed-9',  'Cachapas con queso de mano', 'Bien doraditas, con bastante mantequilla y papelón frío.', 'cenas', '🌽'),
    (v_household_id, 'm-seed-10', 'Noche de tapas y vino', 'Tres platitos ricos para compartir, buena charla y cero apuro.', 'cenas', '🍷'),
    (v_household_id, 'm-seed-11', 'Pasta casera desde cero', 'Hacer la salsa juntos, parmesano recién rallado y música tranquila.', 'cenas', '🍝'),
    (v_household_id, 'm-seed-12', 'Tacos y guacamole casero', 'Preparar los toppings en la mesa y armar los tacos al gusto.', 'cenas', '🌮'),
    (v_household_id, 'm-seed-13', 'Ramen o comida asiática', 'Caldo calentito o gyozas en un sitio nuevo del barrio.', 'cenas', '🍜'),
    (v_household_id, 'm-seed-14', 'Hamburguesas caseras gourmet', 'Pan brioche, queso fundido, patatas gajo y película después.', 'cenas', '🍔'),
    (v_household_id, 'm-seed-15', 'Pizza casera desde cero', 'Cada uno diseña su mitad con ingredientes favoritos.', 'cenas', '🍕'),
    (v_household_id, 'm-seed-16', 'Brunch casero de domingo', 'Tostadas de aguacate, huevos, fruta fresca y café de especialidad.', 'finde', '🥞'),
    (v_household_id, 'm-seed-17', 'Café de especialidad y caminata', 'Probar una cafetería nueva y caminar sin rumbo fijo.', 'finde', '☕'),
    (v_household_id, 'm-seed-18', 'Ruta de miradores al atardecer', 'Llevar agua o termo y disfrutar la vista con calma.', 'finde', '🌅'),
    (v_household_id, 'm-seed-19', 'Excursión a un pueblo cercano', 'Mañana de paseo, mercado local y almuerzo rico.', 'finde', '🏡'),
    (v_household_id, 'm-seed-20', 'Museo o exposición + postre', 'Plan cultural distinto y cerrar con algo dulce.', 'finde', '🎨'),
    (v_household_id, 'm-seed-21', 'Spa y masajes en casa', 'Velas, aceite aromático, música suave y turnos de 20 minutos.', 'en_casa', '🕯️'),
    (v_household_id, 'm-seed-22', 'Cata de quesos, frutas y vino', 'Montar una tabla bonita en la sala sin pantallas.', 'en_casa', '🍇'),
    (v_household_id, 'm-seed-23', 'Noche de karaoke o trivia en pareja', 'Canciones nostálgicas y preguntas divertidas con premio.', 'en_casa', '🎤'),
    (v_household_id, 'm-seed-24', 'Hornear postre juntos', 'Brownies, galletas o tarta de limón para toda la semana.', 'en_casa', '🍪');

  return jsonb_build_object(
    'household_id', v_household_id,
    'slot', 'A',
    'is_admin', true,
    'invite_code', v_invite_code
  );
end;
$$;

-- 6. Refrescar caché de PostgREST
notify pgrst, 'reload schema';
