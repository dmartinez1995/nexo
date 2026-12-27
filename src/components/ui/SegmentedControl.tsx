interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  badge?: number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  compact?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex p-1 rounded-2xl bg-cream-deep/75 dark:bg-night-elevated/80 backdrop-blur-md border border-line/70 dark:border-white/10"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl font-bold nexo-tactile ${
              compact ? 'py-1.5 px-2.5 text-[12px]' : 'py-2 px-3 text-[13px]'
            } ${
              active
                ? 'bg-white/95 dark:bg-night-surface/95 text-ink dark:text-night-ink shadow-xs ring-1 ring-ink/6 dark:ring-white/12'
                : 'text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {typeof opt.badge === 'number' && opt.badge > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ${
                  active
                    ? 'bg-terracotta text-white'
                    : 'bg-line dark:bg-night-line text-ink-soft dark:text-night-muted'
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
