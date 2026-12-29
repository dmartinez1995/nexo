import { useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { LOCALE_OPTIONS } from '../../i18n/translations';
import { Modal } from '../ui/Modal';
import { NexoLogo } from '../ui/NexoLogo';
import { SegmentedControl } from '../ui/SegmentedControl';

type AuthMode = 'login' | 'admin' | 'join';

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.82-.07-1.64-.22-2.43H12v4.6h6.45a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.56-5.15 3.56-8.78Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.95l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.25 14.23A7.2 7.2 0 0 1 4.87 12c0-.77.14-1.53.38-2.23v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.33l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.67l4 3.1C6.2 6.89 8.86 4.77 12 4.77Z" />
    </svg>
  );
}

export function AuthScreen() {
  const {
    t,
    locale,
    setLocale,
    state,
    isSupabaseEnabled,
    isGoogleAuthEnabled,
    needsHouseholdSetup,
    cloudUserEmail,
    loginWithCredentials,
    registerAdmin,
    joinWithInviteCode,
    loginWithGoogle,
    completeCloudHouseholdSetup,
    upsertImportantDate,
    requestPasswordReset,
    logout,
    enterDemo,
  } = useNexo();

  const isEn = locale === 'en';
  const [mode, setMode] = useState<AuthMode>('login');
  const [setupMode, setSetupMode] = useState<'admin' | 'join'>('admin');
  const [name, setName] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [hasPets, setHasPets] = useState(false);
  const [petName, setPetName] = useState('');
  const [hasKids, setHasKids] = useState(false);
  const [kidName, setKidName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [movingDate, setMovingDate] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Recuperación de contraseña + privacidad RGPD
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetErr, setResetErr] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const googleBlocked = isSupabaseEnabled && !isGoogleAuthEnabled;

  const persistOnboardingDates = (userRole: 'admin' | 'join') => {
    const cleanName = name.trim() || (userRole === 'admin' ? state.users.A.name : state.users.B.name);
    if (/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      const slot = userRole === 'admin' ? 'A' : 'B';
      upsertImportantDate({
        id: `onboarding-bday-${slot}`,
        title: isEn ? `${cleanName}'s birthday` : `Cumple de ${cleanName}`,
        date: birthDate,
        emoji: '🎂',
        type: 'cumple',
        recurringYearly: true,
        note: isEn ? 'Added during setup' : 'Añadido en la configuración inicial',
      });
    }
    if (userRole === 'admin') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(anniversaryDate)) {
        upsertImportantDate({
          id: 'onboarding-anniversary',
          title: isEn ? 'Our anniversary' : 'Nuestro aniversario',
          date: anniversaryDate,
          emoji: '💍',
          type: 'aniversario',
          recurringYearly: true,
        });
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
        upsertImportantDate({
          id: 'onboarding-start',
          title: isEn ? 'Day we started' : 'Fecha de inicio juntos',
          date: startDate,
          emoji: '💛',
          type: 'aniversario',
          recurringYearly: true,
        });
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(movingDate)) {
        upsertImportantDate({
          id: 'onboarding-moving',
          title: isEn ? 'Move-in anniversary' : 'Nuestra mudanza',
          date: movingDate,
          emoji: '🏡',
          type: 'otro',
          recurringYearly: true,
        });
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setBusy(true);
    try {
      let res;
      if (mode === 'login') {
        res = await loginWithCredentials(email, password);
      } else if (mode === 'admin') {
        res = await registerAdmin({
          name,
          householdName,
          identifier: email,
          password,
          hasPets,
          petName,
          hasKids,
          kidName,
        });
      } else {
        res = await joinWithInviteCode({ name, inviteCode, identifier: email, password });
      }
      if (!res.ok) {
        setError(res.error ?? t.auth.errWrongCreds);
      } else if (res.needsEmailConfirmation) {
        setInfoMsg(
          isEn
            ? 'Account created! Check your email to confirm your address, then sign in.'
            : '¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
        );
      } else if (mode === 'admin' || mode === 'join') {
        persistOnboardingDates(mode);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    if (googleBlocked) return;
    setError('');
    setInfoMsg('');
    setBusy(true);
    try {
      const res = await loginWithGoogle(mode, {
        name,
        householdName,
        inviteCode,
        hasPets,
        petName,
        hasKids,
        kidName,
      });
      if (!res.ok) setError(res.error ?? t.auth.errBadCode);
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await completeCloudHouseholdSetup({
        mode: setupMode,
        name,
        householdName,
        inviteCode,
        hasPets,
        petName,
        hasKids,
        kidName,
      });
      if (!res.ok) setError(res.error ?? t.auth.errBadCode);
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErr('');
    const res = await requestPasswordReset(resetEmail);
    if (!res.ok) {
      setResetErr(isEn ? 'Enter a valid email address.' : 'Escribe un correo electrónico válido.');
      return;
    }
    setResetSent(true);
  };

  if (needsHouseholdSetup) {
    return (
      <div className="min-h-dvh w-full max-w-[460px] sm:max-w-[500px] mx-auto bg-cream dark:bg-night safe-px safe-pt safe-pb py-8 flex flex-col justify-center gap-5 shadow-[0_0_50px_rgba(31,29,27,0.08)]">
        <div className="text-center space-y-2">
          <div className="w-[72px] h-[72px] mx-auto rounded-[22px] bg-[#FAF8F5] dark:bg-[#141210] border border-line dark:border-night-line shadow-sm flex items-center justify-center">
            <NexoLogo size={54} />
          </div>
          <h1 className="text-[22px] font-extrabold text-ink dark:text-night-ink">
            {isEn ? 'Set up your home' : 'Configura tu hogar'}
          </h1>
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted">
            {cloudUserEmail ? `${cloudUserEmail} · ` : ''}
            {isEn ? '1 home per account' : '1 hogar por cuenta'}
          </p>
        </div>

        <SegmentedControl<'admin' | 'join'>
          ariaLabel={isEn ? 'Home setup' : 'Configuración del hogar'}
          compact
          value={setupMode}
          onChange={(next) => {
            setSetupMode(next);
            setError('');
          }}
          options={[
            { id: 'admin', label: t.auth.createAdminTab },
            { id: 'join', label: t.auth.joinCodeTab },
          ]}
        />

        <form
          onSubmit={handleCompleteSetup}
          className="rounded-[28px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-5 space-y-3 shadow-xs"
        >
          {error && (
            <p className="text-[12.5px] font-medium text-rose bg-rose-soft dark:bg-rose/20 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}
          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
              {t.auth.nameLabel}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.auth.namePlaceholder}
              className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>
          {setupMode === 'admin' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                  {t.auth.householdLabel}
                </label>
                <input
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder={t.auth.householdPlaceholder}
                  className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                />
              </div>

              <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated/80 border border-line/70 dark:border-night-line p-3 space-y-2.5">
                <p className="text-[11.5px] font-bold text-ink dark:text-[#F4EFEA]">
                  {isEn ? 'Who lives at home?' : '¿Quién vive en casa?'}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-ink dark:text-[#E7E0D8]">
                      🐾 {isEn ? 'Pets?' : '¿Tienen mascotas?'}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setHasPets(false)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          !hasPets ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasPets(true)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          hasPets ? 'bg-sky text-white border-sky' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                        }`}
                      >
                        {isEn ? 'Yes' : 'Sí'}
                      </button>
                    </div>
                  </div>
                  {hasPets && (
                    <input
                      type="text"
                      value={petName}
                      onChange={(e) => setPetName(e.target.value)}
                      placeholder={isEn ? 'Pet name (optional)' : 'Nombre (ej: Benito)'}
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                    />
                  )}
                </div>

                <div className="space-y-2 pt-1 border-t border-line/60 dark:border-night-line">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-ink dark:text-[#E7E0D8]">
                      👶 {isEn ? 'Kids?' : '¿Tienen hijos?'}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setHasKids(false)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          !hasKids ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => setHasKids(true)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          hasKids ? 'bg-amber text-white border-amber' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                        }`}
                      >
                        {isEn ? 'Yes' : 'Sí'}
                      </button>
                    </div>
                  </div>
                  {hasKids && (
                    <input
                      type="text"
                      value={kidName}
                      onChange={(e) => setKidName(e.target.value)}
                      placeholder={isEn ? 'Child name (optional)' : 'Nombre (opcional)'}
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                    />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                {t.auth.inviteCodeLabel}
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder={t.auth.inviteCodePlaceholder}
                className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-mono font-bold tracking-wider uppercase text-ink dark:text-[#F4EFEA]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14.5px] disabled:opacity-60"
          >
            {setupMode === 'admin' ? t.auth.createAdminBtn : t.auth.joinBtn}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full h-9 text-[12px] font-semibold text-ink-soft hover:text-ink"
          >
            {t.nosotros.logoutBtn}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-[460px] sm:max-w-[500px] mx-auto bg-cream dark:bg-night safe-px safe-pt safe-pb py-6 flex flex-col justify-between shadow-[0_0_50px_rgba(31,29,27,0.08)] dark:shadow-[0_0_60px_rgba(0,0,0,0.45)] overflow-x-hidden">
      {/* Idioma arriba */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[10.5px] font-bold text-ink-soft dark:text-[#B6ACA2]">
          <Sparkles className={`w-3 h-3 ${isSupabaseEnabled ? 'text-sage' : 'text-terracotta'}`} />
          {isSupabaseEnabled
            ? isEn
              ? 'Supabase · Live sync'
              : 'Supabase · En vivo'
            : t.auth.betaBadge}
        </span>

        <div className="flex p-0.5 rounded-full bg-cream-deep dark:bg-night-elevated border border-line/70 dark:border-night-line">
          {LOCALE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLocale(opt.id)}
              aria-label={opt.label}
              className={`px-2 py-1 rounded-full text-[11px] font-bold transition-colors flex items-center gap-1 ${
                locale === opt.id
                  ? 'bg-white dark:bg-night-surface text-ink dark:text-[#F4EFEA] shadow-xs'
                  : 'text-ink-soft dark:text-[#A89F95]'
              }`}
            >
              <span>{opt.flag}</span>
              <span>{opt.short}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Marca y formulario */}
      <div className="my-auto py-5 space-y-4">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 mx-auto rounded-[28px] bg-[#FAF8F5] dark:bg-[#141210] border border-line/80 dark:border-white/12 shadow-sm flex items-center justify-center animate-nexo-float">
            <NexoLogo size={60} />
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink dark:text-night-ink leading-none">
            Nexo
          </h1>
          <p className="text-[13.5px] text-ink-soft dark:text-night-muted max-w-[300px] mx-auto leading-snug">
            {t.auth.tagline}
          </p>
        </div>

        {/* Selector de modo unificado */}
        <SegmentedControl<AuthMode>
          ariaLabel={isEn ? 'Authentication mode' : 'Modo de acceso'}
          compact
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError('');
          }}
          options={[
            { id: 'login', label: t.auth.loginTab },
            { id: 'admin', label: t.auth.createAdminTab },
            { id: 'join', label: t.auth.joinCodeTab },
          ]}
        />

        <div className="rounded-[32px] nexo-glass-card border p-5 space-y-3.5">
          {/* Botón Continuar con Google (deshabilitado con aviso claro si no está activo en Supabase) */}
          <div className="space-y-1">
            <button
              id="auth-google-btn"
              type="button"
              disabled={googleBlocked}
              onClick={() => void handleGoogle()}
              className={`w-full h-11 rounded-2xl border font-bold text-[13.5px] flex items-center justify-center gap-2.5 transition-all ${
                googleBlocked
                  ? 'bg-cream/60 dark:bg-night-elevated/50 border-line/70 dark:border-night-line text-ink-soft/75 cursor-not-allowed'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line hover:border-ink/25 text-ink dark:text-[#F4EFEA] shadow-xs active:scale-[0.99]'
              }`}
            >
              <GoogleGlyph />
              <span>{isEn ? 'Continue with Google' : 'Continuar con Google'}</span>
              {googleBlocked && (
                <span className="px-2 py-0.5 rounded-full bg-cream-deep dark:bg-night-surface text-[10px] font-bold text-ink-soft">
                  {isEn ? 'Soon' : 'Próximamente'}
                </span>
              )}
            </button>
            {googleBlocked && (
              <p className="text-[10.5px] text-ink-soft/80 dark:text-[#9C9288] text-center">
                {isEn
                  ? 'Not enabled in Supabase yet — use email & password below.'
                  : 'Google aún no está activado en Supabase. Usa tu correo y contraseña.'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line dark:bg-night-line" />
            <span className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider">
              {isEn ? 'or with email' : 'o con correo'}
            </span>
            <span className="h-px flex-1 bg-line dark:bg-night-line" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'admin' && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] text-[11.5px] font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {t.auth.adminBadge} · {isEn ? '1 home per account' : '1 hogar por cuenta'}
                </span>
              </div>
            )}

            {mode === 'join' && !isSupabaseEnabled && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta text-[11.5px] font-semibold">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>
                  {t.auth.inviteCodeLabel}: <strong>{state.auth.inviteCode}</strong>
                </span>
              </div>
            )}

            {infoMsg && (
              <p className="text-[12.5px] font-medium text-sage bg-sage-soft dark:bg-sage/20 px-3 py-2 rounded-xl">
                {infoMsg}
              </p>
            )}

            {error && (
              <p className="text-[12.5px] font-medium text-rose bg-rose-soft dark:bg-rose/20 px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            {mode !== 'login' && (
              <div>
                <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                  {t.auth.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.auth.namePlaceholder}
                  className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
            )}

            {mode === 'admin' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                    {t.auth.householdLabel}
                  </label>
                  <input
                    type="text"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder={t.auth.householdPlaceholder}
                    className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                  />
                </div>

                {/* Preguntas claras de hogar: Mascotas e Hijos */}
                <div
                  id="auth-household-questions"
                  className="rounded-2xl bg-cream/80 dark:bg-night-elevated/80 border border-line/70 dark:border-night-line p-3 space-y-2.5"
                >
                  <p className="text-[11.5px] font-bold text-ink dark:text-[#F4EFEA]">
                    {isEn ? 'Who lives at home?' : '¿Quién vive en casa?'}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink dark:text-[#E7E0D8]">
                        🐾 {isEn ? 'Do you have pets?' : '¿Tienen mascotas?'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setHasPets(false)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            !hasPets ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                          }`}
                        >
                          No
                        </button>
                        <button
                          id="auth-pets-yes-btn"
                          type="button"
                          onClick={() => setHasPets(true)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            hasPets ? 'bg-sky text-white border-sky' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                          }`}
                        >
                          {isEn ? 'Yes' : 'Sí'}
                        </button>
                      </div>
                    </div>
                    {hasPets && (
                      <input
                        id="auth-pet-name-input"
                        type="text"
                        value={petName}
                        onChange={(e) => setPetName(e.target.value)}
                        placeholder={isEn ? 'Pet name (optional)' : 'Nombre (ej: Benito)'}
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                      />
                    )}
                  </div>

                  <div className="space-y-2 pt-1.5 border-t border-line/60 dark:border-night-line">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink dark:text-[#E7E0D8]">
                        👶 {isEn ? 'Do you have kids?' : '¿Tienen hijos?'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setHasKids(false)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            !hasKids ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                          }`}
                        >
                          No
                        </button>
                        <button
                          id="auth-kids-yes-btn"
                          type="button"
                          onClick={() => setHasKids(true)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            hasKids ? 'bg-amber text-white border-amber' : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                          }`}
                        >
                          {isEn ? 'Yes' : 'Sí'}
                        </button>
                      </div>
                    </div>
                    {hasKids && (
                      <input
                        id="auth-kid-name-input"
                        type="text"
                        value={kidName}
                        onChange={(e) => setKidName(e.target.value)}
                        placeholder={isEn ? 'Child name (optional)' : 'Nombre (opcional)'}
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                      />
                    )}
                  </div>
                </div>

                {/* Fechas clave opcionales (se añaden sin duplicados a Planes → Fechas clave) */}
                <div className="pt-2 border-t border-line/70 dark:border-night-line space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft dark:text-[#A89F95]">
                    {isEn ? 'Key dates (optional)' : 'Fechas clave (opcional)'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {isEn ? '🎂 Your birthday' : '🎂 Tu cumpleaños'}
                      </span>
                      <input
                        id="auth-birthdate-input"
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] text-ink dark:text-[#F4EFEA]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {isEn ? '💍 Anniversary' : '💍 Aniversario'}
                      </span>
                      <input
                        id="auth-anniversary-input"
                        type="date"
                        value={anniversaryDate}
                        onChange={(e) => setAnniversaryDate(e.target.value)}
                        className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] text-ink dark:text-[#F4EFEA]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {isEn ? '💛 Start date' : '💛 Inicio juntos'}
                      </span>
                      <input
                        id="auth-start-input"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] text-ink dark:text-[#F4EFEA]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {isEn ? '🏡 Move-in date' : '🏡 Mudanza'}
                      </span>
                      <input
                        id="auth-moving-input"
                        type="date"
                        value={movingDate}
                        onChange={(e) => setMovingDate(e.target.value)}
                        className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] text-ink dark:text-[#F4EFEA]"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {mode === 'join' && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                    {t.auth.inviteCodeLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder={t.auth.inviteCodePlaceholder}
                    className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-mono font-bold tracking-wider uppercase text-ink dark:text-[#F4EFEA]"
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                    {isEn ? '🎂 Your birthday (optional)' : '🎂 Tu cumpleaños (opcional)'}
                  </span>
                  <input
                    id="auth-join-birthdate-input"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                  />
                </label>
              </div>
            )}

            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                {isEn ? 'Email address' : 'Correo electrónico'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-identifier-input"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full h-11 pl-10 pr-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                  {t.auth.password}
                </label>
                {mode === 'login' && (
                  <button
                    id="auth-forgot-btn"
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetSent(false);
                      setResetErr('');
                      setResetOpen(true);
                    }}
                    className="text-[11px] font-bold text-terracotta hover:underline"
                  >
                    {isEn ? 'Forgot password?' : '¿Olvidaste tu contraseña?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password-input"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full h-11 pl-3.5 pr-11 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Mostrar contraseña"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-soft hover:text-ink dark:hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14.5px] shadow-sm active:scale-[0.99] transition-transform flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {mode === 'admin' && <ShieldCheck className="w-4 h-4" />}
              {mode === 'join' && <UserPlus className="w-4 h-4" />}
              <span>
                {mode === 'login'
                  ? t.auth.loginBtn
                  : mode === 'admin'
                  ? t.auth.createAdminBtn
                  : t.auth.joinBtn}
              </span>
            </button>
          </form>
        </div>

        {/* Acceso rápido demo */}
        <button
          id="auth-demo-btn"
          type="button"
          onClick={enterDemo}
          className="w-full h-11 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-ink dark:text-[#F4EFEA] font-bold text-[13.5px] active:scale-[0.99] transition-transform"
        >
          {t.auth.demoBtn} →
        </button>
      </div>

      {/* Pie RGPD */}
      <div className="text-center space-y-1">
        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="text-[11px] font-bold text-ink-soft hover:text-terracotta underline underline-offset-2"
        >
          {isEn ? 'Privacy Policy & GDPR Data Rights' : 'Privacidad y derechos RGPD'}
        </button>
        <p className="text-[10.5px] text-ink-soft/80 dark:text-[#8E857B] leading-relaxed">
          {t.auth.localBetaNote}
        </p>
      </div>

      {/* Modal: Recuperar contraseña */}
      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={isEn ? 'Reset password' : 'Recuperar contraseña'}
        subtitle={
          isEn
            ? 'Standard email recovery flow (ready for Supabase Auth)'
            : 'Envío de enlace al correo (listo para Supabase Auth)'
        }
      >
        {resetSent ? (
          <div className="space-y-4 text-center py-2">
            <p className="text-[36px] leading-none">📬</p>
            <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
              {isEn
                ? `If an account exists for ${resetEmail}, we will send a recovery link.`
                : `Si existe una cuenta con ${resetEmail}, recibirás un enlace para crear una nueva contraseña.`}
            </p>
            <p className="text-[11.5px] text-ink-soft">
              {isEn
                ? 'In this local beta no real email is sent yet.'
                : 'En esta beta local no se envía correo real todavía.'}
            </p>
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[13.5px]"
            >
              {t.common.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-3.5">
            {resetErr && (
              <p className="text-[12.5px] text-rose bg-rose-soft dark:bg-rose/20 px-3 py-2 rounded-xl">
                {resetErr}
              </p>
            )}
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
            >
              {isEn ? 'Send recovery link' : 'Enviar enlace'}
            </button>
          </form>
        )}
      </Modal>

      {/* Modal: Política de privacidad y RGPD */}
      <Modal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title={isEn ? 'Privacy & GDPR Rights' : 'Privacidad y RGPD (Europa)'}
      >
        <div className="space-y-3 text-[12.5px] text-ink/90 dark:text-[#DFD6CC] leading-relaxed">
          <p>
            <strong>1. {isEn ? 'Current beta storage:' : 'Almacenamiento actual (beta):'}</strong>{' '}
            {isEn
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
