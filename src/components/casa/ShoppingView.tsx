import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { DEFAULT_SHOPPING_CATALOG } from '../../data/defaultCatalog';
import { SHOPPING_CATEGORY_EMOJI, SHOPPING_CATEGORY_ORDER } from '../../data/shoppingCategories';
import { getAllStores, isCostcoStore, resolveStoreMeta } from '../../data/stores';
import type { ShoppingCategory, ShoppingItem, ShoppingUrgency } from '../../types/nexo';
import { suggestProductMeta } from '../../utils/shoppingMatcher';
import { computeShoppingSuggestions } from '../../utils/shoppingSuggestions';
import { FilterPillBar } from '../ui/FilterPillBar';
import { IconPicker } from '../ui/IconPicker';
import { Modal } from '../ui/Modal';
import { ProductGlyph } from '../ui/ProductGlyph';

const CATEGORY_EMOJI = SHOPPING_CATEGORY_EMOJI;
const ALL_CATEGORIES = SHOPPING_CATEGORY_ORDER;

interface DisplayShoppingItem extends ShoppingItem {
  persisted: boolean;
  isCatalog: boolean;
  tags: string[];
  searchText: string;
}

function stripAccents(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

const RECENT_REMOVED_KEY = 'nexo_shopping_recent_removed_v1';
const MAX_RECENT_REMOVED = 12;

interface RecentRemovedEntry {
  key: string;
  kind: 'deleted' | 'checked';
  item: ShoppingItem;
  at: number;
}

function loadRecentRemoved(): RecentRemovedEntry[] {
  try {
    const raw = window.localStorage.getItem(RECENT_REMOVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is RecentRemovedEntry =>
          Boolean(e) &&
          typeof e === 'object' &&
          (e.kind === 'deleted' || e.kind === 'checked') &&
          Boolean(e.item?.id && e.item?.name)
      )
      .slice(0, MAX_RECENT_REMOVED);
  } catch {
    return [];
  }
}

function saveRecentRemoved(entries: RecentRemovedEntry[]): void {
  try {
    window.localStorage.setItem(
      RECENT_REMOVED_KEY,
      JSON.stringify(entries.slice(0, MAX_RECENT_REMOVED))
    );
  } catch {
    // Ignore storage errors
  }
}

export function ShoppingView() {
  const {
    t,
    locale,
    state,
    addCustomStore,
    toggleShoppingItem,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
  } = useNexo();
  const isEn = locale === 'en';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShoppingCategory | 'all'>('all');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [onlyBulk, setOnlyBulk] = useState(false);
  // Categorías colapsadas por defecto al abrir Mercado
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [customStoreOpen, setCustomStoreOpen] = useState(false);
  const [customStoreInput, setCustomStoreInput] = useState('');

  // Modal crear
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('🛒');
  const [newCategory, setNewCategory] = useState<ShoppingCategory>('propios');
  const [newNote, setNewNote] = useState('');
  const [newStore, setNewStore] = useState('');
  const [newUrgency, setNewUrgency] = useState<ShoppingUrgency>('normal');
  const [newBulk, setNewBulk] = useState(false);
  const [emojiTouched, setEmojiTouched] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [autoMatched, setAutoMatched] = useState(false);

  // Modal editar
  const [editingItem, setEditingItem] = useState<DisplayShoppingItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('🛒');
  const [editCategory, setEditCategory] = useState<ShoppingCategory>('propios');
  const [editNote, setEditNote] = useState('');
  const [editStore, setEditStore] = useState('');
  const [editUrgency, setEditUrgency] = useState<ShoppingUrgency>('normal');
  const [editBulk, setEditBulk] = useState(false);

  const trimmedQuery = query.trim();
  const normalizedQuery = stripAccents(trimmedQuery);
  const customStores = useMemo(
    () => state.settings.customStores ?? [],
    [state.settings.customStores]
  );
  const allStores = useMemo(() => getAllStores(customStores), [customStores]);
  const [mountNow] = useState(() => new Date());
  const [recentlyRemoved, setRecentlyRemoved] = useState<RecentRemovedEntry[]>(() =>
    loadRecentRemoved()
  );
  const [undoEntry, setUndoEntry] = useState<RecentRemovedEntry | null>(null);

  useEffect(() => {
    if (!undoEntry) return;
    const timer = window.setTimeout(() => setUndoEntry(null), 8000);
    return () => window.clearTimeout(timer);
  }, [undoEntry]);

  const recordRemoved = (kind: 'deleted' | 'checked', item: ShoppingItem) => {
    const entry: RecentRemovedEntry = {
      key: `${kind}-${item.id}-${Date.now()}`,
      kind,
      item: { ...item },
      at: Date.now(),
    };
    setRecentlyRemoved((prev) => {
      const next = [
        entry,
        ...prev.filter((p) => !(p.kind === kind && p.item.id === item.id)),
      ].slice(0, MAX_RECENT_REMOVED);
      saveRecentRemoved(next);
      return next;
    });
    setUndoEntry(entry);
  };

  const handleRestoreEntry = (entry: RecentRemovedEntry) => {
    if (entry.kind === 'deleted') {
      addShoppingItem({
        id: entry.item.id,
        name: entry.item.name,
        emoji: entry.item.emoji,
        category: entry.item.category,
        note: entry.item.note,
        inCart: true,
        store: entry.item.store,
        urgency: entry.item.urgency,
        isBulkRestock: entry.item.isBulkRestock,
        buyCount: entry.item.buyCount,
        lastBoughtAt: entry.item.lastBoughtAt,
        buyHistory: entry.item.buyHistory,
        avgIntervalDays: entry.item.avgIntervalDays,
      });
    } else {
      const exists = state.shopping.find((i) => i.id === entry.item.id);
      if (exists && !exists.inCart) {
        toggleShoppingItem(exists.id);
      } else if (!exists) {
        addShoppingItem({
          id: entry.item.id,
          name: entry.item.name,
          emoji: entry.item.emoji,
          category: entry.item.category,
          note: entry.item.note,
          inCart: true,
          store: entry.item.store,
          urgency: entry.item.urgency,
          isBulkRestock: entry.item.isBulkRestock,
        });
      }
    }
    setRecentlyRemoved((prev) => {
      const next = prev.filter((p) => p.key !== entry.key);
      saveRecentRemoved(next);
      return next;
    });
    setUndoEntry((cur) => (cur?.key === entry.key ? null : cur));
  };

  const handleClearRemoved = () => {
    setRecentlyRemoved([]);
    saveRecentRemoved([]);
    setUndoEntry(null);
  };

  const catalogMaps = useMemo(() => {
    const byId = new Map<string, string[]>();
    const byName = new Map<string, string[]>();
    for (const c of DEFAULT_SHOPPING_CATALOG) {
      const tags = c.tags ?? [];
      byId.set(c.clientId, tags);
      byName.set(stripAccents(c.name), tags);
    }
    return { byId, byName };
  }, []);

  const mergedItems = useMemo<DisplayShoppingItem[]>(() => {
    const existingIds = new Set<string>();
    const existingNames = new Set<string>();
    const buildSearchText = (
      name: string,
      note: string,
      store: string | undefined,
      category: ShoppingCategory,
      tags: string[]
    ) =>
      stripAccents(
        `${name} ${note} ${store ?? ''} ${t.shoppingCategories[category] ?? ''} ${tags.join(' ')}`
      );

    const persistedList: DisplayShoppingItem[] = state.shopping.map((item) => {
      const normName = stripAccents(item.name);
      existingIds.add(item.id);
      existingNames.add(normName);
      const isCatalog = catalogMaps.byId.has(item.id) || catalogMaps.byName.has(normName);
      const tags = catalogMaps.byId.get(item.id) ?? catalogMaps.byName.get(normName) ?? [];
      return {
        ...item,
        persisted: true,
        isCatalog,
        tags,
        searchText: buildSearchText(item.name, item.note, item.store, item.category, tags),
      };
    });

    const catalogOnly: DisplayShoppingItem[] = [];
    for (const c of DEFAULT_SHOPPING_CATALOG) {
      const normName = stripAccents(c.name);
      if (existingIds.has(c.clientId) || existingNames.has(normName)) continue;
      const tags = c.tags ?? [];
      catalogOnly.push({
        id: c.clientId,
        name: c.name,
        emoji: c.emoji,
        category: c.category,
        note: c.note,
        inCart: false,
        addedBy: state.activeUserId,
        updatedAt: '',
        persisted: false,
        isCatalog: true,
        tags,
        searchText: buildSearchText(c.name, c.note, undefined, c.category, tags),
      });
    }

    return [...persistedList, ...catalogOnly];
  }, [catalogMaps, state.activeUserId, state.shopping, t.shoppingCategories]);

  // Heurística local determinista (sin llamadas LLM)
  const suggestions = useMemo(
    () => computeShoppingSuggestions(state.shopping, mountNow, 8),
    [mountNow, state.shopping]
  );

  const quickSuggestion = trimmedQuery ? suggestProductMeta(trimmedQuery) : null;

  const matchesActiveFilters = (item: DisplayShoppingItem) => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (selectedStore !== 'all') {
      const itemStore = item.store ? stripAccents(item.store) : '';
      if (itemStore !== stripAccents(selectedStore)) return false;
    }
    if (onlyUrgent && item.urgency !== 'alta') return false;
    if (onlyBulk && !item.isBulkRestock && !isCostcoStore(item.store)) return false;
    if (!normalizedQuery) return true;
    return item.searchText.includes(normalizedQuery);
  };

  const filteredItems = useMemo(
    () => mergedItems.filter(matchesActiveFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mergedItems, normalizedQuery, onlyBulk, onlyUrgent, selectedCategory, selectedStore, t.shoppingCategories]
  );

  const toBuyItems = useMemo(
    () =>
      filteredItems
        .filter((i) => i.inCart)
        .sort((a, b) => {
          const ua = a.urgency === 'alta' ? 1 : 0;
          const ub = b.urgency === 'alta' ? 1 : 0;
          if (ua !== ub) return ub - ua;
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [filteredItems]
  );

  const pantryItems = useMemo(
    () =>
      filteredItems
        .filter((i) => !i.inCart)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [filteredItems]
  );

  // Agrupado por categoría con contador de pendientes (`inCart`); mantiene `propios` siempre visible
  const groupedAll = useMemo(() => {
    return ALL_CATEGORIES.map((cat) => {
      const pendingCount = filteredItems.filter((i) => i.category === cat && i.inCart).length;
      const items = pantryItems.filter((i) => i.category === cat);
      return { cat, items, pendingCount };
    }).filter((g) => g.cat === 'propios' || g.items.length > 0 || g.pendingCount > 0);
  }, [filteredItems, pantryItems]);

  const anyExpanded = groupedAll.some((g) => expandedCategories[g.cat]);

  const toggleCategoryOpen = (cat: ShoppingCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleToggleExpandAll = () => {
    if (anyExpanded) {
      setExpandedCategories({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of groupedAll) next[g.cat] = true;
      setExpandedCategories(next);
    }
  };

  const exactMatchExists =
    !normalizedQuery || mergedItems.some((i) => stripAccents(i.name) === normalizedQuery);

  const openQuickCreate = (prefillName = '') => {
    const suggestion = suggestProductMeta(prefillName);
    setNewName(prefillName);
    setNewEmoji(suggestion.emoji);
    setNewCategory(
      suggestion.matched
        ? suggestion.category
        : selectedCategory === 'all'
        ? 'propios'
        : selectedCategory
    );
    const defaultStore = selectedStore !== 'all' ? selectedStore : '';
    setNewStore(defaultStore);
    setNewUrgency(onlyUrgent ? 'alta' : 'normal');
    setNewBulk(onlyBulk || isCostcoStore(defaultStore));
    setEmojiTouched(false);
    setCategoryTouched(false);
    setAutoMatched(suggestion.matched);
    setNewNote('');
    setCreateOpen(true);
  };

  const handleNewNameChange = (val: string) => {
    setNewName(val);
    const suggestion = suggestProductMeta(val);
    setAutoMatched(suggestion.matched);
    if (!emojiTouched) setNewEmoji(suggestion.emoji);
    if (!categoryTouched && suggestion.matched) setNewCategory(suggestion.category);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addShoppingItem({
      name: newName,
      emoji: newEmoji,
      category: newCategory,
      note: newNote,
      inCart: true,
      store: newStore || undefined,
      urgency: newUrgency,
      isBulkRestock: newBulk,
    });
    setCreateOpen(false);
    setQuery('');
  };

  const handleTileTap = (item: DisplayShoppingItem) => {
    if (item.persisted) {
      if (item.inCart) {
        recordRemoved('checked', item);
      }
      toggleShoppingItem(item.id);
    } else {
      addShoppingItem({
        id: item.id,
        name: item.name,
        emoji: item.emoji,
        category: item.category,
        note: item.note,
        inCart: true,
        store: selectedStore !== 'all' ? selectedStore : undefined,
        isBulkRestock: onlyBulk || (selectedStore !== 'all' && isCostcoStore(selectedStore)),
      });
    }
  };

  const openEdit = (e: React.MouseEvent, item: DisplayShoppingItem) => {
    e.stopPropagation();
    setEditingItem(item);
    setEditName(item.name);
    setEditEmoji(item.emoji);
    setEditCategory(item.category);
    setEditNote(item.note);
    setEditStore(item.store ?? '');
    setEditUrgency(item.urgency ?? 'normal');
    setEditBulk(Boolean(item.isBulkRestock));
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim()) return;
    if (editingItem.persisted) {
      updateShoppingItem(editingItem.id, {
        name: editName.trim(),
        emoji: editEmoji,
        category: editCategory,
        note: editNote.trim(),
        store: editStore || undefined,
        urgency: editUrgency,
        isBulkRestock: editBulk,
      });
    } else {
      addShoppingItem({
        id: editingItem.id,
        name: editName.trim(),
        emoji: editEmoji,
        category: editCategory,
        note: editNote.trim(),
        inCart: false,
        store: editStore || undefined,
        urgency: editUrgency,
        isBulkRestock: editBulk,
      });
    }
    setEditingItem(null);
  };

  const handleSaveCustomStore = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customStoreInput.trim();
    if (!clean) return;
    addCustomStore(clean);
    setSelectedStore(clean);
    setCustomStoreInput('');
    setCustomStoreOpen(false);
  };

  const hasNarrowFilter =
    selectedCategory !== 'all' ||
    selectedStore !== 'all' ||
    onlyUrgent ||
    onlyBulk ||
    Boolean(normalizedQuery);

  const renderTile = (item: DisplayShoppingItem, variant: 'cart' | 'pantry') => {
    const owner = state.users[item.addedBy];
    const isCart = variant === 'cart';
    const storeMeta = resolveStoreMeta(item.store, customStores);
    const isUrgent = item.urgency === 'alta';

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => handleTileTap(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleTileTap(item);
          }
        }}
        className={`relative flex flex-col items-center justify-center gap-1.5 text-center rounded-[22px] pt-7 pb-3 px-2.5 min-h-[120px] nexo-tactile hover:-translate-y-0.5 select-none border animate-nexo-pop ${
          isCart
            ? isUrgent
              ? 'bg-gradient-to-b from-amber-soft/90 to-[#F9DFD4] dark:from-amber/22 dark:to-terracotta/18 border-terracotta/55 shadow-[0_4px_14px_rgba(181,68,41,0.16)]'
              : 'bg-gradient-to-b from-terracotta-soft to-[#FADFD6] dark:from-terracotta/25 dark:to-terracotta/15 border-terracotta/35 dark:border-terracotta/45 shadow-[0_3px_12px_rgba(181,68,41,0.12)]'
            : 'bg-white/90 dark:bg-night-surface/90 border-line/85 dark:border-night-line hover:border-terracotta/45 hover:shadow-xs'
        }`}
      >
        <div className="absolute top-2 left-2 flex items-center gap-1">
          {isCart ? (
            <span
              title={owner.name}
              className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-xs"
              style={{ backgroundColor: owner.accentColor }}
            >
              {owner.initial}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="w-5 h-5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light flex items-center justify-center"
            >
              <Check className="w-3 h-3" strokeWidth={2.5} />
            </span>
          )}
          {isUrgent && (
            <span
              title={isEn ? 'Urgent' : 'Urgente'}
              className="w-4 h-4 rounded-full bg-amber text-white flex items-center justify-center text-[9px]"
            >
              <Zap className="w-2.5 h-2.5 fill-current" />
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => openEdit(e, item)}
          aria-label={`${t.common.edit} ${item.name}`}
          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
            isCart
              ? 'text-terracotta/85 hover:bg-white/75 dark:text-terracotta-light dark:hover:bg-black/25'
              : 'text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated'
          }`}
        >
          <Pencil className="w-3 h-3" />
        </button>

        <div className="flex items-center justify-center">
          <ProductGlyph value={item.emoji} size={40} />
        </div>

        <div className="w-full space-y-1">
          <p
            className={`text-[12px] font-bold leading-snug line-clamp-2 ${
              isCart ? 'text-[#5A2619] dark:text-[#FCE7DF]' : 'text-ink dark:text-night-ink'
            }`}
          >
            {item.name}
          </p>
          {item.note && (
            <p
              className={`text-[10px] font-medium truncate px-1.5 py-0.5 rounded-full inline-block max-w-full ${
                isCart
                  ? 'bg-white/75 dark:bg-black/30 text-terracotta dark:text-terracotta-light'
                  : 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted'
              }`}
            >
              {item.note}
            </p>
          )}
          {(storeMeta || item.isBulkRestock) && (
            <div className="flex items-center justify-center gap-1 flex-wrap pt-0.5">
              {storeMeta && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white/75 dark:bg-black/30 text-ink-soft dark:text-night-muted truncate max-w-[82px]">
                  {storeMeta.name}
                </span>
              )}
              {item.isBulkRestock && (
                <span
                  title={isEn ? 'Bulk / restock' : 'Formato grande / reposición'}
                  className="text-[9px] font-bold px-1 py-0.5 rounded-full bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  📦
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Buscador + Alta */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-soft dark:text-night-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="shopping-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search groceries, store, pharmacy...'
                : 'Buscar producto, comercio, farmacia...'
            }
            className="w-full h-11 pl-10 pr-9 rounded-2xl nexo-glass-chip border text-[13.5px] text-ink dark:text-night-ink placeholder:text-ink-soft/75 dark:placeholder:text-night-muted/75 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          id="shopping-add-btn"
          type="button"
          onClick={() => openQuickCreate(trimmedQuery)}
          aria-label={t.casa.newProductTitle}
          className="h-11 w-11 rounded-2xl bg-terracotta text-white flex items-center justify-center shadow-sm hover:brightness-95 nexo-tactile shrink-0"
        >
          <Plus className="w-5 h-5" strokeWidth={2.4} />
        </button>
      </div>

      {/* Creación rápida inteligente */}
      {trimmedQuery && !exactMatchExists && (
        <button
          type="button"
          onClick={() => openQuickCreate(trimmedQuery)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 border border-terracotta/30 text-left nexo-tactile animate-nexo-bounce-in"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/85 dark:bg-black/25 flex items-center justify-center shrink-0">
              <ProductGlyph value={quickSuggestion?.emoji ?? '🛒'} size={32} />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-terracotta dark:text-terracotta-light truncate">
                {t.casa.quickAddTitle} «{trimmedQuery}»
              </p>
              <p className="text-[11px] text-ink-soft dark:text-night-muted flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-terracotta dark:text-terracotta-light" />
                {t.casa.quickAddSub}
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* Filtro de comercios (cadenas España + Costco + personalizados) */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <FilterPillBar<string>
            className="flex-1 min-w-0"
            ariaLabel={isEn ? 'Store filter' : 'Filtrar por comercio'}
            value={selectedStore}
            onChange={setSelectedStore}
            options={[
              { id: 'all', label: isEn ? 'All stores' : 'Todos los comercios', emoji: '🏪' },
              ...allStores.map((s) => ({
                id: s.name,
                label: s.name,
                emoji: s.emoji,
              })),
            ]}
          />
          <button
            id="shopping-add-store-btn"
            type="button"
            onClick={() => setCustomStoreOpen(true)}
            title={isEn ? 'Add custom store' : 'Añadir comercio'}
            aria-label={isEn ? 'Add custom store' : 'Añadir comercio'}
            className="h-9 px-2.5 rounded-full nexo-glass-chip border text-[11px] font-bold text-terracotta dark:text-terracotta-light inline-flex items-center gap-1 shrink-0 nexo-tactile"
          >
            <Store className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Store' : 'Comercio'}</span>
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Chips rápidos: Urgentes & Formato grande (Costco) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            id="shopping-filter-urgent"
            type="button"
            onClick={() => setOnlyUrgent((v) => !v)}
            className={`h-8 px-3 rounded-full text-[11.5px] font-bold border inline-flex items-center gap-1 nexo-tactile ${
              onlyUrgent
                ? 'bg-amber text-white border-amber shadow-xs'
                : 'nexo-glass-chip text-ink-soft dark:text-night-muted hover:border-amber/50'
            }`}
          >
            <Zap className="w-3 h-3" />
            {isEn ? 'Urgent' : 'Urgentes'}
          </button>
          <button
            id="shopping-filter-bulk"
            type="button"
            onClick={() => setOnlyBulk((v) => !v)}
            className={`h-8 px-3 rounded-full text-[11.5px] font-bold border inline-flex items-center gap-1 nexo-tactile ${
              onlyBulk
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'nexo-glass-chip text-ink-soft dark:text-night-muted hover:border-indigo-400/50'
            }`}
          >
            <Package className="w-3 h-3" />
            {isEn ? 'Bulk / Costco' : 'Formato grande / Costco'}
          </button>
          {(selectedStore !== 'all' || onlyUrgent || onlyBulk) && (
            <button
              type="button"
              onClick={() => {
                setSelectedStore('all');
                setOnlyUrgent(false);
                setOnlyBulk(false);
              }}
              className="h-8 px-2.5 rounded-full text-[11px] font-semibold text-terracotta dark:text-terracotta-light hover:underline"
            >
              {isEn ? 'Clear filters' : 'Limpiar filtros'}
            </button>
          )}
        </div>
      </div>

      {/* Usados recientemente y papelera (heurística local + recuperación) */}
      {!normalizedQuery && (recentlyRemoved.length > 0 || suggestions.length > 0) && (
        <section
          aria-labelledby="shopping-suggestions-heading"
          className="rounded-[28px] nexo-glass-card border p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2
              id="shopping-suggestions-heading"
              className="text-[12.5px] font-bold text-ink dark:text-night-ink flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber dark:text-amber-light" />
              {isEn ? 'Recently used & recovery' : 'Usados recientemente y papelera'}
            </h2>
            <div className="flex items-center gap-2">
              {recentlyRemoved.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearRemoved}
                  className="text-[10.5px] font-bold text-ink-soft hover:text-rose dark:text-night-muted"
                >
                  {isEn ? 'Clear' : 'Limpiar'}
                </button>
              )}
              <span className="text-[10.5px] font-medium text-ink-soft dark:text-night-muted">
                {isEn ? '1-tap restore' : 'Toca para añadir'}
              </span>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {recentlyRemoved.map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() => handleRestoreEntry(entry)}
                className={`shrink-0 flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-2xl border nexo-tactile ${
                  entry.kind === 'deleted'
                    ? 'bg-rose-soft/65 dark:bg-rose/15 border-rose/35'
                    : 'bg-amber-soft/55 dark:bg-amber/15 border-amber/35'
                }`}
              >
                <ProductGlyph value={entry.item.emoji} size={24} />
                <span className="text-left leading-tight">
                  <span className="block text-[11.5px] font-bold text-ink dark:text-night-ink whitespace-nowrap">
                    {entry.item.name}
                  </span>
                  <span
                    className={`block text-[9.5px] font-bold whitespace-nowrap ${
                      entry.kind === 'deleted'
                        ? 'text-rose dark:text-rose-light'
                        : 'text-[#9E6B18] dark:text-[#F2C97D]'
                    }`}
                  >
                    {entry.kind === 'deleted'
                      ? isEn
                        ? 'Recover'
                        : 'Recuperar'
                      : isEn
                      ? 'Just checked'
                      : 'Recién tachado'}
                  </span>
                </span>
              </button>
            ))}
            {suggestions
              .filter((s) => !recentlyRemoved.some((r) => r.item.id === s.item.id))
              .map(({ item, reason, label }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleShoppingItem(item.id)}
                  className="shrink-0 flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-2xl nexo-glass-chip border hover:border-terracotta/50 nexo-tactile"
                >
                  <ProductGlyph value={item.emoji} size={24} />
                  <span className="text-left leading-tight">
                    <span className="block text-[11.5px] font-bold text-ink dark:text-night-ink whitespace-nowrap">
                      {item.name}
                    </span>
                    <span
                      className={`block text-[9.5px] font-bold whitespace-nowrap ${
                        reason === 'due'
                          ? 'text-terracotta dark:text-terracotta-light'
                          : 'text-sage dark:text-sage-light'
                      }`}
                    >
                      {label}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        </section>
      )}

      {/* Categorías pill bar */}
      <FilterPillBar<ShoppingCategory | 'all'>
        ariaLabel={t.casa.categoryLabel}
        value={selectedCategory}
        onChange={setSelectedCategory}
        options={[
          { id: 'all', label: t.common.all },
          ...ALL_CATEGORIES.map((cat) => ({
            id: cat,
            label: t.shoppingCategories[cat],
            emoji: CATEGORY_EMOJI[cat],
          })),
        ]}
      />

      {/* Barra rápida Deshacer */}
      {undoEntry && (
        <div
          id="shopping-undo-bar"
          className="rounded-2xl bg-ink dark:bg-night-ink text-cream dark:text-night px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm"
        >
          <span className="text-[12px] font-semibold truncate">
            {undoEntry.kind === 'deleted'
              ? isEn
                ? `Deleted «${undoEntry.item.name}»`
                : `Eliminado «${undoEntry.item.name}»`
              : isEn
              ? `Checked off «${undoEntry.item.name}»`
              : `Quitado «${undoEntry.item.name}»`}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleRestoreEntry(undoEntry)}
              className="px-2.5 py-1 rounded-full bg-terracotta text-white text-[11.5px] font-extrabold flex items-center gap-1 nexo-tactile"
            >
              <RotateCcw className="w-3 h-3" />
              {isEn ? 'Undo' : 'Deshacer'}
            </button>
            <button
              type="button"
              onClick={() => setUndoEntry(null)}
              aria-label={isEn ? 'Dismiss' : 'Cerrar'}
              className="text-cream/70 dark:text-night/70 px-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Por comprar */}
      <section aria-labelledby="shopping-cart-heading">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2
            id="shopping-cart-heading"
            className="text-[14px] font-bold text-ink dark:text-night-ink flex items-center gap-2"
          >
            {t.casa.toBuy}
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-terracotta-soft dark:bg-terracotta/25 text-terracotta dark:text-terracotta-light tabular-nums">
              {toBuyItems.length}
            </span>
          </h2>
          <span className="text-[11px] font-medium text-ink-soft dark:text-night-muted">
            {t.casa.tapToCheck}
          </span>
        </div>

        {toBuyItems.length === 0 ? (
          <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-6 text-center">
            <p className="text-[28px] leading-none mb-2 animate-nexo-float inline-block">✨</p>
            <p className="text-[13.5px] font-semibold text-ink dark:text-night-ink">
              {t.casa.allCheckedTitle}
            </p>
            <p className="text-[12px] text-ink-soft dark:text-night-muted mt-1">
              {t.casa.allCheckedSub}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {toBuyItems.map((item) => renderTile(item, 'cart'))}
          </div>
        )}
      </section>

      {/* Catálogo y despensa: COLAPSADO por defecto con contador de pendientes y expandir/contraer todo */}
      <section aria-labelledby="shopping-pantry-heading" className="pt-1 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5 flex-wrap">
          <h2
            id="shopping-pantry-heading"
            className="text-[14px] font-bold text-ink dark:text-night-ink flex items-center gap-2 min-w-0"
          >
            <span className="truncate">
              {isEn ? 'Catalog & pantry' : 'Catálogo y despensa'}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light shrink-0 tabular-nums">
              {pantryItems.length}
            </span>
          </h2>

          {!hasNarrowFilter && groupedAll.length > 0 && (
            <button
              id="toggle-expand-catalog-btn"
              type="button"
              onClick={handleToggleExpandAll}
              className="h-8 px-3 rounded-full nexo-glass-chip border text-[11.5px] font-bold text-terracotta dark:text-terracotta-light inline-flex items-center gap-1 nexo-tactile"
            >
              {anyExpanded ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  {isEn ? 'Collapse all' : 'Contraer todo'}
                </>
              ) : (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  {isEn ? 'Expand all' : 'Expandir todo'}
                </>
              )}
            </button>
          )}
        </div>

        {pantryItems.length === 0 && !hasNarrowFilter ? (
          <div className="rounded-3xl bg-white/60 dark:bg-night-surface/50 border border-dashed border-line dark:border-night-line p-5 text-center">
            <p className="text-[12.5px] text-ink-soft dark:text-night-muted">
              {t.casa.noPantryFilter}
            </p>
          </div>
        ) : !hasNarrowFilter ? (
          <div className="space-y-2">
            {groupedAll.map(({ cat, items, pendingCount }) => {
              const isOpen = Boolean(expandedCategories[cat]);
              return (
                <div
                  key={cat}
                  className="rounded-[22px] bg-white/85 dark:bg-night-surface/85 border border-line/85 dark:border-night-line overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleCategoryOpen(cat)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-cream/60 dark:hover:bg-night-elevated/60 transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-[18px] leading-none shrink-0">{CATEGORY_EMOJI[cat]}</span>
                      <span className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                        {t.shoppingCategories[cat]}
                      </span>
                      {pendingCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-terracotta-soft dark:bg-terracotta/25 text-terracotta dark:text-terracotta-light text-[10.5px] font-bold tabular-nums shrink-0">
                          {pendingCount} {isEn ? 'pending' : 'pend.'}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
                        {items.length}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-ink-soft dark:text-night-muted" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-ink-soft dark:text-night-muted" />
                      )}
                    </span>
                  </button>

                  {isOpen && items.length > 0 && (
                    <div className="px-3 pb-3 pt-1 border-t border-line/50 dark:border-night-line/60 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                      {items.map((item) => renderTile(item, 'pantry'))}
                    </div>
                  )}

                  {isOpen && items.length === 0 && cat === 'propios' && (
                    <div className="px-4 py-4 border-t border-line/50 dark:border-night-line/60 flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-[12px] text-ink-soft dark:text-night-muted">
                        {isEn
                          ? 'Items you create will appear here.'
                          : 'Aquí aparecen los artículos personalizados que crees tú.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => openQuickCreate('')}
                        className="h-8 px-3 rounded-full bg-terracotta text-white text-[11.5px] font-bold inline-flex items-center gap-1 nexo-tactile"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isEn ? 'Create custom item' : 'Crear artículo propio'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : pantryItems.length === 0 ? (
          <div className="rounded-3xl bg-white/60 dark:bg-night-surface/50 border border-dashed border-line dark:border-night-line p-5 text-center">
            <p className="text-[12.5px] text-ink-soft dark:text-night-muted">
              {t.casa.noPantryFilter}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {pantryItems.map((item) => renderTile(item, 'pantry'))}
          </div>
        )}
      </section>

      {/* Modal: Comercio personalizado */}
      <Modal
        open={customStoreOpen}
        onClose={() => setCustomStoreOpen(false)}
        title={isEn ? 'Add custom store' : 'Añadir comercio'}
        subtitle={
          isEn
            ? 'Neighborhood bakery, butcher, specialty market...'
            : 'Panadería, carnicería, tienda latina o mercado del barrio'
        }
      >
        <form onSubmit={handleSaveCustomStore} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            value={customStoreInput}
            onChange={(e) => setCustomStoreInput(e.target.value)}
            placeholder={isEn ? 'Store name...' : 'Ej: Mercado Maravillas, Tienda latina...'}
            className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
          />
          <button
            type="submit"
            className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[14px] nexo-tactile"
          >
            {isEn ? 'Save store' : 'Guardar comercio'}
          </button>
        </form>
      </Modal>

      {/* Modal: Nuevo producto */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t.casa.newProductTitle}
        subtitle={t.casa.newProductSub}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="flex items-end gap-2.5">
            <div className="w-14 h-14 rounded-2xl bg-terracotta-soft dark:bg-terracotta/25 border border-terracotta/30 flex items-center justify-center shrink-0">
              <ProductGlyph value={newEmoji} size={42} />
            </div>
            <div className="flex-1 min-w-0">
              <label className="flex items-center justify-between text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                <span>{t.casa.nameLabel}</span>
                {autoMatched && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-sage dark:text-sage-light">
                    <Sparkles className="w-3 h-3" /> {t.casa.autoIconBadge}
                  </span>
                )}
              </label>
              <input
                id="shopping-new-name-input"
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => handleNewNameChange(e.target.value)}
                placeholder="Harina PAN, pañales, papel higiénico..."
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {t.casa.noteQtyLabel}
              </label>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder={t.casa.noteQtyPlaceholder}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                🏪 {isEn ? 'Store' : 'Comercio'}
              </label>
              <select
                value={newStore}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewStore(val);
                  if (isCostcoStore(val)) setNewBulk(true);
                }}
                className="w-full h-10 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
              >
                <option value="">{isEn ? 'Any store' : 'Cualquiera'}</option>
                {allStores.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.emoji} {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setNewUrgency((u) => (u === 'alta' ? 'normal' : 'alta'))}
              className={`h-10 px-3 rounded-xl border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                newUrgency === 'alta'
                  ? 'bg-amber text-white border-amber'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {isEn ? 'Urgent' : 'Urgente'}
            </button>
            <button
              type="button"
              onClick={() => setNewBulk((v) => !v)}
              className={`h-10 px-3 rounded-xl border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                newBulk
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              {isEn ? 'Bulk / Costco' : 'Formato grande'}
            </button>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.categoryLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryTouched(true);
                    setNewCategory(cat);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium nexo-tactile ${
                    newCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta dark:text-terracotta-light'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink'
                  }`}
                >
                  <span>{CATEGORY_EMOJI[cat]}</span>
                  <span className="truncate">{t.shoppingCategories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center justify-between text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              <span>{t.casa.iconLabel}</span>
              <span className="text-[10.5px] font-normal">{t.casa.autoIconHint}</span>
            </label>
            <IconPicker
              value={newEmoji}
              onChange={(emoji, cat) => {
                setEmojiTouched(true);
                setNewEmoji(emoji);
                if (!categoryTouched && cat) setNewCategory(cat);
              }}
            />
          </div>

          <button
            id="shopping-create-submit"
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm nexo-tactile"
          >
            {t.casa.addToListBtn}
          </button>
        </form>
      </Modal>

      {/* Modal: Editar producto */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={t.casa.editProductTitle}
        subtitle={t.casa.editProductSub}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="flex items-end gap-2.5">
            <div className="w-14 h-14 rounded-2xl bg-cream-deep dark:bg-night-elevated border border-line dark:border-night-line flex items-center justify-center shrink-0">
              <ProductGlyph value={editEmoji} size={42} />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {t.casa.nameLabel}
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {t.casa.noteQtyLabel}
              </label>
              <input
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder={t.casa.noteQtyPlaceholder}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                🏪 {isEn ? 'Store' : 'Comercio'}
              </label>
              <select
                value={editStore}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditStore(val);
                  if (isCostcoStore(val)) setEditBulk(true);
                }}
                className="w-full h-10 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
              >
                <option value="">{isEn ? 'Any store' : 'Cualquiera'}</option>
                {allStores.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.emoji} {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEditUrgency((u) => (u === 'alta' ? 'normal' : 'alta'))}
              className={`h-10 px-3 rounded-xl border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                editUrgency === 'alta'
                  ? 'bg-amber text-white border-amber'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {isEn ? 'Urgent' : 'Urgente'}
            </button>
            <button
              type="button"
              onClick={() => setEditBulk((v) => !v)}
              className={`h-10 px-3 rounded-xl border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                editBulk
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              {isEn ? 'Bulk / Costco' : 'Formato grande'}
            </button>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.categoryLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEditCategory(cat)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium nexo-tactile ${
                    editCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta dark:text-terracotta-light'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink'
                  }`}
                >
                  <span>{CATEGORY_EMOJI[cat]}</span>
                  <span className="truncate">{t.shoppingCategories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.iconLabel}
            </label>
            <IconPicker value={editEmoji} onChange={(emoji) => setEditEmoji(emoji)} />
          </div>

          <div className="flex gap-2.5 pt-1">
            {editingItem && editingItem.persisted && !editingItem.isCatalog && (
              <button
                type="button"
                onClick={() => {
                  recordRemoved('deleted', editingItem);
                  deleteShoppingItem(editingItem.id);
                  setEditingItem(null);
                }}
                className="h-12 px-4 rounded-2xl bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light font-semibold text-[13.5px] flex items-center gap-1.5 shrink-0 nexo-tactile"
              >
                <Trash2 className="w-4 h-4" />
                {t.common.delete}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm nexo-tactile"
            >
              {t.casa.saveChangesBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
