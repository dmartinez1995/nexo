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
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex p-1 rounded-2xl bg-cream-deep dark:bg-night-elevated border border-line/60 dark:border-night-line/60"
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
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[13px] font-semibold transition-all ${
              active
                ? 'bg-white dark:bg-night-surface text-ink dark:text-[#F4EFEA] shadow-xs'
                : 'text-ink-soft dark:text-[#A89F95] hover:text-ink dark:hover:text-[#F4EFEA]'
            }`}
          >
            <span className="truncate">{opt.label}</span>
            {typeof opt.badge === 'number' && opt.badge > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none ${
                  active
                    ? 'bg-terracotta text-white'
                    : 'bg-line dark:bg-night-line text-ink-soft dark:text-[#B6ACA2]'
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
