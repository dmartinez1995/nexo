import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Droplets,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Settings2,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { CyclePhaseId, CycleStage } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import {
  calculateCycleStatus,
  computeCycleInsights,
  computeCyclePatterns,
  computeWellnessSymptomCounts,
  CYCLE_FLOW_LEVELS,
  CYCLE_PHASE_GUIDE,
  CYCLE_PHASES,
  CYCLE_STAGE_META,
  evaluatePeriodEndCheckIn,
  getCycleDayOverlay,
  getEffectivePeriodLength,
  getSymptomMeta,
  getSymptomsForStage,
  isPeriodTrackingActive,
  predictNextCycles,
} from '../../utils/cycle';
import { formatLocalISO } from '../../utils/dates';
import {
  DEFAULT_INTIMATE_CONFIG,
  DESIRE_LEVEL_META,
  DESIRE_LEVEL_ORDER,
  getIntimateDailyGuidance,
  INTIMATE_TONE_META,
} from '../../utils/intimate';
import { computeSmartCycleCoach } from '../../utils/cycleIntelligence';
import { PrivacyLockGate } from '../ui/PrivacyLockGate';
import { usePrivacyLock } from '../../hooks/usePrivacyLock';
import { Modal } from '../ui/Modal';

const WEEKDAYS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const WEEKDAYS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const PHASE_ORDER: CyclePhaseId[] = ['menstrual', 'follicular', 'ovulation', 'luteal'];
const STAGE_ORDER: CycleStage[] = ['regular', 'perimenopause', 'menopause', 'paused'];

export function CycleModule() {
  const {
    t,
    locale,
    state,
    updateCycle,
    toggleCycleSymptom,
    saveCycleDailyNote,
    toggleCyclePeriodDay,
    setCycleFlowLevel,
    updateCyclePrivacy,
    updateIntimateConfig,
    setCycleDesireLevel,
    startPeriodToday,
    endCurrentPeriod,
    addShoppingItem,
    pushToast,
  } = useNexo();

  const cycle = state.settings.cycle;
  const stage: CycleStage = cycle.stage ?? 'regular';
  const stageMeta = CYCLE_STAGE_META[stage];
  const stageCopy = stageMeta.copy[locale];
  const trackPeriod = isPeriodTrackingActive(stage);
  const isWellnessOnly = !trackPeriod;
  const stageSymptoms = useMemo(() => getSymptomsForStage(stage), [stage]);

  const isOwner = state.activeUserId === cycle.ownerId;
  const cycleOwner = state.users[cycle.ownerId];
  const partnerName = getShortName(state.users[cycle.ownerId === 'A' ? 'B' : 'A'].name);
  const intimate = cycle.intimate ?? DEFAULT_INTIMATE_CONFIG;

  const [todayDate] = useState(() => new Date());
  const [todayISO] = useState(() => formatLocalISO(new Date()));
  const [selectedDateISO, setSelectedDateISO] = useState(todayISO);
  const [noteDraft, setNoteDraft] = useState(
    () => cycle.dailyLogs?.[todayISO]?.note ?? ''
  );

  // Secciones desplegables
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [patternsOpen, setPatternsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [intimateOpen, setIntimateOpen] = useState(() => !intimate.discreetMode);
  const [symptomsExpanded, setSymptomsExpanded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [phasesGuideOpen, setPhasesGuideOpen] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0); // 0..6 meses adelante

  // Modal de ajustes rápidos del ciclo
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stageDraft, setStageDraft] = useState<CycleStage>(stage);
  const [lastPeriodDraft, setLastPeriodDraft] = useState(cycle.lastPeriodStart);
  const [cycleLenDraft, setCycleLenDraft] = useState(String(cycle.cycleLength));
  const [periodLenDraft, setPeriodLenDraft] = useState(String(cycle.periodLength));

  const status = useMemo(() => calculateCycleStatus(cycle), [cycle]);
  const predictions = useMemo(() => predictNextCycles(cycle, 6), [cycle]);
  const patterns = useMemo(() => computeCyclePatterns(cycle), [cycle]);
  const checkIn = useMemo(() => evaluatePeriodEndCheckIn(cycle), [cycle]);
  const effectivePeriodLen = useMemo(() => getEffectivePeriodLength(cycle), [cycle]);
  const insights = useMemo(() => computeCycleInsights(cycle, locale), [cycle, locale]);
  const smartCoach = useMemo(() => computeSmartCycleCoach(cycle, locale), [cycle, locale]);
  const privacyLock = usePrivacyLock();
  const wellnessSummary = useMemo(() => computeWellnessSymptomCounts(cycle, 90), [cycle]);
  const phaseGuide = CYCLE_PHASE_GUIDE[status.phase.id][locale];
  const todayDesire = cycle.dailyLogs?.[todayISO]?.desireLevel;
  const visibleDesire = isOwner || intimate.shareSignal ? todayDesire : undefined;
  const intimateGuidance = useMemo(
    () =>
      getIntimateDailyGuidance({
        stage,
        phaseId: status.phase.id,
        tone: intimate.tone,
        desireLevel: visibleDesire,
        todaySymptoms: cycle.privacy.shareSymptoms || isOwner
          ? cycle.dailyLogs?.[todayISO]?.symptoms ?? []
          : [],
        locale,
      }),
    [
      cycle.dailyLogs,
      cycle.privacy.shareSymptoms,
      intimate.tone,
      isOwner,
      locale,
      stage,
      status.phase.id,
      todayISO,
      visibleDesire,
    ]
  );

  const phaseCopy = t.cyclePhases[status.phase.id];
  const isEn = locale === 'en';
  const labels = {
    todayLog: isEn ? 'Quick log' : 'Registro rápido',
    periodDay: isEn ? 'Period day' : 'Día de periodo',
    dailyNotePlaceholder: isEn
      ? 'Add a brief note for this day...'
      : 'Nota breve de cómo te sientes hoy...',
    saveNote: t.common.save,
    privacyTitle: isEn ? 'Privacy & sharing' : 'Privacidad selectiva',
    privacyAlways: isEn
      ? isWellnessOnly
        ? 'Always shared: current stage'
        : 'Always shared: phase & cycle day'
      : isWellnessOnly
      ? 'Siempre visible: etapa actual'
      : 'Siempre visible: fase y día del ciclo',
    shareSymptomsLabel: isEn ? 'Share physical symptoms' : 'Compartir síntomas físicos',
    shareNotesLabel: isEn ? 'Share private daily notes' : 'Compartir notas del día',
    privateSymptomsMsg: isEn
      ? `${cycleOwner.name} keeps symptoms private today.`
      : `${cycleOwner.name} mantiene sus síntomas en privado.`,
    partnerTodaySymptoms: isEn ? 'Logged today' : 'Síntomas de hoy',
    partnerTodayNote: isEn ? 'Shared note' : 'Nota compartida',
    patternsTitle: isWellnessOnly
      ? isEn
        ? 'Wellness summary (90d)'
        : 'Resumen de bienestar (90d)'
      : isEn
      ? 'History & Patterns'
      : 'Historial y Patrones',
    avgCycleLabel: isEn ? 'Average cycle' : 'Duración media',
    cyclesTracked: isEn ? 'recorded cycles' : 'ciclos registrados',
    noPatternsYet: isEn
      ? 'Keep logging symptoms to spot patterns.'
      : 'Sigue registrando síntomas para ver patrones.',
    calendarTitle: isWellnessOnly
      ? isEn
        ? 'Wellness Calendar'
        : 'Calendario de bienestar'
      : isEn
      ? '6-Month Cycle Calendar'
      : 'Calendario y predicción (6 meses)',
    legendReal: isEn ? 'Period' : 'Periodo',
    legendPred: isEn ? 'Est. period' : 'Estimado',
    legendFertile: isEn ? 'Fertile' : 'Fértil',
    legendOvulation: isEn ? 'Ovulation' : 'Ovulación',
    supportIdeasTitle: isEn ? 'Quick support ideas' : 'Ideas rápidas de apoyo',
    adviceOfDay: isEn ? 'Advice of the day' : 'Consejo del día',
    viewingDay: isEn ? 'Selected day' : 'Día seleccionado',
    extraSymptomNudge: isEn
      ? 'Extra tenderness noted today — small comforts help even more.'
      : 'Hoy reportó molestias — los gestos de calma y confort suman el doble.',
  };

  const selectedLog = cycle.dailyLogs?.[selectedDateISO] ?? {
    date: selectedDateISO,
    symptoms: [],
    note: '',
    isPeriodDay: false,
  };

  const todayLog = cycle.dailyLogs?.[todayISO];
  const hasToughSymptomsToday =
    cycle.privacy.shareSymptoms &&
    Boolean(
      todayLog?.symptoms.some((s) =>
        [
          'colicos',
          'fatiga',
          'dolor_cabeza',
          'hinchazon',
          'sensible',
          'sofocos',
          'sudoracion_nocturna',
          'insomnio',
          'dolor_articular',
        ].includes(s)
      )
    );

  // Construir cuadrícula mensual para `monthOffset` (0 = mes actual .. 6)
  const calendarData = useMemo(() => {
    const targetMonth = new Date(todayDate.getFullYear(), todayDate.getMonth() + monthOffset, 1);
    const year = targetMonth.getFullYear();
    const month = targetMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Lunes = 0 .. Domingo = 6
    const firstWeekday = (targetMonth.getDay() + 6) % 7;

    const cells: { dateISO: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ dateISO: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateISO: iso, day: d });
    }

    const title = new Intl.DateTimeFormat(t.dateLocale, {
      month: 'long',
      year: 'numeric',
    }).format(targetMonth);

    return {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      cells,
    };
  }, [monthOffset, t.dateLocale, todayDate]);

  const handleSelectDay = (iso: string) => {
    setSelectedDateISO(iso);
    setNoteDraft(cycle.dailyLogs?.[iso]?.note ?? '');
  };

  const openSettingsModal = () => {
    setStageDraft(stage);
    setLastPeriodDraft(cycle.lastPeriodStart);
    setCycleLenDraft(String(cycle.cycleLength));
    setPeriodLenDraft(String(cycle.periodLength));
    setSettingsOpen(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cLen = Math.max(20, Math.min(45, Number(cycleLenDraft) || 28));
    const pLen = Math.max(2, Math.min(10, Number(periodLenDraft) || 5));
    updateCycle({
      stage: stageDraft,
      lastPeriodStart: lastPeriodDraft,
      cycleLength: cLen,
      periodLength: pLen,
    });
    setSettingsOpen(false);
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - status.progress);

  if (!cycle.enabled) return null;

  return (
    <section
      id="cycle-module"
      className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-4"
    >
      {/* Cabecera */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[15px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2 truncate">
            <Droplets className={`w-4 h-4 shrink-0 ${isWellnessOnly ? 'text-sage' : 'text-rose'}`} />
            {isWellnessOnly
              ? isEn
                ? 'Wellness & tracking'
                : 'Bienestar y seguimiento'
              : t.inicio.cycleTitle}
          </h3>
          {stage !== 'regular' && (
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${stageMeta.softBgClass} ${stageMeta.textColorClass}`}
            >
              {stageMeta.emoji} {stageCopy.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isOwner && (
            <button
              id="cycle-privacy-toggle-btn"
              type="button"
              onClick={() => setPrivacyOpen((v) => !v)}
              aria-label={labels.privacyTitle}
              className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                privacyOpen
                  ? 'bg-rose text-white'
                  : 'bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#B6ACA2]'
              }`}
            >
              <Lock className="w-3 h-3" />
              {isEn ? 'Privacy' : 'Privacidad'}
            </button>
          )}
          <button
            id="cycle-edit-btn"
            type="button"
            onClick={openSettingsModal}
            aria-label={t.inicio.cycleAdjust}
            className="flex items-center gap-1 text-[11px] font-semibold text-ink-soft dark:text-[#B6ACA2] px-2.5 py-1 rounded-full bg-cream-deep dark:bg-night-elevated hover:text-ink dark:hover:text-white transition-colors"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {t.inicio.cycleAdjust}
          </button>
        </div>
      </div>

      {/* Anillo de ciclo (regular / perimenopausia) o medallón de bienestar (menopausia / pausado) */}
      {isWellnessOnly ? (
        <div className="flex items-center gap-4">
          <div
            className={`relative w-[88px] h-[88px] rounded-[28px] shrink-0 flex flex-col items-center justify-center ${stageMeta.softBgClass}`}
          >
            <span className="text-[34px] leading-none">{stageMeta.emoji}</span>
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <span
              id="cycle-phase-badge"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold ${stageMeta.softBgClass} ${stageMeta.textColorClass}`}
            >
              {stageCopy.label}
            </span>
            <p className="text-[12.5px] text-ink dark:text-[#E7E0D8] leading-snug">
              {stageCopy.personalSummary}
            </p>
            <p className="text-[11px] font-semibold text-ink-soft dark:text-[#A89F95] tabular-nums">
              {isEn
                ? `${wellnessSummary.totalLoggedDays} check-in days in last 90 days`
                : `${wellnessSummary.totalLoggedDays} días registrados en los últimos 90 días`}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="relative w-[100px] h-[100px] shrink-0 flex items-center justify-center">
            {/* Halo animado suave acorde al color de la fase */}
            <span
              aria-hidden="true"
              className="absolute inset-1 rounded-full animate-nexo-pulse-soft pointer-events-none"
              style={{ backgroundColor: status.phase.color }}
            />
            <svg className="relative w-full h-full -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-cream-deep dark:text-night-elevated"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={status.phase.color}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft dark:text-[#9C9288] leading-none">
                {t.inicio.dayLabel}
              </span>
              <span
                id="cycle-day-value"
                className="text-[24px] font-extrabold text-ink dark:text-[#F4EFEA] leading-none mt-0.5 tabular-nums"
              >
                {status.dayOfCycle}
              </span>
              <span className="text-[10px] font-medium text-ink-soft dark:text-[#9C9288] leading-none mt-0.5">
                {t.inicio.ofLabel} {status.cycleLength}
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <span
              id="cycle-phase-badge"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold ${status.phase.softBgClass} ${status.phase.textColorClass}`}
            >
              <span className="inline-block animate-nexo-float">{status.phase.emoji}</span>
              <span>{phaseCopy.label}</span>
            </span>
            <p className="text-[12.5px] font-semibold text-ink dark:text-[#E7E0D8] mt-2">
              {phaseCopy.energyLevel}
            </p>
            {stage === 'perimenopause' ? (
              <p className="text-[11.5px] text-amber dark:text-amber-light mt-0.5 font-medium">
                {isEn
                  ? 'Variable cycles · estimate only (no late-period alerts).'
                  : 'Ciclos variables · estimación orientativa (sin alertas de retraso).'}
              </p>
            ) : (
              <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
                {t.inicio.nextPeriodPrefix}{' '}
                <strong className="text-ink dark:text-[#F4EFEA]">
                  {status.daysUntilNextPeriod} {t.inicio.daysWord}
                </strong>
                .
              </p>
            )}
          </div>
        </div>
      )}

      {/* Resumen inteligente de fechas y regularidad */}
      {!isWellnessOnly && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-2xl bg-cream/85 dark:bg-night-elevated/85 border border-line/60 dark:border-night-line px-2 py-2">
              <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                {isEn ? 'Next period' : 'Próxima regla'}
              </p>
              <p className="text-[12px] font-extrabold text-rose dark:text-rose-light mt-0.5 tabular-nums">
                {insights.nextPeriodDateLabel ? `~${insights.nextPeriodDateLabel}` : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-cream/85 dark:bg-night-elevated/85 border border-line/60 dark:border-night-line px-2 py-2">
              <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                {isEn ? 'Fertile est.' : 'Ventana fértil'}
              </p>
              <p className="text-[11px] font-extrabold text-sage dark:text-sage-light mt-0.5 truncate">
                {insights.fertileRangeLabel ?? '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-cream/85 dark:bg-night-elevated/85 border border-line/60 dark:border-night-line px-2 py-2">
              <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                {isEn ? 'Regularity' : 'Regularidad'}
              </p>
              <p className="text-[11px] font-extrabold text-ink dark:text-night-ink mt-0.5 truncate">
                {insights.regularityLabel}
              </p>
            </div>
          </div>

          {isOwner && insights.upcomingShift && (
            <div className="rounded-2xl bg-amber-soft/65 dark:bg-amber/15 border border-amber/30 px-3 py-2 text-[11.5px] text-ink dark:text-night-ink">
              <span className="font-bold text-amber dark:text-amber-light">
                {CYCLE_PHASES[insights.upcomingShift.nextPhaseId].emoji}{' '}
                {isEn
                  ? `In ${insights.upcomingShift.daysUntil}d → ${t.cyclePhases[insights.upcomingShift.nextPhaseId].label}`
                  : `En ${insights.upcomingShift.daysUntil} ${insights.upcomingShift.daysUntil === 1 ? 'día' : 'días'} → ${t.cyclePhases[insights.upcomingShift.nextPhaseId].label}`}
              </span>
              {insights.upcomingShift.topHistoricalSymptoms.length > 0 && (
                <span className="text-ink-soft dark:text-night-muted">
                  {' · '}
                  {isEn ? 'Usually noted: ' : 'Sueles notar: '}
                  {insights.upcomingShift.topHistoricalSymptoms
                    .map((sid) => getSymptomMeta(sid).labels[locale])
                    .join(', ')}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* PANEL DE PRIVACIDAD SELECTIVA (Solo Ella / owner) */}
      {isOwner && privacyOpen && (
        <div
          id="cycle-privacy-panel"
          className="rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line p-3.5 space-y-3"
        >
          <div>
            <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose" />
              {labels.privacyTitle}
            </p>
            <p className="text-[11px] text-ink-soft dark:text-[#A89F95] mt-0.5">
              {labels.privacyAlways} ({partnerName})
            </p>
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-[12.5px] font-semibold text-ink dark:text-[#E7E0D8] flex items-center gap-1.5">
              {cycle.privacy.shareSymptoms ? (
                <Eye className="w-4 h-4 text-sage" />
              ) : (
                <EyeOff className="w-4 h-4 text-ink-soft" />
              )}
              {labels.shareSymptomsLabel}
            </span>
            <input
              id="privacy-share-symptoms"
              type="checkbox"
              checked={cycle.privacy.shareSymptoms}
              onChange={(e) => updateCyclePrivacy({ shareSymptoms: e.target.checked })}
              className="w-5 h-5 accent-rose"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-[12.5px] font-semibold text-ink dark:text-[#E7E0D8] flex items-center gap-1.5">
              {cycle.privacy.shareNotes ? (
                <Eye className="w-4 h-4 text-sage" />
              ) : (
                <EyeOff className="w-4 h-4 text-ink-soft" />
              )}
              {labels.shareNotesLabel}
            </span>
            <input
              id="privacy-share-notes"
              type="checkbox"
              checked={cycle.privacy.shareNotes}
              onChange={(e) => updateCyclePrivacy({ shareNotes: e.target.checked })}
              className="w-5 h-5 accent-rose"
            />
          </label>

          {intimate.enabled && (
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[12.5px] font-semibold text-ink dark:text-[#E7E0D8] flex items-center gap-1.5">
                {intimate.shareSignal ? (
                  <Eye className="w-4 h-4 text-sage" />
                ) : (
                  <EyeOff className="w-4 h-4 text-ink-soft" />
                )}
                {isEn ? 'Share intimate daily signal' : 'Compartir disposición íntima del día'}
              </span>
              <input
                id="privacy-share-intimate-signal"
                type="checkbox"
                checked={intimate.shareSignal}
                onChange={(e) => updateIntimateConfig({ shareSignal: e.target.checked })}
                className="w-5 h-5 accent-rose"
              />
            </label>
          )}
        </div>
      )}

      {/* INTELIGENCIA ADAPTATIVA DEL CICLO (100% local, respeta privacidad) */}
      <div
        id="cycle-smart-coach-card"
        className="rounded-2xl bg-cream/75 dark:bg-night-elevated/75 border border-line/70 dark:border-night-line p-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11.5px] font-extrabold text-ink dark:text-night-ink flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-terracotta" />
            {isEn ? 'Nexo Smart Cycle' : 'Nexo Inteligente · Ciclo'}
          </p>
          {stage === 'regular' && (
            <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-night-surface text-[10px] font-bold text-ink-soft dark:text-night-muted border border-line/60 dark:border-night-line tabular-nums">
              {isEn
                ? `~${smartCoach.weightedCycleLength}d (±${smartCoach.confidenceDays}d)`
                : `~${smartCoach.weightedCycleLength}d (±${smartCoach.confidenceDays}d)`}
            </span>
          )}
        </div>

        {isOwner && smartCoach.personalSymptomAlerts.length > 0 && (
          <div className="space-y-1">
            {smartCoach.personalSymptomAlerts.map((alert) => (
              <p
                key={alert.symptomId}
                className="text-[11px] font-semibold rounded-xl bg-amber-soft/70 dark:bg-amber/15 border border-amber/30 px-2.5 py-1.5 text-ink dark:text-night-ink leading-snug"
              >
                🔎 {alert.message}
              </p>
            ))}
          </div>
        )}

        {(stage === 'menopause' || stage === 'perimenopause') && smartCoach.wellnessTrend30d && (
          <p className="text-[11px] text-ink-soft dark:text-night-muted leading-snug">
            📊 {smartCoach.wellnessTrend30d.summary}
          </p>
        )}

        <ul className="space-y-1 text-[11.5px] text-ink dark:text-[#EFE9E2] leading-snug">
          {(isOwner ? smartCoach.dailyCoachForHer : smartCoach.dailyCoachForPartner).map((tip) => (
            <li key={tip}>• {tip}</li>
          ))}
        </ul>
      </div>

      {/* ESPACIO «ÍNTIMO HOY» (100% opt-in, respeta modo discreto y bloqueo biométrico) */}
      {intimate.enabled && (
        <div
          id="cycle-intimate-card"
          className="rounded-2xl bg-rose-soft/35 dark:bg-rose/10 border border-rose/20 dark:border-rose/25 overflow-hidden"
        >
          <button
            id="cycle-intimate-toggle-btn"
            type="button"
            onClick={() => setIntimateOpen((v) => !v)}
            aria-expanded={intimateOpen}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left active:bg-rose-soft/50 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-rose-soft dark:bg-rose/25 flex items-center justify-center shrink-0">
                {(intimate.discreetMode && !intimateOpen) || privacyLock.isLockedPrivateZone ? (
                  <Lock className="w-3.5 h-3.5 text-rose dark:text-rose-light" />
                ) : (
                  <Heart className="w-3.5 h-3.5 text-rose dark:text-rose-light" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-ink dark:text-night-ink truncate">
                  {intimate.discreetMode && !intimateOpen
                    ? isEn
                      ? 'Intimate space · Tap to open'
                      : 'Espacio íntimo · Tocar para abrir'
                    : isEn
                    ? 'Intimate today'
                    : 'Íntimo hoy'}
                </p>
                {!(intimate.discreetMode && !intimateOpen) && !privacyLock.isLockedPrivateZone && (
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted truncate">
                    {INTIMATE_TONE_META[intimate.tone].emoji} {INTIMATE_TONE_META[intimate.tone].label[locale]} · {intimateGuidance.headline}
                  </p>
                )}
              </div>
            </div>
            {intimateOpen ? (
              <ChevronUp className="w-4 h-4 text-ink-soft shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
            )}
          </button>

          {intimateOpen && privacyLock.isLockedPrivateZone && (
            <div className="p-3 border-t border-rose/15 dark:border-rose/20">
              <PrivacyLockGate
                mode="inline"
                locked
                config={privacyLock.config}
                title={isEn ? 'Unlock Intimate space' : 'Desbloquea Espacio íntimo'}
                onUnlocked={privacyLock.unlock}
              />
            </div>
          )}

          {intimateOpen && !privacyLock.isLockedPrivateZone && (
            <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-rose/15 dark:border-rose/20">
              {/* Termómetro rápido para ella (owner) o señal compartida para él */}
              {isOwner ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                    {isEn ? 'How am I feeling today? (optional)' : '¿Cómo estoy hoy? (opcional)'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESIRE_LEVEL_ORDER.map((lvl) => {
                      const meta = DESIRE_LEVEL_META[lvl];
                      const active = todayDesire === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCycleDesireLevel(todayISO, active ? undefined : lvl)}
                          className={`px-2.5 py-2 rounded-xl border text-[11.5px] font-bold text-left transition-all active:scale-95 ${
                            active
                              ? meta.badgeClass
                              : 'bg-white/80 dark:bg-night-surface border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted'
                          }`}
                        >
                          {meta.emoji} {meta.label[locale]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                intimate.shareSignal && todayDesire && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${DESIRE_LEVEL_META[todayDesire].badgeClass}`}
                  >
                    <span>{DESIRE_LEVEL_META[todayDesire].emoji}</span>
                    <span>
                      {getShortName(cycleOwner.name)}: {DESIRE_LEVEL_META[todayDesire].partnerLabel[locale]}
                    </span>
                  </div>
                )
              )}

              <p className="text-[11.5px] text-ink-soft dark:text-night-muted leading-snug">
                {intimateGuidance.hormoneContext}
              </p>

              <div className="rounded-xl bg-white/85 dark:bg-night-surface border border-line/60 dark:border-night-line p-2.5 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-rose dark:text-rose-light">
                  {isOwner
                    ? isEn
                      ? 'For you today'
                      : 'Para ti hoy'
                    : isEn
                    ? 'How to show up today'
                    : 'Cómo acompañarla hoy'}
                </p>
                <p className="text-[12px] text-ink dark:text-night-ink leading-snug">
                  {isOwner ? intimateGuidance.herTip : intimateGuidance.partnerTip}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
                  {isEn ? 'Ideas for today' : 'Ideas para hoy'}
                </p>
                <ul className="space-y-1">
                  {intimateGuidance.ideas.map((idea) => (
                    <li
                      key={idea}
                      className="text-[12px] text-ink dark:text-night-ink flex items-start gap-1.5 leading-snug"
                    >
                      <span className="text-rose shrink-0">•</span>
                      <span>{idea}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {!isOwner && (
                <p className="text-[11px] text-ink-soft dark:text-night-muted leading-snug">
                  <strong className="text-ink dark:text-night-ink">
                    {isEn ? 'Avoid: ' : 'Evitar: '}
                  </strong>
                  {intimateGuidance.avoidTip}
                </p>
              )}

              {intimateGuidance.symptomNote && (
                <p className="text-[11px] rounded-xl bg-amber-soft/75 dark:bg-amber/15 border border-amber/25 px-2.5 py-1.5 text-[#7A4D09] dark:text-[#F2C97D] leading-snug">
                  {intimateGuidance.symptomNote}
                </p>
              )}

              {intimateGuidance.fertileNotice && (
                <p className="text-[10.5px] text-ink-soft dark:text-night-muted italic leading-snug">
                  ℹ️ {intimateGuidance.fertileNotice}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* VISTA PAREJA (Él): Consejo del día + Ideas rápidas + Respeto a la privacidad */}
      {!isOwner ? (
        <div className="space-y-3">
          <div
            id="cycle-partner-translator"
            className={`rounded-2xl p-3.5 space-y-2.5 ${stage !== 'regular' ? stageMeta.softBgClass : status.phase.softBgClass}`}
          >
            <div className="flex items-center gap-1.5">
              <Sparkles className={`w-4 h-4 ${stage !== 'regular' ? stageMeta.textColorClass : status.phase.textColorClass}`} />
              <p className={`text-[12.5px] font-bold ${stage !== 'regular' ? stageMeta.textColorClass : status.phase.textColorClass}`}>
                {labels.adviceOfDay} · {stage !== 'regular' ? stageCopy.partnerTipTitle : phaseCopy.partnerTipTitle}
              </p>
            </div>
            <p className="text-[12.5px] text-ink dark:text-[#EFE9E2] leading-relaxed">
              {stage !== 'regular' ? stageCopy.partnerTipBody : phaseCopy.partnerTipBody}
            </p>
            <div className="rounded-xl bg-white/55 dark:bg-black/20 px-2.5 py-1.5 text-[11.5px] text-ink dark:text-[#F4EFEA]">
              <strong className="text-ink dark:text-white">
                {isEn ? 'Next 7 days: ' : 'Próximos 7 días: '}
              </strong>
              {insights.sevenDayOutlookHim}
            </div>
            {hasToughSymptomsToday && (
              <p className="text-[11.5px] font-semibold text-ink/90 dark:text-[#F4EFEA] bg-white/55 dark:bg-black/20 rounded-xl px-2.5 py-1.5">
                💛 {labels.extraSymptomNudge}
              </p>
            )}
            {stage === 'regular' ? (
              <div className="grid grid-cols-1 gap-2 pt-0.5">
                <div className="rounded-xl bg-white/60 dark:bg-black/20 p-2.5 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-wide text-sage dark:text-sage-light">
                    {isEn ? 'What helps most' : 'Lo que más ayuda'}
                  </p>
                  <ul className="space-y-0.5 text-[11.5px] text-ink dark:text-[#EFE9E2]">
                    {phaseGuide.whatHelps.map((tip) => (
                      <li key={tip}>• {tip}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-white/50 dark:bg-black/15 p-2.5 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-wide text-rose dark:text-rose-light">
                    {isEn ? 'Better to avoid' : 'Qué conviene evitar'}
                  </p>
                  <ul className="space-y-0.5 text-[11.5px] text-ink dark:text-[#EFE9E2]">
                    {phaseGuide.whatToAvoid.map((tip) => (
                      <li key={tip}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="pt-0.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-[#C5BBB0] mb-1.5">
                  {labels.supportIdeasTitle}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {stageCopy.partnerIdeas.map((idea) => (
                    <span
                      key={idea}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/80 dark:bg-black/25 text-ink dark:text-[#F4EFEA]"
                    >
                      {idea}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {phaseGuide.quickGiftItem && (stage !== 'regular' || status.phase.id !== 'follicular') && (
              <button
                type="button"
                onClick={() => {
                  const g = phaseGuide.quickGiftItem!;
                  addShoppingItem({
                    name: g.name,
                    emoji: g.emoji,
                    category: g.category,
                    inCart: true,
                    note: isEn ? `Thoughtful gesture for ${cycleOwner.name}` : `Detalle para ${getShortName(cycleOwner.name)}`,
                  });
                  pushToast(
                    isEn ? `Added "${g.name}" to Market` : `Añadido «${g.name}» al Mercado`,
                    { emoji: g.emoji, tone: 'success' }
                  );
                }}
                className="w-full h-9 rounded-full bg-white/90 dark:bg-night-surface border border-line/70 dark:border-night-line text-[11.5px] font-bold text-ink dark:text-night-ink flex items-center justify-center gap-1.5 nexo-tactile"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-terracotta" />
                {isEn
                  ? `Add gesture to Market: ${phaseGuide.quickGiftItem.emoji} ${phaseGuide.quickGiftItem.name}`
                  : `Añadir detalle al Mercado: ${phaseGuide.quickGiftItem.emoji} ${phaseGuide.quickGiftItem.name}`}
              </button>
            )}
          </div>

          {/* Mini-guía educativa desplegable para entender las 4 fases */}
          {!isWellnessOnly && (
            <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated/70 border border-line/60 dark:border-night-line px-3.5 py-2.5">
              <button
                type="button"
                onClick={() => setPhasesGuideOpen((v) => !v)}
                className="w-full flex items-center justify-between text-[12px] font-bold text-ink dark:text-night-ink"
              >
                <span>{isEn ? 'Understand the 4 phases' : 'Entender las 4 fases'}</span>
                {phasesGuideOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {phasesGuideOpen && (
                <div className="mt-2.5 space-y-2">
                  {PHASE_ORDER.map((pid) => {
                    const pm = CYCLE_PHASES[pid];
                    const pg = CYCLE_PHASE_GUIDE[pid][locale];
                    return (
                      <div key={pid} className="rounded-xl bg-white dark:bg-night-surface p-2.5 space-y-0.5">
                        <p className={`text-[11.5px] font-bold ${pm.textColorClass}`}>
                          {pm.emoji} {t.cyclePhases[pid].label}
                        </p>
                        <p className="text-[11px] text-ink-soft dark:text-night-muted leading-snug">
                          {pg.hormones}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Síntomas compartidos vs privados */}
          {cycle.privacy.shareSymptoms ? (
            todayLog && todayLog.symptoms.length > 0 ? (
              <div id="partner-shared-symptoms" className="rounded-2xl bg-cream dark:bg-night-elevated p-3 space-y-2">
                <p className="text-[11.5px] font-bold text-ink-soft dark:text-night-muted flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-sage dark:text-sage-light" />
                  {labels.partnerTodaySymptoms} ({getShortName(cycleOwner.name)})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {todayLog.symptoms.map((sid) => {
                    const meta = getSymptomMeta(sid);
                    return (
                      <span
                        key={sid}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11.5px] font-semibold text-ink dark:text-[#F4EFEA]"
                      >
                        <span>{meta.emoji}</span>
                        <span>{meta.labels[locale]}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : null
          ) : (
            <div
              id="partner-private-symptoms-notice"
              className="rounded-2xl bg-cream dark:bg-night-elevated px-3.5 py-2.5 flex items-center gap-2 text-[11.5px] font-medium text-ink-soft dark:text-[#A89F95]"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{labels.privateSymptomsMsg}</span>
            </div>
          )}

          {/* Nota compartida si está habilitada */}
          {cycle.privacy.shareNotes && todayLog?.note && (
            <div id="partner-shared-note" className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
              <p className="text-[11px] font-bold text-ink-soft dark:text-[#B6ACA2] mb-1">
                {labels.partnerTodayNote}
              </p>
              <p className="text-[12.5px] italic text-ink dark:text-[#EFE9E2]">“{todayLog.note}”</p>
            </div>
          )}
        </div>
      ) : (
        /* VISTA PROPIETARIA (Ella): Resumen + Guía de fase + Flujo + Registro rápido */
        <div className="space-y-3">
          {!isWellnessOnly && checkIn.shouldPromptEndCheckIn && (
            <div
              id="cycle-end-checkin-banner"
              className="rounded-2xl border border-rose/35 bg-rose-soft/80 dark:bg-rose/15 dark:border-rose/40 p-3.5 space-y-2.5"
            >
              <div className="space-y-0.5">
                <p className="text-[12.5px] font-bold text-rose dark:text-rose-light flex items-center gap-1.5">
                  <span>🔔</span>
                  <span>{isEn ? 'How is your period today?' : '¿Cómo va tu periodo hoy?'}</span>
                </p>
                <p className="text-[11.5px] text-ink dark:text-[#EFE9E2] leading-snug">
                  {isEn
                    ? `Your estimated ~${checkIn.expectedDays} bleeding days have passed with no update yet.`
                    : `Se cumplieron los ~${checkIn.expectedDays} días que estima Nexo según tu historial y no hemos detectado cambios.`}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => endCurrentPeriod()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage text-white text-[11.5px] font-bold shadow-xs active:scale-95 transition-transform"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isEn ? 'It already ended' : 'Ya dejó de venir'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!todayLog?.isPeriodDay) toggleCyclePeriodDay(todayISO);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white dark:bg-night-surface border border-rose/40 text-rose dark:text-rose-light text-[11.5px] font-bold active:scale-95 transition-transform"
                >
                  <span>🩸</span>
                  <span>{isEn ? 'Still bleeding today' : 'Sigo con regla hoy'}</span>
                </button>
              </div>
            </div>
          )}

          {!isWellnessOnly && (
            <div className="rounded-2xl p-3.5 bg-cream dark:bg-night-elevated space-y-2.5">
              <p className="text-[12.5px] text-ink dark:text-[#E7E0D8] leading-relaxed">
                {stage === 'perimenopause' ? stageCopy.personalSummary : phaseCopy.personalSummary}
              </p>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setGuideOpen((v) => !v)}
                  className="text-[11.5px] font-bold text-terracotta dark:text-terracotta-light inline-flex items-center gap-1"
                >
                  {isEn ? 'Phase guide today' : 'Guía de tu fase hoy'}
                  {guideOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {checkIn.isPeriodOpen ? (
                    <button
                      id="cycle-ended-today-btn"
                      type="button"
                      onClick={() => endCurrentPeriod()}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sage text-white text-[11.5px] font-bold shadow-xs active:scale-95 transition-transform"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Period ended' : 'Ya dejó de venir'}</span>
                    </button>
                  ) : checkIn.activeRecord?.endDate && checkIn.daysElapsed <= 12 ? (
                    <span
                      id="cycle-ended-badge"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[11px] font-bold tabular-nums"
                    >
                      <Check className="w-3 h-3" />
                      <span>
                        {isEn
                          ? `Ended (${checkIn.activeRecord.periodDays ?? effectivePeriodLen}d)`
                          : `Regla cerrada (${checkIn.activeRecord.periodDays ?? effectivePeriodLen}d)`}
                      </span>
                    </span>
                  ) : null}
                  <button
                    id="cycle-started-today-btn"
                    type="button"
                    onClick={startPeriodToday}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-rose text-white text-[11.5px] font-bold active:scale-95 transition-transform"
                  >
                    {t.inicio.startedToday}
                  </button>
                </div>
              </div>
              {guideOpen && (
                <div className="pt-2 border-t border-line/60 dark:border-night-line space-y-2 text-[11.5px]">
                  <p className="text-ink dark:text-[#EFE9E2]">
                    <strong className="text-rose dark:text-rose-light">
                      {isEn ? 'Body & hormones: ' : 'Cuerpo y hormonas: '}
                    </strong>
                    {phaseGuide.hormones}
                  </p>
                  <p className="text-ink dark:text-[#EFE9E2]">
                    <strong className="text-sage dark:text-sage-light">
                      {isEn ? 'Self-care: ' : 'Autocuidado: '}
                    </strong>
                    {phaseGuide.selfCare}
                  </p>
                  <p className="text-ink dark:text-[#EFE9E2]">
                    <strong className="text-amber dark:text-amber-light">
                      {isEn ? 'Food & movement: ' : 'Alimentación y movimiento: '}
                    </strong>
                    {phaseGuide.nutritionMove}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Registro rápido de síntomas y nota (para la fecha seleccionada) */}
          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated/70 border border-line/70 dark:border-night-line p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12.5px] font-bold text-ink dark:text-night-ink">
                {labels.todayLog} · <span className={isWellnessOnly ? 'text-sage dark:text-sage-light' : 'text-rose dark:text-rose-light'}>{selectedDateISO === todayISO ? (isEn ? 'Today' : 'Hoy') : selectedDateISO}</span>
              </span>
              {!isWellnessOnly && (
                <button
                  type="button"
                  onClick={() => toggleCyclePeriodDay(selectedDateISO)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${
                    selectedLog.isPeriodDay
                      ? 'bg-rose text-white border-rose shadow-xs'
                      : 'bg-white dark:bg-night-surface text-ink-soft dark:text-night-muted border-line dark:border-night-line hover:border-rose/50'
                  }`}
                >
                  🩸 {labels.periodDay}
                </button>
              )}
            </div>

            {/* Selector de intensidad de flujo cuando el día está marcado como periodo */}
            {!isWellnessOnly && selectedLog.isPeriodDay && (
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Flow intensity' : 'Intensidad del flujo'}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {CYCLE_FLOW_LEVELS.map((lv) => {
                    const active = selectedLog.flowLevel === lv.id;
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        onClick={() =>
                          setCycleFlowLevel(selectedDateISO, active ? undefined : lv.id)
                        }
                        className={`h-8 rounded-full text-[10.5px] font-bold border transition-all nexo-tactile flex items-center justify-center gap-0.5 ${
                          active
                            ? 'bg-rose text-white border-rose'
                            : 'bg-white dark:bg-night-surface text-ink-soft dark:text-night-muted border-line dark:border-night-line'
                        }`}
                      >
                        <span className="truncate">{lv.labels[locale]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Chips clicables de síntomas con indicación clara de despliegue */}
            {(() => {
              const PREVIEW_COUNT = 6;
              const visibleSymptoms = symptomsExpanded
                ? stageSymptoms
                : stageSymptoms.filter(
                    (sym, idx) => idx < PREVIEW_COUNT || selectedLog.symptoms.includes(sym.id)
                  );
              const hiddenCount = stageSymptoms.length - visibleSymptoms.length;
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                    <span>
                      {isEn ? 'Tap symptoms' : 'Toca síntomas'}
                      {selectedLog.symptoms.length > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-soft dark:bg-rose/25 text-rose dark:text-rose-light font-bold tabular-nums">
                          {selectedLog.symptoms.length} {isEn ? 'selected' : 'marcados'}
                        </span>
                      )}
                    </span>
                    {(hiddenCount > 0 || symptomsExpanded) && (
                      <button
                        id="cycle-symptoms-expand-btn"
                        type="button"
                        onClick={() => setSymptomsExpanded((v) => !v)}
                        className="inline-flex items-center gap-0.5 text-terracotta dark:text-terracotta-light font-bold hover:underline"
                      >
                        {symptomsExpanded
                          ? isEn
                            ? 'Show less'
                            : 'Ver menos'
                          : isEn
                          ? `+${hiddenCount} more`
                          : `+${hiddenCount} síntomas`}
                        {symptomsExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {visibleSymptoms.map((sym) => {
                      const active = selectedLog.symptoms.includes(sym.id);
                      return (
                        <button
                          key={sym.id}
                          id={`symptom-chip-${sym.id}`}
                          type="button"
                          onClick={() => toggleCycleSymptom(selectedDateISO, sym.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition-all active:scale-95 ${
                            active
                              ? isWellnessOnly
                                ? 'bg-sage text-white border-sage shadow-xs'
                                : 'bg-rose text-white border-rose shadow-xs'
                              : 'bg-white dark:bg-night-surface text-ink dark:text-night-ink border-line dark:border-night-line hover:border-rose/45'
                          }`}
                        >
                          <span>{sym.emoji}</span>
                          <span>{sym.labels[locale]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Nota breve del día */}
            <div className="flex gap-2">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={labels.dailyNotePlaceholder}
                className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
              />
              <button
                type="button"
                onClick={() => saveCycleDailyNote(selectedDateISO, noteDraft)}
                className="h-10 px-3.5 rounded-xl bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink text-[12px] font-bold shrink-0"
              >
                {labels.saveNote}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CALENDARIO MENSUAL COMPACTO (6 meses de predicción) */}
      <div className="border-t border-line/70 dark:border-night-line pt-3">
        <button
          type="button"
          onClick={() => setCalendarOpen((v) => !v)}
          className="w-full flex items-center justify-between text-left py-1"
        >
          <span className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-rose" />
            {labels.calendarTitle}
          </span>
          {calendarOpen ? (
            <ChevronUp className="w-4 h-4 text-ink-soft" />
          ) : (
            <ChevronDown className="w-4 h-4 text-ink-soft" />
          )}
        </button>

        {calendarOpen && (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={monthOffset <= -2}
                onClick={() => setMonthOffset((m) => Math.max(-2, m - 1))}
                aria-label="Mes anterior"
                className="w-8 h-8 rounded-full bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-ink dark:text-[#F4EFEA] disabled:opacity-35"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                {calendarData.title}
              </p>
              <button
                type="button"
                disabled={monthOffset >= 6}
                onClick={() => setMonthOffset((m) => Math.min(6, m + 1))}
                aria-label="Mes siguiente"
                className="w-8 h-8 rounded-full bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-ink dark:text-[#F4EFEA] disabled:opacity-35"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {(isEn ? WEEKDAYS_EN : WEEKDAYS_ES).map((d) => (
                <span key={d} className="text-[10px] font-bold text-ink-soft dark:text-[#9C9288] py-0.5">
                  {d}
                </span>
              ))}

              {calendarData.cells.map((cell, idx) => {
                if (!cell.dateISO || !cell.day) {
                  return <span key={`empty-${idx}`} />;
                }
                const overlay = getCycleDayOverlay(cell.dateISO, cycle, predictions);
                const isToday = cell.dateISO === todayISO;
                const isSelected = cell.dateISO === selectedDateISO && isOwner;
                const hasLog =
                  isOwner &&
                  Boolean(
                    cycle.dailyLogs?.[cell.dateISO]?.symptoms.length ||
                      cycle.dailyLogs?.[cell.dateISO]?.note
                  );

                let styleClass =
                  'bg-transparent text-ink dark:text-[#E7E0D8] hover:bg-cream-deep dark:hover:bg-night-elevated';
                if (overlay === 'period_actual') {
                  styleClass = 'bg-rose text-white font-bold';
                } else if (overlay === 'period_predicted') {
                  styleClass = 'bg-rose-soft dark:bg-rose/25 text-rose dark:text-[#F4B4C0] font-bold border border-dashed border-rose/50';
                } else if (overlay === 'ovulation') {
                  styleClass = 'bg-amber text-white font-bold';
                } else if (overlay === 'fertile') {
                  styleClass = 'bg-sage-soft dark:bg-sage/25 text-sage dark:text-[#9FD0C1] font-semibold';
                }

                return (
                  <button
                    key={cell.dateISO}
                    type="button"
                    onClick={() => isOwner && handleSelectDay(cell.dateISO!)}
                    className={`relative h-9 rounded-xl text-[12px] flex items-center justify-center transition-transform ${styleClass} ${
                      isToday ? 'ring-2 ring-ink/50 dark:ring-white/60' : ''
                    } ${isSelected ? 'scale-105 ring-2 ring-rose' : ''} ${
                      !isOwner ? 'cursor-default' : ''
                    }`}
                  >
                    <span>{cell.day}</span>
                    {hasLog && (
                      <span
                        className={`w-1 h-1 rounded-full absolute bottom-1 ${
                          overlay === 'period_actual' || overlay === 'ovulation'
                            ? 'bg-white'
                            : 'bg-rose'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Leyenda */}
            {isWellnessOnly ? (
              <div className="flex items-center justify-center pt-1 text-[10.5px] font-medium text-ink-soft dark:text-[#A89F95]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose" />{' '}
                  {isEn ? 'Day with wellness log' : 'Día con nota o síntoma registrado'}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-[10.5px] font-medium text-ink-soft dark:text-[#A89F95]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose" /> {labels.legendReal}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-soft border border-dashed border-rose" /> {labels.legendPred}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-sage-soft border border-sage/40" /> {labels.legendFertile}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber" /> {labels.legendOvulation}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DESPLEGABLE: HISTORIAL Y PATRONES (oculto si síntomas privados en vista Él) */}
      {(isOwner || cycle.privacy.shareSymptoms) && (
        <div className="border-t border-line/70 dark:border-night-line pt-3">
          <button
            id="cycle-patterns-btn"
            type="button"
            onClick={() => setPatternsOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left py-1"
          >
            <span className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sage" />
              {labels.patternsTitle}
            </span>
            {patternsOpen ? (
              <ChevronUp className="w-4 h-4 text-ink-soft" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-soft" />
            )}
          </button>

          {patternsOpen && (
            <div className="mt-3 space-y-2.5">
              {isWellnessOnly ? (
                <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated/80 p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-ink-soft dark:text-[#B6ACA2]">
                      {isEn ? 'Logged check-in days (90d)' : 'Días registrados (90d)'}
                    </span>
                    <span className="font-extrabold text-ink dark:text-[#F4EFEA] tabular-nums">
                      {wellnessSummary.totalLoggedDays}
                    </span>
                  </div>
                  {wellnessSummary.topSymptoms.length === 0 ? (
                    <p className="text-[11px] text-ink-soft dark:text-[#9C9288]">
                      {labels.noPatternsYet}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {wellnessSummary.topSymptoms.map((entry) => {
                        const sm = getSymptomMeta(entry.id);
                        return (
                          <span
                            key={entry.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface text-[11px] font-semibold text-ink dark:text-[#E7E0D8]"
                          >
                            {sm.emoji} {sm.labels[locale]}
                            <span className="text-sage dark:text-sage-light font-extrabold tabular-nums">
                              ×{entry.count}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-cream dark:bg-night-elevated px-3.5 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {labels.avgCycleLabel}
                      </span>
                      <span className="text-[13.5px] font-extrabold text-ink dark:text-[#F4EFEA] tabular-nums">
                        {patterns.averageCycleLength} {t.inicio.daysWord}
                        {patterns.recordedCyclesCount > 0 && (
                          <span className="text-[11px] font-medium text-ink-soft ml-1.5">
                            ({patterns.recordedCyclesCount} {labels.cyclesTracked})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold text-ink-soft dark:text-[#B6ACA2]">
                        {isEn ? 'Average bleeding' : 'Sangrado medio'}
                      </span>
                      <span className="font-bold text-rose dark:text-rose-light tabular-nums">
                        ~{effectivePeriodLen} {t.inicio.daysWord}
                        {patterns.isAutoPeriodLength && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[9.5px] font-bold">
                            {isEn ? 'auto' : 'auto'}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light font-bold">
                        {insights.regularityLabel}
                      </span>
                      {insights.minLength !== null && insights.maxLength !== null && (
                        <span className="text-ink-soft dark:text-night-muted font-semibold tabular-nums">
                          {isEn
                            ? `Range: ${insights.minLength}–${insights.maxLength} days`
                            : `Rango: ${insights.minLength}–${insights.maxLength} días`}
                        </span>
                      )}
                    </div>
                    {insights.recentCycles.length > 0 && (
                      <div className="pt-1.5 border-t border-line/60 dark:border-night-line flex flex-wrap gap-1.5">
                        {insights.recentCycles.map((rc) => (
                          <span
                            key={rc.startDate}
                            className="px-2 py-0.5 rounded-full bg-white dark:bg-night-surface text-[10.5px] font-semibold text-ink dark:text-night-ink tabular-nums"
                          >
                            {rc.startDate.slice(5)}
                            {rc.lengthDays ? ` · ${rc.lengthDays}d` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PHASE_ORDER.map((pid) => {
                      const list = patterns.topSymptomsByPhase[pid];
                      const meta = CYCLE_PHASES[pid];
                      return (
                        <div
                          key={pid}
                          className="rounded-2xl bg-cream/70 dark:bg-night-elevated/70 p-2.5 space-y-1.5"
                        >
                          <p className={`text-[11.5px] font-bold flex items-center gap-1 ${meta.textColorClass}`}>
                            <span>{meta.emoji}</span>
                            <span>{t.cyclePhases[pid].label}</span>
                          </p>
                          {list.length === 0 ? (
                            <p className="text-[10.5px] text-ink-soft dark:text-[#9C9288]">
                              {labels.noPatternsYet}
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {list.map((entry) => {
                                const sm = getSymptomMeta(entry.id);
                                return (
                                  <span
                                    key={entry.id}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-night-surface text-[10.5px] font-semibold text-ink dark:text-[#E7E0D8]"
                                  >
                                    {sm.emoji} {sm.labels[locale]}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal ajustes de ciclo / etapa */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={isEn ? 'Cycle & wellness stage' : 'Ajustes y etapa actual'}
        subtitle={cycleOwner.name}
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12px] font-bold text-ink-soft dark:text-[#B6ACA2]">
              {isEn ? 'Current stage' : 'Etapa actual'}
            </label>
            <div className="grid grid-cols-1 gap-2">
              {STAGE_ORDER.map((sid) => {
                const sm = CYCLE_STAGE_META[sid];
                const sc = sm.copy[locale];
                const active = stageDraft === sid;
                return (
                  <button
                    key={sid}
                    id={`cycle-stage-option-${sid}`}
                    type="button"
                    onClick={() => setStageDraft(sid)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all nexo-tactile flex items-start gap-2.5 ${
                      active
                        ? 'border-sage bg-sage-soft/70 dark:bg-sage/20'
                        : 'border-line dark:border-night-line bg-white dark:bg-night-elevated'
                    }`}
                  >
                    <span className="text-[20px] leading-none mt-0.5">{sm.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                        {sc.label}
                      </p>
                      <p className="text-[11px] text-ink-soft dark:text-[#A89F95] mt-0.5">
                        {sc.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {(stageDraft === 'regular' || stageDraft === 'perimenopause') && (
            <>
              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
                  {t.nosotros.lastPeriodLabel}
                </label>
                <input
                  id="cycle-last-period-input"
                  type="date"
                  required
                  value={lastPeriodDraft}
                  onChange={(e) => setLastPeriodDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
                    {t.nosotros.cycleLengthLabel}
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={45}
                    value={cycleLenDraft}
                    onChange={(e) => setCycleLenDraft(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-[#F4EFEA]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
                    {labels.legendReal} ({t.inicio.daysWord})
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={periodLenDraft}
                    onChange={(e) => setPeriodLenDraft(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-[#F4EFEA]"
                  />
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted mt-1 leading-tight">
                    {isEn
                      ? 'Auto-adjusts from your recent ended periods.'
                      : 'Se ajusta automáticamente según tus últimos periodos cerrados.'}
                  </p>
                </div>
              </div>
            </>
          )}

          <button
            id="cycle-save-btn"
            type="submit"
            className="w-full h-12 rounded-2xl bg-sage text-white font-bold text-[14px]"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>
    </section>
  );
}
