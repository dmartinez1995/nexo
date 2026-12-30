import type { ImportantDate, Locale, RecurrenceUnit } from '../types/nexo';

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

function addUnclampedIntervalLocal(
  base: Date,
  total: number,
  unit: Exclude<RecurrenceUnit, 'none'>
): Date {
  const n = Math.max(0, Math.round(total));
  if (unit === 'days') {
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
  }
  if (unit === 'weeks') {
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + n * 7);
  }
  const day = base.getDate();
  if (unit === 'months') {
    const targetMonthIndex = base.getMonth() + n;
    const year = base.getFullYear() + Math.floor(targetMonthIndex / 12);
    const month = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(day, maxDay));
  }
  // years
  const year = base.getFullYear() + n;
  const month = base.getMonth();
  const maxDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, maxDay));
}

/**
 * Suma un intervalo (días, semanas, meses o años) a una fecha YYYY-MM-DD en horario local,
 * ajustando al último día válido del mes (p. ej. 31 ene + 1 mes → 28/29 feb).
 */
export function addIntervalLocal(
  baseISO: string,
  value: number,
  unit: Exclude<RecurrenceUnit, 'none'>
): string {
  const base = parseLocalDate(baseISO);
  const n = Math.max(1, Math.min(365, Math.round(value || 1)));
  return formatLocalISO(addUnclampedIntervalLocal(base, n, unit));
}

export function resolveDateRecurrence(
  item: Pick<ImportantDate, 'recurringYearly' | 'recurrenceUnit' | 'recurrenceInterval'>
): { unit: RecurrenceUnit; interval: number } {
  const rawUnit = item.recurrenceUnit;
  const interval = Math.max(1, Math.min(365, Math.round(item.recurrenceInterval || 1)));
  if (
    rawUnit === 'days' ||
    rawUnit === 'weeks' ||
    rawUnit === 'months' ||
    rawUnit === 'years' ||
    rawUnit === 'none'
  ) {
    if (rawUnit === 'none' && item.recurringYearly) {
      return { unit: 'years', interval: 1 };
    }
    return { unit: rawUnit, interval };
  }
  return item.recurringYearly ? { unit: 'years', interval: 1 } : { unit: 'none', interval: 1 };
}

/**
 * Calcula la próxima ocurrencia >= reference preservando el día ancla original
 * (p. ej. 31 ene + 2 meses → 31 mar, no 28 mar) y en O(1) para días/semanas.
 */
export function getNextOccurrenceDate(
  item: Pick<ImportantDate, 'date' | 'recurringYearly' | 'recurrenceUnit' | 'recurrenceInterval'>,
  reference: Date = getTodayLocal()
): string {
  const { unit, interval } = resolveDateRecurrence(item);
  if (unit === 'none') return item.date;

  const base = parseLocalDate(item.date);
  const diff = diffDaysLocal(base, reference);
  if (diff >= 0) return item.date;

  if (unit === 'days' || unit === 'weeks') {
    const stepDays = unit === 'days' ? interval : interval * 7;
    const steps = Math.ceil(Math.abs(diff) / stepDays);
    return formatLocalISO(addUnclampedIntervalLocal(base, steps * interval, unit));
  }

  let steps: number;
  if (unit === 'months') {
    const monthDiff =
      (reference.getFullYear() - base.getFullYear()) * 12 +
      (reference.getMonth() - base.getMonth());
    steps = Math.max(1, Math.floor(monthDiff / interval));
  } else {
    const yearDiff = reference.getFullYear() - base.getFullYear();
    steps = Math.max(1, Math.floor(yearDiff / interval));
  }

  let candidate = addUnclampedIntervalLocal(base, steps * interval, unit);
  let guard = 0;
  while (diffDaysLocal(candidate, reference) < 0 && guard < 400) {
    steps += 1;
    candidate = addUnclampedIntervalLocal(base, steps * interval, unit);
    guard += 1;
  }
  return formatLocalISO(candidate);
}

/**
 * Calcula los días restantes para una fecha clave (soporta días/semanas/meses/años y legado anual).
 */
export function getCountdownDays(
  item: Pick<ImportantDate, 'date' | 'recurringYearly' | 'recurrenceUnit' | 'recurrenceInterval'>,
  reference: Date = getTodayLocal()
): number {
  const nextISO = getNextOccurrenceDate(item, reference);
  return diffDaysLocal(parseLocalDate(nextISO), reference);
}

export function formatRecurrenceLabel(
  unit: RecurrenceUnit,
  interval = 1,
  locale: Locale = 'es-ES'
): string {
  const isEn = locale === 'en';
  const n = Math.max(1, Math.round(interval || 1));
  if (unit === 'none') return isEn ? 'One-time' : 'Una vez';
  if (unit === 'years') {
    if (n === 1) return isEn ? 'Yearly' : 'Anual';
    return isEn ? `Every ${n} yrs` : `Cada ${n} años`;
  }
  if (unit === 'months') {
    if (n === 1) return isEn ? 'Monthly' : 'Cada mes';
    return isEn ? `Every ${n} mo` : `Cada ${n} meses`;
  }
  if (unit === 'weeks') {
    if (n === 1) return isEn ? 'Weekly' : 'Cada semana';
    return isEn ? `Every ${n} wks` : `Cada ${n} semanas`;
  }
  if (n === 1) return isEn ? 'Daily' : 'Cada día';
  return isEn ? `Every ${n} days` : `Cada ${n} días`;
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
