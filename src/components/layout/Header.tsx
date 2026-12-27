import { ArrowLeftRight } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';

const TAB_TITLES: Record<MainTab, { title: string; subtitle: string }> = {
  inicio: { title: 'Nexo', subtitle: 'Nuestro día a día' },
  casa: { title: 'Casa', subtitle: 'Compra y cuentas claras' },
  planes: { title: 'Planes', subtitle: 'Fechas clave e ideas' },
  nosotros: { title: 'Nosotros', subtitle: 'Conexión, gustos y ajustes' },
};

interface HeaderProps {
  activeTab: MainTab;
}

export function Header({ activeTab }: HeaderProps) {
  const { activeUser, partnerUser, toggleActiveUser } = useNexo();
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-30 safe-pt bg-cream/90 dark:bg-night/90 backdrop-blur-md border-b border-line/70 dark:border-night-line/80">
      <div className="px-5 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeTab === 'inicio' && (
            <div className="w-7 h-7 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line flex items-center justify-center shrink-0 shadow-xs">
              <span className="inline-flex -space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-terracotta/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-sage/90" />
              </span>
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-[19px] font-bold tracking-tight leading-tight text-ink dark:text-[#F4EFEA] truncate">
              {meta.title}
            </h1>
            <p className="text-[11px] font-medium text-ink-soft dark:text-[#A89F95] leading-tight truncate">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <button
          id="user-switcher-btn"
          type="button"
          onClick={toggleActiveUser}
          aria-label={`Cambiar a vista de ${partnerUser.name}`}
          title={`Cambiar a vista de ${partnerUser.name} (${partnerUser.roleLabel})`}
          className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line shadow-xs active:scale-95 transition-transform shrink-0"
        >
          <span
            className="w-6 h-6 rounded-full flex items-center justify-center text-[13px] text-white font-semibold"
            style={{ backgroundColor: activeUser.accentColor }}
          >
            {activeUser.initial}
          </span>
          <span className="text-left leading-none">
            <span className="block text-[12px] font-semibold text-ink dark:text-[#F4EFEA]">
              {activeUser.name}
            </span>
            <span className="block text-[9.5px] font-medium text-ink-soft dark:text-[#A89F95] mt-0.5">
              Vista {activeUser.roleLabel}
            </span>
          </span>
          <ArrowLeftRight className="w-3.5 h-3.5 text-ink-soft dark:text-[#A89F95] ml-0.5" />
        </button>
      </div>
    </header>
  );
}
