-- ============================================================================
-- Nexo v8 — Categoría Farmacia y Parafarmacia en lista de la compra
-- ============================================================================
-- Script IDEMPOTENTE: seguro ejecutarlo más de una vez.
-- ============================================================================

alter table public.shopping_items
  drop constraint if exists shopping_items_category_check;

alter table public.shopping_items
  add constraint shopping_items_category_check
  check (
    category in (
      'fruta_verdura',
      'lacteos',
      'despensa',
      'carniceria',
      'farmacia',
      'bebes',
      'mascotas',
      'limpieza',
      'otros'
    )
  );
