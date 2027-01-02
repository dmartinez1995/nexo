import type {
  CycleConfig,
  CycleFlowLevel,
  CyclePeriodRecord,
  CyclePhaseId,
  CycleStage,
  CycleSymptomId,
  Locale,
  ShoppingCategory,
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

function addDaysLocal(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

export function addDaysISO(dateISO: string, days: number): string {
  return formatLocalISO(addDaysLocal(parseLocalDate(dateISO), days));
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Extrae las duraciones reales de sangrado (2..10 días) de periodos completados:
 * 1) `periodDays` o `endDate` explícito en `periodHistory`
 * 2) Para periodos pasados (>= 12 días atrás) sin `endDate`, racha registrada con `isPeriodDay: true` en `dailyLogs` (>= 2 días).
 */
export function getCompletedPeriodDurations(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'periodHistory' | 'dailyLogs'>,
  referenceDate: Date = getTodayLocal()
): number[] {
  const byStart = new Map<string, CyclePeriodRecord>();
  for (const rec of config.periodHistory ?? []) {
    if (rec?.startDate) {
      byStart.set(rec.startDate, rec);
    }
  }
  if (config.lastPeriodStart && !byStart.has(config.lastPeriodStart)) {
    byStart.set(config.lastPeriodStart, {
      id: `fallback-${config.lastPeriodStart}`,
      startDate: config.lastPeriodStart,
    });
  }

  const sorted = [...byStart.values()].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const dailyLogs = config.dailyLogs ?? {};
  const durations: number[] = [];

  for (const rec of sorted) {
    const startDate = parseLocalDate(rec.startDate);
    if (Number.isNaN(startDate.getTime())) continue;

    if (typeof rec.periodDays === 'number' && Number.isFinite(rec.periodDays) && rec.periodDays >= 2 && rec.periodDays <= 10) {
      durations.push(Math.round(rec.periodDays));
      continue;
    }

    if (rec.endDate && rec.endDate >= rec.startDate) {
      const span = diffDaysLocal(parseLocalDate(rec.endDate), startDate) + 1;
      if (span >= 2 && span <= 10) {
        durations.push(span);
        continue;
      }
    }

    // Inferencia conservadora para ciclos pasados (>= 12 días atrás) con días marcados manualmente
    const ageDays = diffDaysLocal(referenceDate, startDate);
    if (ageDays >= 12) {
      let count = 0;
      let lastOffset = -1;
      for (let offset = 0; offset <= 10; offset++) {
        const dISO = formatLocalISO(addDaysLocal(startDate, offset));
        if (dailyLogs[dISO]?.isPeriodDay) {
          count++;
          lastOffset = offset;
        }
      }
      if (count >= 2 && lastOffset >= 1) {
        const inferred = lastOffset + 1;
        if (inferred >= 2 && inferred <= 10) {
          durations.push(inferred);
        }
      }
    }
  }

  return durations;
}

/**
 * Calcula la duración media efectiva del sangrado usando media ponderada por recencia
 * de los últimos hasta 6 periodos completados (acotada entre 2 y 10 días).
 */
export function getEffectivePeriodLength(
  config: Pick<CycleConfig, 'periodLength' | 'lastPeriodStart' | 'periodHistory' | 'dailyLogs'>,
  referenceDate: Date = getTodayLocal()
): number {
  const fallback = clampInt(config.periodLength || 5, 2, 10);
  const completed = getCompletedPeriodDurations(config, referenceDate).slice(-6);
  if (completed.length === 0) return fallback;

  let weightedSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < completed.length; i++) {
    const weight = 1 + i * 0.25;
    weightedSum += completed[i] * weight;
    totalWeight += weight;
  }
  return clampInt(weightedSum / totalWeight, 2, 10);
}

export interface PeriodEndCheckInStatus {
  isPeriodOpen: boolean;
  activeStartDate: string | null;
  activeRecord: CyclePeriodRecord | null;
  daysElapsed: number; // 1 = primer día de regla
  expectedDays: number; // getEffectivePeriodLength
  shouldPromptEndCheckIn: boolean;
  nextReminderDateISO: string | null; // YYYY-MM-DD en que debe saltar el recordatorio
}

/**
 * Evalúa si el periodo actual sigue abierto y si ya se cumplieron los días estimados
 * de sangrado sin que se haya marcado fin ni registro de flujo hoy.
 */
export function evaluatePeriodEndCheckIn(
  config: Pick<
    CycleConfig,
    'enabled' | 'stage' | 'lastPeriodStart' | 'periodLength' | 'periodHistory' | 'dailyLogs'
  >,
  referenceDate: Date = getTodayLocal()
): PeriodEndCheckInStatus {
  const expectedDays = getEffectivePeriodLength(config, referenceDate);
  if (!config.enabled || !isPeriodTrackingActive(config.stage) || !config.lastPeriodStart) {
    return {
      isPeriodOpen: false,
      activeStartDate: null,
      activeRecord: null,
      daysElapsed: 0,
      expectedDays,
      shouldPromptEndCheckIn: false,
      nextReminderDateISO: null,
    };
  }

  const todayISO = formatLocalISO(referenceDate);
  const activeStartDate = config.lastPeriodStart;
  const startDate = parseLocalDate(activeStartDate);
  if (Number.isNaN(startDate.getTime()) || activeStartDate > todayISO) {
    return {
      isPeriodOpen: false,
      activeStartDate: null,
      activeRecord: null,
      daysElapsed: 0,
      expectedDays,
      shouldPromptEndCheckIn: false,
      nextReminderDateISO: null,
    };
  }

  const daysElapsed = diffDaysLocal(referenceDate, startDate) + 1;
  const activeRecord =
    (config.periodHistory ?? []).find((p) => p.startDate === activeStartDate) ?? null;
  const isPeriodOpen = !activeRecord?.endDate && daysElapsed >= 1 && daysElapsed <= 14;
  const todayLog = config.dailyLogs?.[todayISO];
  const shouldPromptEndCheckIn =
    isPeriodOpen && daysElapsed >= expectedDays + 1 && !todayLog?.isPeriodDay;

  let nextReminderDateISO: string | null = null;
  if (isPeriodOpen) {
    if (daysElapsed <= expectedDays) {
      nextReminderDateISO = addDaysISO(activeStartDate, expectedDays);
    } else if (todayLog?.isPeriodDay) {
      nextReminderDateISO = addDaysISO(todayISO, 1);
    } else {
      nextReminderDateISO = todayISO;
    }
  }

  return {
    isPeriodOpen,
    activeStartDate,
    activeRecord,
    daysElapsed,
    expectedDays,
    shouldPromptEndCheckIn,
    nextReminderDateISO,
  };
}

function getRecordBleedingDays(
  rec: CyclePeriodRecord | undefined,
  fallbackLen: number
): number {
  if (rec?.endDate && rec.startDate && rec.endDate >= rec.startDate) {
    const span = diffDaysLocal(parseLocalDate(rec.endDate), parseLocalDate(rec.startDate)) + 1;
    return clampInt(span, 1, 15);
  }
  if (typeof rec?.periodDays === 'number' && Number.isFinite(rec.periodDays) && rec.periodDays >= 1) {
    return clampInt(rec.periodDays, 1, 15);
  }
  return fallbackLen;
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
 * `lastPeriodStart`, `cycleLength`, `periodLength` y el historial/cierre explícito del periodo.
 */
export function calculateCycleStatus(
  config: Pick<
    CycleConfig,
    'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'periodHistory' | 'dailyLogs'
  >,
  referenceDate: Date = getTodayLocal()
): CycleStatus {
  const cycleLength = getEffectiveCycleLength(config);
  const effectivePeriodLength = getEffectivePeriodLength(config, referenceDate);

  const start = parseLocalDate(config.lastPeriodStart);
  const rawDiff = diffDaysLocal(referenceDate, start);

  const zeroBasedDay = ((rawDiff % cycleLength) + cycleLength) % cycleLength;
  const dayOfCycle = zeroBasedDay + 1;
  const daysUntilNextPeriod = cycleLength - zeroBasedDay;

  // Si el periodo actual ya tiene un `endDate` registrado, respetarlo para salir al instante de la fase menstrual
  const isFirstCycleWindow = rawDiff >= 0 && rawDiff < cycleLength;
  const activeRecord = (config.periodHistory ?? []).find(
    (p) => p.startDate === config.lastPeriodStart
  );
  const phasePeriodLength =
    isFirstCycleWindow && activeRecord?.endDate
      ? getRecordBleedingDays(activeRecord, effectivePeriodLength)
      : effectivePeriodLength;

  const ovulationDay = Math.max(effectivePeriodLength + 3, cycleLength - 14);
  const phaseId = getPhaseForDay(dayOfCycle, cycleLength, phasePeriodLength);

  return {
    dayOfCycle,
    cycleLength,
    periodLength: effectivePeriodLength,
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

/**
 * Predice las ventanas de periodo, ventana fértil y ovulación para los próximos `monthsAhead` meses.
 */
export function predictNextCycles(
  config: Pick<
    CycleConfig,
    'stage' | 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'periodHistory' | 'dailyLogs'
  >,
  monthsAhead = 6,
  referenceDate: Date = getTodayLocal()
): PredictedCycleWindow[] {
  if (config.stage === 'menopause' || config.stage === 'paused') {
    return [];
  }
  const cycleLength = getEffectiveCycleLength(config);
  const periodLength = getEffectivePeriodLength(config, referenceDate);
  const ovulationOffset = Math.max(periodLength + 2, cycleLength - 15); // 0-indexed offset desde startDate
  const activeRecord = (config.periodHistory ?? []).find(
    (p) => p.startDate === config.lastPeriodStart
  );

  const lastStart = parseLocalDate(config.lastPeriodStart);
  const horizonDays = monthsAhead * 31;
  const horizonDate = addDaysLocal(referenceDate, horizonDays);

  const windows: PredictedCycleWindow[] = [];
  for (let i = 0; i < 12; i++) {
    const start = addDaysLocal(lastStart, i * cycleLength);
    if (start > horizonDate) break;
    const windowPeriodLen =
      i === 0 && activeRecord?.endDate
        ? getRecordBleedingDays(activeRecord, periodLength)
        : periodLength;
    const end = addDaysLocal(start, windowPeriodLen - 1);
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
  const today = getTodayLocal();
  const todayISO = formatLocalISO(today);
  const periodLength = getEffectivePeriodLength(config, today);
  const target = parseLocalDate(dateISO);

  // Construir mapa de inicios reales -> registro (para respetar endDate explícito)
  const recordByStart = new Map<string, CyclePeriodRecord | undefined>();
  if (config.lastPeriodStart) {
    recordByStart.set(config.lastPeriodStart, undefined);
  }
  for (const h of history) {
    if (h?.startDate) recordByStart.set(h.startDate, h);
  }

  const explicitNotPeriod = log?.isPeriodDay === false;
  if (!explicitNotPeriod) {
    for (const [startISO, rec] of recordByStart.entries()) {
      const recDays = getRecordBleedingDays(rec, periodLength);
      const diff = diffDaysLocal(target, parseLocalDate(startISO));
      if (diff >= 0 && diff < recDays && dateISO <= todayISO) {
        return 'period_actual';
      }
    }
  }

  const wins = predictions ?? predictNextCycles(config, 7, today);
  for (const w of wins) {
    if (dateISO >= w.periodStart && dateISO <= w.periodEnd) {
      if (explicitNotPeriod) continue;
      return w.isCurrent && dateISO <= todayISO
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
  averagePeriodDays: number;
  isAutoPeriodLength: boolean;
  recordedCyclesCount: number;
  topSymptomsByPhase: Record<CyclePhaseId, { id: CycleSymptomId; count: number }[]>;
}

/**
 * Resume la duración media de los ciclos, la media automática del sangrado y los 3 síntomas más frecuentes en cada fase.
 */
export function computeCyclePatterns(
  config: Pick<CycleConfig, 'lastPeriodStart' | 'cycleLength' | 'periodLength' | 'dailyLogs' | 'periodHistory'>
): CyclePatternSummary {
  const averageCycleLength = getEffectiveCycleLength(config);
  const completedDurations = getCompletedPeriodDurations(config);
  const periodLength = getEffectivePeriodLength(config);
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
    averagePeriodDays: periodLength,
    isAutoPeriodLength: completedDurations.length > 0,
    recordedCyclesCount: (config.periodHistory ?? []).length,
    topSymptomsByPhase: {
      menstrual: pickTop3(counts.menstrual),
      follicular: pickTop3(counts.follicular),
      ovulation: pickTop3(counts.ovulation),
      luteal: pickTop3(counts.luteal),
    },
  };
}

export interface FlowLevelMeta {
  id: CycleFlowLevel;
  dots: number;
  labels: Record<Locale, string>;
}

export const CYCLE_FLOW_LEVELS: FlowLevelMeta[] = [
  { id: 'spotting', dots: 1, labels: { 'es-VE': 'Manchado', 'es-ES': 'Manchado', en: 'Spotting' } },
  { id: 'light', dots: 2, labels: { 'es-VE': 'Ligero', 'es-ES': 'Ligero', en: 'Light' } },
  { id: 'medium', dots: 3, labels: { 'es-VE': 'Moderado', 'es-ES': 'Moderado', en: 'Medium' } },
  { id: 'heavy', dots: 4, labels: { 'es-VE': 'Abundante', 'es-ES': 'Abundante', en: 'Heavy' } },
];

export interface PhaseGuideCopy {
  hormones: string;
  selfCare: string;
  nutritionMove: string;
  whatHelps: string[];
  whatToAvoid: string[];
  quickGiftItem?: { name: string; emoji: string; category: ShoppingCategory };
}

const GUIDE_MENSTRUAL_ES: PhaseGuideCopy = {
  hormones: 'Estrógenos y progesterona están en su punto más bajo; es normal sentir menos energía y más necesidad de calma.',
  selfCare: 'Prioriza calor local (bolsa térmica), sueño reparador y bajar el ritmo sin culpa.',
  nutritionMove: 'Hierro, magnesio, infusiones calientes y movimiento muy suave (estiramientos o paseo corto).',
  whatHelps: [
    'Preparar té/infusión o dejar la bolsa térmica lista',
    'Quitar tareas pesadas de la casa sin esperar a que lo pida',
    'Plan tranquilo de sofá, manta y comida reconfortante',
  ],
  whatToAvoid: [
    'Minimizar cólicos, cansancio o cambios de humor',
    'Saturar el día con compromisos innecesarios',
  ],
  quickGiftItem: { name: 'Chocolate negro (70% / 85%)', emoji: 'svg:tableta-choco-negro', category: 'aperitivos_dulces' },
};

const GUIDE_FOLLICULAR_ES: PhaseGuideCopy = {
  hormones: 'Suben los estrógenos: mejora la claridad mental, el ánimo y la recuperación física.',
  selfCare: 'Buen momento para retomar proyectos, ideas creativas o probar algo distinto.',
  nutritionMove: 'Verduras frescas, proteína ligera y entrenamientos de fuerza o caminatas con más ritmo.',
  whatHelps: [
    'Proponer un plan nuevo o una salida espontánea',
    'Avanzar juntos en algún proyecto pendiente de casa',
    'Aprovechar su buena energía para conversar ideas futuras',
  ],
  whatToAvoid: [
    'Caer en la rutina si ambos tienen ganas de variar',
  ],
};

const GUIDE_OVULATION_ES: PhaseGuideCopy = {
  hormones: 'Pico de estrógenos y hormona LH: suelen subir la sociabilidad, la confianza y el deseo.',
  selfCare: 'Disfruta la chispa extra, hidrátate bien y escucha si notas molestia leve en un lado.',
  nutritionMove: 'Alimentos frescos antioxidantes, mucha agua y ejercicio aeróbico o social.',
  whatHelps: [
    'Organizar una cita bonita o cena especial sin móviles',
    'Mostrar cariño, presencia y cumplidos genuinos',
    'Aprovechar para planes sociales o escapada de fin de semana',
  ],
  whatToAvoid: [
    'Dejar pasar la semana entera en piloto automático',
  ],
  quickGiftItem: { name: 'Vino o postre especial', emoji: 'svg:vino-tinto', category: 'bebidas' },
};

const GUIDE_LUTEAL_ES: PhaseGuideCopy = {
  hormones: 'La progesterona sube y luego desciende antes de la regla; es común sentir más sensibilidad, hambre o hinchazón.',
  selfCare: 'Menos autoexigencia, más pausas, cenas ricas en fibra y buena rutina de sueño.',
  nutritionMove: 'Carbohidratos complejos (avena, batata), agua para la retención y yoga o fuerza moderada.',
  whatHelps: [
    'Preguntar primero si necesita solución o solo desahogarse',
    'Tener algo rico en casa y mantener el ambiente tranquilo',
    'Adelantarte con recados o compras de la semana',
  ],
  whatToAvoid: [
    'Tomar a la ligera o bromear con «¿estás con la regla?»',
    'Dejar discusiones importantes para un día de cansancio alto',
  ],
  quickGiftItem: { name: 'Frutas frescas y chocolate', emoji: '🍓', category: 'frutas_vegetales' },
};

export const CYCLE_PHASE_GUIDE: Record<CyclePhaseId, Record<Locale, PhaseGuideCopy>> = {
  menstrual: {
    'es-VE': GUIDE_MENSTRUAL_ES,
    'es-ES': GUIDE_MENSTRUAL_ES,
    en: {
      hormones: 'Estrogen and progesterone are at their lowest; lower energy and needing calm are completely normal.',
      selfCare: 'Prioritize warmth, restorative sleep, and a slower pace without guilt.',
      nutritionMove: 'Iron-rich foods, magnesium, warm herbal tea, and gentle stretching or short walks.',
      whatHelps: [
        'Make tea or warm up a heating pad',
        'Take heavy chores off her plate without being asked',
        'Cozy low-key evening with comfort food',
      ],
      whatToAvoid: [
        'Downplaying cramps, fatigue, or mood shifts',
        'Packing the schedule with unnecessary errands',
      ],
      quickGiftItem: { name: 'Dark chocolate & herbal tea', emoji: 'svg:tableta-choco-negro', category: 'aperitivos_dulces' },
    },
  },
  follicular: {
    'es-VE': GUIDE_FOLLICULAR_ES,
    'es-ES': GUIDE_FOLLICULAR_ES,
    en: {
      hormones: 'Estrogen is rising: mental clarity, mood, and physical recovery tend to feel brighter.',
      selfCare: 'Great window for fresh projects, creative plans, and trying new routines.',
      nutritionMove: 'Fresh veggies, lean protein, and strength training or brisk walks.',
      whatHelps: [
        'Suggest a new spot or spontaneous outing',
        'Tackle a shared home project together',
        'Talk through upcoming ideas while energy is high',
      ],
      whatToAvoid: ['Sticking to autopilot if you both feel like switching things up'],
    },
  },
  ovulation: {
    'es-VE': GUIDE_OVULATION_ES,
    'es-ES': GUIDE_OVULATION_ES,
    en: {
      hormones: 'Estrogen and LH peak: sociability, confidence, and desire often feel highest.',
      selfCare: 'Enjoy the spark, stay hydrated, and notice any mild one-sided twinges.',
      nutritionMove: 'Fresh antioxidant-rich foods, plenty of water, and upbeat cardio or social plans.',
      whatHelps: [
        'Plan a thoughtful phone-free date night',
        'Offer genuine affection and appreciation',
        'Enjoy social plans or a weekend getaway',
      ],
      whatToAvoid: ['Letting the whole week slip by on autopilot'],
      quickGiftItem: { name: 'Wine or favorite dessert', emoji: 'svg:vino-tinto', category: 'bebidas' },
    },
  },
  luteal: {
    'es-VE': GUIDE_LUTEAL_ES,
    'es-ES': GUIDE_LUTEAL_ES,
    en: {
      hormones: 'Progesterone rises and then drops before your period; extra sensitivity, hunger, or bloating are common.',
      selfCare: 'Ease up on perfectionism, add short breaks, and protect bedtime.',
      nutritionMove: 'Complex carbs, plenty of water for bloating, and moderate strength or yoga.',
      whatHelps: [
        'Ask if she wants to vent or brainstorm solutions first',
        'Keep favorite snacks stocked and evenings calm',
        'Handle groceries or small chores proactively',
      ],
      whatToAvoid: [
        'Joking or dismissing feelings as "just PMS"',
        'Saving heated talks for high-fatigue days',
      ],
      quickGiftItem: { name: 'Fresh berries & chocolate', emoji: '🍓', category: 'frutas_vegetales' },
    },
  },
};

export interface CycleInsights {
  nextPeriodDateLabel: string | null;
  fertileRangeLabel: string | null;
  ovulationDateLabel: string | null;
  minLength: number | null;
  maxLength: number | null;
  variationDays: number | null;
  regularityLabel: string;
  recentCycles: Array<{ startDate: string; lengthDays: number | null }>;
  upcomingShift: {
    daysUntil: number;
    nextPhaseId: CyclePhaseId;
    topHistoricalSymptoms: CycleSymptomId[];
  } | null;
  sevenDayOutlookHer: string;
  sevenDayOutlookHim: string;
}

function formatShortDayMonth(iso: string, locale: Locale): string {
  const loc = locale === 'en' ? 'en-GB' : 'es-ES';
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' }).format(
    parseLocalDate(iso)
  );
}

/**
 * Calcula predicciones legibles, regularidad histórica, próximo cambio de fase y panorama a 7 días.
 */
export function computeCycleInsights(
  config: CycleConfig,
  locale: Locale,
  referenceDate: Date = getTodayLocal()
): CycleInsights {
  const isEn = locale === 'en';
  const stage: CycleStage = config.stage ?? 'regular';
  if (stage === 'menopause' || stage === 'paused') {
    return {
      nextPeriodDateLabel: null,
      fertileRangeLabel: null,
      ovulationDateLabel: null,
      minLength: null,
      maxLength: null,
      variationDays: null,
      regularityLabel: isEn ? 'Wellness mode' : 'Modo bienestar',
      recentCycles: [],
      upcomingShift: null,
      sevenDayOutlookHer: isEn
        ? 'Focus on rest, hot-flash comfort, and daily check-ins at your own pace.'
        : 'Prioriza descanso, confort y registro tranquilo a tu ritmo.',
      sevenDayOutlookHim: isEn
        ? 'Small everyday comforts and checking in on sleep mean the most right now.'
        : 'Los pequeños gestos de confort y preguntar cómo descansó suman mucho.',
    };
  }

  const status = calculateCycleStatus(config, referenceDate);
  const wins = predictNextCycles(config, 2, referenceDate);
  const todayISO = formatLocalISO(referenceDate);

  // Próximo periodo futuro
  const nextPeriodWin = wins.find((w) => w.periodStart > todayISO) ?? wins[1] ?? wins[0];
  const nextPeriodDateLabel = nextPeriodWin
    ? formatShortDayMonth(nextPeriodWin.periodStart, locale)
    : null;

  // Próxima ventana fértil / ovulación
  const nextFertileWin = wins.find((w) => w.fertileEnd >= todayISO) ?? wins[0];
  const fertileRangeLabel = nextFertileWin
    ? `${formatShortDayMonth(nextFertileWin.fertileStart, locale)} – ${formatShortDayMonth(nextFertileWin.fertileEnd, locale)}`
    : null;
  const ovulationDateLabel = nextFertileWin
    ? formatShortDayMonth(nextFertileWin.ovulationDate, locale)
    : null;

  // Historial de duraciones y regularidad
  const sortedHist = [...(config.periodHistory ?? [])].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  const computedLengths: number[] = [];
  const recentCycles: Array<{ startDate: string; lengthDays: number | null }> = [];
  for (let i = 0; i < sortedHist.length; i++) {
    let len: number | null = sortedHist[i].lengthDays ?? null;
    if (i > 0) {
      const diff = diffDaysLocal(
        parseLocalDate(sortedHist[i].startDate),
        parseLocalDate(sortedHist[i - 1].startDate)
      );
      if (diff >= 18 && diff <= 60) {
        computedLengths.push(diff);
        len = diff;
      }
    }
    recentCycles.push({ startDate: sortedHist[i].startDate, lengthDays: len });
  }
  const minLength = computedLengths.length >= 2 ? Math.min(...computedLengths) : null;
  const maxLength = computedLengths.length >= 2 ? Math.max(...computedLengths) : null;
  const variationDays =
    minLength !== null && maxLength !== null ? maxLength - minLength : null;

  let regularityLabel = isEn ? 'Calculating…' : 'Calculando…';
  if (stage === 'perimenopause') {
    regularityLabel = isEn ? 'Variable (expected)' : 'Variable (esperado)';
  } else if (variationDays !== null) {
    if (variationDays <= 2) regularityLabel = isEn ? `Regular (±${variationDays}d)` : `Regular (±${variationDays}d)`;
    else if (variationDays <= 5) regularityLabel = isEn ? `Slightly varied (±${variationDays}d)` : `Algo variable (±${variationDays}d)`;
    else regularityLabel = isEn ? `Variable (±${variationDays}d)` : `Variable (±${variationDays}d)`;
  }

  // Próximo cambio de fase en los siguientes 1..4 días + síntomas frecuentes de esa fase
  const patterns = computeCyclePatterns(config);
  let upcomingShift: CycleInsights['upcomingShift'] = null;
  for (let d = 1; d <= 4; d++) {
    const futureDay = ((status.dayOfCycle - 1 + d) % status.cycleLength) + 1;
    const futurePhase = getPhaseForDay(futureDay, status.cycleLength, status.periodLength);
    if (futurePhase !== status.phase.id) {
      upcomingShift = {
        daysUntil: d,
        nextPhaseId: futurePhase,
        topHistoricalSymptoms: patterns.topSymptomsByPhase[futurePhase]
          .slice(0, 2)
          .map((x) => x.id),
      };
      break;
    }
  }

  // Panorama de 7 días para ella y él
  let sevenDayOutlookHer = '';
  let sevenDayOutlookHim = '';
  if (status.daysUntilNextPeriod <= 7) {
    sevenDayOutlookHer = isEn
      ? `Period estimated around ${nextPeriodDateLabel ?? ''} (${status.daysUntilNextPeriod}d). Good week to rest & prep comforts.`
      : `Regla estimada hacia el ${nextPeriodDateLabel ?? ''} (${status.daysUntilNextPeriod}d). Buena semana para bajar el ritmo y cuidarte.`;
    sevenDayOutlookHim = isEn
      ? `Period may start in ~${status.daysUntilNextPeriod} days. Extra patience and cozy home plans help a lot.`
      : `Su periodo podría llegar en ~${status.daysUntilNextPeriod} días. Paciencia extra y planes tranquilos ayudan mucho.`;
  } else if (status.phase.id === 'follicular' || status.phase.id === 'ovulation') {
    sevenDayOutlookHer = isEn
      ? `Higher-energy week ahead. Fertile window around ${fertileRangeLabel ?? 'soon'}.`
      : `Semana de buena energía. Ventana fértil estimada: ${fertileRangeLabel ?? 'próxima'}.`;
    sevenDayOutlookHim = isEn
      ? 'Bright energy window — great week for a date night, outing, or shared project.'
      : 'Semana con energía alta: ideal para una cita, salida especial o avanzar un plan juntos.';
  } else if (status.phase.id === 'menstrual') {
    sevenDayOutlookHer = isEn
      ? 'Transitioning into brighter follicular energy over the next few days.'
      : 'En pocos días irás recuperando energía hacia la fase folicular.';
    sevenDayOutlookHim = isEn
      ? 'Comfort and warm support now; energy usually bounces back in a few days.'
      : 'Ahora toca calma y mimo; en unos días suele volver la energía con fuerza.';
  } else {
    sevenDayOutlookHer = isEn
      ? 'Steady luteal days ahead. Keep hydration and sleep consistent.'
      : 'Días tranquilos de fase lútea. Prioriza hidratación y buen descanso.';
    sevenDayOutlookHim = isEn
      ? 'Keep plans light and supportive this week.'
      : 'Buena semana para planes ligeros, escucha y detalles sencillos.';
  }

  return {
    nextPeriodDateLabel,
    fertileRangeLabel,
    ovulationDateLabel,
    minLength,
    maxLength,
    variationDays,
    regularityLabel,
    recentCycles: recentCycles.slice(-5).reverse(),
    upcomingShift,
    sevenDayOutlookHer,
    sevenDayOutlookHim,
  };
}
