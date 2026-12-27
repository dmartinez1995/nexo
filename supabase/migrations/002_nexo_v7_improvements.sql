-- ============================================================================
-- Nexo v7 — Mejoras de catálogo, emociones múltiples y ciclo compartido
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez.
-- ============================================================================

-- 1. Emociones múltiples y personalizadas en `moods`
alter table public.moods drop constraint if exists moods_mood_id_check;
alter table public.moods alter column mood_id set default 'energia';
alter table public.moods add column if not exists mood_ids text[] not null default '{}'::text[];
update public.moods
set mood_ids = array[mood_id]
where coalesce(array_length(mood_ids, 1), 0) = 0;

-- 1b. Respuestas múltiples en Trivia / Preguntas
alter table public.question_answers add column if not exists selected_options text[] not null default '{}'::text[];

-- 2. Ciclo menstrual: compartir síntomas y notas activado por defecto
--    (sigue siendo 100% configurable desde el candado de Privacidad por ella)
alter table public.cycle_configs alter column share_symptoms set default true;
alter table public.cycle_configs alter column share_notes set default true;
update public.cycle_configs
set share_symptoms = true,
    share_notes = true;

-- 3. Catálogo base de 45 artículos estilo Bring! (sin duplicar por client_id ni nombre)
create or replace function public.seed_default_shopping_catalog(p_household_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted integer := 0;
begin
  -- Si se llama desde el cliente autenticado, verificar pertenencia al hogar
  if auth.uid() is not null and not public.is_household_member(p_household_id) then
    raise exception 'NO_ACCESS';
  end if;

  with catalog(client_id, name, emoji, category, note) as (
    values
      -- Frutas y verduras (10)
      ('cat-aguacate', 'Aguacate', '🥑', 'fruta_verdura', '2 maduros'),
      ('cat-cambur', 'Cambur', '🍌', 'fruta_verdura', 'Racimo'),
      ('cat-patilla', 'Patilla', '🍉', 'fruta_verdura', 'Media o entera'),
      ('cat-aji-dulce', 'Ají dulce', '🫑', 'fruta_verdura', 'Para el sofrito'),
      ('cat-cebolla', 'Cebolla y cebollín', '🧅', 'fruta_verdura', '1 ramo'),
      ('cat-tomate', 'Tomates', '🍅', 'fruta_verdura', '1 kilo'),
      ('cat-papa', 'Papas', '🥔', 'fruta_verdura', '1 kilo'),
      ('cat-limon', 'Limones', '🍋', 'fruta_verdura', 'Para jugo o aderezo'),
      ('cat-lechuga', 'Lechuga / Ensalada', '🥬', 'fruta_verdura', 'Fresca'),
      ('cat-manzana', 'Manzanas', '🍎', 'fruta_verdura', 'Bolsa'),
      -- Lácteos y quesos (6)
      ('cat-queso-blanco', 'Queso blanco duro', 'svg:queso-blanco', 'lacteos', '500 g'),
      ('cat-tequenos', 'Tequeños', 'svg:tequenos', 'lacteos', 'Caja de 12'),
      ('cat-yogur', 'Yogur', 'svg:yogur', 'lacteos', 'Natural o griego'),
      ('cat-huevos', 'Huevos', '🥚', 'lacteos', 'Docena'),
      ('cat-leche', 'Leche', '🥛', 'lacteos', '2 litros'),
      ('cat-mantequilla', 'Mantequilla', '🧈', 'lacteos', 'Con o sin sal'),
      -- Despensa (17)
      ('cat-harina-pan', 'Harina PAN', 'svg:harina-pan', 'despensa', '2 paquetes'),
      ('cat-caraotas', 'Caraotas negras', 'svg:caraotas', 'despensa', '1 kilo'),
      ('cat-maltin', 'Maltín Polar', 'svg:maltin', 'despensa', 'Pack de 6'),
      ('cat-papelon', 'Papelón', 'svg:papelon', 'despensa', 'Con limón'),
      ('cat-cafe', 'Café molido', 'svg:cafe-molido', 'despensa', 'Tueste natural'),
      ('cat-aceite', 'Aceite de oliva', 'svg:aceite-oliva', 'despensa', 'Extra virgen'),
      ('cat-atun', 'Atún en lata', 'svg:atun-lata', 'despensa', 'Pack de 3'),
      ('cat-mayonesa', 'Mayonesa', 'svg:mayonesa', 'despensa', 'Frasco'),
      ('cat-ketchup', 'Salsa de tomate', 'svg:ketchup', 'despensa', 'Kétchup'),
      ('cat-avena', 'Avena', 'svg:avena', 'despensa', 'En hojuelas'),
      ('cat-azucar', 'Azúcar', 'svg:azucar', 'despensa', '1 kilo'),
      ('cat-agua', 'Agua mineral', 'svg:agua-garrafon', 'despensa', 'Garrafón / Pack'),
      ('cat-diablitos', 'Diablitos / Jamón', 'svg:diablitos', 'despensa', 'Para arepas'),
      ('cat-pan', 'Pan canilla', '🥖', 'despensa', '2 barras'),
      ('cat-arroz', 'Arroz', '🍚', 'despensa', '1 kilo'),
      ('cat-pasta', 'Pasta', '🍝', 'despensa', 'Espagueti o corta'),
      ('cat-chocolate', 'Chocolate oscuro', '🍫', 'despensa', 'Antojo'),
      -- Carnicería (2)
      ('cat-carne', 'Carne para mechar', '🥩', 'carniceria', '500 g'),
      ('cat-pollo', 'Pechuga de pollo', '🍗', 'carniceria', '500 g'),
      -- Limpieza (7)
      ('cat-papel-hig', 'Papel higiénico', '🧻', 'limpieza', 'Pack grande'),
      ('cat-detergente', 'Detergente de ropa', 'svg:detergente', 'limpieza', 'Líquido o polvo'),
      ('cat-suavizante', 'Suavizante', 'svg:suavizante', 'limpieza', 'Aroma suave'),
      ('cat-cloro', 'Cloro / Desinfectante', 'svg:cloro', 'limpieza', 'Limpieza hogar'),
      ('cat-lavaplatos', 'Lavaplatos', '🧼', 'limpieza', 'Líquido o pastillas'),
      ('cat-fregona', 'Coleto / Mopa', 'svg:fregona', 'limpieza', 'Repuesto'),
      ('cat-bolsas-basura', 'Bolsas de basura', '🗑️', 'limpieza', 'Rollo'),
      -- Otros (3)
      ('cat-toallas-fem', 'Toallas sanitarias', 'svg:toallas-fem', 'otros', 'Paquete'),
      ('cat-desodorante', 'Desodorante', 'svg:desodorante', 'otros', 'Uso diario'),
      ('cat-flores', 'Flores frescas', '💐', 'otros', 'Detalle para casa')
  )
  insert into public.shopping_items (household_id, client_id, name, emoji, category, note, in_cart, added_by)
  select p_household_id, c.client_id, c.name, c.emoji, c.category, c.note, false, 'A'
  from catalog c
  where not exists (
    select 1
    from public.shopping_items existing
    where existing.household_id = p_household_id
      and lower(trim(existing.name)) = lower(trim(c.name))
  )
  on conflict (household_id, client_id) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

grant execute on function public.seed_default_shopping_catalog(uuid) to authenticated;

-- 4. Actualizar `create_household_with_admin` para incluir el catálogo base,
--    emociones en array y compartir ciclo por defecto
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

  insert into public.cycle_configs (household_id, enabled, owner_slot, last_period_start, cycle_length, period_length, share_symptoms, share_notes)
  values (v_household_id, true, 'B', current_date - 14, 28, 5, true, true);

  perform public.seed_default_shopping_catalog(v_household_id);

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

-- 5. Rellenar catálogo base en todos los hogares existentes (preservando sus artículos)
do $$
declare
  r record;
begin
  for r in select id from public.households loop
    perform public.seed_default_shopping_catalog(r.id);
  end loop;
end $$;
