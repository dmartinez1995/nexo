import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { ShoppingCategory } from '../../types/nexo';
import { searchIcons } from '../../utils/shoppingMatcher';

interface IconPickerProps {
  value: string;
  onChange: (emoji: string, suggestedCategory?: ShoppingCategory) => void;
  placeholder?: string;
}

export function IconPicker({ value, onChange, placeholder = 'Buscar icono (ej: queso, pañal, perro...)' }: IconPickerProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchIcons(query), [query]);

  return (
    <div className="space-y-2">
      <div className="relative">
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

      {results.length === 0 ? (
        <p className="text-[12px] text-ink-soft text-center py-4 bg-cream-deep/50 dark:bg-night-elevated/40 rounded-2xl">
          Sin resultados para «{query}»
        </p>
      ) : (
        <div className="grid grid-cols-6 gap-1.5 max-h-[195px] overflow-y-auto p-1.5 rounded-2xl bg-cream-deep/60 dark:bg-night-elevated/40 border border-line/60 dark:border-night-line">
          {results.map((entry, idx) => {
            const active = value === entry.emoji;
            return (
              <button
                key={`${entry.emoji}-${entry.label}-${idx}`}
                type="button"
                title={entry.label}
                aria-label={entry.label}
                onClick={() => onChange(entry.emoji, entry.category)}
                className={`h-11 rounded-xl text-[21px] flex items-center justify-center border transition-all active:scale-90 ${
                  active
                    ? 'bg-terracotta-soft dark:bg-terracotta/30 border-terracotta scale-105 shadow-xs'
                    : 'bg-white dark:bg-night-surface border-line/70 dark:border-night-line hover:border-terracotta/40'
                }`}
              >
                {entry.emoji}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
