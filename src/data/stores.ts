export interface StorePreset {
  id: string;
  name: string;
  emoji: string;
  isBulkStore?: boolean;
  badgeClass: string;
}

export const SPAIN_STORES: StorePreset[] = [
  {
    id: 'mercadona',
    name: 'Mercadona',
    emoji: '🟢',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800/60',
  },
  {
    id: 'carrefour',
    name: 'Carrefour',
    emoji: '🔵',
    badgeClass: 'bg-sky-soft text-sky border-sky/25 dark:bg-sky/20 dark:text-sky-light dark:border-sky/40',
  },
  {
    id: 'lidl',
    name: 'Lidl',
    emoji: '🟡',
    badgeClass: 'bg-amber-soft text-amber border-amber/25 dark:bg-amber/20 dark:text-amber-light dark:border-amber/40',
  },
  {
    id: 'aldi',
    name: 'Aldi',
    emoji: '🟠',
    badgeClass: 'bg-terracotta-soft text-terracotta border-terracotta/25 dark:bg-terracotta/20 dark:text-terracotta-light dark:border-terracotta/40',
  },
  {
    id: 'dia',
    name: 'Día',
    emoji: '🔴',
    badgeClass: 'bg-rose-soft text-rose border-rose/25 dark:bg-rose/20 dark:text-rose-light dark:border-rose/40',
  },
  {
    id: 'alcampo',
    name: 'Alcampo',
    emoji: '🐦',
    badgeClass: 'bg-rose-soft/80 text-rose border-rose/25 dark:bg-rose/18 dark:text-rose-light dark:border-rose/40',
  },
  {
    id: 'el-corte-ingles',
    name: 'El Corte Inglés / Supercor',
    emoji: '💚',
    badgeClass: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/20 dark:text-sage-light dark:border-sage/40',
  },
  {
    id: 'ahorramas',
    name: 'Ahorramas',
    emoji: '🛒',
    badgeClass: 'bg-amber-soft/80 text-amber border-amber/25 dark:bg-amber/18 dark:text-amber-light dark:border-amber/40',
  },
  {
    id: 'costco',
    name: 'Costco',
    emoji: '📦',
    isBulkStore: true,
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/45 dark:text-indigo-200 dark:border-indigo-800/60',
  },
  {
    id: 'fruteria-barrio',
    name: 'Frutería de barrio',
    emoji: '🥬',
    badgeClass: 'bg-sage-soft text-sage border-sage/25 dark:bg-sage/20 dark:text-sage-light dark:border-sage/40',
  },
];

const CUSTOM_STORE_CLASS =
  'bg-cream-deep/90 text-ink border-line dark:bg-night-elevated dark:text-night-ink dark:border-night-line';

function norm(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function resolveStoreMeta(
  storeValue: string | undefined,
  customStores: string[] = []
): StorePreset | null {
  const clean = storeValue?.trim();
  if (!clean) return null;
  const key = norm(clean);
  const preset = SPAIN_STORES.find(
    (s) => norm(s.id) === key || norm(s.name) === key
  );
  if (preset) return preset;
  const customMatch = customStores.find((s) => norm(s) === key);
  return {
    id: clean,
    name: customMatch ?? clean,
    emoji: '🏪',
    badgeClass: CUSTOM_STORE_CLASS,
  };
}

export function getAllStores(customStores: string[] = []): StorePreset[] {
  const existing = new Set(SPAIN_STORES.map((s) => norm(s.name)));
  const extras: StorePreset[] = customStores
    .map((name) => name.trim())
    .filter((name) => name && !existing.has(norm(name)))
    .map((name) => ({
      id: name,
      name,
      emoji: '🏪',
      badgeClass: CUSTOM_STORE_CLASS,
    }));
  return [...SPAIN_STORES, ...extras];
}

export function isCostcoStore(storeOrTitle?: string): boolean {
  if (!storeOrTitle) return false;
  return /\bcostco\b|\bkirkland\b/i.test(storeOrTitle);
}
