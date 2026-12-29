import { CalendarHeart, HeartHandshake, Home, ShoppingBag, Wallet, type LucideIcon } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';

interface NavItem {
  id: MainTab;
  Icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', Icon: Home },
  { id: 'casa', Icon: ShoppingBag },
  { id: 'economia', Icon: Wallet },
  { id: 'planes', Icon: CalendarHeart },
  { id: 'nosotros', Icon: HeartHandshake },
];

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  cartCount: number;
}

export function BottomNav({ activeTab, onChange, cartCount }: BottomNavProps) {
  const { t, state } = useNexo();
  const showFinance = state.settings.finance.showFinanceTab !== false;
  const visibleItems = showFinance ? NAV_ITEMS : NAV_ITEMS.filter((it) => it.id !== 'economia');

  return (
    <div className="pointer-events-none fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] sm:max-w-[700px] lg:max-w-[880px] z-30 safe-pb px-3">
      <nav
        aria-label="Navegación principal"
        className="pointer-events-auto nexo-glass-dock rounded-[32px] border p-1.5"
      >
        <div className={`grid gap-1 ${visibleItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {visibleItems.map(({ id, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                id={`nav-tab-${id}`}
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full nexo-tactile ${
                  isActive
                    ? 'bg-terracotta-soft/95 dark:bg-terracotta/28 text-terracotta dark:text-terracotta-light shadow-[0_1px_4px_rgba(181,68,41,0.12)]'
                    : 'text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink hover:bg-white/45 dark:hover:bg-white/5'
                }`}
              >
                <span className="relative flex items-center justify-center w-9 h-6">
                  <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.35 : 1.9} />
                  {id === 'casa' && cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums shadow-xs">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] leading-none truncate max-w-full px-0.5 ${isActive ? 'font-extrabold' : 'font-semibold'}`}>
                  {t.nav[id]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
