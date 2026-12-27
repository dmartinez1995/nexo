import type { ImportantDate } from '../types/nexo';

/**
 * Convierte YYYY-MM-DD a medianoche local evitando desfases UTC/DST.
 */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function formatLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Diferencia entera en días calendario locales (target - reference).
 */
export function diffDaysLocal(target: Date, reference: Date = getTodayLocal()): number {
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const utcRef = Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate());
  return Math.round((utcTarget - utcRef) / (1000 * 60 * 60 * 24));
}

/**
 * Calcula los días restantes para una fecha clave (si es anual, proyecta la próxima ocurrencia).
 */
export function getCountdownDays(item: Pick<ImportantDate, 'date' | 'recurringYearly'>, reference: Date = getTodayLocal()): number {
  const base = parseLocalDate(item.date);

  if (!item.recurringYearly) {
    return diffDaysLocal(base, reference);
  }

  let next = new Date(reference.getFullYear(), base.getMonth(), base.getDate());
  if (diffDaysLocal(next, reference) < 0) {
    next = new Date(reference.getFullYear() + 1, base.getMonth(), base.getDate());
  }
  return diffDaysLocal(next, reference);
}

export function formatCountdownBadge(days: number): string {
  if (days === 0) return '¡Hoy!';
  if (days === 1) return 'Mañana';
  if (days > 1) return `En ${days} días`;
  if (days === -1) return 'Hace 1 día';
  return `Hace ${Math.abs(days)} días`;
}

export function formatFullDateEs(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const formatted = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
  return formatted;
}

export function formatRelativeTimeEs(isoTimestamp: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 60000));
  if (diffMin < 1) return 'Ahora mismo';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Hace ${days} d`;
}
