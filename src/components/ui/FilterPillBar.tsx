import { ChevronRight } from 'lucide-react';

export interface FilterPillOption<T extends string> {
  id: T;
  label: string;
  emoji?: string;
}

interface FilterPillBarProps<T extends string> {
  options: FilterPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** Color de fondo del degradado lateral derecho para indicar scroll horizontal */
  fadeClass?: string;
  className?: string;
}

/**
 * Barra unificada de pestañas/filtros con scroll horizontal y pista visual de
 * desvanecimiento en el borde derecho para móvil.
 */
export function FilterPillBar<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  fadeClass = 'from-cream dark:from-night',
  className = '',
}: FilterPillBarProps<T>) {
  return (
    <div className={`relative ${className}`}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pr-8"
      >
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.id)}
              className={`shrink-0 h-9 px-3 rounded-full text-[12px] font-semibold border flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                active
                  ? 'bg-ink dark:bg-night-ink text-white dark:text-night border-transparent shadow-xs'
                  : 'bg-white dark:bg-night-surface text-ink-soft dark:text-night-muted border-line dark:border-night-line hover:border-terracotta/50 hover:text-ink dark:hover:text-night-ink'
              }`}
            >
              {opt.emoji && <span className="text-[13px] leading-none">{opt.emoji}</span>}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Pista sutil de que hay más filtros deslizando a la derecha */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 top-0 bottom-0.5 w-9 bg-gradient-to-l ${fadeClass} to-transparent flex items-center justify-end pr-0.5`}
      >
        <ChevronRight className="w-3.5 h-3.5 text-ink-soft/60 dark:text-night-muted/60" />
      </div>
    </div>
  );
}
