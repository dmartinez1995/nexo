import { Capacitor } from '@capacitor/core';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';

export type PrivacyLockMode = 'full_app' | 'private_zones';
export type PrivacyLockTimeout = 0 | 1 | 5 | 15; // minutos (0 = inmediato al cerrar/ocultar)

export interface PrivacyLockConfig {
  enabled: boolean;
  mode: PrivacyLockMode;
  timeoutMinutes: PrivacyLockTimeout;
  pinHash: string;
  pinSalt: string;
  pinLength: number;
  webauthnCredentialId?: string;
  updatedAt: string;
}

const LOCAL_KEY = 'nexo_privacy_lock_v1';
const SESSION_UNLOCK_KEY = 'nexo_privacy_unlocked_at';
export const PRIVACY_LOCK_EVENT = 'nexo-privacy-lock-changed';
const NATIVE_BIOMETRIC_SENTINEL = 'native-biometric';

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64u: string): Uint8Array {
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const out = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(out).set(bytes);
  return out;
}

function emitLockChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PRIVACY_LOCK_EVENT));
  }
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder().encode(`nexo-pin-v1:${salt}:${pin}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', enc);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createPinCredentials(
  pin: string
): Promise<{ pinHash: string; pinSalt: string; pinLength: number }> {
  const clean = pin.replace(/\D/g, '');
  if (clean.length < 4 || clean.length > 6) {
    throw new Error('El PIN debe tener entre 4 y 6 dígitos.');
  }
  const saltBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(saltBytes);
  const pinSalt = toBase64Url(saltBytes);
  const pinHash = await hashPin(clean, pinSalt);
  return { pinHash, pinSalt, pinLength: clean.length };
}

export async function verifyPin(
  pin: string,
  config: Pick<PrivacyLockConfig, 'pinHash' | 'pinSalt'>
): Promise<boolean> {
  const clean = pin.replace(/\D/g, '');
  if (!clean) return false;
  const candidate = await hashPin(clean, config.pinSalt);
  if (candidate.length !== config.pinHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ config.pinHash.charCodeAt(i);
  }
  return diff === 0;
}

export async function isBiometricSupported(): Promise<boolean> {
  if (isNativePlatform()) {
    try {
      const res = await NativeBiometric.isAvailable({ useFallback: false });
      return Boolean(res.isAvailable);
    } catch {
      return false;
    }
  }
  try {
    if (
      typeof window === 'undefined' ||
      typeof window.PublicKeyCredential === 'undefined' ||
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
    ) {
      return false;
    }
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerDeviceBiometric(displayLabel = 'Nexo'): Promise<string | null> {
  if (isNativePlatform()) {
    try {
      const avail = await NativeBiometric.isAvailable({ useFallback: false });
      if (!avail.isAvailable) return null;
      await NativeBiometric.verifyIdentity({
        reason: 'Activa tu huella o rostro para desbloquear Nexo',
        title: displayLabel,
        subtitle: 'Confirmación biométrica',
        negativeButtonText: 'Cancelar',
        maxAttempts: 3,
      });
      return NATIVE_BIOMETRIC_SENTINEL;
    } catch {
      return null;
    }
  }
  try {
    const supported = await isBiometricSupported();
    if (!supported) return null;
    const challenge = new Uint8Array(32);
    globalThis.crypto.getRandomValues(challenge);
    const userId = new Uint8Array(16);
    globalThis.crypto.getRandomValues(userId);
    const rpId = window.location.hostname;

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge: toArrayBuffer(challenge),
        rp: { name: 'Nexo', id: rpId },
        user: {
          id: toArrayBuffer(userId),
          name: 'nexo-device-lock',
          displayName: displayLabel,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) return null;
    return toBase64Url(new Uint8Array(cred.rawId));
  } catch {
    return null;
  }
}

export async function verifyDeviceBiometric(credentialId: string): Promise<boolean> {
  if (isNativePlatform() || credentialId === NATIVE_BIOMETRIC_SENTINEL) {
    if (!isNativePlatform()) return false;
    try {
      await NativeBiometric.verifyIdentity({
        reason: 'Desbloquea Nexo',
        title: 'Nexo',
        subtitle: 'Huella o desbloqueo facial',
        negativeButtonText: 'Usar PIN',
        maxAttempts: 3,
      });
      return true;
    } catch {
      return false;
    }
  }
  try {
    const supported = await isBiometricSupported();
    if (!supported) return false;
    const challenge = new Uint8Array(32);
    globalThis.crypto.getRandomValues(challenge);
    const idBytes = fromBase64Url(credentialId);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: toArrayBuffer(challenge),
        allowCredentials: [{ id: toArrayBuffer(idBytes), type: 'public-key' }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return Boolean(assertion);
  } catch {
    return false;
  }
}

export function loadPrivacyLockConfig(): PrivacyLockConfig | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PrivacyLockConfig>;
    if (!parsed.enabled || !parsed.pinHash || !parsed.pinSalt) return null;
    return {
      enabled: true,
      mode: parsed.mode === 'full_app' ? 'full_app' : 'private_zones',
      timeoutMinutes:
        parsed.timeoutMinutes === 0 ||
        parsed.timeoutMinutes === 1 ||
        parsed.timeoutMinutes === 5 ||
        parsed.timeoutMinutes === 15
          ? parsed.timeoutMinutes
          : 5,
      pinHash: parsed.pinHash,
      pinSalt: parsed.pinSalt,
      pinLength: typeof parsed.pinLength === 'number' ? parsed.pinLength : 4,
      webauthnCredentialId: parsed.webauthnCredentialId,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function savePrivacyLockConfig(config: PrivacyLockConfig): void {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(config));
    emitLockChange();
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export function clearPrivacyLockConfig(): void {
  try {
    window.localStorage.removeItem(LOCAL_KEY);
    window.sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    emitLockChange();
  } catch {
    // Ignorar
  }
}

export function markSessionUnlocked(): void {
  try {
    window.sessionStorage.setItem(SESSION_UNLOCK_KEY, String(Date.now()));
    emitLockChange();
  } catch {
    // Ignorar
  }
}

export function lockSessionNow(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_UNLOCK_KEY);
      emitLockChange();
    }
  } catch {
    // Ignorar
  }
}

export function isSessionUnlocked(
  config: PrivacyLockConfig | null,
  nowMs: number = Date.now()
): boolean {
  if (!config || !config.enabled) return true;
  try {
    if (typeof window === 'undefined') return false;
    const raw = window.sessionStorage.getItem(SESSION_UNLOCK_KEY);
    if (!raw) return false;
    const unlockedAt = Number(raw);
    if (!Number.isFinite(unlockedAt) || unlockedAt <= 0) return false;
    if (config.timeoutMinutes === 0) {
      // Inmediato: permanece desbloqueado hasta cerrar/ocultar la app (visibilitychange)
      return true;
    }
    return nowMs - unlockedAt <= config.timeoutMinutes * 60_000;
  } catch {
    return false;
  }
}
