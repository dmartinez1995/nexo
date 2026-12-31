import { useEffect, useState } from 'react';
import { Fingerprint, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  clearPrivacyLockConfig,
  createPinCredentials,
  isBiometricSupported,
  lockSessionNow,
  markSessionUnlocked,
  registerDeviceBiometric,
  savePrivacyLockConfig,
  verifyPin,
  type PrivacyLockConfig,
  type PrivacyLockMode,
  type PrivacyLockTimeout,
} from '../../utils/privacyLock';
import { Modal } from '../ui/Modal';
import { usePrivacyLock } from '../../hooks/usePrivacyLock';
import { isNativeApp } from '../../services/notifications';

export function PrivacyLockSettingsCard() {
  const { locale, activeUser, pushToast } = useNexo();
  const isEn = locale === 'en';
  const native = isNativeApp();
  const { config, isEnabled, refreshConfig } = usePrivacyLock();

  const [bioSupported, setBioSupported] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'setup' | 'disable'>('setup');
  const [pinStep1, setPinStep1] = useState('');
  const [pinStep2, setPinStep2] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    void isBiometricSupported().then((ok) => {
      if (mounted) setBioSupported(ok);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const openSetup = () => {
    setPinModalMode('setup');
    setPinStep1('');
    setPinStep2('');
    setPinError(null);
    setPinModalOpen(true);
  };

  const openDisable = () => {
    setPinModalMode('disable');
    setPinStep1('');
    setPinStep2('');
    setPinError(null);
    setPinModalOpen(true);
  };

  const handleSubmitPinModal = async () => {
    setPinError(null);
    if (pinModalMode === 'disable') {
      if (!config) return;
      setBusy(true);
      try {
        const ok = await verifyPin(pinStep1, config);
        if (!ok) {
          setPinError(isEn ? 'Incorrect current PIN' : 'PIN actual incorrecto');
          return;
        }
        clearPrivacyLockConfig();
        refreshConfig();
        setPinModalOpen(false);
        pushToast(isEn ? 'App lock disabled' : 'Bloqueo desactivado', { emoji: '🔓' });
      } finally {
        setBusy(false);
      }
      return;
    }

    const clean1 = pinStep1.replace(/\D/g, '');
    const clean2 = pinStep2.replace(/\D/g, '');
    if (clean1.length < 4 || clean1.length > 6) {
      setPinError(
        isEn ? 'PIN must be 4 to 6 digits' : 'El PIN debe tener entre 4 y 6 dígitos'
      );
      return;
    }
    if (clean1 !== clean2) {
      setPinError(isEn ? 'PINs do not match' : 'Los PIN no coinciden');
      return;
    }

    setBusy(true);
    try {
      const creds = await createPinCredentials(clean1);
      const next: PrivacyLockConfig = {
        enabled: true,
        mode: config?.mode ?? 'private_zones',
        timeoutMinutes: config?.timeoutMinutes ?? 5,
        pinHash: creds.pinHash,
        pinSalt: creds.pinSalt,
        pinLength: creds.pinLength,
        webauthnCredentialId: config?.webauthnCredentialId,
        updatedAt: new Date().toISOString(),
      };
      savePrivacyLockConfig(next);
      markSessionUnlocked();
      refreshConfig();
      setPinModalOpen(false);
      pushToast(isEn ? 'PIN lock enabled' : 'Bloqueo por PIN activado', {
        emoji: '🔒',
        tone: 'success',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBiometric = async () => {
    if (!config) return;
    if (config.webauthnCredentialId) {
      savePrivacyLockConfig({
        ...config,
        webauthnCredentialId: undefined,
        updatedAt: new Date().toISOString(),
      });
      refreshConfig();
      pushToast(isEn ? 'Biometric unlock removed' : 'Face ID / Huella desactivado', {
        tone: 'neutral',
      });
      return;
    }

    setBusy(true);
    try {
      const credId = await registerDeviceBiometric(`Nexo · ${activeUser.name}`);
      if (!credId) {
        pushToast(
          isEn
            ? 'Could not register biometric on this device (PIN remains active).'
            : 'No se pudo activar biometría en este dispositivo (el PIN sigue activo).',
          { emoji: '⚠️' }
        );
        return;
      }
      savePrivacyLockConfig({
        ...config,
        webauthnCredentialId: credId,
        updatedAt: new Date().toISOString(),
      });
      refreshConfig();
      pushToast(isEn ? 'Face ID / Fingerprint enabled!' : '¡Face ID / Huella activado!', {
        emoji: '🛡️',
        tone: 'success',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleModeChange = (mode: PrivacyLockMode) => {
    if (!config) return;
    savePrivacyLockConfig({ ...config, mode, updatedAt: new Date().toISOString() });
    refreshConfig();
  };

  const handleTimeoutChange = (timeoutMinutes: PrivacyLockTimeout) => {
    if (!config) return;
    savePrivacyLockConfig({ ...config, timeoutMinutes, updatedAt: new Date().toISOString() });
    refreshConfig();
  };

  return (
    <section
      id="privacy-lock-settings"
      className="rounded-[28px] nexo-glass-card border border-line/80 dark:border-night-line p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="w-9 h-9 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light flex items-center justify-center shrink-0">
            <Lock className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
              {isEn ? 'Face ID / Fingerprint & PIN Lock' : 'Bloqueo con Face ID / Huella y PIN'}
            </h3>
            <p className="text-[11.5px] text-ink-soft dark:text-night-muted leading-snug">
              {isEn
                ? 'Local device protection for private wallet, loans, and intimate space — never leaves your phone.'
                : 'Protección local en tu dispositivo para Mi bolsillo, Préstamos e Íntimo — nunca sale de tu móvil.'}
            </p>
          </div>
        </div>
        {isEnabled && (
          <span className="px-2 py-0.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[10.5px] font-extrabold shrink-0">
            <ShieldCheck className="w-3 h-3 inline mr-0.5" />
            {isEn ? 'On' : 'Activo'}
          </span>
        )}
      </div>

      {!isEnabled ? (
        <button
          id="enable-privacy-lock-btn"
          type="button"
          onClick={openSetup}
          className="w-full h-11 rounded-2xl bg-ink dark:bg-night-ink text-cream dark:text-night text-[13px] font-bold flex items-center justify-center gap-2 nexo-tactile"
        >
          <Lock className="w-4 h-4" />
          {isEn ? 'Set up PIN & Face ID / Fingerprint' : 'Configurar PIN y Face ID / Huella'}
        </button>
      ) : (
        <div className="space-y-3 pt-1">
          {/* Biometric toggle */}
          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated/70 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Fingerprint className="w-4.5 h-4.5 text-sage shrink-0" />
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-ink dark:text-night-ink">
                  {isEn ? 'Face ID / Fingerprint' : 'Desbloqueo biométrico (Face ID / Huella)'}
                </p>
                <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                  {!bioSupported
                    ? native
                      ? isEn
                        ? 'No fingerprint/face enrolled in Android settings — PIN active'
                        : 'Sin huella/rostro configurado en Android — tu PIN sigue activo'
                      : isEn
                      ? 'Not detected on this browser — PIN remains active'
                      : 'No detectado en este navegador — tu PIN sigue activo'
                    : config?.webauthnCredentialId
                    ? native
                      ? isEn
                        ? 'Native Android biometric enabled'
                        : 'Huella / rostro nativo de Android activado'
                      : isEn
                      ? 'Enabled on this device'
                      : 'Activado en este dispositivo'
                    : native
                    ? isEn
                      ? 'Native Android fingerprint/face available — tap to link'
                      : 'Huella / rostro nativo disponible — toca para activar'
                    : isEn
                    ? 'Available — tap to link'
                    : 'Disponible — toca para vincular'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!bioSupported || busy}
              onClick={() => void handleToggleBiometric()}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border disabled:opacity-40 shrink-0 nexo-tactile ${
                config?.webauthnCredentialId
                  ? 'bg-sage text-white border-sage'
                  : 'nexo-glass-chip text-ink dark:text-night-ink'
              }`}
            >
              {config?.webauthnCredentialId
                ? isEn ? 'Active' : 'Activo'
                : isEn ? 'Enable' : 'Activar'}
            </button>
          </div>

          {/* Mode selector */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
              {isEn ? 'What to protect' : 'Qué proteger'}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  {
                    id: 'private_zones' as const,
                    label: isEn ? 'Private zones only' : 'Solo zonas privadas',
                    sub: isEn ? 'Wallet, Loans, Intimate' : 'Bolsillo, Préstamos, Íntimo',
                  },
                  {
                    id: 'full_app' as const,
                    label: isEn ? 'Entire app' : 'Toda la app',
                    sub: isEn ? 'On open & timeout' : 'Al abrir y por inactividad',
                  },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleModeChange(opt.id)}
                  className={`rounded-2xl p-2.5 border text-left transition-all nexo-tactile ${
                    config?.mode === opt.id
                      ? 'bg-terracotta-soft/80 dark:bg-terracotta/20 border-terracotta text-terracotta dark:text-terracotta-light'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                  }`}
                >
                  <p className="text-[11.5px] font-extrabold">{opt.label}</p>
                  <p className="text-[10px] opacity-80">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Auto-lock timeout */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
              {isEn ? 'Auto-lock timer' : 'Bloquear automáticamente'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {([0, 1, 5, 15] as PrivacyLockTimeout[]).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleTimeoutChange(mins)}
                  className={`h-8 px-3 rounded-full text-[11px] font-bold border nexo-tactile ${
                    config?.timeoutMinutes === mins
                      ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                      : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                  }`}
                >
                  {mins === 0 ? (isEn ? 'Immediate' : 'Inmediato') : `${mins} min`}
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                lockSessionNow();
                refreshConfig();
                pushToast(isEn ? 'Locked now' : 'Bloqueado ahora', { emoji: '🔒' });
              }}
              className="h-9 rounded-full bg-cream-deep dark:bg-night-elevated text-[11.5px] font-bold text-ink dark:text-night-ink nexo-tactile"
            >
              {isEn ? 'Lock now' : 'Bloquear'}
            </button>
            <button
              type="button"
              onClick={openSetup}
              className="h-9 rounded-full nexo-glass-chip text-[11.5px] font-bold text-ink dark:text-night-ink nexo-tactile"
            >
              {isEn ? 'Change PIN' : 'Cambiar PIN'}
            </button>
            <button
              type="button"
              onClick={openDisable}
              className="h-9 rounded-full bg-rose-soft/80 dark:bg-rose/15 text-rose text-[11.5px] font-bold flex items-center justify-center gap-1 nexo-tactile"
            >
              <Unlock className="w-3 h-3" />
              {isEn ? 'Disable' : 'Quitar'}
            </button>
          </div>
        </div>
      )}

      <Modal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title={
          pinModalMode === 'disable'
            ? isEn ? 'Confirm current PIN' : 'Confirma tu PIN actual'
            : isEn ? 'Set 4–6 digit PIN' : 'Configura un PIN (4–6 dígitos)'
        }
      >
        <div className="space-y-3">
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
              {pinModalMode === 'disable'
                ? isEn ? 'Current PIN' : 'PIN actual'
                : isEn ? 'New PIN (4–6 digits)' : 'Nuevo PIN (4–6 dígitos)'}
            </span>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinStep1}
              onChange={(e) => setPinStep1(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••"
              className="w-full h-11 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-center text-[20px] font-extrabold tracking-[0.4em]"
            />
          </label>
          {pinModalMode === 'setup' && (
            <label className="space-y-1 block">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Repeat PIN' : 'Repetir PIN'}
              </span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinStep2}
                onChange={(e) => setPinStep2(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-center text-[20px] font-extrabold tracking-[0.4em]"
              />
            </label>
          )}
          {pinError && (
            <p className="text-[11.5px] font-bold text-rose-600 dark:text-rose-400">{pinError}</p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              className="h-10 px-4 rounded-full nexo-glass-chip text-[12.5px] font-bold"
            >
              {isEn ? 'Cancel' : 'Cancelar'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSubmitPinModal()}
              className="h-10 px-5 rounded-full bg-terracotta text-white text-[12.5px] font-bold nexo-tactile"
            >
              {pinModalMode === 'disable'
                ? isEn ? 'Disable lock' : 'Desactivar'
                : isEn ? 'Save PIN' : 'Guardar PIN'}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
