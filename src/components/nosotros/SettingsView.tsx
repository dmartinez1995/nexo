import { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Droplets,
  Globe2,
  Heart,
  KeyRound,
  LogOut,
  Moon,
  Percent,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { LOCALE_OPTIONS } from '../../i18n/translations';
import type { IntimateTone, UserId } from '../../types/nexo';
import { DEFAULT_INTIMATE_CONFIG, INTIMATE_TONE_META } from '../../utils/intimate';
import { Modal } from '../ui/Modal';
import { AiSettingsCard } from './AiSettingsCard';
import { PrivacyLockSettingsCard } from './PrivacyLockSettingsCard';
import { CurrencySettingsCard } from './CurrencySettingsCard';
import { HouseholdSettingsCard } from './HouseholdSettingsCard';
import { NotificationsSettingsCard } from './NotificationsSettingsCard';
import {
  ANDROID_BETA_APK_URL,
  NEXO_APP_VERSION,
  checkForApkUpdate,
  type ApkUpdateStatus,
} from '../../services/appUpdate';
import { isNativeApp } from '../../services/notifications';

export function SettingsView() {
  const {
    t,
    locale,
    setLocale,
    state,
    backendMode,
    isSupabaseEnabled,
    syncStatus,
    pendingSyncCount,
    cloudUserEmail,
    hasLocalMigratableData,
    isHouseholdMigratedFlag,
    updateUserName,
    updateSettings,
    updateFinancePrefs,
    updateCycle,
    updateIntimateConfig,
    regenerateInviteCode,
    logout,
    deleteAccountAndData,
    clearLocalBrowserCache,
    migrateLocalDataToCloud,
    syncNow,
    exportBackup,
    importBackup,
    resetAllData,
    pushToast,
  } = useNexo();

  const isEn = locale === 'en';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameA, setNameA] = useState(state.users.A.name);
  const [nameB, setNameB] = useState(state.users.B.name);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [migrateOpen, setMigrateOpen] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [apkStatus, setApkStatus] = useState<ApkUpdateStatus | null>(null);
  const [checkingApk, setCheckingApk] = useState(false);
  const nativeAndroid = isNativeApp();

  const handleCheckApk = async () => {
    setCheckingApk(true);
    try {
      const status = await checkForApkUpdate(true);
      setApkStatus(status);
      pushToast(
        status.hasUpdate
          ? isEn
            ? `New APK v${status.latestVersion} available!`
            : `¡Nueva versión APK v${status.latestVersion} disponible!`
          : isEn
          ? `Up to date (v${NEXO_APP_VERSION})`
          : `Tienes la última versión (v${NEXO_APP_VERSION})`,
        { emoji: status.hasUpdate ? '📲' : '✅', tone: status.hasUpdate ? 'accent' : 'success' }
      );
    } finally {
      setCheckingApk(false);
    }
  };

  const isAdmin = state.auth.adminUserId === state.activeUserId;

  const handleSaveNames = () => {
    if (nameA.trim()) updateUserName('A', nameA);
    if (nameB.trim()) updateUserName('B', nameB);
    pushToast(isEn ? 'Names saved' : 'Nombres guardados', { emoji: '✨', tone: 'success' });
  };

  const handleCopyInvite = async () => {
    const shareText = `Nexo (${state.auth.householdName}) · ${t.auth.inviteCodeLabel}: ${state.auth.inviteCode} — https://dmartinez1995.github.io/nexo/`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      pushToast(t.common.copied, { emoji: '📋', tone: 'success' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast(state.auth.inviteCode, { emoji: '🔑', tone: 'accent' });
    }
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(isEn ? 'Backup downloaded' : 'Copia descargada', { emoji: '💾', tone: 'success' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackup(String(reader.result ?? ''));
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Error', {
          tone: 'neutral',
          emoji: '⚠️',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const splitA = state.settings.defaultSplitPercentA;
  const splitB = 100 - splitA;

  return (
    <div className="space-y-4">
      {/* Idioma y moneda (compacto y plegado por defecto) */}
      <section className="rounded-[22px] bg-white dark:bg-night-surface border border-line dark:border-night-line px-3.5 py-2.5 space-y-3">
        <button
          id="region-settings-toggle"
          type="button"
          onClick={() => setRegionOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <span className="flex items-center gap-2 min-w-0 text-[12.5px] font-bold text-ink dark:text-[#F4EFEA]">
            <Globe2 className="w-4 h-4 text-terracotta shrink-0" />
            <span className="truncate">
              {LOCALE_OPTIONS.find((o) => o.id === locale)?.flag}{' '}
              {LOCALE_OPTIONS.find((o) => o.id === locale)?.label ?? locale}
            </span>
            <span className="text-ink-soft/50">·</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-soft/80 dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] text-[11px] font-extrabold shrink-0">
              {state.settings.currency.code} ({state.settings.currency.symbol})
            </span>
          </span>
          <span className="flex items-center gap-1 text-[11px] font-bold text-ink-soft dark:text-[#A89F95] shrink-0">
            <span>{isEn ? 'Change' : 'Cambiar'}</span>
            {regionOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {regionOpen && (
          <div className="pt-2 border-t border-line/60 dark:border-night-line space-y-3">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-ink-soft dark:text-[#A89F95]">
                {t.nosotros.languageTitle}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {LOCALE_OPTIONS.map((opt) => {
                  const active = locale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      id={`locale-btn-${opt.id}`}
                      type="button"
                      onClick={() => setLocale(opt.id)}
                      className={`h-8 px-3 rounded-full border inline-flex items-center gap-1.5 text-[11.5px] font-bold transition-colors nexo-tactile ${
                        active
                          ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                          : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#F4EFEA]'
                      }`}
                    >
                      <span>{opt.flag}</span>
                      <span>{opt.label}</span>
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <CurrencySettingsCard compact />
          </div>
        )}
      </section>

      {/* Visibilidad de pestaña Economía (modo minimalista) */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
            {isEn ? 'Show Economy tab' : 'Mostrar pestaña de Economía'}
          </h3>
          <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
            {isEn
              ? 'Hide it anytime for a minimalist shopping-only view.'
              : 'Desactívala si prefieres una vista más minimalista solo con Mercado.'}
          </p>
        </div>
        <button
          id="settings-toggle-finance-tab"
          type="button"
          role="switch"
          aria-checked={state.settings.finance.showFinanceTab !== false}
          onClick={() => {
            const next = state.settings.finance.showFinanceTab === false;
            updateFinancePrefs({ showFinanceTab: next });
            pushToast(
              next
                ? isEn
                  ? 'Economy tab visible'
                  : 'Pestaña Economía activada'
                : isEn
                ? 'Economy tab hidden'
                : 'Pestaña Economía oculta',
              { emoji: next ? '💶' : '✨', tone: 'neutral' }
            );
          }}
          className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
            state.settings.finance.showFinanceTab !== false
              ? 'bg-sage'
              : 'bg-line dark:bg-night-elevated'
          }`}
        >
          <span
            className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
              state.settings.finance.showFinanceTab !== false ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </section>

      {/* Asistente de identificación de comercios desconocidos (opt-in) */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
            {isEn ? 'Smart merchant lookup (opt-in AI)' : 'Identificación de comercios (IA opt-in)'}
          </h3>
          <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5 leading-snug">
            {isEn
              ? 'Only sends the clean merchant name when you tap "Identify". Never sends amounts, dates or IBANs.'
              : 'Solo consulta el nombre limpio del comercio cuando pulsas «Identificar». Nunca envía importes, fechas ni IBAN.'}
          </p>
          <p className="text-[10.5px] font-bold text-sage dark:text-sage-light mt-1">
            {state.settings.finance.aiLookupConsent === 'accepted'
              ? isEn
                ? 'Active (accepted)'
                : 'Activo (aceptado)'
              : state.settings.finance.aiLookupConsent === 'declined'
              ? isEn
                ? 'Disabled (local only)'
                : 'Desactivado (solo local)'
              : isEn
              ? 'Will ask before first use'
              : 'Pedirá permiso antes del primer uso'}
          </p>
        </div>
        <button
          id="settings-toggle-ai-lookup"
          type="button"
          role="switch"
          aria-checked={state.settings.finance.aiLookupConsent === 'accepted'}
          onClick={() => {
            const next = state.settings.finance.aiLookupConsent === 'accepted' ? 'declined' : 'accepted';
            updateFinancePrefs({ aiLookupConsent: next });
            pushToast(
              next === 'accepted'
                ? isEn
                  ? 'Merchant lookup enabled'
                  : 'Identificación de comercios activada'
                : isEn
                ? 'Local-only mode enabled'
                : 'Modo solo local activado',
              { emoji: next === 'accepted' ? '🤖' : '🛡️', tone: 'neutral' }
            );
          }}
          className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
            state.settings.finance.aiLookupConsent === 'accepted'
              ? 'bg-sage'
              : 'bg-line dark:bg-night-elevated'
          }`}
        >
          <span
            className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
              state.settings.finance.aiLookupConsent === 'accepted' ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </section>

      {/* Nube y sincronización (Supabase) */}
      <section
        id="cloud-sync-settings-card"
        className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                backendMode === 'supabase'
                  ? syncStatus === 'offline' || syncStatus === 'error'
                    ? 'bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D]'
                    : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]'
                  : 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#B6ACA2]'
              }`}
            >
              {syncStatus === 'offline' ? <CloudOff className="w-5 h-5" /> : <Cloud className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] truncate">
                {isEn ? 'Cloud & sync (Supabase)' : 'Nube y sincronización'}
              </h3>
              <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] truncate">
                {backendMode === 'supabase'
                  ? cloudUserEmail || (isEn ? 'Connected' : 'Conectado')
                  : isSupabaseEnabled
                  ? isEn
                    ? 'Local demo mode (sign in to sync)'
                    : 'Modo demo local (inicia sesión para sincronizar)'
                  : isEn
                  ? 'Local beta · Ready for Supabase'
                  : 'Beta local · Lista para Supabase'}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 ${
              backendMode === 'supabase'
                ? syncStatus === 'offline' || syncStatus === 'error'
                  ? 'bg-amber-soft text-[#9E6B18]'
                  : 'bg-sage-soft text-sage'
                : 'bg-cream-deep dark:bg-night-elevated text-ink-soft'
            }`}
          >
            {backendMode === 'supabase'
              ? syncStatus === 'offline'
                ? isEn
                  ? 'Offline'
                  : 'Sin red'
                : syncStatus === 'syncing'
                ? isEn
                  ? 'Syncing'
                  : 'Sincronizando'
                : isEn
                ? 'Live'
                : 'En vivo'
              : 'Local'}
          </span>
        </div>

        {backendMode === 'supabase' && (
          <div className="space-y-2 pt-0.5">
            {pendingSyncCount > 0 && (
              <p className="text-[11.5px] font-semibold text-[#9E6B18] bg-amber-soft/70 dark:bg-amber/15 px-3 py-2 rounded-xl">
                {isEn
                  ? `${pendingSyncCount} pending offline changes will sync automatically when back online.`
                  : `${pendingSyncCount} cambio(s) pendientes sin conexión; se subirán al volver la red.`}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                className="flex-1 h-10 px-3 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] text-[12px] font-bold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                {isEn ? 'Sync now' : 'Sincronizar ahora'}
              </button>

              {hasLocalMigratableData && (
                <button
                  id="open-migrate-modal-btn"
                  type="button"
                  onClick={() => setMigrateOpen(true)}
                  className="flex-1 h-10 px-3 rounded-xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta text-[12px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {isHouseholdMigratedFlag
                    ? isEn
                      ? 'Re-import local data'
                      : 'Reimportar datos'
                    : isEn
                    ? 'Import local data'
                    : 'Importar datos del móvil'}
                </button>
              )}
            </div>

            {isHouseholdMigratedFlag && (
              <p className="text-[11px] text-sage dark:text-[#9FD0C1] font-medium">
                ✓{' '}
                {isEn
                  ? 'Local data already imported (safe to re-run with no duplicates).'
                  : 'Los datos de este móvil ya se importaron (sin duplicados si repites).'}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Familia, bebés y mascotas (Benito!) */}
      <HouseholdSettingsCard />

      {/* Sesión, Admin y código de invitación */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sage" />
            {t.nosotros.accountSectionTitle}
          </h3>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] text-[10.5px] font-bold">
              <ShieldCheck className="w-3 h-3" /> {t.auth.adminBadge}
            </span>
          )}
        </div>

        <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3.5 space-y-2.5">
          <p className="text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
            {t.nosotros.inviteCodeCardTitle}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[19px] font-extrabold tracking-widest text-ink dark:text-[#F4EFEA]">
              {state.auth.inviteCode}
            </span>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="h-9 px-3 rounded-xl bg-sage text-white text-[12px] font-bold flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t.common.copied : t.nosotros.shareInviteBtn}
            </button>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => void regenerateInviteCode()}
              className="text-[11.5px] font-semibold text-terracotta flex items-center gap-1 hover:underline"
            >
              <RefreshCw className="w-3 h-3" /> {t.nosotros.regenerateCodeBtn}
            </button>
          ) : (
            <p className="text-[11px] text-ink-soft">{t.nosotros.inviteCodeHint}</p>
          )}
        </div>

        <button
          id="logout-btn"
          type="button"
          onClick={() => void logout()}
          className="w-full h-10 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-bold text-[13px] flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          {t.nosotros.logoutBtn}
        </button>
      </section>

      {/* Notificaciones y avisos (listo para app nativa) */}
      <NotificationsSettingsCard />

      {/* IA Inteligente (BYOK recomendado + modo limitado con topes diarios) */}
      <AiSettingsCard />

      {/* Versión y actualización rápida APK Beta */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13.5px] font-bold text-ink dark:text-[#F4EFEA]">
            Nexo <span className="tabular-nums text-terracotta">v{NEXO_APP_VERSION}</span>
            {nativeAndroid && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-cream-deep dark:bg-night-elevated text-[10px] font-bold text-ink-soft">
                APK Beta
              </span>
            )}
          </p>
          <p className="text-[11px] text-ink-soft dark:text-[#A89F95]">
            {apkStatus?.hasUpdate
              ? isEn
                ? `Update ready: v${apkStatus.latestVersion}`
                : `Actualización lista: v${apkStatus.latestVersion}`
              : nativeAndroid
              ? isEn
                ? 'Install updates over current APK without losing data.'
                : 'Actualiza encima del APK actual sin perder datos.'
              : isEn
              ? 'Also available as Android Beta APK.'
              : 'También disponible como APK beta de Android.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={checkingApk}
            onClick={() => void handleCheckApk()}
            className="h-9 px-3 rounded-xl bg-cream-deep dark:bg-night-elevated text-[11.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5 disabled:opacity-60 nexo-tactile"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingApk ? 'animate-spin' : ''}`} />
            {isEn ? 'Check APK' : 'Buscar actualización APK'}
          </button>
          {(apkStatus?.hasUpdate || !nativeAndroid) && (
            <a
              href={apkStatus?.downloadUrl ?? ANDROID_BETA_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl bg-terracotta text-white text-[11.5px] font-bold flex items-center gap-1 nexo-tactile"
            >
              <Download className="w-3.5 h-3.5" />
              {apkStatus?.hasUpdate ? (isEn ? 'Update' : 'Actualizar') : 'APK'}
            </a>
          )}
        </div>
      </section>

      {/* Apariencia */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-ink dark:text-[#F4EFEA]">
            {state.settings.darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </span>
          <div>
            <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
              {t.nosotros.darkModeTitle}
            </p>
            <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95]">
              {state.settings.darkMode ? t.nosotros.darkModeOn : t.nosotros.darkModeOff}
            </p>
          </div>
        </div>
        <button
          id="dark-mode-toggle"
          type="button"
          role="switch"
          aria-checked={state.settings.darkMode}
          onClick={() => updateSettings({ darkMode: !state.settings.darkMode })}
          className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center ${
            state.settings.darkMode ? 'bg-terracotta justify-end' : 'bg-line dark:bg-night-line justify-start'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
        </button>
      </section>

      {/* Nombres */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
          <Users className="w-4 h-4 text-sage" />
          {t.nosotros.namesTitle}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink-soft mb-1">
              A ({t.roleA})
            </label>
            <input
              type="text"
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink-soft mb-1">
              B ({t.roleB})
            </label>
            <input
              type="text"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveNames}
          className="w-full h-10 rounded-xl bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink font-bold text-[13px]"
        >
          {t.nosotros.saveNamesBtn}
        </button>
      </section>

      {/* Reparto porcentual */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Percent className="w-4 h-4 text-terracotta" />
            {t.nosotros.splitTitle}
          </h3>
          <span className="text-[12.5px] font-extrabold text-terracotta tabular-nums">
            {splitA}% / {splitB}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={splitA}
          onChange={(e) => updateSettings({ defaultSplitPercentA: Number(e.target.value) })}
          aria-label={t.nosotros.splitTitle}
          className="w-full accent-terracotta"
        />

        <div className="flex justify-between text-[11.5px] font-medium text-ink-soft dark:text-[#A89F95]">
          <span>
            {state.users.A.name}: <strong className="text-ink dark:text-[#F4EFEA]">{splitA}%</strong>
          </span>
          <span>
            {state.users.B.name}: <strong className="text-ink dark:text-[#F4EFEA]">{splitB}%</strong>
          </span>
        </div>
        <p className="text-[11px] text-ink-soft dark:text-[#9C9288]">{t.nosotros.splitNote}</p>
      </section>

      {/* Ciclo */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Droplets className="w-4 h-4 text-rose" />
            {t.nosotros.cycleSettingsTitle}
          </h3>
          <input
            type="checkbox"
            checked={state.settings.cycle.enabled}
            onChange={(e) => updateCycle({ enabled: e.target.checked })}
            aria-label={t.nosotros.cycleSettingsTitle}
            className="w-5 h-5 accent-rose"
          />
        </div>

        {state.settings.cycle.enabled && (
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                {t.nosotros.cycleOwnerLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['A', 'B'] as UserId[]).map((uid) => (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => updateCycle({ ownerId: uid })}
                    className={`h-9 rounded-xl text-[12.5px] font-bold border ${
                      state.settings.cycle.ownerId === uid
                        ? 'bg-rose-soft dark:bg-rose/20 border-rose text-rose'
                        : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft'
                    }`}
                  >
                    {state.users[uid].avatarEmoji} {state.users[uid].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                  {t.nosotros.lastPeriodLabel}
                </label>
                <input
                  type="date"
                  value={state.settings.cycle.lastPeriodStart}
                  onChange={(e) => updateCycle({ lastPeriodStart: e.target.value })}
                  className="w-full h-10 px-2.5 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                  {t.nosotros.cycleLengthLabel}
                </label>
                <input
                  type="number"
                  min={20}
                  max={45}
                  value={state.settings.cycle.cycleLength}
                  onChange={(e) =>
                    updateCycle({
                      cycleLength: Math.max(20, Math.min(45, Number(e.target.value) || 28)),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] font-bold text-ink dark:text-[#F4EFEA]"
                />
              </div>
            </div>

            {/* Espacio «Íntimo» (100% opt-in) */}
            {(() => {
              const intimate = state.settings.cycle.intimate ?? DEFAULT_INTIMATE_CONFIG;
              const isCycleOwner = state.activeUserId === state.settings.cycle.ownerId;
              return (
                <div
                  id="settings-intimate-panel"
                  className="rounded-2xl bg-cream/65 dark:bg-night-elevated/70 border border-rose/20 dark:border-rose/25 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-rose" />
                        {isEn ? 'Intimate space' : 'Espacio «Íntimo»'}
                      </p>
                      <p className="text-[11px] text-ink-soft dark:text-night-muted leading-snug mt-0.5">
                        {isEn
                          ? 'Optional tips & daily signal aligned with cycle phases and mood.'
                          : 'Consejos y señal diaria opcionales alineados con el ciclo y el bienestar.'}
                      </p>
                    </div>
                    <button
                      id="settings-toggle-intimate"
                      type="button"
                      role="switch"
                      aria-checked={intimate.enabled}
                      onClick={() => {
                        const next = !intimate.enabled;
                        updateIntimateConfig({ enabled: next });
                        pushToast(
                          next
                            ? isEn
                              ? 'Intimate space enabled'
                              : 'Espacio «Íntimo» activado'
                            : isEn
                            ? 'Intimate space hidden'
                            : 'Espacio «Íntimo» oculto',
                          { emoji: next ? '💗' : '🔒', tone: 'neutral' }
                        );
                      }}
                      className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                        intimate.enabled ? 'bg-rose' : 'bg-line dark:bg-night-surface'
                      }`}
                    >
                      <span
                        className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
                          intimate.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {intimate.enabled && (
                    <div className="space-y-2.5 pt-1 border-t border-line/60 dark:border-night-line">
                      <div>
                        <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                          {isEn ? 'Tone / style' : 'Tono de las sugerencias'}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['soft', 'sensual', 'bold'] as IntimateTone[]).map((toneId) => {
                            const meta = INTIMATE_TONE_META[toneId];
                            const selected = intimate.tone === toneId;
                            return (
                              <button
                                key={toneId}
                                type="button"
                                onClick={() => updateIntimateConfig({ tone: toneId })}
                                className={`h-9 rounded-xl text-[11.5px] font-bold border transition-all active:scale-95 ${
                                  selected
                                    ? 'bg-rose-soft dark:bg-rose/25 border-rose text-rose dark:text-rose-light'
                                    : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                                }`}
                              >
                                {meta.emoji} {meta.label[locale]}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10.5px] text-ink-soft dark:text-night-muted mt-1">
                          {INTIMATE_TONE_META[intimate.tone].hint[locale]}
                        </p>
                      </div>

                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <div>
                          <p className="text-[12px] font-semibold text-ink dark:text-night-ink">
                            {isEn ? 'Discreet mode on Home' : 'Modo discreto en Inicio'}
                          </p>
                          <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                            {isEn
                              ? 'Keep details collapsed until tapped.'
                              : 'Oculta los textos hasta que toques para abrir.'}
                          </p>
                        </div>
                        <input
                          id="settings-intimate-discreet"
                          type="checkbox"
                          checked={intimate.discreetMode}
                          onChange={(e) => updateIntimateConfig({ discreetMode: e.target.checked })}
                          className="w-4.5 h-4.5 accent-rose shrink-0"
                        />
                      </label>

                      {isCycleOwner && (
                        <label className="flex items-center justify-between gap-2 cursor-pointer">
                          <div>
                            <p className="text-[12px] font-semibold text-ink dark:text-night-ink">
                              {isEn ? 'Share today’s signal' : 'Compartir disposición del día'}
                            </p>
                            <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                              {isEn
                                ? 'Only you can change this setting.'
                                : 'Solo tú puedes activar o pausar esto.'}
                            </p>
                          </div>
                          <input
                            id="settings-intimate-share"
                            type="checkbox"
                            checked={intimate.shareSignal}
                            onChange={(e) => updateIntimateConfig({ shareSignal: e.target.checked })}
                            className="w-4.5 h-4.5 accent-rose shrink-0"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </section>

      {/* Copia de seguridad y RGPD */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA]">
            {isEn ? 'Backup & Privacy (GDPR)' : 'Datos y privacidad (RGPD)'}
          </h3>
          <button
            id="settings-privacy-btn"
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-[11px] font-bold text-terracotta hover:underline"
          >
            {isEn ? 'Privacy policy' : 'Política RGPD'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="h-11 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {isEn ? 'Export data' : 'Descargar datos'}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            {t.nosotros.importJson}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <PrivacyLockSettingsCard />

        <div className="space-y-1.5">
          <button
            id="clear-temp-cache-btn"
            type="button"
            onClick={clearLocalBrowserCache}
            className="w-full h-11 rounded-2xl bg-sage-soft/75 dark:bg-sage/15 text-sage dark:text-sage-light font-bold text-[12.5px] flex items-center justify-center gap-1.5 border border-sage/30 nexo-tactile"
          >
            <span>🧹</span>
            {isEn
              ? 'Clear temporary browser cache'
              : 'Borrar caché temporal del navegador'}
          </button>
          <p className="text-[10.5px] text-ink-soft dark:text-night-muted px-1 leading-snug text-center">
            {isEn
              ? 'Raw bank files are never stored. Temporary caches expire automatically and wipe when you sign out.'
              : 'Los extractos crudos nunca se guardan. La caché temporal caduca sola y se limpia al cerrar sesión.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#B6ACA2] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          {t.nosotros.resetDemo}
        </button>

        <button
          id="logout-btn-bottom"
          type="button"
          onClick={() => void logout()}
          className="w-full h-11 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light font-bold text-[13px] flex items-center justify-center gap-2 border border-terracotta/30"
        >
          <LogOut className="w-4 h-4" />
          {isEn ? 'Sign out of my account' : 'Cerrar sesión'}
        </button>

        <button
          id="delete-account-btn"
          type="button"
          onClick={() => setDeleteStep(1)}
          className="w-full h-11 rounded-2xl bg-rose-soft/80 dark:bg-rose/15 text-rose font-bold text-[12.5px] flex items-center justify-center gap-1.5 border border-rose/25"
        >
          <Trash2 className="w-4 h-4" />
          {isEn ? 'Delete my account and all data' : 'Eliminar mi cuenta y todos mis datos'}
        </button>

        <p className="text-[11px] text-ink-soft dark:text-night-muted text-center pt-1">
          {backendMode === 'supabase'
            ? isEn
              ? 'Synced in real time with your Supabase account (isolated per household).'
              : 'Sincronizado en tiempo real con tu cuenta de Supabase (aislado por hogar).'
            : t.nosotros.localStorageNote}
        </p>
      </section>

      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title={t.nosotros.resetConfirmTitle}
        subtitle={t.nosotros.resetConfirmSub}
      >
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(false)}
            className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13.5px]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              resetAllData();
              setResetConfirmOpen(false);
            }}
            className="flex-1 h-11 rounded-2xl bg-rose text-white font-bold text-[13.5px]"
          >
            {t.nosotros.yesReset}
          </button>
        </div>
      </Modal>

      {/* Modal: Confirmación de eliminación RGPD en 2 pasos */}
      <Modal
        open={deleteStep > 0}
        onClose={() => setDeleteStep(0)}
        title={
          deleteStep === 1
            ? isEn
              ? 'Delete account and data?'
              : '¿Eliminar cuenta y datos?'
            : isEn
            ? 'Final confirmation'
            : 'Confirmación final'
        }
        subtitle={
          deleteStep === 1
            ? isEn
              ? 'Under European GDPR rules you can erase all your personal and household data at any time.'
              : 'Según el RGPD europeo puedes borrar todos tus datos personales y del hogar cuando quieras.'
            : isEn
            ? 'This action cannot be undone. All local data, accounts, cycle logs, and plans will be permanently wiped.'
            : 'Esta acción no se puede deshacer. Se borrarán de forma permanente cuentas, gastos, ciclo, planes y favoritos.'
        }
      >
        <div className="space-y-3 pt-1">
          {deleteStep === 1 && (
            <button
              type="button"
              onClick={handleExport}
              className="w-full h-10 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              {isEn ? 'Download JSON copy first' : 'Descargar copia antes de borrar'}
            </button>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteStep(0)}
              className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13.5px]"
            >
              {t.common.cancel}
            </button>
            {deleteStep === 1 ? (
              <button
                id="delete-account-step1-next"
                type="button"
                onClick={() => setDeleteStep(2)}
                className="flex-1 h-11 rounded-2xl bg-rose text-white font-bold text-[13.5px]"
              >
                {isEn ? 'Continue' : 'Continuar'}
              </button>
            ) : (
              <button
                id="delete-account-confirm-btn"
                type="button"
                onClick={() => {
                  setDeleteStep(0);
                  void deleteAccountAndData();
                }}
                className="flex-1 h-11 rounded-2xl bg-rose text-white font-bold text-[13.5px]"
              >
                {isEn ? 'Erase permanently' : 'Borrar para siempre'}
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal: Migración de datos locales -> Supabase */}
      <Modal
        open={migrateOpen}
        onClose={() => setMigrateOpen(false)}
        title={isEn ? 'Import local data to cloud' : 'Importar datos de este móvil'}
        subtitle={
          isEn
            ? 'Safely copies your local market list, expenses, plans, pets, mood, and cycle logs into your Supabase household without duplicates.'
            : 'Copia tu mercado, gastos, planes, mascotas, estado de ánimo y ciclo a tu hogar en Supabase sin crear duplicados.'
        }
      >
        <div className="space-y-3 pt-1">
          <p className="text-[12px] text-ink-soft dark:text-[#B6ACA2] leading-relaxed">
            {isEn
              ? 'Each record uses a unique local key so running this again updates existing entries safely instead of duplicating them.'
              : 'Cada registro usa una clave única para evitar duplicados aunque lo ejecutes más de una vez.'}
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={migrating}
              onClick={() => setMigrateOpen(false)}
              className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13.5px]"
            >
              {t.common.cancel}
            </button>
            <button
              id="confirm-migrate-btn"
              type="button"
              disabled={migrating}
              onClick={async () => {
                setMigrating(true);
                try {
                  const res = await migrateLocalDataToCloud();
                  if (res.ok) setMigrateOpen(false);
                } finally {
                  setMigrating(false);
                }
              }}
              className="flex-1 h-11 rounded-2xl bg-terracotta text-white font-bold text-[13.5px] disabled:opacity-60"
            >
              {migrating
                ? isEn
                  ? 'Importing...'
                  : 'Importando...'
                : isEn
                ? 'Import now'
                : 'Importar ahora'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal: Política de privacidad y derechos RGPD */}
      <Modal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title={isEn ? 'Privacy & GDPR Rights' : 'Privacidad y RGPD (Europa)'}
      >
        <div className="space-y-3 text-[12.5px] text-ink/90 dark:text-[#DFD6CC] leading-relaxed">
          <p>
            <strong>1. {isEn ? 'Storage:' : 'Almacenamiento:'}</strong>{' '}
            {backendMode === 'supabase'
              ? isEn
                ? 'Your household data is stored securely in Supabase (PostgreSQL) with strict Row Level Security so only your couple can access it.'
                : 'Los datos de tu hogar se guardan en Supabase (PostgreSQL) con seguridad estricta por fila (RLS) para que solo tu pareja pueda verlos.'
              : isEn
              ? 'All your data stays locally in this device’s browser. Nothing is sent to third parties.'
              : 'Todos tus datos se guardan únicamente en este dispositivo. No se envían a terceros.'}
          </p>
          <p>
            <strong>2. {isEn ? 'Sensitive data (cycle):' : 'Datos sensibles (ciclo):'}</strong>{' '}
            {isEn
              ? 'You control what physical symptoms and private notes are shared with your partner.'
              : 'Tú decides con interruptores de privacidad qué síntomas y notas compartes con tu pareja.'}
          </p>
          <p>
            <strong>3. {isEn ? 'Your European GDPR rights:' : 'Tus derechos europeos (RGPD):'}</strong>{' '}
            {isEn
              ? 'You can export your data in JSON (portability) or permanently delete your account and all data anytime from Settings.'
              : 'Puedes descargar una copia de tus datos (portabilidad JSON) y eliminar tu cuenta y todo su contenido en cualquier momento desde Ajustes.'}
          </p>
          <p>
            <strong>4. {isEn ? 'One home per account:' : 'Un hogar por cuenta:'}</strong>{' '}
            {isEn
              ? 'Each account belongs to one couple household joined by a unique invite code.'
              : 'Cada cuenta pertenece a un solo hogar de pareja unido por un código de invitación único.'}
          </p>
        </div>
      </Modal>
    </div>
  );
}
