import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  verifyDeviceBiometric,
  verifyPin,
  type PrivacyLockConfig,
} from '../../utils/privacyLock';

interface PrivacyLockGateProps {
  mode: 'overlay' | 'inline';
  locked: boolean;
  config: PrivacyLockConfig | null;
  title?: string;
  onUnlocked: () => void;
}

export function PrivacyLockGate({
  mode,
  locked,
  config,
  title,
  onUnlocked,
}: PrivacyLockGateProps) {
  const { locale } = useNexo();
  const isEn = locale === 'en';
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const autoTriedRef = useRef(false);

  const handleBiometric = useCallback(async () => {
    if (!config?.webauthnCredentialId || checking) return;
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyDeviceBiometric(config.webauthnCredentialId);
      if (ok) {
        setPin('');
        onUnlocked();
      } else {
        setError(
          isEn
            ? 'Biometric canceled or failed — enter your PIN.'
            : 'Biometría cancelada o no reconocida — introduce tu PIN.'
        );
      }
    } finally {
      setChecking(false);
    }
  }, [checking, config, isEn, onUnlocked]);

  useEffect(() => {
    if (locked && config?.webauthnCredentialId && !autoTriedRef.current) {
      autoTriedRef.current = true;
      void handleBiometric();
    }
    if (!locked) {
      autoTriedRef.current = false;
    }
  }, [config, handleBiometric, locked]);

  if (!locked || !config) return null;

  const targetLen = config.pinLength || 4;

  const tryVerifyPin = async (candidate: string) => {
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyPin(candidate, config);
      if (ok) {
        setPin('');
        onUnlocked();
      } else {
        setPin('');
        setError(isEn ? 'Incorrect PIN' : 'PIN incorrecto');
      }
    } finally {
      setChecking(false);
    }
  };

  const pushDigit = (digit: string) => {
    if (checking) return;
    const next = (pin + digit).slice(0, targetLen);
    setPin(next);
    setError(null);
    if (next.length === targetLen) {
      void tryVerifyPin(next);
    }
  };

  const backspace = () => {
    if (checking) return;
    setPin((p) => p.slice(0, -1));
    setError(null);
  };

  const card = (
    <div className="w-full max-w-[330px] rounded-[30px] nexo-glass-card border border-line/80 dark:border-night-line p-6 text-center space-y-5 shadow-xl">
      <div className="space-y-1.5">
        <span className="w-12 h-12 mx-auto rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </span>
        <h3 className="text-[17px] font-extrabold text-ink dark:text-night-ink">
          {title || (isEn ? 'Nexo is locked' : 'Nexo está bloqueado')}
        </h3>
        <p className="text-[12px] text-ink-soft dark:text-night-muted">
          {config.webauthnCredentialId
            ? isEn
              ? 'Use Face ID / Fingerprint or enter your PIN'
              : 'Usa Face ID / Huella o introduce tu PIN'
            : isEn
            ? `Enter your ${targetLen}-digit PIN`
            : `Introduce tu PIN de ${targetLen} dígitos`}
        </p>
      </div>

      {/* PIN Dots */}
      <div className="flex items-center justify-center gap-3 py-1" aria-label="PIN">
        {Array.from({ length: targetLen }).map((_, idx) => (
          <span
            key={idx}
            className={`w-3.5 h-3.5 rounded-full transition-all ${
              idx < pin.length
                ? 'bg-terracotta scale-110'
                : 'bg-cream-deep dark:bg-night-elevated border border-line dark:border-night-line'
            }`}
          />
        ))}
      </div>

      {error && (
        <p className="text-[11.5px] font-bold text-rose-600 dark:text-rose-400">{error}</p>
      )}

      {config.webauthnCredentialId && (
        <button
          type="button"
          disabled={checking}
          onClick={() => void handleBiometric()}
          className="w-full h-11 rounded-2xl bg-sage text-white text-[13px] font-extrabold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 nexo-tactile"
        >
          <Fingerprint className="w-5 h-5" />
          <span>{isEn ? 'Use Fingerprint / Face' : 'Usar huella / rostro'}</span>
        </button>
      )}

      {/* Numeric Keypad */}
      <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            disabled={checking}
            onClick={() => pushDigit(d)}
            className="h-13 rounded-2xl bg-white/90 dark:bg-night-elevated border border-line/70 dark:border-night-line text-[20px] font-extrabold text-ink dark:text-night-ink nexo-tactile"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={!config.webauthnCredentialId || checking}
          onClick={() => void handleBiometric()}
          aria-label="Face ID / Huella"
          className="h-13 rounded-2xl bg-sage-soft/75 dark:bg-sage/20 border border-sage/35 text-sage dark:text-sage-light flex items-center justify-center disabled:opacity-30 nexo-tactile"
        >
          <Fingerprint className="w-6 h-6" />
        </button>
        <button
          type="button"
          disabled={checking}
          onClick={() => pushDigit('0')}
          className="h-13 rounded-2xl bg-white/90 dark:bg-night-elevated border border-line/70 dark:border-night-line text-[20px] font-extrabold text-ink dark:text-night-ink nexo-tactile"
        >
          0
        </button>
        <button
          type="button"
          disabled={checking || pin.length === 0}
          onClick={backspace}
          aria-label={isEn ? 'Delete digit' : 'Borrar dígito'}
          className="h-13 rounded-2xl bg-cream-deep/80 dark:bg-night-elevated border border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted flex items-center justify-center disabled:opacity-40 nexo-tactile"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  if (mode === 'overlay') {
    return (
      <div
        id="privacy-lock-overlay"
        className="fixed inset-0 z-50 bg-cream/95 dark:bg-[#141210]/95 backdrop-blur-xl flex items-center justify-center p-4"
      >
        {card}
      </div>
    );
  }

  return (
    <div className="rounded-[28px] py-6 px-3 flex items-center justify-center bg-cream/60 dark:bg-night-elevated/40 border border-line/60 dark:border-night-line">
      {card}
    </div>
  );
}
