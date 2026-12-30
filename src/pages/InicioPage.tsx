import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarHeart,
  Check,
  ChevronRight,
  Heart,
  MessageCircleHeart,
  Pencil,
  Plus,
  Search,
  ShoppingBasket,
  Wallet,
  X,
} from 'lucide-react';
import { useNexo } from '../context/useNexo';
import {
  CUSTOM_MOOD_EMOJIS,
  encodeCustomMood,
  QUICK_MOOD_IDS,
  resolveMoodDisplay,
  searchMoods,
} from '../data/moods';
import {
  pickRandomUnanswered,
  QUESTION_BANK,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../data/questionBank';
import { formatCountdownText } from '../i18n/translations';
import type { CasaSubTab, MainTab, QuestionAnswer, UserId } from '../types/nexo';
import { formatRelativeTimeEs, getCountdownDays } from '../utils/dates';
import {
  calculateJointFundSummary,
  formatMoney,
  getCurrentYearMonth,
  getVisibleExpenses,
} from '../utils/finance';
import { getShortName } from '../utils/names';
import {
  calculateCycleStatus,
  computeCycleInsights,
  CYCLE_STAGE_META,
} from '../utils/cycle';
import { CareTasksCard } from '../components/inicio/CareTasksCard';
import { CycleModule } from '../components/inicio/CycleModule';
import { QuestionFlowModal } from '../components/questions/QuestionFlowModal';
import { Modal } from '../components/ui/Modal';

const CUSTOM_MOODS_STORAGE_KEY = 'nexo_custom_moods_v1';

function loadSavedCustomMoods(): string[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_MOODS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && v.startsWith('custom|'))
      : [];
  } catch {
    return [];
  }
}

function saveCustomMoods(list: string[]): void {
  try {
    window.localStorage.setItem(CUSTOM_MOODS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Silencioso
  }
}

interface InicioPageProps {
  onNavigateTab: (tab: MainTab) => void;
  onNavigateCasa: (sub: CasaSubTab) => void;
}

export function InicioPage({ onNavigateTab, onNavigateCasa }: InicioPageProps) {
  const { t, locale, state, activeUser, partnerUser, setMood } = useNexo();
  const isEn = locale === 'en';

  const activeMoodEntry = state.moods[state.activeUserId];
  const activeMoodIds = useMemo(
    () =>
      activeMoodEntry.moodIds?.length > 0
        ? activeMoodEntry.moodIds
        : [activeMoodEntry.moodId],
    [activeMoodEntry.moodId, activeMoodEntry.moodIds]
  );

  // Modal de emociones múltiples + buscador + creación custom
  const [moodModalOpen, setMoodModalOpen] = useState(false);
  const [selectedMoods, setSelectedMoods] = useState<string[]>(activeMoodIds);
  const [moodNote, setMoodNote] = useState(activeMoodEntry.note);
  const [moodQuery, setMoodQuery] = useState('');
  const [customPresets, setCustomPresets] = useState<string[]>(() => loadSavedCustomMoods());
  const [customOpen, setCustomOpen] = useState(false);
  const [customEmoji, setCustomEmoji] = useState('😤');
  const [customLabel, setCustomLabel] = useState('');

  // Preguntas + revisión / edición de respuestas contestadas
  const [questionOpen, setQuestionOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<QuestionAnswer | null>(null);
  const [answersListOpen, setAnswersListOpen] = useState(false);
  const [promptSeed, setPromptSeed] = useState(0);

  const myAnswers = useMemo(
    () => state.questionAnswers[state.activeUserId] ?? [],
    [state.activeUserId, state.questionAnswers]
  );

  const questionMap = useMemo(() => {
    const map = new Map<string, BankQuestion>();
    for (const q of QUESTION_BANK) map.set(q.id, q);
    return map;
  }, []);

  const answeredSet = useMemo(
    () => new Set(myAnswers.map((q) => q.questionId)),
    [myAnswers]
  );

  const suggestedQuestion: BankQuestion | undefined = useMemo(() => {
    void promptSeed;
    return pickRandomUnanswered(answeredSet, 1)[0];
  }, [answeredSet, promptSeed]);

  const filteredCatalog = useMemo(
    () => searchMoods(moodQuery, locale),
    [locale, moodQuery]
  );

  const filteredCustomPresets = useMemo(() => {
    const q = moodQuery.trim().toLowerCase();
    if (!q) return customPresets;
    return customPresets.filter((token) =>
      resolveMoodDisplay(token, locale).label.toLowerCase().includes(q)
    );
  }, [customPresets, locale, moodQuery]);

  const cartCount = state.shopping.filter((i) => i.inCart).length;

  const nextDate = useMemo(() => {
    const upcoming = state.importantDates
      .map((item) => ({ item, days: getCountdownDays(item) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] ?? null;
  }, [state.importantDates]);

  const showFinanceWidget = state.settings.finance.showFinanceTab !== false;
  const economySummary = useMemo(() => {
    if (!showFinanceWidget) return null;
    const fin = state.settings.finance;
    const mode = fin.financeMode ?? 'joint_and_personal';
    const currentMonth = getCurrentYearMonth();
    const visible = getVisibleExpenses(state.expenses, state.activeUserId);
    const monthExpenses = visible.filter(
      (e) => !e.isSettlement && e.date.slice(0, 7) === currentMonth
    );
    const joint = calculateJointFundSummary(
      visible,
      state.contributions ?? [],
      fin.jointAccount,
      currentMonth,
      { prorateCostco: Boolean(fin.prorateCostco) }
    );
    const personalTotal = monthExpenses
      .filter((e) => e.expenseScope === 'personal' || e.isPrivate)
      .reduce((sum, e) => sum + e.amount, 0);
    const householdTotal = monthExpenses
      .filter((e) => e.expenseScope !== 'personal' && !e.isPrivate)
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      mode,
      discreet: Boolean(fin.discreetMode),
      currency: state.settings.currency,
      jointName: fin.jointAccount.name,
      remainingCushion: joint.remainingCushion,
      committedFixedTotal: joint.committedFixedTotal,
      jointVariableSpent: joint.jointVariableSpent,
      pendingReimbursementsCount: joint.pendingReimbursements.length,
      personalTotal,
      householdTotal,
    };
  }, [
    showFinanceWidget,
    state.activeUserId,
    state.contributions,
    state.expenses,
    state.settings.currency,
    state.settings.finance,
  ]);

  const [todayDate] = useState(() => new Date());
  const [greeting] = useState<'morning' | 'afternoon' | 'evening'>(() => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 20 ? 'afternoon' : 'evening';
  });

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat(t.dateLocale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(todayDate),
    [t.dateLocale, todayDate]
  );

  const cycle = state.settings.cycle;
  const isCycleOwner = state.activeUserId === cycle.ownerId;
  const cycleQuick = useMemo(() => {
    if (!cycle.enabled) return null;
    const stage = cycle.stage ?? 'regular';
    const stageMeta = CYCLE_STAGE_META[stage];
    const stageCopy = stageMeta.copy[locale];
    const isWellness = stage === 'menopause' || stage === 'paused';
    const status = calculateCycleStatus(cycle);
    const insights = computeCycleInsights(cycle, locale);
    const phaseLabel = t.cyclePhases[status.phase.id].label;
    return {
      isWellness,
      stage,
      stageLabel: stageCopy.label,
      stageEmoji: stageMeta.emoji,
      phaseEmoji: status.phase.emoji,
      phaseLabel,
      dayOfCycle: status.dayOfCycle,
      nextPeriodDateLabel: insights.nextPeriodDateLabel,
      softBg: isWellness ? stageMeta.softBgClass : status.phase.softBgClass,
      textCls: isWellness ? stageMeta.textColorClass : status.phase.textColorClass,
      outlook: isCycleOwner ? insights.sevenDayOutlookHer : insights.sevenDayOutlookHim,
    };
  }, [cycle, isCycleOwner, locale, t.cyclePhases]);

  const scrollToCycle = () => {
    const el = document.getElementById('cycle-module');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openMoodModal = () => {
    const current = state.moods[state.activeUserId];
    const ids = current.moodIds?.length > 0 ? current.moodIds : [current.moodId];
    setSelectedMoods(ids);
    setMoodNote(current.note);
    setMoodQuery('');
    setCustomOpen(false);
    setMoodModalOpen(true);
  };

  const toggleQuickMood = (id: string) => {
    const exists = activeMoodIds.includes(id);
    if (exists && activeMoodIds.length === 1) {
      return; // Siempre conservar al menos una emoción seleccionada
    }
    const next = exists ? activeMoodIds.filter((m) => m !== id) : [...activeMoodIds, id];
    setMood(state.activeUserId, next, activeMoodEntry.note);
  };

  const toggleModalMood = (id: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== id);
      }
      return [...prev, id];
    });
  };

  const handleAddCustomMood = () => {
    const clean = customLabel.trim();
    if (!clean) return;
    const token = encodeCustomMood(customEmoji, clean);
    if (!customPresets.includes(token)) {
      const nextPresets = [token, ...customPresets].slice(0, 20);
      setCustomPresets(nextPresets);
      saveCustomMoods(nextPresets);
    }
    setSelectedMoods((prev) => (prev.includes(token) ? prev : [...prev, token]));
    setCustomLabel('');
    setCustomOpen(false);
  };

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    setMood(state.activeUserId, selectedMoods, moodNote);
    setMoodModalOpen(false);
  };

  const greetingText = t.inicio[greeting];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Saludo cálido */}
      <section className="px-1 pt-0.5">
        <p className="text-[12px] font-semibold capitalize text-ink-soft dark:text-night-muted">
          {todayFormatted}
        </p>
        <h2 className="text-[24px] font-extrabold tracking-tight text-ink dark:text-night-ink leading-tight mt-0.5">
          {greetingText}, {getShortName(activeUser.name, 14)} {activeUser.avatarEmoji}
        </h2>
        <p className="text-[13px] text-ink-soft dark:text-night-muted mt-0.5">
          {t.inicio.subtitle} {getShortName(partnerUser.name)} · {getShortName(activeUser.name)}.
        </p>
      </section>

      {/* Acceso rápido inteligente al Ciclo / Bienestar */}
      {cycleQuick && (
        <button
          id="inicio-cycle-quick-pill"
          type="button"
          onClick={scrollToCycle}
          className="w-full text-left rounded-[24px] nexo-glass-card border px-3.5 py-2.5 flex items-center justify-between gap-2.5 nexo-tactile"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-2xl shrink-0 flex items-center justify-center text-[18px] ${cycleQuick.softBg}`}
            >
              {cycleQuick.isWellness ? cycleQuick.stageEmoji : cycleQuick.phaseEmoji}
            </span>
            <div className="min-w-0">
              <p className={`text-[12px] font-extrabold leading-tight truncate ${cycleQuick.textCls}`}>
                {cycleQuick.isWellness
                  ? cycleQuick.stageLabel
                  : isCycleOwner
                  ? `${isEn ? 'Day' : 'Día'} ${cycleQuick.dayOfCycle} · ${cycleQuick.phaseLabel}`
                  : `${getShortName(state.users[cycle.ownerId].name)} · ${cycleQuick.phaseLabel}`}
                {!cycleQuick.isWellness && cycleQuick.nextPeriodDateLabel && isCycleOwner && (
                  <span className="text-ink-soft dark:text-night-muted font-semibold">
                    {' '}· ~{cycleQuick.nextPeriodDateLabel}
                  </span>
                )}
              </p>
              <p className="text-[11px] text-ink-soft dark:text-night-muted truncate mt-0.5">
                {cycleQuick.outlook}
              </p>
            </div>
          </div>
          <span className="shrink-0 px-2.5 py-1 rounded-full bg-cream-deep dark:bg-night-elevated text-[11px] font-bold text-ink dark:text-night-ink">
            {isCycleOwner ? (isEn ? 'Log today' : 'Registrar') : isEn ? 'Guide' : 'Ver guía'}
          </span>
        </button>
      )}

      {/* Grid adaptativo: 1 columna en móvil vertical, 2 columnas en tablet / escritorio */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start">
        <div className="space-y-4 sm:space-y-5">
          {/* Termómetro de Estado de Ánimo (Selección múltiple + buscador + custom) */}
          <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14.5px] font-bold text-ink dark:text-night-ink flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light flex items-center justify-center shrink-0">
                  <Heart className="w-3.5 h-3.5" />
                </span>
                {t.inicio.moodTitle}
              </h3>
              <button
                id="mood-edit-btn"
                type="button"
                onClick={openMoodModal}
                className="text-[11.5px] font-bold text-terracotta dark:text-terracotta-light px-3 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 hover:bg-terracotta/15 nexo-tactile shrink-0"
              >
                {t.inicio.changeMyMood}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(['A', 'B'] as UserId[]).map((uid) => {
                const u = state.users[uid];
                const entry = state.moods[uid];
                const ids = entry.moodIds?.length > 0 ? entry.moodIds : [entry.moodId];
                const isMe = uid === state.activeUserId;

                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={isMe ? openMoodModal : undefined}
                    title={u.name}
                    className={`text-left rounded-2xl p-2.5 sm:p-3 border transition-all flex flex-col justify-between min-h-[124px] ${
                      isMe
                        ? 'bg-cream dark:bg-night-elevated border-terracotta/30 hover:border-terracotta/55 active:scale-[0.98]'
                        : 'bg-cream/60 dark:bg-night-elevated/60 border-line/80 dark:border-night-line cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="flex items-center gap-1 min-w-0">
                        <span className="text-[15px] leading-none shrink-0">{u.avatarEmoji}</span>
                        <span className="text-[12.5px] font-bold text-ink dark:text-night-ink truncate">
                          {getShortName(u.name, 11)}
                        </span>
                      </span>
                      <span className="text-[10px] text-ink-soft dark:text-night-muted shrink-0 tabular-nums">
                        {formatRelativeTimeEs(entry.updatedAt)
                          .replace('Hace ', '')
                          .replace('Ahora mismo', 'Ahora')}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1.5 w-full">
                      <div className="flex flex-wrap gap-1">
                        {ids.map((tok) => {
                          const meta = resolveMoodDisplay(tok, locale);
                          return (
                            <span
                              key={tok}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold leading-snug ${meta.bgClass}`}
                            >
                              <span>{meta.emoji}</span>
                              <span className="truncate max-w-[100px]">{meta.label}</span>
                            </span>
                          );
                        })}
                      </div>
                      {entry.note ? (
                        <p className="text-[11px] text-ink-soft dark:text-night-muted line-clamp-2 leading-snug">
                          “{entry.note}”
                        </p>
                      ) : (
                        <p className="text-[10.5px] italic text-ink-soft/80 dark:text-night-muted/80">
                          {isMe ? t.inicio.noNoteMe : t.inicio.noNotePartner}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Barra rápida de selección múltiple con pista visual de scroll + botón siempre visible */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Quick tap · multi-select' : 'Toque rápido · elige varios'}
                </span>
                <button
                  id="mood-search-more-btn"
                  type="button"
                  onClick={openMoodModal}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-dashed border-terracotta/55 text-terracotta dark:text-terracotta-light bg-terracotta-soft/70 dark:bg-terracotta/18 hover:bg-terracotta-soft active:scale-95 transition-all shrink-0"
                >
                  <Search className="w-3 h-3" />
                  {isEn ? 'Search / +20' : 'Buscar / +20'}
                </button>
              </div>
              <div className="relative">
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pr-8">
                  {QUICK_MOOD_IDS.map((id) => {
                    const meta = resolveMoodDisplay(id, locale);
                    const active = activeMoodIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleQuickMood(id)}
                        className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition-all active:scale-95 ${
                          active
                            ? `${meta.bgClass} ${meta.activeRing}`
                            : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted hover:border-terracotta/45 hover:text-ink dark:hover:text-night-ink'
                        }`}
                      >
                        <span>{meta.emoji}</span>
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-0 bottom-0.5 w-8 bg-gradient-to-l from-white dark:from-night-surface to-transparent flex items-center justify-end"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-ink-soft/60 dark:text-night-muted/60" />
                </div>
              </div>
            </div>
          </section>

          {/* Resumen rápido (sube de prioridad antes de la pregunta periódica) */}
          <section className="grid grid-cols-2 gap-3 sm:gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateCasa('compra')}
              className="text-left rounded-[28px] nexo-glass-card border hover:border-terracotta/45 p-4 nexo-tactile flex flex-col justify-between min-h-[118px]"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light flex items-center justify-center">
                  <ShoppingBasket className="w-[19px] h-[19px]" />
                </span>
                <ArrowRight className="w-4 h-4 text-ink-soft dark:text-night-muted" />
              </div>
              <div className="mt-3">
                <p className="text-[24px] font-extrabold text-ink dark:text-night-ink leading-none tabular-nums">
                  {cartCount}
                </p>
                <p className="text-[12px] font-semibold text-ink-soft dark:text-night-muted mt-1 leading-tight">
                  {cartCount === 1 ? t.inicio.cartCardSingular : t.inicio.cartCardPlural}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('planes')}
              className="text-left rounded-[28px] nexo-glass-card border hover:border-sage/45 p-4 nexo-tactile flex flex-col justify-between min-h-[118px]"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light flex items-center justify-center text-[17px]">
                  {nextDate ? nextDate.item.emoji : <CalendarHeart className="w-[19px] h-[19px]" />}
                </span>
                <ArrowRight className="w-4 h-4 text-ink-soft dark:text-night-muted" />
              </div>
              <div className="mt-3 min-w-0">
                {nextDate ? (
                  <>
                    <p className="text-[13px] font-extrabold text-sage dark:text-sage-light leading-none">
                      {formatCountdownText(nextDate.days, locale)}
                    </p>
                    <p className="text-[12.5px] font-bold text-ink dark:text-night-ink mt-1 leading-tight line-clamp-2">
                      {nextDate.item.title}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[13px] font-bold text-ink dark:text-night-ink">
                      {t.inicio.noDatesTitle}
                    </p>
                    <p className="text-[11.5px] text-ink-soft dark:text-night-muted mt-1">{t.inicio.noDatesSub}</p>
                  </>
                )}
              </div>
            </button>
          </section>

          {/* Resumen rápido de Economía (pulsa para abrir la pestaña principal Economía) */}
          {economySummary && (
            <button
              id="inicio-economy-widget"
              type="button"
              onClick={() => onNavigateTab('economia')}
              className="w-full text-left rounded-[28px] nexo-glass-card border hover:border-sage/50 p-4 nexo-tactile flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-11 h-11 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light flex items-center justify-center shrink-0">
                  <Wallet className="w-[21px] h-[21px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted truncate">
                    {economySummary.mode === 'joint_and_personal'
                      ? `${economySummary.jointName} · ${isEn ? 'Remaining cushion' : 'Colchón del mes'}`
                      : economySummary.mode === 'simple_personal'
                      ? isEn
                        ? 'My pocket · This month'
                        : 'Mi bolsillo · Este mes'
                      : isEn
                      ? 'Household spend · This month'
                      : 'Gasto del hogar · Este mes'}
                  </p>
                  <p
                    className={`text-[22px] font-extrabold leading-tight tabular-nums ${
                      economySummary.mode === 'joint_and_personal' && economySummary.remainingCushion < 0
                        ? 'text-rose dark:text-rose-light'
                        : 'text-ink dark:text-night-ink'
                    }`}
                  >
                    {economySummary.discreet
                      ? '••••'
                      : formatMoney(
                          economySummary.mode === 'joint_and_personal'
                            ? economySummary.remainingCushion
                            : economySummary.mode === 'simple_personal'
                            ? economySummary.personalTotal
                            : economySummary.householdTotal,
                          economySummary.currency
                        )}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    {economySummary.mode === 'joint_and_personal' ? (
                      <>
                        <span className="px-2 py-0.5 rounded-full bg-cream-deep/80 dark:bg-night-elevated text-[10.5px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
                          {isEn ? 'Fixed' : 'Fijos'}:{' '}
                          {economySummary.discreet
                            ? '••'
                            : formatMoney(economySummary.committedFixedTotal, economySummary.currency)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-cream-deep/80 dark:bg-night-elevated text-[10.5px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
                          {isEn ? 'Var.' : 'Variable'}:{' '}
                          {economySummary.discreet
                            ? '••'
                            : formatMoney(economySummary.jointVariableSpent, economySummary.currency)}
                        </span>
                      </>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-cream-deep/80 dark:bg-night-elevated text-[10.5px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
                        {isEn ? 'Personal' : 'Personal'}:{' '}
                        {economySummary.discreet
                          ? '••'
                          : formatMoney(economySummary.personalTotal, economySummary.currency)}
                      </span>
                    )}
                    {economySummary.pendingReimbursementsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-soft dark:bg-amber/20 text-[10.5px] font-bold text-amber dark:text-amber-light">
                        {economySummary.pendingReimbursementsCount}{' '}
                        {isEn ? 'to settle' : 'pend.'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-soft dark:text-night-muted shrink-0" />
            </button>
          )}

          {/* Tarjeta periódica calmada: armoniza con el resto del Dashboard */}
          {suggestedQuestion && (
            <section className="rounded-[30px] nexo-glass-card border border-l-4 border-l-amber p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-amber dark:text-amber-light">
                  <MessageCircleHeart className="w-4 h-4" />
                  {t.inicio.questionCardTitle}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-soft dark:bg-amber/20 text-[10.5px] font-bold text-amber dark:text-amber-light">
                  <Bell className="w-2.5 h-2.5" />
                  {QUESTION_CATEGORY_LABELS[suggestedQuestion.category][locale]}
                </span>
              </div>

              <p className="text-[14px] font-bold text-ink dark:text-night-ink leading-snug">
                {suggestedQuestion.emoji} {suggestedQuestion.text[locale]}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  id="inicio-answer-question-btn"
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setQuestionOpen(true);
                  }}
                  className="h-9 px-4 rounded-xl bg-amber text-white text-[12.5px] font-bold hover:brightness-95 active:scale-95 transition-all"
                >
                  {t.inicio.answerBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptSeed((s) => s + 1)}
                  className="h-9 px-3 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink hover:bg-line/70 dark:hover:bg-night-line text-[12px] font-semibold transition-colors"
                >
                  {t.inicio.anotherQuestion}
                </button>
                {myAnswers.length > 0 && (
                  <button
                    id="inicio-review-answers-btn"
                    type="button"
                    onClick={() => setAnswersListOpen(true)}
                    className="h-9 px-3 rounded-xl bg-amber-soft/80 dark:bg-amber/20 text-amber dark:text-amber-light text-[12px] font-bold hover:bg-amber-soft transition-colors"
                  >
                    {isEn ? `My answers (${myAnswers.length})` : `Mis respuestas (${myAnswers.length})`}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Cuidados diarios (mascotas / hijos) */}
          <CareTasksCard />
        </div>

        {/* Columna derecha en tablet/escritorio; primero en móvil para la propietaria */}
        <div className={isCycleOwner ? 'order-first md:order-none' : ''}>
          <CycleModule />
        </div>
      </div>

      {/* Modal: Selector múltiple + buscador de emociones + emoción personalizada */}
      <Modal
        open={moodModalOpen}
        onClose={() => setMoodModalOpen(false)}
        title={t.inicio.moodModalTitle}
        subtitle={
          isEn
            ? 'Pick one or several emotions and leave a note'
            : 'Elige una o varias emociones a la vez y deja una nota'
        }
      >
        <form onSubmit={handleSaveMood} className="space-y-3.5">
          {/* Seleccionadas ahora */}
          <div className="flex flex-wrap gap-1.5">
            {selectedMoods.map((tok) => {
              const meta = resolveMoodDisplay(tok, locale);
              return (
                <button
                  key={tok}
                  type="button"
                  onClick={() => toggleModalMood(tok)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-bold border ${meta.bgClass} ${meta.activeRing}`}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.label}</span>
                  {selectedMoods.length > 1 && <X className="w-3 h-3 opacity-75" />}
                </button>
              );
            })}
          </div>

          {/* Buscador */}
          <div className="relative">
            <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="mood-search-input"
              type="text"
              value={moodQuery}
              onChange={(e) => setMoodQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search mood: angry, happy, hug, hungry...'
                  : 'Buscar emoción: molesto, bravo, feliz, abrazo...'
              }
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
            />
            {moodQuery && (
              <button
                type="button"
                onClick={() => setMoodQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Emociones personalizadas guardadas + catálogo amplio */}
          <div className="max-h-[210px] overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5">
            {filteredCustomPresets.map((tok) => {
              const meta = resolveMoodDisplay(tok, locale);
              const active = selectedMoods.includes(tok);
              return (
                <button
                  key={tok}
                  type="button"
                  onClick={() => toggleModalMood(tok)}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-[12px] font-bold transition-all ${
                    active
                      ? `${meta.bgClass} ${meta.activeRing}`
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[16px] leading-none">{meta.emoji}</span>
                    <span className="truncate">{meta.label}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}

            {filteredCatalog.map((opt) => {
              const active = selectedMoods.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  id={`mood-option-${opt.id}`}
                  type="button"
                  onClick={() => toggleModalMood(opt.id)}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-[12px] font-bold transition-all ${
                    active
                      ? `${opt.bgClass} ${opt.activeRing}`
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[16px] leading-none">{opt.emoji}</span>
                    <span className="truncate">{opt.labels[locale]}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Crear emoción propia */}
          {!customOpen ? (
            <button
              id="mood-create-custom-toggle"
              type="button"
              onClick={() => setCustomOpen(true)}
              className="text-[12px] font-bold text-terracotta inline-flex items-center gap-1 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              {isEn ? 'Create custom emotion' : 'Crear emoción propia'}
            </button>
          ) : (
            <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3 space-y-2 border border-line/80 dark:border-night-line">
              <div className="flex flex-wrap gap-1">
                {CUSTOM_MOOD_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setCustomEmoji(em)}
                    className={`w-8 h-8 rounded-lg text-[17px] border ${
                      customEmoji === em
                        ? 'bg-terracotta-soft border-terracotta'
                        : 'bg-white dark:bg-night-surface border-line dark:border-night-line'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  id="mood-custom-label-input"
                  type="text"
                  maxLength={28}
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder={isEn ? 'E.g. Proud, Homesick...' : 'Ej: Orgulloso/a, Antojo dulce...'}
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
                <button
                  id="mood-custom-add-btn"
                  type="button"
                  onClick={handleAddCustomMood}
                  className="h-9 px-3 rounded-xl bg-terracotta text-white text-[12px] font-bold shrink-0"
                >
                  {t.common.add}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1">
              {t.inicio.noteLabel}
            </label>
            <textarea
              rows={2}
              maxLength={120}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder={t.inicio.notePlaceholder}
              className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA] resize-none"
            />
          </div>

          <button
            id="mood-save-btn"
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {t.inicio.saveMood} ({selectedMoods.length})
          </button>
        </form>
      </Modal>

      {/* Modal: Revisar y editar respuestas contestadas */}
      <Modal
        open={answersListOpen}
        onClose={() => setAnswersListOpen(false)}
        title={isEn ? 'Answered questions' : 'Respuestas contestadas'}
        subtitle={
          isEn
            ? 'Review or edit any of your saved answers'
            : 'Revisa o modifica cualquiera de tus respuestas'
        }
      >
        <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-0.5">
          {myAnswers.length === 0 ? (
            <p className="text-[12.5px] text-ink-soft text-center py-4">
              {t.nosotros.noAnswersYet}
            </p>
          ) : (
            myAnswers.map((entry) => {
              const q = questionMap.get(entry.questionId);
              return (
                <div
                  key={entry.questionId}
                  className="rounded-2xl bg-cream dark:bg-night-elevated p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-terracotta">
                      {q?.emoji ?? '💬'} {QUESTION_CATEGORY_LABELS[entry.category][locale]}
                    </span>
                    {q && (
                      <button
                        type="button"
                        onClick={() => {
                          setAnswersListOpen(false);
                          setEditingEntry(entry);
                          setQuestionOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[10.5px] font-bold text-ink-soft hover:text-terracotta"
                      >
                        <Pencil className="w-2.5 h-2.5" />
                        {t.common.edit}
                      </button>
                    )}
                  </div>
                  <p className="text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2]">
                    {q ? q.text[locale] : entry.questionId}
                  </p>
                  <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                    “{entry.answer}”
                  </p>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      <QuestionFlowModal
        open={questionOpen}
        onClose={() => {
          setQuestionOpen(false);
          setEditingEntry(null);
          setPromptSeed((s) => s + 1);
        }}
        initialQuestion={
          editingEntry ? questionMap.get(editingEntry.questionId) ?? null : suggestedQuestion
        }
        mode={editingEntry ? 'edit' : 'continuous'}
        editingAnswer={editingEntry?.answer}
        editingSelectedOptions={editingEntry?.selectedOptions}
      />
    </div>
  );
}
