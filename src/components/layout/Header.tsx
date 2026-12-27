import { ArrowLeftRight, Cloud, CloudOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { NexoLogo } from '../ui/NexoLogo';

interface HeaderProps {
  activeTab: MainTab;
}

export function Header({ activeTab }: HeaderProps) {
  const {
    t,
    locale,
    state,
    activeUser,
    partnerUser,
    toggleActiveUser,
    backendMode,
    syncStatus,
    pendingSyncCount,
    syncNow,
  } = useNexo();
  const meta = t.header[activeTab];
  const roleLabel = activeUser.id === 'A' ? t.roleA : t.roleB;
  const isAdmin = state.auth.adminUserId === activeUser.id;
  const isEn = locale === 'en';
  const shortName = getShortName(activeUser.name, 12);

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
    <header className="sticky top-0 z-30 safe-pt bg-cream/92 dark:bg-night/92 backdrop-blur-md border-b border-line/80 dark:border-night-line">
      <div className="safe-px h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line flex items-center justify-center shrink-0 shadow-[0_1px_4px_rgba(29,27,24,0.06)]">
            <NexoLogo size={22} />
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

        {backendMode === 'supabase' ? (
          <button
            id="cloud-sync-header-btn"
            type="button"
            onClick={() => void syncNow()}
            aria-label={`${activeUser.name} · ${syncLabel}`}
            title={`${activeUser.name} · ${syncLabel}`}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line hover:border-terracotta/40 shadow-xs active:scale-95 transition-all shrink-0"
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
            </span>
          </button>
        ) : (
          <button
            id="user-switcher-btn"
            type="button"
            onClick={toggleActiveUser}
            aria-label={`${t.viewRolePrefix} ${partnerUser.name}`}
            title={`${activeUser.name} · ${t.viewRolePrefix} ${roleLabel}`}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line hover:border-terracotta/40 shadow-xs active:scale-95 transition-all shrink-0"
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
              <span className="block text-[10px] font-medium text-ink-soft dark:text-night-muted mt-0.5 whitespace-nowrap">
                {t.viewRolePrefix} {roleLabel}
              </span>
            </span>
            <ArrowLeftRight className="w-3.5 h-3.5 text-ink-soft dark:text-night-muted ml-0.5 shrink-0" />
          </button>
        )}
      </div>
    </header>
  );
}
