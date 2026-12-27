import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { ShoppingCategory } from '../../types/nexo';
import { searchIcons } from '../../utils/shoppingMatcher';
import { ProductGlyph } from './ProductGlyph';

const PICKER_CATS: { id: ShoppingCategory | 'all'; emoji: string }[] = [
  { id: 'all', emoji: '✨' },
  { id: 'fruta_verdura', emoji: '🥬' },
  { id: 'lacteos', emoji: '🧀' },
  { id: 'despensa', emoji: '🫙' },
  { id: 'carniceria', emoji: '🥩' },
  { id: 'farmacia', emoji: '💊' },
  { id: 'bebes', emoji: '👶' },
  { id: 'mascotas', emoji: '🐾' },
  { id: 'limpieza', emoji: '🧼' },
  { id: 'otros', emoji: '📦' },
];

interface IconPickerProps {
  value: string;
  onChange: (emoji: string, suggestedCategory?: ShoppingCategory) => void;
  placeholder?: string;
}

export function IconPicker({
  value,
  onChange,
  placeholder = 'Buscar icono (ej: harina, ibuprofeno, pañal, perro...)',
}: IconPickerProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<ShoppingCategory | 'all'>('all');

  const results = useMemo(() => searchIcons(query, cat), [cat, query]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full h-9 pl-8 pr-8 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA] placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-ink-soft hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <span className="text-[11px] font-bold text-ink-soft dark:text-[#A89F95] shrink-0 tabular-nums">
          {results.length}
        </span>
      </div>

      {/* Filtros rápidos de categoría */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
        {PICKER_CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            aria-label={c.id}
            className={`shrink-0 h-8 px-2.5 rounded-full text-[13px] border transition-colors ${
              cat === c.id
                ? 'bg-ink dark:bg-[#F4EFEA] border-transparent text-white dark:text-ink'
                : 'bg-white dark:bg-night-surface border-line dark:border-night-line'
            }`}
          >
            {c.emoji}
          </button>
        ))}
      </div>

      {results.length === 0 ? (
        <p className="text-[12px] text-ink-soft text-center py-4 bg-cream-deep/50 dark:bg-night-elevated/40 rounded-2xl">
          Sin resultados para «{query}»
        </p>
      ) : (
        <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5 max-h-[210px] overflow-y-auto p-1.5 rounded-2xl bg-cream-deep/60 dark:bg-night-elevated/40 border border-line/60 dark:border-night-line">
          {results.map((entry, idx) => {
            const active = value === entry.emoji;
            return (
              <button
                key={`${entry.emoji}-${entry.label}-${idx}`}
                type="button"
                title={entry.label}
                aria-label={entry.label}
                onClick={() => onChange(entry.emoji, entry.category)}
                className={`h-12 rounded-xl flex items-center justify-center border transition-all active:scale-90 ${
                  active
                    ? 'bg-terracotta-soft dark:bg-terracotta/30 border-terracotta scale-105 shadow-xs'
                    : 'bg-white dark:bg-night-surface border-line/70 dark:border-night-line hover:border-terracotta/40'
                }`}
              >
                <ProductGlyph value={entry.emoji} size={32} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
