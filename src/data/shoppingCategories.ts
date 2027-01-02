import type { ShoppingCategory } from '../types/nexo';

export const SHOPPING_CATEGORY_ORDER: readonly ShoppingCategory[] = [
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
  'propios',
] as const;

export const SHOPPING_CATEGORY_EMOJI: Record<ShoppingCategory, string> = {
  frutas_vegetales: '🥬',
  pan_pasteles: '🥖',
  leche_queso: '🧀',
  carne_pescado: '🥩',
  ingredientes_especias: '🧂',
  congelados_conveniencia: '❄️',
  cereales_pasta: '🍝',
  aperitivos_dulces: '🍿',
  bebidas: '🥤',
  hogar: '🧹',
  aseo_salud: '🧴',
  mascotas: '🐾',
  jardin_hogar: '🪴',
  propios: '✨',
};

const VALID_CATEGORIES = new Set<string>(SHOPPING_CATEGORY_ORDER);

const LEGACY_CATEGORY_MAP: Record<string, ShoppingCategory> = {
  fruta_verdura: 'frutas_vegetales',
  lacteos: 'leche_queso',
  carniceria: 'carne_pescado',
  despensa: 'ingredientes_especias',
  farmacia: 'aseo_salud',
  bebes: 'aseo_salud',
  limpieza: 'hogar',
  mascotas: 'mascotas',
  otros: 'propios',
};

/**
 * Normaliza cualquier categoría (actual o heredada) a las 14 categorías exactas del catálogo Bring v3.
 */
export function normalizeShoppingCategory(raw: unknown): ShoppingCategory {
  if (typeof raw !== 'string') return 'propios';
  const key = raw.trim();
  if (VALID_CATEGORIES.has(key)) return key as ShoppingCategory;
  return LEGACY_CATEGORY_MAP[key] ?? 'propios';
}
