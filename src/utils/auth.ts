/**
 * Utilidades de autenticación local para la beta de Nexo.
 * Nota: al migrar a Supabase, se sustituirá por `supabase.auth` manteniendo la misma interfaz.
 */

export function normalizeIdentifier(raw: string): {
  clean: string;
  kind: 'email' | 'phone' | 'invalid';
} {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return { clean: '', kind: 'invalid' };

  if (trimmed.includes('@')) {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    return { clean: trimmed, kind: emailOk ? 'email' : 'invalid' };
  }

  // Teléfono: conservar dígitos y un + inicial opcional
  const digits = trimmed.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  const numericOnly = digits.replace(/\+/g, '');
  if (numericOnly.length >= 7 && numericOnly.length <= 15) {
    return { clean: digits, kind: 'phone' };
  }

  return { clean: trimmed, kind: 'invalid' };
}

/**
 * Hash local determinista usando SHA-256 (Web Crypto) con respaldo síncrono sencillo
 * para entornos donde `crypto.subtle` no esté disponible (ej. HTTP no-localhost).
 */
export async function hashPassword(password: string): Promise<string> {
  const salted = `nexo_beta_v1:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(salted);
    const buffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Respaldo simple para vista local HTTP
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
