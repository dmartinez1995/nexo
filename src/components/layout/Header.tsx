import { ArrowLeftRight, Cloud, CloudOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { MainTab } from '../../types/nexo';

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
      ? 'text-amber'
      : syncStatus === 'syncing' || syncStatus === 'connecting'
      ? 'text-terracotta'
      : 'text-sage';

  return (
    <header className="sticky top-0 z-30 safe-pt bg-cream/90 dark:bg-night/90 backdrop-blur-md border-b border-line/70 dark:border-night-line/80">
      <div className="safe-px h-14 flex items-center justify-between gap-3">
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

        {backendMode === 'supabase' ? (
          <button
            id="cloud-sync-header-btn"
            type="button"
            onClick={() => void syncNow()}
            aria-label={syncLabel}
            title={syncLabel}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line shadow-xs active:scale-95 transition-transform shrink-0"
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[13px] text-white font-semibold relative"
              style={{ backgroundColor: activeUser.accentColor }}
            >
              {activeUser.initial}
              {isAdmin && (
                <span
                  title={t.auth.adminBadge}
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber text-white flex items-center justify-center"
                >
                  <ShieldCheck className="w-2 h-2" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="text-left leading-none">
              <span className="block text-[12px] font-semibold text-ink dark:text-[#F4EFEA]">
                {activeUser.name}
              </span>
              <span className={`flex items-center gap-1 text-[9.5px] font-bold mt-0.5 ${syncColor}`}>
                {syncStatus === 'offline' ? (
                  <CloudOff className="w-2.5 h-2.5" />
                ) : syncStatus === 'syncing' || syncStatus === 'connecting' ? (
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Cloud className="w-2.5 h-2.5" />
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
            title={`${t.viewRolePrefix} ${partnerUser.name}`}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line shadow-xs active:scale-95 transition-transform shrink-0"
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[13px] text-white font-semibold relative"
              style={{ backgroundColor: activeUser.accentColor }}
            >
              {activeUser.initial}
              {isAdmin && (
                <span
                  title={t.auth.adminBadge}
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber text-white flex items-center justify-center"
                >
                  <ShieldCheck className="w-2 h-2" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="text-left leading-none">
              <span className="block text-[12px] font-semibold text-ink dark:text-[#F4EFEA]">
                {activeUser.name}
              </span>
              <span className="block text-[9.5px] font-medium text-ink-soft dark:text-[#A89F95] mt-0.5">
                {t.viewRolePrefix} {roleLabel}
              </span>
            </span>
            <ArrowLeftRight className="w-3.5 h-3.5 text-ink-soft dark:text-[#A89F95] ml-0.5" />
          </button>
        )}
      </div>
    </header>
  );
}
