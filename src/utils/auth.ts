/**
 * Utilidades de autenticación local para la beta de Nexo (solo correo + Google OAuth preparado).
 * Al migrar a Supabase, se conectará con `supabase.auth.signInWithPassword`,
 * `supabase.auth.signUp`, `supabase.auth.signInWithOAuth({ provider: 'google' })`
 * y `supabase.auth.resetPasswordForEmail`.
 */

export function normalizeEmail(raw: string): {
  clean: string;
  valid: boolean;
} {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return { clean: '', valid: false };
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  return { clean: trimmed, valid: emailOk };
}

/**
 * Hash local determinista usando SHA-256 (Web Crypto) con respaldo síncrono sencillo
 * para entornos HTTP locales.
 */
export async function hashPassword(password: string): Promise<string> {
  const salted = `nexo_beta_v2:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

/**
 * Genera un código único legible de invitación tipo `NEXO-4K9M`.
 */
export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  const values =
    typeof crypto !== 'undefined' && crypto.getRandomValues
      ? Array.from(crypto.getRandomValues(new Uint8Array(4)))
      : Array.from({ length: 4 }, () => Math.floor(Math.random() * 256));
  for (const v of values) {
    part += alphabet[v % alphabet.length];
  }
  return `NEXO-${part}`;
}

export function validatePassword(password: string): boolean {
  return password.trim().length >= 6;
}
