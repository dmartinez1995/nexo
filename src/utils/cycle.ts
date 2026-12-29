import type {
  CycleConfig,
  CyclePhaseId,
  CycleStage,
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

export interface CycleStageCopy {
  label: string;
  shortDesc: string;
  personalSummary: string;
  partnerTipTitle: string;
  partnerTipBody: string;
  partnerIdeas: string[];
}

export interface CycleStageMeta {
  id: CycleStage;
  emoji: string;
  color: string;
  softBgClass: string;
  textColorClass: string;
  copy: Record<Locale, CycleStageCopy>;
}

const STAGE_REGULAR_ES: CycleStageCopy = {
  label: 'Ciclo regular',
  shortDesc: 'Fases, predicciones y ventana fértil.',
  personalSummary: 'Seguimiento clásico con fases y estimación del próximo periodo.',
  partnerTipTitle: 'Acompaña según su fase',
  partnerTipBody: 'Cada semana cambia la energía; sigue el consejo diario de la fase actual.',
  partnerIdeas: ['Revisar el consejo del día', 'Preguntar qué le provoca hoy'],
};

const STAGE_PERI_ES: CycleStageCopy = {
  label: 'Perimenopausia',
  shortDesc: 'Ciclos variables sin alertas de retraso + bienestar.',
  personalSummary:
    'En esta etapa los ciclos pueden acortarse o alargarse. Aquí llevas un registro tranquilo de cómo te sientes, sin presión de fechas exactas.',
  partnerTipTitle: 'Paciencia y calma',
  partnerTipBody:
    'Los cambios hormonales pueden afectar el sueño, la temperatura y el ánimo de un día para otro. Escucha sin minimizar y facilita el descanso.',
  partnerIdeas: ['Habitación fresca', 'Respetar su descanso', 'Plan tranquilo sin prisas', 'Agua fría o té suave'],
};

const STAGE_MENO_ES: CycleStageCopy = {
  label: 'Menopausia / Postmenopausia',
  shortDesc: 'Diario de bienestar sin predicciones de regla.',
  personalSummary:
    'Ocultamos las predicciones de menstruación y ovulación para centrarnos en tu bienestar: sofocos, sueño, energía, ánimo y revisiones médicas.',
  partnerTipTitle: 'Bienestar y cuidado diario',
  partnerTipBody:
    'Si hubo sofocos o mala noche, los pequeños gestos de confort y acompañarla a sus controles marcan toda la diferencia.',
  partnerIdeas: ['Ventilar / modo fresco', 'Acompañar a revisión', 'Caminata suave juntos', 'Cuidar el descanso'],
};

const STAGE_PAUSED_ES: CycleStageCopy = {
  label: 'Pausado / Embarazo',
  shortDesc: 'Solo notas, síntomas y citas sin cálculos.',
  personalSummary:
    'Seguimiento pausado: registra síntomas, notas y revisiones cuando te apetezca, sin cálculos ni fechas automáticas.',
  partnerTipTitle: 'Acompañamiento cercano',
  partnerTipBody:
    'Lo más valioso ahora es la presencia diaria, preguntar cómo se siente y ayudar con los pequeños pendientes de casa.',
  partnerIdeas: ['Preguntar cómo amaneció', 'Hacer la compra', 'Cita o paseo tranquilo', 'Cargar menos cosas'],
};

export const CYCLE_STAGE_META: Record<CycleStage, CycleStageMeta> = {
  regular: {
    id: 'regular',
    emoji: '🌙',
    color: '#B23A54',
    softBgClass: 'bg-rose-soft dark:bg-rose/20',
    textColorClass: 'text-rose dark:text-rose-light',
    copy: {
      'es-VE': STAGE_REGULAR_ES,
      'es-ES': STAGE_REGULAR_ES,
      en: {
        label: 'Regular cycle',
        shortDesc: 'Phases, predictions & fertile window.',
        personalSummary: 'Classic cycle tracking with phases and next period estimates.',
        partnerTipTitle: 'Follow the daily phase tip',
        partnerTipBody: 'Energy shifts week to week; check the daily phase note.',
        partnerIdeas: ['Check today’s tip', 'Ask what feels comforting'],
      },
    },
  },
  perimenopause: {
    id: 'perimenopause',
    emoji: '🌤️',
    color: '#9A610C',
    softBgClass: 'bg-amber-soft dark:bg-amber/20',
    textColorClass: 'text-amber dark:text-amber-light',
    copy: {
      'es-VE': STAGE_PERI_ES,
      'es-ES': STAGE_PERI_ES,
      en: {
        label: 'Perimenopause',
        shortDesc: 'Flexible cycles without late-period alerts + wellness.',
        personalSummary:
          'Cycles naturally vary during perimenopause. Log how you feel without strict date pressure.',
        partnerTipTitle: 'Patience & comfort',
        partnerTipBody:
          'Hormonal shifts can affect sleep, temperature and mood day to day. Keep things calm and supportive.',
        partnerIdeas: ['Keep bedroom cool', 'Protect her rest', 'Low-key plans', 'Cold water or tea'],
      },
    },
  },
  menopause: {
    id: 'menopause',
    emoji: '🌿',
    color: '#387565',
    softBgClass: 'bg-sage-soft dark:bg-sage/20',
    textColorClass: 'text-sage dark:text-sage-light',
    copy: {
      'es-VE': STAGE_MENO_ES,
      'es-ES': STAGE_MENO_ES,
      en: {
        label: 'Menopause / Postmenopause',
        shortDesc: 'Calm wellness journal with no period predictions.',
        personalSummary:
          'Period and ovulation predictions are hidden so you can focus on hot flashes, sleep, energy, mood and medical checkups.',
        partnerTipTitle: 'Everyday comfort & care',
        partnerTipBody:
          'After rough nights or hot flashes, small comfort gestures and joining checkups go a long way.',
        partnerIdeas: ['Keep room cool', 'Join medical checkups', 'Gentle walk together', 'Protect sleep'],
      },
    },
  },
  paused: {
    id: 'paused',
    emoji: '🤍',
    color: '#64748B',
    softBgClass: 'bg-cream-deep dark:bg-night-elevated',
    textColorClass: 'text-ink-soft dark:text-night-muted',
    copy: {
      'es-VE': STAGE_PAUSED_ES,
      'es-ES': STAGE_PAUSED_ES,
      en: {
        label: 'Paused / Pregnancy',
        shortDesc: 'Notes, symptoms & checkups with no calculations.',
        personalSummary:
          'Tracking is paused: log symptoms, notes and appointments anytime with no automatic calculations.',
        partnerTipTitle: 'Close everyday support',
        partnerTipBody:
          'Being present, checking in gently and taking small chores off her plate matters most right now.',
        partnerIdeas: ['Check how she slept', 'Handle groceries', 'Calm walk', 'Take chores off her plate'],
      },
    },
  },
};

export function isPeriodTrackingActive(stage?: CycleStage): boolean {
  return stage === undefined || stage === 'regular' || stage === 'perimenopause';
}

export function isPredictionActive(stage?: CycleStage): boolean {
  return stage === undefined || stage === 'regular';
}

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
  {
    id: 'sofocos',
    emoji: '🥵',
    labels: { 'es-VE': 'Sofocos', 'es-ES': 'Sofocos', en: 'Hot flashes' },
  },
  {
    id: 'sudoracion_nocturna',
    emoji: '💦',
    labels: { 'es-VE': 'Sudoración nocturna', 'es-ES': 'Sudoración nocturna', en: 'Night sweats' },
  },
  {
    id: 'insomnio',
    emoji: '🌃',
    labels: { 'es-VE': 'Sueño difícil', 'es-ES': 'Sueño difícil', en: 'Poor sleep' },
  },
  {
    id: 'niebla_mental',
    emoji: '🌫️',
    labels: { 'es-VE': 'Niebla mental', 'es-ES': 'Niebla mental', en: 'Brain fog' },
  },
  {
    id: 'sequedad',
    emoji: '💧',
    labels: { 'es-VE': 'Sequedad / Molestias', 'es-ES': 'Sequedad / Molestias', en: 'Dryness' },
  },
  {
    id: 'dolor_articular',
    emoji: '🦴',
    labels: { 'es-VE': 'Dolor articular', 'es-ES': 'Dolor articular', en: 'Joint ache' },
  },
  {
    id: 'revision_medica',
    emoji: '🩺',
    labels: { 'es-VE': 'Revisión médica', 'es-ES': 'Revisión médica', en: 'Checkup' },
  },
];

const STAGE_SYMPTOM_IDS: Record<CycleStage, CycleSymptomId[]> = {
  regular: [
    'colicos',
    'fatiga',
    'antojos',
    'hinchazon',
    'dolor_cabeza',
    'piel_sensible',
    'buen_humor',
    'energia',
    'sensible',
  ],
  perimenopause: [
    'sofocos',
    'sudoracion_nocturna',
    'insomnio',
    'fatiga',
    'sensible',
    'niebla_mental',
    'dolor_cabeza',
    'colicos',
    'hinchazon',
    'sequedad',
    'dolor_articular',
    'buen_humor',
    'energia',
    'revision_medica',
  ],
  menopause: [
    'sofocos',
    'sudoracion_nocturna',
    'insomnio',
    'fatiga',
    'energia',
    'buen_humor',
    'niebla_mental',
    'sequedad',
    'dolor_articular',
    'dolor_cabeza',
    'sensible',
    'revision_medica',
  ],
  paused: [
    'fatiga',
    'buen_humor',
    'energia',
    'sensible',
    'dolor_cabeza',
    'hinchazon',
    'antojos',
    'insomnio',
    'revision_medica',
  ],
};

export function getSymptomsForStage(stage: CycleStage = 'regular'): SymptomMeta[] {
  const ids = STAGE_SYMPTOM_IDS[stage] ?? STAGE_SYMPTOM_IDS.regular;
  return ids
    .map((id) => CYCLE_SYMPTOMS.find((s) => s.id === id))
    .filter((s): s is SymptomMeta => Boolean(s));
}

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
  config: Pick<CycleConfig, 'stage' | 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'periodHistory'>,
  monthsAhead = 6,
  referenceDate: Date = getTodayLocal()
): PredictedCycleWindow[] {
  if (config.stage === 'menopause' || config.stage === 'paused') {
    return [];
  }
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
    'stage' | 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'
  >,
  predictions?: PredictedCycleWindow[]
): CycleDayOverlay {
  const log = config.dailyLogs?.[dateISO];
  if (log?.isPeriodDay) return 'period_actual';

  if (config.stage === 'menopause' || config.stage === 'paused') {
    return null;
  }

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

  return null;
}

/**
 * Verifica si una fecha importante o viaje (ej. en "Planes") coincide con periodo estimado u ovulación/fértil.
 */
export function checkDateCycleOverlap(
  dateISO: string,
  config: Pick<
    CycleConfig,
    'enabled' | 'stage' | 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'
  >,
  predictions?: PredictedCycleWindow[]
): 'period' | 'ovulation' | 'fertile' | null {
  if (!config.enabled) return null;
  if (config.stage === 'menopause' || config.stage === 'paused') return null;
  const overlay = getCycleDayOverlay(dateISO, config, predictions);
  if (overlay === 'period_actual' || overlay === 'period_predicted') return 'period';
  if (overlay === 'ovulation') return 'ovulation';
  if (overlay === 'fertile') return 'fertile';
  return null;
}

export interface WellnessSymptomSummary {
  totalLoggedDays: number;
  topSymptoms: { id: CycleSymptomId; count: number }[];
}

/**
 * Resume síntomas de bienestar registrados en los últimos `daysWindow` días (para Menopausia / Pausado).
 */
export function computeWellnessSymptomCounts(
  config: Pick<CycleConfig, 'dailyLogs'>,
  daysWindow = 90,
  referenceDate: Date = getTodayLocal()
): WellnessSymptomSummary {
  const cutoff = addDaysLocal(referenceDate, -daysWindow);
  const cutoffISO = formatLocalISO(cutoff);
  const counts: Partial<Record<CycleSymptomId, number>> = {};
  let totalLoggedDays = 0;

  for (const log of Object.values(config.dailyLogs ?? {})) {
    if (!log || log.date < cutoffISO) continue;
    const hasData = (log.symptoms?.length ?? 0) > 0 || Boolean(log.note?.trim());
    if (hasData) totalLoggedDays++;
    for (const sym of log.symptoms ?? []) {
      counts[sym] = (counts[sym] ?? 0) + 1;
    }
  }

  const topSymptoms = (Object.entries(counts) as [CycleSymptomId, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id, count]) => ({ id, count }));

  return { totalLoggedDays, topSymptoms };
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
