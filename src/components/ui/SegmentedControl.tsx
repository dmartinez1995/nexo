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
      className="flex p-1.5 rounded-full nexo-glass-chip border shadow-[0_2px_10px_rgba(29,27,24,0.03)]"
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
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-full font-bold nexo-tactile ${
              compact ? 'py-1.5 px-2.5 text-[12px]' : 'py-2 px-3 text-[13px]'
            } ${
              active
                ? 'bg-white dark:bg-night-surface text-ink dark:text-night-ink shadow-[0_2px_8px_rgba(29,27,24,0.08)] ring-1 ring-ink/6 dark:ring-white/12'
                : 'text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {typeof opt.badge === 'number' && opt.badge > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ${
                  active
                    ? 'bg-terracotta text-white'
                    : 'bg-line/90 dark:bg-night-line text-ink-soft dark:text-night-muted'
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
