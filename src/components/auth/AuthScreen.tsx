import { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { LOCALE_OPTIONS } from '../../i18n/translations';

type AuthMode = 'login' | 'admin' | 'join';

export function AuthScreen() {
  const {
    t,
    locale,
    setLocale,
    state,
    loginWithCredentials,
    registerAdmin,
    joinWithInviteCode,
    enterDemo,
  } = useNexo();

  const [mode, setMode] = useState<AuthMode>('admin');
  const [name, setName] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const hasExistingAccounts = state.auth.accounts.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      let res;
      if (mode === 'login') {
        res = await loginWithCredentials(identifier, password);
      } else if (mode === 'admin') {
        res = await registerAdmin({ name, householdName, identifier, password });
      } else {
        res = await joinWithInviteCode({ name, inviteCode, identifier, password });
      }
      if (!res.ok) {
        setError(res.error ?? t.auth.errWrongCreds);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh w-full max-w-[460px] sm:max-w-[500px] mx-auto bg-cream dark:bg-night safe-px safe-pt safe-pb py-6 flex flex-col justify-between shadow-[0_0_50px_rgba(31,29,27,0.08)] dark:shadow-[0_0_60px_rgba(0,0,0,0.45)] overflow-x-hidden">
      {/* Selector de idioma arriba */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[10.5px] font-bold text-ink-soft dark:text-[#B6ACA2]">
          <Sparkles className="w-3 h-3 text-terracotta" />
          {t.auth.betaBadge}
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
      <div className="my-auto py-5 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-[22px] bg-white dark:bg-night-surface border border-line dark:border-night-line shadow-sm flex items-center justify-center">
            <span className="inline-flex -space-x-2.5">
              <span className="w-7 h-7 rounded-full bg-terracotta/90" />
              <span className="w-7 h-7 rounded-full bg-sage/90" />
            </span>
          </div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink dark:text-[#F4EFEA] leading-none">
            Nexo
          </h1>
          <p className="text-[13.5px] text-ink-soft dark:text-[#A89F95] max-w-[300px] mx-auto leading-snug">
            {t.auth.tagline}
          </p>
        </div>

        {/* Selector de modo */}
        <div className="flex p-1 rounded-2xl bg-cream-deep dark:bg-night-elevated border border-line/60 dark:border-night-line/60">
          {(
            [
              { id: 'login', label: t.auth.loginTab },
              { id: 'admin', label: t.auth.createAdminTab },
              { id: 'join', label: t.auth.joinCodeTab },
            ] as { id: AuthMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError('');
              }}
              className={`flex-1 py-2 px-2 rounded-xl text-[12px] font-bold transition-all ${
                mode === tab.id
                  ? 'bg-white dark:bg-night-surface text-ink dark:text-[#F4EFEA] shadow-xs'
                  : 'text-ink-soft dark:text-[#A89F95]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-[28px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-5 shadow-xs space-y-3.5"
        >
          {mode === 'admin' && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] text-[11.5px] font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.auth.adminBadge} · {t.inicio.inviteBannerSub}</span>
            </div>
          )}

          {mode === 'join' && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta text-[11.5px] font-semibold">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{t.auth.inviteCodeLabel}: <strong>{state.auth.inviteCode}</strong></span>
            </div>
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
                className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
            </div>
          )}

          {mode === 'admin' && (
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
                {t.auth.householdLabel}
              </label>
              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                placeholder={t.auth.householdPlaceholder}
                className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
            </div>
          )}

          {mode === 'join' && (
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
                className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-mono font-bold tracking-wider uppercase text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
            </div>
          )}

          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
              {t.auth.emailOrPhone}
            </label>
            <input
              id="auth-identifier-input"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t.auth.emailOrPhonePlaceholder}
              className="w-full h-11 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
              {t.auth.password}
            </label>
            <div className="relative">
              <input
                id="auth-password-input"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.passwordPlaceholder}
                className="w-full h-11 pl-3.5 pr-11 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30"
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

          {mode === 'login' && !hasExistingAccounts && (
            <p className="text-[11px] text-center text-ink-soft dark:text-[#9C9288]">
              {t.auth.createAdminTab} / {t.auth.demoBtn}
            </p>
          )}
        </form>

        {/* Acceso rápido demo */}
        <div className="space-y-1.5 text-center">
          <button
            id="auth-demo-btn"
            type="button"
            onClick={enterDemo}
            className="w-full h-11 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-ink dark:text-[#F4EFEA] font-bold text-[13.5px] active:scale-[0.99] transition-transform"
          >
            {t.auth.demoBtn} →
          </button>
          <p className="text-[11px] text-ink-soft dark:text-[#9C9288]">{t.auth.demoHint}</p>
        </div>
      </div>

      <p className="text-[10.5px] text-center text-ink-soft/80 dark:text-[#8E857B] leading-relaxed">
        {t.auth.localBetaNote}
      </p>
    </div>
  );
}
