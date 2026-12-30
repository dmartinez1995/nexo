import type { ImportantDate } from '../types/nexo';
import { getNextOccurrenceDate, parseLocalDate, resolveDateRecurrence } from './dates';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toICSDate(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function getNextOccurrence(
  item: Pick<ImportantDate, 'date' | 'recurringYearly' | 'recurrenceUnit' | 'recurrenceInterval'>
): Date {
  return parseLocalDate(getNextOccurrenceDate(item));
}

function buildRRule(
  item: Pick<ImportantDate, 'recurringYearly' | 'recurrenceUnit' | 'recurrenceInterval'>
): string | null {
  const { unit, interval } = resolveDateRecurrence(item);
  if (unit === 'none') return null;
  const freqMap = {
    days: 'DAILY',
    weeks: 'WEEKLY',
    months: 'MONTHLY',
    years: 'YEARLY',
  } as const;
  const base = `FREQ=${freqMap[unit]}`;
  return interval > 1 ? `${base};INTERVAL=${interval}` : base;
}

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Construye una URL de Google Calendar para agregar el evento de día completo.
 */
export function buildGoogleCalendarUrl(item: ImportantDate): string {
  const start = getNextOccurrence(item);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  const dates = `${toICSDate(start)}/${toICSDate(end)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${item.emoji} ${item.title}`,
    dates,
    details: item.note ? `${item.note}\n\nCreado con Nexo` : 'Creado con Nexo',
  });
  const rrule = buildRRule(item);
  if (rrule) {
    params.set('recur', `RRULE:${rrule}`);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Genera el contenido `.ics` compatible con Apple Calendar (iPhone), Outlook y Android.
 */
export function buildICSContent(item: ImportantDate): string {
  const start = getNextOccurrence(item);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const uid = `${item.id}@nexo.app`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nexo App//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${toICSDate(start)}`,
    `DTEND;VALUE=DATE:${toICSDate(end)}`,
    `SUMMARY:${escapeICS(`${item.emoji} ${item.title}`)}`,
    `DESCRIPTION:${escapeICS(item.note ? `${item.note}\nCreado con Nexo` : 'Creado con Nexo')}`,
  ];
  const rrule = buildRRule(item);
  if (rrule) {
    lines.push(`RRULE:${rrule}`);
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadICSFile(item: ImportantDate): void {
  const content = buildICSContent(item);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = item.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  a.href = url;
  a.download = `${slug || 'evento-nexo'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
