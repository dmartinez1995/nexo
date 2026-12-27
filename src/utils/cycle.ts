import type {
  CycleConfig,
  CyclePhaseId,
  CycleSymptomId,
  Locale,
} from '../types/nexo';
import { diffDaysLocal, formatLocalISO, getTodayLocal, parseLocalDate } from './dates';

export interface CyclePhaseMeta {
  id: CyclePhaseId;
  color: string;
  softBgClass: string;
  textColorClass: string;
  dotClass: string;
  emoji: string;
}

export const CYCLE_PHASES: Record<CyclePhaseId, CyclePhaseMeta> = {
  menstrual: {
    id: 'menstrual',
    color: '#B23A54',
    softBgClass: 'bg-rose-soft dark:bg-rose/20',
    textColorClass: 'text-rose dark:text-rose-light',
    dotClass: 'bg-rose',
    emoji: '🌙',
  },
  follicular: {
    id: 'follicular',
    color: '#387565',
    softBgClass: 'bg-sage-soft dark:bg-sage/20',
    textColorClass: 'text-sage dark:text-sage-light',
    dotClass: 'bg-sage',
    emoji: '🌱',
  },
  ovulation: {
    id: 'ovulation',
    color: '#9A610C',
    softBgClass: 'bg-amber-soft dark:bg-amber/20',
    textColorClass: 'text-amber dark:text-amber-light',
    dotClass: 'bg-amber',
    emoji: '☀️',
  },
  luteal: {
    id: 'luteal',
    color: '#B54429',
    softBgClass: 'bg-terracotta-soft dark:bg-terracotta/20',
    textColorClass: 'text-terracotta dark:text-terracotta-light',
    dotClass: 'bg-terracotta',
    emoji: '🍂',
  },
};

export interface SymptomMeta {
  id: CycleSymptomId;
  emoji: string;
  labels: Record<Locale, string>;
}

export const CYCLE_SYMPTOMS: SymptomMeta[] = [
  {
    id: 'colicos',
    emoji: '😣',
    labels: { 'es-VE': 'Cólicos', 'es-ES': 'Cólicos', en: 'Cramps' },
  },
  {
    id: 'fatiga',
    emoji: '😴',
    labels: { 'es-VE': 'Fatiga', 'es-ES': 'Fatiga', en: 'Fatigue' },
  },
  {
    id: 'antojos',
    emoji: '🍫',
    labels: { 'es-VE': 'Antojos', 'es-ES': 'Antojos', en: 'Cravings' },
  },
  {
    id: 'hinchazon',
    emoji: '🫧',
    labels: { 'es-VE': 'Hinchazón', 'es-ES': 'Hinchazón', en: 'Bloating' },
  },
  {
    id: 'dolor_cabeza',
    emoji: '🤕',
    labels: { 'es-VE': 'Dolor de cabeza', 'es-ES': 'Dolor de cabeza', en: 'Headache' },
  },
  {
    id: 'piel_sensible',
    emoji: '✨',
    labels: { 'es-VE': 'Piel sensible', 'es-ES': 'Piel sensible', en: 'Sensitive skin' },
  },
  {
    id: 'buen_humor',
    emoji: '😊',
    labels: { 'es-VE': 'Buen humor', 'es-ES': 'Buen humor', en: 'Good mood' },
  },
  {
    id: 'energia',
    emoji: '⚡',
    labels: { 'es-VE': 'Con energía', 'es-ES': 'Con energía', en: 'Energized' },
  },
  {
    id: 'sensible',
    emoji: '🥺',
    labels: { 'es-VE': 'Sensible / Emotiva', 'es-ES': 'Sensible / Emotiva', en: 'Emotional' },
  },
];

export function getSymptomMeta(id: CycleSymptomId): SymptomMeta {
  return CYCLE_SYMPTOMS.find((s) => s.id === id) ?? CYCLE_SYMPTOMS[0];
}

export interface CycleStatus {
  dayOfCycle: number;
  cycleLength: number;
  periodLength: number;
  daysUntilNextPeriod: number;
  progress: number; // 0..1
  phase: CyclePhaseMeta;
  ovulationDay: number;
}

/**
 * Calcula la duración media efectiva usando el historial real de ciclos (si hay al menos 2 inicios).
 */
export function getEffectiveCycleLength(
  config: Pick<CycleConfig, 'cycleLength' | 'periodHistory'>
): number {
  const fallback = Math.max(20, Math.min(45, Math.round(config.cycleLength || 28)));
  const history = [...(config.periodHistory ?? [])].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  if (history.length < 2) return fallback;

  const lengths: number[] = [];
  for (let i = 1; i < history.length; i++) {
    const diff = diffDaysLocal(parseLocalDate(history[i].startDate), parseLocalDate(history[i - 1].startDate));
    if (diff >= 20 && diff <= 45) {
      lengths.push(diff);
    }
  }
  if (lengths.length === 0) return fallback;
  const recent = lengths.slice(-6);
  const sum = recent.reduce((a, b) => a + b, 0);
  return Math.round(sum / recent.length);
}

/**
 * Determina día y fase del ciclo para cualquier fecha de referencia.
 */
export function getPhaseForDay(
  dayOfCycle: number,
  cycleLength: number,
  periodLength: number
): CyclePhaseId {
  const ovulationDay = Math.max(periodLength + 3, cycleLength - 14);
  if (dayOfCycle <= periodLength) return 'menstrual';
  if (dayOfCycle < ovulationDay - 1) return 'follicular';
  if (dayOfCycle <= ovulationDay + 1) return 'ovulation';
  return 'luteal';
}

/**
 * Calcula día del ciclo, fase y días hasta el próximo periodo a partir de
 * `lastPeriodStart`, `cycleLength` y `periodLength`.
 */
export function calculateCycleStatus(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'periodHistory'>,
  referenceDate: Date = getTodayLocal()
): CycleStatus {
  const cycleLength = getEffectiveCycleLength(config);
  const periodLength = Math.max(2, Math.min(10, Math.round(config.periodLength || 5)));

  const start = parseLocalDate(config.lastPeriodStart);
  const rawDiff = diffDaysLocal(referenceDate, start);

  const zeroBasedDay = ((rawDiff % cycleLength) + cycleLength) % cycleLength;
  const dayOfCycle = zeroBasedDay + 1;
  const daysUntilNextPeriod = cycleLength - zeroBasedDay;
  const ovulationDay = Math.max(periodLength + 3, cycleLength - 14);
  const phaseId = getPhaseForDay(dayOfCycle, cycleLength, periodLength);

  return {
    dayOfCycle,
    cycleLength,
    periodLength,
    daysUntilNextPeriod,
    progress: dayOfCycle / cycleLength,
    phase: CYCLE_PHASES[phaseId],
    ovulationDay,
  };
}

export interface PredictedCycleWindow {
  index: number; // 0 = ciclo actual, 1.. = futuros
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  fertileStart: string; // YYYY-MM-DD
  fertileEnd: string; // YYYY-MM-DD
  ovulationDate: string; // YYYY-MM-DD
  isCurrent: boolean;
}

function addDaysLocal(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

/**
 * Predice las ventanas de periodo, ventana fértil y ovulación para los próximos `monthsAhead` meses.
 */
export function predictNextCycles(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'periodHistory'>,
  monthsAhead = 6,
  referenceDate: Date = getTodayLocal()
): PredictedCycleWindow[] {
  const cycleLength = getEffectiveCycleLength(config);
  const periodLength = Math.max(2, Math.min(10, Math.round(config.periodLength || 5)));
  const ovulationOffset = Math.max(periodLength + 2, cycleLength - 15); // 0-indexed offset desde startDate

  const lastStart = parseLocalDate(config.lastPeriodStart);
  const horizonDays = monthsAhead * 31;
  const horizonDate = addDaysLocal(referenceDate, horizonDays);

  const windows: PredictedCycleWindow[] = [];
  for (let i = 0; i < 12; i++) {
    const start = addDaysLocal(lastStart, i * cycleLength);
    if (start > horizonDate) break;
    const end = addDaysLocal(start, periodLength - 1);
    const ovulation = addDaysLocal(start, ovulationOffset);
    const fertileStart = addDaysLocal(ovulation, -4);
    const fertileEnd = addDaysLocal(ovulation, 1);

    windows.push({
      index: i,
      periodStart: formatLocalISO(start),
      periodEnd: formatLocalISO(end),
      fertileStart: formatLocalISO(fertileStart),
      fertileEnd: formatLocalISO(fertileEnd),
      ovulationDate: formatLocalISO(ovulation),
      isCurrent: i === 0,
    });
  }
  return windows;
}

export type CycleDayOverlay =
  | 'period_actual'
  | 'period_predicted'
  | 'ovulation'
  | 'fertile'
  | null;

/**
 * Determina el estado visual de una fecha específica YYYY-MM-DD dentro del calendario mensual.
 */
export function getCycleDayOverlay(
  dateISO: string,
  config: Pick<
    CycleConfig,
    'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'
  >,
  predictions?: PredictedCycleWindow[]
): CycleDayOverlay {
  const log = config.dailyLogs?.[dateISO];
  if (log?.isPeriodDay) return 'period_actual';

  const history = config.periodHistory ?? [];
  const periodLength = Math.max(2, Math.min(10, Math.round(config.periodLength || 5)));
  const target = parseLocalDate(dateISO);

  // Revisar si cae en un periodo real registrado en periodHistory o en el actual lastPeriodStart
  const actualStarts = [config.lastPeriodStart, ...history.map((h) => h.startDate)];
  for (const s of actualStarts) {
    const diff = diffDaysLocal(target, parseLocalDate(s));
    if (diff >= 0 && diff < periodLength && dateISO <= formatLocalISO(getTodayLocal())) {
      return 'period_actual';
    }
  }

  const wins = predictions ?? predictNextCycles(config, 7);
  for (const w of wins) {
    if (dateISO >= w.periodStart && dateISO <= w.periodEnd) {
      return w.isCurrent && dateISO <= formatLocalISO(getTodayLocal())
        ? 'period_actual'
        : 'period_predicted';
    }
    if (dateISO === w.ovulationDate) {
      return 'ovulation';
    }
    if (dateISO >= w.fertileStart && dateISO <= w.fertileEnd) {
      return 'fertile';
    }
  }

  // También cubrir meses ligeramente pasados respecto a `lastPeriodStart`
  return null;
}

/**
 * Verifica si una fecha importante o viaje (ej. en "Planes") coincide con periodo estimado u ovulación/fértil.
 */
export function checkDateCycleOverlap(
  dateISO: string,
  config: Pick<
    CycleConfig,
    'enabled' | 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'
  >,
  predictions?: PredictedCycleWindow[]
): 'period' | 'ovulation' | 'fertile' | null {
  if (!config.enabled) return null;
  const overlay = getCycleDayOverlay(dateISO, config, predictions);
  if (overlay === 'period_actual' || overlay === 'period_predicted') return 'period';
  if (overlay === 'ovulation') return 'ovulation';
  if (overlay === 'fertile') return 'fertile';
  return null;
}

export interface CyclePatternSummary {
  averageCycleLength: number;
  recordedCyclesCount: number;
  topSymptomsByPhase: Record<CyclePhaseId, { id: CycleSymptomId; count: number }[]>;
}

/**
 * Resume la duración media de los ciclos y los 3 síntomas más frecuentes en cada fase.
 */
export function computeCyclePatterns(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'>
): CyclePatternSummary {
  const averageCycleLength = getEffectiveCycleLength(config);
  const periodLength = Math.max(2, Math.min(10, Math.round(config.periodLength || 5)));
  const start = parseLocalDate(config.lastPeriodStart);

  const counts: Record<CyclePhaseId, Partial<Record<CycleSymptomId, number>>> = {
    menstrual: {},
    follicular: {},
    ovulation: {},
    luteal: {},
  };

  for (const log of Object.values(config.dailyLogs ?? {})) {
    if (!log.symptoms || log.symptoms.length === 0) continue;
    const diff = diffDaysLocal(parseLocalDate(log.date), start);
    const zeroBased = ((diff % averageCycleLength) + averageCycleLength) % averageCycleLength;
    const dayOfCycle = zeroBased + 1;
    const phaseId = log.isPeriodDay
      ? 'menstrual'
      : getPhaseForDay(dayOfCycle, averageCycleLength, periodLength);

    for (const sym of log.symptoms) {
      counts[phaseId][sym] = (counts[phaseId][sym] ?? 0) + 1;
    }
  }

  const pickTop3 = (bucket: Partial<Record<CycleSymptomId, number>>) =>
    (Object.entries(bucket) as [CycleSymptomId, number][])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({ id, count }));

  return {
    averageCycleLength,
    recordedCyclesCount: (config.periodHistory ?? []).length,
    topSymptomsByPhase: {
      menstrual: pickTop3(counts.menstrual),
      follicular: pickTop3(counts.follicular),
      ovulation: pickTop3(counts.ovulation),
      luteal: pickTop3(counts.luteal),
    },
  };
}
