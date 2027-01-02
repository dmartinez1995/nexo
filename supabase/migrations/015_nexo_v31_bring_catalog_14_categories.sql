-- ============================================================================
-- Nexo v1.31.0 — Catálogo Bring v3 (14 categorías exactas)
-- ============================================================================
-- Limpia filas legacy in_cart = false de prueba, remapea filas activas in_cart = true
-- a las 14 nuevas categorías, actualiza el CHECK y el DEFAULT, y desactiva el seed
-- automático antiguo para evitar volver a insertar categorías heredadas.
-- ============================================================================

alter table public.shopping_items
  drop constraint if exists shopping_items_category_check;

-- Limpiar artículos legacy fuera del carrito (el catálogo v3 se sirve desde la app)
delete from public.shopping_items
where in_cart = false
  and category in (
    'fruta_verdura',
    'lacteos',
    'despensa',
    'carniceria',
    'farmacia',
    'bebes',
    'limpieza',
    'otros'
  );

-- Remapear cualquier artículo activo (in_cart = true) o restante desde categorías antiguas
update public.shopping_items
set category = case category
  when 'fruta_verdura' then 'frutas_vegetales'
  when 'lacteos' then 'leche_queso'
  when 'carniceria' then 'carne_pescado'
  when 'despensa' then 'ingredientes_especias'
  when 'farmacia' then 'aseo_salud'
  when 'bebes' then 'aseo_salud'
  when 'limpieza' then 'hogar'
  when 'otros' then 'propios'
  when 'frutas_vegetales' then 'frutas_vegetales'
  when 'pan_pasteles' then 'pan_pasteles'
  when 'leche_queso' then 'leche_queso'
  when 'carne_pescado' then 'carne_pescado'
  when 'ingredientes_especias' then 'ingredientes_especias'
  when 'congelados_conveniencia' then 'congelados_conveniencia'
  when 'cereales_pasta' then 'cereales_pasta'
  when 'aperitivos_dulces' then 'aperitivos_dulces'
  when 'bebidas' then 'bebidas'
  when 'hogar' then 'hogar'
  when 'aseo_salud' then 'aseo_salud'
  when 'mascotas' then 'mascotas'
  when 'jardin_hogar' then 'jardin_hogar'
  when 'propios' then 'propios'
  else 'propios'
end
where category not in (
  'frutas_vegetales',
  'pan_pasteles',
  'leche_queso',
  'carne_pescado',
  'ingredientes_especias',
  'congelados_conveniencia',
  'cereales_pasta',
  'aperitivos_dulces',
  'bebidas',
  'hogar',
  'aseo_salud',
  'mascotas',
  'jardin_hogar',
  'propios'
);

alter table public.shopping_items
  alter column category set default 'propios';

alter table public.shopping_items
  add constraint shopping_items_category_check
  check (
    category in (
      'frutas_vegetales',
      'pan_pasteles',
      'leche_queso',
      'carne_pescado',
      'ingredientes_especias',
      'congelados_conveniencia',
      'cereales_pasta',
      'aperitivos_dulces',
      'bebidas',
      'hogar',
      'aseo_salud',
      'mascotas',
      'jardin_hogar',
      'propios'
    )
  );

-- No-op limpio: el catálogo v3 de 1.217 artículos se sirve en cliente y solo se persiste lo usado/creado
create or replace function public.seed_default_shopping_catalog(p_household_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  perform p_household_id;
  return 0;
end;
$$;
