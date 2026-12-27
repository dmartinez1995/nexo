import { useMemo, useState } from 'react';
import { Check, ChevronRight, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { DEFAULT_SHOPPING_CATALOG } from '../../data/defaultCatalog';
import type { ShoppingCategory, ShoppingItem } from '../../types/nexo';
import { suggestProductMeta } from '../../utils/shoppingMatcher';
import { IconPicker } from '../ui/IconPicker';
import { Modal } from '../ui/Modal';
import { ProductGlyph } from '../ui/ProductGlyph';

const CATEGORY_EMOJI: Record<ShoppingCategory, string> = {
  fruta_verdura: '🥬',
  lacteos: '🧀',
  despensa: '🫙',
  carniceria: '🥩',
  farmacia: '💊',
  bebes: '👶',
  mascotas: '🐾',
  limpieza: '🧼',
  otros: '🧺',
};

const ALL_CATEGORIES = Object.keys(CATEGORY_EMOJI) as ShoppingCategory[];
const PREVIEW_PER_CATEGORY = 9;

interface DisplayShoppingItem extends ShoppingItem {
  persisted: boolean;
  isCatalog: boolean;
  tags: string[];
}

function stripAccents(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function ShoppingView() {
  const {
    t,
    locale,
    state,
    toggleShoppingItem,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
  } = useNexo();
  const isEn = locale === 'en';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShoppingCategory | 'all'>('all');
  const [expandAllCatalog, setExpandAllCatalog] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('🛒');
  const [newCategory, setNewCategory] = useState<ShoppingCategory>('despensa');
  const [newNote, setNewNote] = useState('');
  const [emojiTouched, setEmojiTouched] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [autoMatched, setAutoMatched] = useState(false);

  const [editingItem, setEditingItem] = useState<DisplayShoppingItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('🛒');
  const [editCategory, setEditCategory] = useState<ShoppingCategory>('despensa');
  const [editNote, setEditNote] = useState('');

  const trimmedQuery = query.trim();
  const normalizedQuery = stripAccents(trimmedQuery);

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
      };
    });

    const catalogOnly: DisplayShoppingItem[] = [];
    for (const c of DEFAULT_SHOPPING_CATALOG) {
      const normName = stripAccents(c.name);
      if (existingIds.has(c.clientId) || existingNames.has(normName)) continue;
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
        tags: c.tags ?? [],
      });
    }

    return [...persistedList, ...catalogOnly];
  }, [catalogMaps, state.activeUserId, state.shopping]);

  const quickSuggestion = useMemo(
    () => (trimmedQuery ? suggestProductMeta(trimmedQuery) : null),
    [trimmedQuery]
  );

  const filteredItems = useMemo(() => {
    return mergedItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      if (stripAccents(item.name).includes(normalizedQuery)) return true;
      if (stripAccents(item.note).includes(normalizedQuery)) return true;
      if (stripAccents(t.shoppingCategories[item.category]).includes(normalizedQuery)) return true;
      return item.tags.some((tag) => stripAccents(tag).includes(normalizedQuery));
    });
  }, [mergedItems, normalizedQuery, selectedCategory, t.shoppingCategories]);

  const toBuyItems = useMemo(
    () =>
      filteredItems
        .filter((i) => i.inCart)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [filteredItems]
  );

  const pantryItems = useMemo(
    () =>
      filteredItems
        .filter((i) => !i.inCart)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [filteredItems]
  );

  const groupedPantry = useMemo(() => {
    return ALL_CATEGORIES.map((cat) => ({
      cat,
      items: pantryItems.filter((i) => i.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [pantryItems]);

  const exactMatchExists = useMemo(() => {
    if (!normalizedQuery) return true;
    return mergedItems.some((i) => stripAccents(i.name) === normalizedQuery);
  }, [mergedItems, normalizedQuery]);

  const openQuickCreate = (prefillName = '') => {
    const suggestion = suggestProductMeta(prefillName);
    setNewName(prefillName);
    setNewEmoji(suggestion.emoji);
    setNewCategory(
      suggestion.matched
        ? suggestion.category
        : selectedCategory === 'all'
        ? 'despensa'
        : selectedCategory
    );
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
    });
    setCreateOpen(false);
    setQuery('');
  };

  const handleTileTap = (item: DisplayShoppingItem) => {
    if (item.persisted) {
      toggleShoppingItem(item.id);
    } else {
      addShoppingItem({
        id: item.id,
        name: item.name,
        emoji: item.emoji,
        category: item.category,
        note: item.note,
        inCart: true,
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
      });
    } else {
      addShoppingItem({
        id: editingItem.id,
        name: editName.trim(),
        emoji: editEmoji,
        category: editCategory,
        note: editNote.trim(),
        inCart: false,
      });
    }
    setEditingItem(null);
  };

  const renderTile = (item: DisplayShoppingItem, variant: 'cart' | 'pantry') => {
    const owner = state.users[item.addedBy];
    const isCart = variant === 'cart';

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
        className={`relative flex flex-col items-center justify-between text-center rounded-[22px] p-3 min-h-[118px] transition-all active:scale-[0.93] select-none border animate-nexo-pop ${
          isCart
            ? 'bg-gradient-to-b from-terracotta-soft to-[#FADFD6] dark:from-terracotta/25 dark:to-terracotta/15 border-terracotta/30 dark:border-terracotta/40 shadow-[0_3px_12px_rgba(224,104,72,0.14)]'
            : 'bg-white dark:bg-night-surface border-line dark:border-night-line hover:border-sage/50 hover:shadow-xs'
        }`}
      >
        {isCart ? (
          <span
            title={owner.name}
            className="absolute top-2 left-2 w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-xs"
            style={{ backgroundColor: owner.accentColor }}
          >
            {owner.initial}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 w-5 h-5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage flex items-center justify-center"
          >
            <Check className="w-3 h-3" strokeWidth={2.5} />
          </span>
        )}

        <button
          type="button"
          onClick={(e) => openEdit(e, item)}
          aria-label={`${t.common.edit} ${item.name}`}
          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
            isCart
              ? 'text-terracotta/80 hover:bg-white/70 dark:hover:bg-black/25'
              : 'text-ink-soft/70 hover:bg-cream-deep dark:hover:bg-night-elevated'
          }`}
        >
          <Pencil className="w-3 h-3" />
        </button>

        <div className="mt-3 mb-1.5 flex items-center justify-center">
          <ProductGlyph value={item.emoji} size={42} />
        </div>

        <div className="w-full">
          <p
            className={`text-[12.5px] font-bold leading-tight line-clamp-2 ${
              isCart ? 'text-[#5A2619] dark:text-[#FCE7DF]' : 'text-ink dark:text-[#F4EFEA]'
            }`}
          >
            {item.name}
          </p>
          {item.note && (
            <p
              className={`mt-1 text-[10.5px] font-medium truncate px-1.5 py-0.5 rounded-full inline-block max-w-full ${
                isCart
                  ? 'bg-white/70 dark:bg-black/25 text-terracotta dark:text-[#F7B9A6]'
                  : 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#B6ACA2]'
              }`}
            >
              {item.note}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-soft dark:text-[#9C9288] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="shopping-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search groceries, pharmacy, home...'
                : 'Buscar mercado, farmacia, hogar...'
            }
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA] placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-terracotta/30 focus:border-terracotta/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-soft hover:text-ink dark:hover:text-white"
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
          className="h-11 w-11 rounded-2xl bg-terracotta text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform shrink-0"
        >
          <Plus className="w-5 h-5" strokeWidth={2.4} />
        </button>
      </div>

      {trimmedQuery && !exactMatchExists && (
        <button
          type="button"
          onClick={() => openQuickCreate(trimmedQuery)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 border border-terracotta/30 text-left active:scale-[0.99] transition-transform animate-nexo-bounce-in"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/85 dark:bg-black/25 flex items-center justify-center shrink-0">
              <ProductGlyph value={quickSuggestion?.emoji ?? '🛒'} size={32} />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-terracotta truncate">
                {t.casa.quickAddTitle} «{trimmedQuery}»
              </p>
              <p className="text-[11px] text-ink-soft dark:text-[#C5BBB0] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-terracotta" />
                {t.casa.quickAddSub}
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </span>
        </button>
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors border ${
            selectedCategory === 'all'
              ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
              : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
          }`}
        >
          {t.common.all}
        </button>
        {ALL_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors border ${
                active
                  ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                  : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
              }`}
            >
              <span>{CATEGORY_EMOJI[cat]}</span>
              <span>{t.shoppingCategories[cat]}</span>
            </button>
          );
        })}
      </div>

      <section aria-labelledby="shopping-cart-heading">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2
            id="shopping-cart-heading"
            className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2"
          >
            {t.casa.toBuy}
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-terracotta-soft dark:bg-terracotta/25 text-terracotta">
              {toBuyItems.length}
            </span>
          </h2>
          <span className="text-[11px] font-medium text-ink-soft dark:text-[#9C9288]">
            {t.casa.tapToCheck}
          </span>
        </div>

        {toBuyItems.length === 0 ? (
          <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-6 text-center">
            <p className="text-[28px] leading-none mb-2 animate-nexo-float inline-block">✨</p>
            <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
              {t.casa.allCheckedTitle}
            </p>
            <p className="text-[12px] text-ink-soft dark:text-[#9C9288] mt-1">
              {t.casa.allCheckedSub}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {toBuyItems.map((item) => renderTile(item, 'cart'))}
          </div>
        )}
      </section>

      <section aria-labelledby="shopping-pantry-heading" className="pt-1 space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="shopping-pantry-heading"
            className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2 min-w-0"
          >
            <span className="truncate">
              {isEn ? 'Catalog & pantry' : 'Catálogo y despensa'}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sage-soft dark:bg-sage/20 text-sage shrink-0 tabular-nums">
              {pantryItems.length}
            </span>
          </h2>
          <span className="text-[11px] font-medium text-ink-soft dark:text-[#9C9288] shrink-0">
            {t.casa.tapToAdd}
          </span>
        </div>

        {pantryItems.length === 0 ? (
          <div className="rounded-3xl bg-white/60 dark:bg-night-surface/50 border border-dashed border-line dark:border-night-line p-5 text-center">
            <p className="text-[12.5px] text-ink-soft dark:text-[#9C9288]">
              {t.casa.noPantryFilter}
            </p>
          </div>
        ) : selectedCategory === 'all' && !normalizedQuery ? (
          <div className="space-y-4">
            {groupedPantry.map(({ cat, items }) => {
              const visibleItems = expandAllCatalog ? items : items.slice(0, PREVIEW_PER_CATEGORY);
              const hiddenCount = items.length - visibleItems.length;
              return (
                <div key={cat} className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5"
                    >
                      <span>{CATEGORY_EMOJI[cat]}</span>
                      <span>{t.shoppingCategories[cat]}</span>
                      <span className="text-[11px] font-semibold text-ink-soft dark:text-[#9C9288] tabular-nums">
                        ({items.length})
                      </span>
                    </button>
                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-terracotta"
                      >
                        <span>{isEn ? 'See all' : 'Ver todos'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {visibleItems.map((item) => renderTile(item, 'pantry'))}
                  </div>
                </div>
              );
            })}

            <button
              id="toggle-expand-catalog-btn"
              type="button"
              onClick={() => setExpandAllCatalog((prev) => !prev)}
              className="w-full h-11 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] active:scale-[0.99] transition-transform"
            >
              {expandAllCatalog
                ? isEn
                  ? 'Show compact view'
                  : 'Ver vista compacta'
                : isEn
                ? `Show full catalog (${pantryItems.length})`
                : `Ver catálogo completo (${pantryItems.length})`}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {pantryItems.map((item) => renderTile(item, 'pantry'))}
          </div>
        )}
      </section>

      {/* Modal: Nuevo producto con IconPicker buscable */}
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
              <label className="flex items-center justify-between text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                <span>{t.casa.nameLabel}</span>
                {autoMatched && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-sage dark:text-[#9FD0C1]">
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
                placeholder="Harina PAN, pañales, bolsas de caca..."
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.casa.noteQtyLabel}
            </label>
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder={t.casa.noteQtyPlaceholder}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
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
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium transition-colors ${
                    newCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span>{CATEGORY_EMOJI[cat]}</span>
                  <span className="truncate">{t.shoppingCategories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center justify-between text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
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
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm active:scale-[0.99] transition-transform"
          >
            {t.casa.addToListBtn}
          </button>
        </form>
      </Modal>

      {/* Modal: Editar producto con IconPicker buscable */}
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
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                {t.casa.nameLabel}
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.casa.noteQtyLabel}
            </label>
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder={t.casa.noteQtyPlaceholder}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.casa.categoryLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEditCategory(cat)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium transition-colors ${
                    editCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span>{CATEGORY_EMOJI[cat]}</span>
                  <span className="truncate">{t.shoppingCategories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.casa.iconLabel}
            </label>
            <IconPicker value={editEmoji} onChange={(emoji) => setEditEmoji(emoji)} />
          </div>

          <div className="flex gap-2.5 pt-1">
            {editingItem && editingItem.persisted && !editingItem.isCatalog && (
              <button
                type="button"
                onClick={() => {
                  deleteShoppingItem(editingItem.id);
                  setEditingItem(null);
                }}
                className="h-12 px-4 rounded-2xl bg-rose-soft dark:bg-rose/20 text-rose font-semibold text-[13.5px] flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                {t.common.delete}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm active:scale-[0.99] transition-transform"
            >
              {t.casa.saveChangesBtn}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
