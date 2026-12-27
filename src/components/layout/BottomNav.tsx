import { CalendarHeart, HeartHandshake, Home, ShoppingBag, type LucideIcon } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';

interface NavItem {
  id: MainTab;
  Icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', Icon: Home },
  { id: 'casa', Icon: ShoppingBag },
  { id: 'planes', Icon: CalendarHeart },
  { id: 'nosotros', Icon: HeartHandshake },
];

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  cartCount: number;
}

export function BottomNav({ activeTab, onChange, cartCount }: BottomNavProps) {
  const { t } = useNexo();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] sm:max-w-[700px] lg:max-w-[880px] z-30 safe-pb safe-px bg-white/95 dark:bg-night-surface/95 backdrop-blur-md border-t border-line dark:border-night-line"
    >
      <div className="grid grid-cols-4 px-2 pt-2">
        {NAV_ITEMS.map(({ id, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-tab-${id}`}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-all active:scale-95 ${
                isActive
                  ? 'text-terracotta dark:text-terracotta-light'
                  : 'text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
              }`}
            >
              <span
                className={`relative flex items-center justify-center w-11 h-7 rounded-full transition-colors ${
                  isActive ? 'bg-terracotta-soft dark:bg-terracotta/25' : ''
                }`}
              >
                <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.3 : 1.9} />
                {id === 'casa' && cartCount > 0 && (
                  <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                {t.nav[id]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
