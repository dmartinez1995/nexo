import { useRef, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  Droplets,
  Globe2,
  KeyRound,
  LogOut,
  Moon,
  Percent,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
  Users,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { LOCALE_OPTIONS } from '../../i18n/translations';
import type { UserId } from '../../types/nexo';
import { Modal } from '../ui/Modal';
import { HouseholdSettingsCard } from './HouseholdSettingsCard';

export function SettingsView() {
  const {
    t,
    locale,
    setLocale,
    state,
    updateUserName,
    updateSettings,
    updateCycle,
    regenerateInviteCode,
    updateAuthPreferences,
    logout,
    exportBackup,
    importBackup,
    resetAllData,
    pushToast,
  } = useNexo();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameA, setNameA] = useState(state.users.A.name);
  const [nameB, setNameB] = useState(state.users.B.name);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isAdmin = state.auth.adminUserId === state.activeUserId;

  const handleSaveNames = () => {
    if (nameA.trim()) updateUserName('A', nameA);
    if (nameB.trim()) updateUserName('B', nameB);
    pushToast(t.common.save, { tone: 'success' });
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

  const handleToggleBrowserNotif = async () => {
    if (state.auth.browserNotificationsEnabled) {
      updateAuthPreferences({ browserNotificationsEnabled: false });
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.requestPermission) {
      const perm = await Notification.requestPermission().catch(() => 'denied');
      if (perm === 'granted') {
        updateAuthPreferences({ browserNotificationsEnabled: true });
        pushToast(t.nosotros.remindersTitle, { emoji: '🔔', tone: 'success' });
      } else {
        updateAuthPreferences({ browserNotificationsEnabled: false });
        pushToast(t.inicio.remindersLabel, { emoji: 'ℹ️', tone: 'neutral' });
      }
    } else {
      updateAuthPreferences({ browserNotificationsEnabled: false });
      pushToast(t.inicio.remindersLabel, { emoji: 'ℹ️', tone: 'neutral' });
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
    pushToast('JSON', { emoji: '💾', tone: 'success' });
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
      {/* Idioma y región */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-terracotta" />
            {t.nosotros.languageTitle}
          </h3>
          <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
            {t.nosotros.languageSub}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {LOCALE_OPTIONS.map((opt) => {
            const active = locale === opt.id;
            return (
              <button
                key={opt.id}
                id={`locale-btn-${opt.id}`}
                type="button"
                onClick={() => setLocale(opt.id)}
                className={`h-11 px-3.5 rounded-2xl border flex items-center justify-between text-[13px] font-bold transition-colors ${
                  active
                    ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                    : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#F4EFEA]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-[16px]">{opt.flag}</span>
                  <span>{opt.label}</span>
                </span>
                {active && <Check className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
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
              onClick={regenerateInviteCode}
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
          onClick={logout}
          className="w-full h-10 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-bold text-[13px] flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          {t.nosotros.logoutBtn}
        </button>
      </section>

      {/* Recordatorios de preguntas periódicas */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
                {t.nosotros.remindersTitle}
              </p>
              <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95]">
                {t.nosotros.remindersSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.auth.browserNotificationsEnabled}
            onClick={handleToggleBrowserNotif}
            className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
              state.auth.browserNotificationsEnabled
                ? 'bg-amber justify-end'
                : 'bg-line dark:bg-night-line justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
          </button>
        </div>
        <p className="text-[11px] text-ink-soft dark:text-[#9C9288]">
          {t.nosotros.enableBrowserNotif}: c/{state.auth.questionFrequencyDays} {t.inicio.daysWord}
        </p>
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
          </div>
        )}
      </section>

      {/* Copia de seguridad */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-2.5">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] mb-1">
          {t.nosotros.backupTitle}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="h-11 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {t.nosotros.exportJson}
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

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full h-11 rounded-2xl bg-rose-soft/70 dark:bg-rose/15 text-rose font-bold text-[12.5px] flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          {t.nosotros.resetDemo}
        </button>

        <p className="text-[11px] text-ink-soft dark:text-[#9C9288] text-center pt-1">
          {t.nosotros.localStorageNote}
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
    </div>
  );
}
