import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ShoppingCategory, ShoppingItem } from '../../types/nexo';
import { Modal } from '../ui/Modal';

const CATEGORY_META: Record<ShoppingCategory, { label: string; emoji: string }> = {
  fruta_verdura: { label: 'Fruta y Verdura', emoji: '🥬' },
  lacteos: { label: 'Lácteos', emoji: '🥛' },
  despensa: { label: 'Despensa', emoji: '🫙' },
  carniceria: { label: 'Carnicería', emoji: '🥩' },
  limpieza: { label: 'Limpieza', emoji: '🧼' },
  otros: { label: 'Otros', emoji: '🧺' },
};

const QUICK_EMOJIS = [
  '🥑', '🍎', '🍌', '🍊', '🍓', '🍅', '🥕', '🥦', '🥬', '🧅',
  '🥛', '🧀', '🥚', '🧈', '🍞', '🥐', '☕', '🍝', '🍚', '🫒',
  '🍫', '🍪', '🍗', '🐟', '🥩', '🧻', '🧴', '🧼', '💐', '🛒',
];

const ALL_CATEGORIES = Object.keys(CATEGORY_META) as ShoppingCategory[];

export function ShoppingView() {
  const {
    state,
    toggleShoppingItem,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
  } = useNexo();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ShoppingCategory | 'all'>('all');

  // Estado modal de creación rápida
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('🛒');
  const [newCategory, setNewCategory] = useState<ShoppingCategory>('despensa');
  const [newNote, setNewNote] = useState('');

  // Estado modal de edición
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('🛒');
  const [editCategory, setEditCategory] = useState<ShoppingCategory>('despensa');
  const [editNote, setEditNote] = useState('');

  const trimmedQuery = query.trim();

  const filteredItems = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    return state.shopping.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        CATEGORY_META[item.category].label.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, state.shopping, trimmedQuery]);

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

  const exactMatchExists = useMemo(() => {
    if (!trimmedQuery) return true;
    const q = trimmedQuery.toLowerCase();
    return state.shopping.some((i) => i.name.toLowerCase() === q);
  }, [state.shopping, trimmedQuery]);

  const openQuickCreate = (prefillName = '') => {
    setNewName(prefillName);
    setNewEmoji(prefillName ? '🛍️' : '🛒');
    setNewCategory(selectedCategory === 'all' ? 'despensa' : selectedCategory);
    setNewNote('');
    setCreateOpen(true);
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

  const openEdit = (e: React.MouseEvent, item: ShoppingItem) => {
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
    updateShoppingItem(editingItem.id, {
      name: editName.trim(),
      emoji: editEmoji,
      category: editCategory,
      note: editNote.trim(),
    });
    setEditingItem(null);
  };

  const renderTile = (item: ShoppingItem, variant: 'cart' | 'pantry') => {
    const owner = state.users[item.addedBy];
    const isCart = variant === 'cart';

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => toggleShoppingItem(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleShoppingItem(item.id);
          }
        }}
        className={`relative flex flex-col items-center justify-between text-center rounded-[22px] p-3 min-h-[118px] transition-all active:scale-[0.95] select-none border ${
          isCart
            ? 'bg-terracotta-soft dark:bg-terracotta/20 border-terracotta/25 dark:border-terracotta/35 shadow-[0_2px_10px_rgba(217,107,79,0.1)]'
            : 'bg-white dark:bg-night-surface border-line dark:border-night-line hover:border-sage/50'
        }`}
      >
        {/* Etiqueta discreta del usuario */}
        {isCart ? (
          <span
            title={`Añadido por ${owner.name}`}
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

        {/* Botón editar nota/cantidad */}
        <button
          type="button"
          onClick={(e) => openEdit(e, item)}
          aria-label={`Editar ${item.name}`}
          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
            isCart
              ? 'text-terracotta/80 hover:bg-white/70 dark:hover:bg-black/25'
              : 'text-ink-soft/70 hover:bg-cream-deep dark:hover:bg-night-elevated'
          }`}
        >
          <Pencil className="w-3 h-3" />
        </button>

        <span className="text-[32px] leading-none mt-3 mb-1.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.06)]">
          {item.emoji}
        </span>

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
                  ? 'bg-white/65 dark:bg-black/25 text-terracotta dark:text-[#F7B9A6]'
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
      {/* Barra de búsqueda y creación rápida */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-soft dark:text-[#9C9288] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="shopping-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar o añadir producto..."
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA] placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-terracotta/30 focus:border-terracotta/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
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
          aria-label="Crear producto nuevo"
          className="h-11 w-11 rounded-2xl bg-terracotta text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform shrink-0"
        >
          <Plus className="w-5 h-5" strokeWidth={2.4} />
        </button>
      </div>

      {/* Creación rápida si la búsqueda no existe */}
      {trimmedQuery && !exactMatchExists && (
        <button
          type="button"
          onClick={() => openQuickCreate(trimmedQuery)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 border border-terracotta/30 text-left active:scale-[0.99] transition-transform"
        >
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-terracotta truncate">
              Añadir «{trimmedQuery}» a la compra
            </p>
            <p className="text-[11px] text-ink-soft dark:text-[#C5BBB0]">
              Elige un icono, categoría y nota en un toque
            </p>
          </div>
          <span className="w-8 h-8 rounded-full bg-terracotta text-white flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" />
          </span>
        </button>
      )}

      {/* Filtros por categoría */}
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
          Todos
        </button>
        {ALL_CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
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
              <span>{meta.emoji}</span>
              <span>{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sección: Por comprar */}
      <section aria-labelledby="shopping-cart-heading">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2
            id="shopping-cart-heading"
            className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2"
          >
            Por comprar
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-terracotta-soft dark:bg-terracotta/25 text-terracotta">
              {toBuyItems.length}
            </span>
          </h2>
          <span className="text-[11px] font-medium text-ink-soft dark:text-[#9C9288]">
            Toca para tachar
          </span>
        </div>

        {toBuyItems.length === 0 ? (
          <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-6 text-center">
            <p className="text-[28px] leading-none mb-2">✨</p>
            <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
              Todo tachado por aquí
            </p>
            <p className="text-[12px] text-ink-soft dark:text-[#9C9288] mt-1">
              Toca cualquier producto habitual abajo para añadirlo a la lista.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {toBuyItems.map((item) => renderTile(item, 'cart'))}
          </div>
        )}
      </section>

      {/* Sección: En despensa / Habituales */}
      <section aria-labelledby="shopping-pantry-heading" className="pt-1">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2
            id="shopping-pantry-heading"
            className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2"
          >
            En despensa / Habituales
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sage-soft dark:bg-sage/20 text-sage">
              {pantryItems.length}
            </span>
          </h2>
          <span className="text-[11px] font-medium text-ink-soft dark:text-[#9C9288]">
            Toca para añadir
          </span>
        </div>

        {pantryItems.length === 0 ? (
          <div className="rounded-3xl bg-white/60 dark:bg-night-surface/50 border border-dashed border-line dark:border-night-line p-5 text-center">
            <p className="text-[12.5px] text-ink-soft dark:text-[#9C9288]">
              No hay productos habituales en este filtro.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {pantryItems.map((item) => renderTile(item, 'pantry'))}
          </div>
        )}
      </section>

      {/* Modal: Nuevo producto */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo producto"
        subtitle="Se añadirá directamente a «Por comprar»"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Nombre
            </label>
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej: Leche de avena"
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Cantidad o nota breve (opcional)
            </label>
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Ej: 2 litros, sin azúcar..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Categoría
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewCategory(cat)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium transition-colors ${
                    newCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span>{CATEGORY_META[cat].emoji}</span>
                  <span className="truncate">{CATEGORY_META[cat].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Icono
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewEmoji(em)}
                  className={`h-10 rounded-xl text-[20px] flex items-center justify-center border transition-all ${
                    newEmoji === em
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta scale-105'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm active:scale-[0.99] transition-transform"
          >
            Añadir a la lista
          </button>
        </form>
      </Modal>

      {/* Modal: Editar producto */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Editar producto"
        subtitle="Ajusta la nota, cantidad o categoría"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Nombre
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Nota / cantidad
            </label>
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Ej: 2 litros, desnatada..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Categoría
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
                  <span>{CATEGORY_META[cat].emoji}</span>
                  <span className="truncate">{CATEGORY_META[cat].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              Icono
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEditEmoji(em)}
                  className={`h-10 rounded-xl text-[20px] flex items-center justify-center border transition-all ${
                    editEmoji === em
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta scale-105'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            {editingItem && (
              <button
                type="button"
                onClick={() => {
                  deleteShoppingItem(editingItem.id);
                  setEditingItem(null);
                }}
                className="h-12 px-4 rounded-2xl bg-rose-soft dark:bg-rose/20 text-rose font-semibold text-[13.5px] flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                Borrar
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] shadow-sm active:scale-[0.99] transition-transform"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
