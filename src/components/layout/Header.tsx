import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { NexoLogo } from '../ui/NexoLogo';

interface HeaderProps {
  activeTab: MainTab;
  onOpenSettings: () => void;
}

export function Header({ activeTab, onOpenSettings }: HeaderProps) {
  const {
    t,
    locale,
    state,
    activeUser,
    toggleActiveUser,
    backendMode,
    syncStatus,
    pendingSyncCount,
    syncNow,
    logout,
  } = useNexo();
  const meta = t.header[activeTab];
  const roleLabel = activeUser.id === 'A' ? t.roleA : t.roleB;
  const isAdmin = state.auth.adminUserId === activeUser.id;
  const isEn = locale === 'en';
  const shortName = getShortName(activeUser.name, 12);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const syncLabel =
    syncStatus === 'offline'
      ? isEn
        ? 'Offline'
        : 'Sin red'
      : syncStatus === 'syncing' || syncStatus === 'connecting'
      ? isEn
        ? 'Syncing'
        : 'Sincronizando'
      : syncStatus === 'error'
      ? isEn
        ? 'Retry'
        : 'Reintentar'
      : isEn
      ? 'Live'
      : 'En vivo';

  const syncColor =
    syncStatus === 'offline' || syncStatus === 'error'
      ? 'text-amber dark:text-amber-light'
      : syncStatus === 'syncing' || syncStatus === 'connecting'
      ? 'text-terracotta dark:text-terracotta-light'
      : 'text-sage dark:text-sage-light';

  return (
    <header className="sticky top-0 z-30 safe-pt nexo-glass-bar border-b rounded-b-[28px]">
      <div className="safe-px h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[16px] bg-[#FAF8F5] dark:bg-[#141210] border border-line/80 dark:border-white/12 flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(29,27,24,0.06)]">
            <NexoLogo size={28} />
          </div>
          <div className="min-w-0">
            <h1 className="text-[18px] font-extrabold tracking-tight leading-tight text-ink dark:text-night-ink truncate">
              {meta.title}
            </h1>
            <p className="text-[11px] font-medium text-ink-soft dark:text-night-muted leading-tight truncate">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            id={backendMode === 'supabase' ? 'cloud-sync-header-btn' : 'user-switcher-btn'}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`${activeUser.name} · ${isEn ? 'Settings & account' : 'Ajustes y cuenta'}`}
            title={`${activeUser.name} · ${isEn ? 'Settings & account' : 'Ajustes y cuenta'}`}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full nexo-glass-chip border hover:border-terracotta/45 shadow-xs nexo-tactile"
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] text-white font-bold relative shrink-0"
              style={{ backgroundColor: activeUser.accentColor }}
            >
              {activeUser.initial}
              {isAdmin && (
                <span
                  title={t.auth.adminBadge}
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber text-white flex items-center justify-center ring-1 ring-white dark:ring-night-surface"
                >
                  <ShieldCheck className="w-2 h-2" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="text-left leading-none min-w-0">
              <span className="block text-[12px] font-bold text-ink dark:text-night-ink truncate max-w-[92px]">
                {shortName}
              </span>
              {backendMode === 'supabase' ? (
                <span className={`flex items-center gap-1 text-[10px] font-bold mt-0.5 whitespace-nowrap ${syncColor}`}>
                  {syncStatus === 'offline' ? (
                    <CloudOff className="w-2.5 h-2.5 shrink-0" />
                  ) : syncStatus === 'syncing' || syncStatus === 'connecting' ? (
                    <RefreshCw className="w-2.5 h-2.5 animate-spin shrink-0" />
                  ) : (
                    <Cloud className="w-2.5 h-2.5 shrink-0" />
                  )}
                  {syncLabel}
                  {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
                </span>
              ) : (
                <span className="block text-[10px] font-medium text-ink-soft dark:text-night-muted mt-0.5 whitespace-nowrap">
                  {t.viewRolePrefix} {roleLabel}
                </span>
              )}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-ink-soft dark:text-night-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-12 z-50 w-56 rounded-[24px] nexo-glass-modal border p-1.5 shadow-xl space-y-1 animate-nexo-pop"
            >
              <button
                id="header-menu-settings"
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="w-full h-10 px-3 rounded-2xl text-left text-[12.5px] font-bold text-ink dark:text-night-ink hover:bg-terracotta-soft/70 dark:hover:bg-terracotta/20 flex items-center gap-2.5 nexo-tactile"
              >
                <Settings className="w-4 h-4 text-terracotta dark:text-terracotta-light shrink-0" />
                <span>{isEn ? 'App settings' : 'Ajustes de la app'}</span>
              </button>

              {backendMode === 'supabase' ? (
                <button
                  id="header-menu-sync"
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void syncNow();
                  }}
                  className="w-full h-10 px-3 rounded-2xl text-left text-[12.5px] font-bold text-ink dark:text-night-ink hover:bg-sage-soft/70 dark:hover:bg-sage/20 flex items-center gap-2.5 nexo-tactile"
                >
                  <RefreshCw className={`w-4 h-4 text-sage dark:text-sage-light shrink-0 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>{isEn ? 'Sync now' : 'Sincronizar ahora'}</span>
                </button>
              ) : (
                <button
                  id="header-menu-switch-user"
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    toggleActiveUser();
                  }}
                  className="w-full h-10 px-3 rounded-2xl text-left text-[12.5px] font-bold text-ink dark:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated flex items-center gap-2.5 nexo-tactile"
                >
                  <ArrowLeftRight className="w-4 h-4 text-sage dark:text-sage-light shrink-0" />
                  <span>{isEn ? 'Switch user (demo)' : 'Cambiar usuario (demo)'}</span>
                </button>
              )}

              <div className="my-1 border-t border-line/60 dark:border-white/10" />

              <button
                id="header-menu-logout"
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  void logout();
                }}
                className="w-full h-10 px-3 rounded-2xl text-left text-[12.5px] font-bold text-rose dark:text-rose-light hover:bg-rose-soft/70 dark:hover:bg-rose/15 flex items-center gap-2.5 nexo-tactile"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Sign out' : 'Cerrar sesión'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
