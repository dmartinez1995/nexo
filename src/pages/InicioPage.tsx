import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarHeart,
  Droplets,
  Heart,
  MessageCircleHeart,
  Settings2,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';
import { useNexo } from '../context/useNexo';
import { pickRandomUnanswered, QUESTION_CATEGORY_LABELS, type BankQuestion } from '../data/questionBank';
import { formatCountdownText } from '../i18n/translations';
import type { CasaSubTab, MainTab, MoodId, UserId } from '../types/nexo';
import { calculateCycleStatus } from '../utils/cycle';
import { formatLocalISO, formatRelativeTimeEs, getCountdownDays } from '../utils/dates';
import { QuestionFlowModal } from '../components/questions/QuestionFlowModal';
import { Modal } from '../components/ui/Modal';

interface MoodOption {
  id: MoodId;
  emoji: string;
  bgClass: string;
  activeRing: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    id: 'energia',
    emoji: '⚡',
    bgClass: 'bg-amber-soft dark:bg-amber/20 text-[#8F6115] dark:text-[#F4CB80]',
    activeRing: 'ring-2 ring-amber border-amber',
  },
  {
    id: 'cansado',
    emoji: '😴',
    bgClass: 'bg-cream-deep dark:bg-night-elevated text-[#57534E] dark:text-[#D1C8BE]',
    activeRing: 'ring-2 ring-ink-soft border-ink-soft',
  },
  {
    id: 'estresado',
    emoji: '😮‍💨',
    bgClass: 'bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-[#F5B09B]',
    activeRing: 'ring-2 ring-terracotta border-terracotta',
  },
  {
    id: 'mimoso',
    emoji: '🥰',
    bgClass: 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F0A6B3]',
    activeRing: 'ring-2 ring-rose border-rose',
  },
  {
    id: 'plan',
    emoji: '🎉',
    bgClass: 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]',
    activeRing: 'ring-2 ring-sage border-sage',
  },
  {
    id: 'espacio',
    emoji: '🫧',
    bgClass: 'bg-[#EEF1F4] dark:bg-[#252A30] text-[#4C5866] dark:text-[#BCC7D4]',
    activeRing: 'ring-2 ring-[#7C8B9B] border-[#7C8B9B]',
  },
];

function getMoodMeta(id: MoodId): MoodOption {
  return MOOD_OPTIONS.find((m) => m.id === id) ?? MOOD_OPTIONS[0];
}

interface InicioPageProps {
  onNavigateTab: (tab: MainTab) => void;
  onNavigateCasa: (sub: CasaSubTab) => void;
}

export function InicioPage({ onNavigateTab, onNavigateCasa }: InicioPageProps) {
  const { t, locale, state, activeUser, partnerUser, setMood, updateCycle } = useNexo();

  const [moodModalOpen, setMoodModalOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<MoodId>(state.moods[state.activeUserId].moodId);
  const [moodNote, setMoodNote] = useState(state.moods[state.activeUserId].note);

  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [cycleStartDraft, setCycleStartDraft] = useState(state.settings.cycle.lastPeriodStart);
  const [cycleLengthDraft, setCycleLengthDraft] = useState(String(state.settings.cycle.cycleLength));
  const [periodLengthDraft, setPeriodLengthDraft] = useState(String(state.settings.cycle.periodLength));

  // Pregunta aleatoria periódica para conocer más a la pareja / Trivia
  const [questionModalList, setQuestionModalList] = useState<BankQuestion[]>([]);
  const [questionOpen, setQuestionOpen] = useState(false);

  const answeredSet = useMemo(() => {
    const list = state.questionAnswers[state.activeUserId] ?? [];
    return new Set(list.map((q) => q.questionId));
  }, [state.activeUserId, state.questionAnswers]);

  const [promptSeed, setPromptSeed] = useState(0);
  const suggestedQuestion = useMemo(() => {
    // Re-roll cuando cambia seed o el usuario responde
    void promptSeed;
    return pickRandomUnanswered(answeredSet, 1)[0];
  }, [answeredSet, promptSeed]);

  const cartCount = state.shopping.filter((i) => i.inCart).length;

  const nextDate = useMemo(() => {
    const upcoming = state.importantDates
      .map((item) => ({ item, days: getCountdownDays(item) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] ?? null;
  }, [state.importantDates]);

  const cycleStatus = useMemo(
    () => calculateCycleStatus(state.settings.cycle),
    [state.settings.cycle]
  );

  const phaseCopy = t.cyclePhases[cycleStatus.phase.id];
  const isCycleOwner = state.activeUserId === state.settings.cycle.ownerId;
  const cycleOwner = state.users[state.settings.cycle.ownerId];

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

  const openMoodModal = () => {
    const current = state.moods[state.activeUserId];
    setSelectedMood(current.moodId);
    setMoodNote(current.note);
    setMoodModalOpen(true);
  };

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    setMood(state.activeUserId, selectedMood, moodNote);
    setMoodModalOpen(false);
  };

  const openCycleModal = () => {
    setCycleStartDraft(state.settings.cycle.lastPeriodStart);
    setCycleLengthDraft(String(state.settings.cycle.cycleLength));
    setPeriodLengthDraft(String(state.settings.cycle.periodLength));
    setCycleModalOpen(true);
  };

  const handleSaveCycle = (e: React.FormEvent) => {
    e.preventDefault();
    const cLen = Math.max(20, Math.min(45, Number(cycleLengthDraft) || 28));
    const pLen = Math.max(2, Math.min(10, Number(periodLengthDraft) || 5));
    updateCycle({
      lastPeriodStart: cycleStartDraft,
      cycleLength: cLen,
      periodLength: pLen,
    });
    setCycleModalOpen(false);
  };

  const openPromptQuestion = () => {
    if (!suggestedQuestion) return;
    setQuestionModalList([suggestedQuestion]);
    setQuestionOpen(true);
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - cycleStatus.progress);

  const greetingText = t.inicio[greeting];

  return (
    <div className="space-y-4">
      {/* Saludo cálido */}
      <section className="px-1 pt-0.5">
        <p className="text-[12px] font-semibold capitalize text-ink-soft dark:text-[#9C9288]">
          {todayFormatted}
        </p>
        <h2 className="text-[24px] font-extrabold tracking-tight text-ink dark:text-[#F4EFEA] leading-tight mt-0.5">
          {greetingText}, {activeUser.name} {activeUser.avatarEmoji}
        </h2>
        <p className="text-[13px] text-ink-soft dark:text-[#A89F95] mt-0.5">
          {t.inicio.subtitle} {partnerUser.name} · {activeUser.name}.
        </p>
      </section>

      {/* Termómetro de Estado de Ánimo */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose" />
            {t.inicio.moodTitle}
          </h3>
          <button
            id="mood-edit-btn"
            type="button"
            onClick={openMoodModal}
            className="text-[12px] font-bold text-terracotta px-2.5 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 active:scale-95 transition-transform"
          >
            {t.inicio.changeMyMood}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(['A', 'B'] as UserId[]).map((uid) => {
            const u = state.users[uid];
            const entry = state.moods[uid];
            const meta = getMoodMeta(entry.moodId);
            const isMe = uid === state.activeUserId;

            return (
              <button
                key={uid}
                type="button"
                onClick={isMe ? openMoodModal : undefined}
                className={`text-left rounded-2xl p-3 border transition-all flex flex-col justify-between min-h-[118px] ${
                  isMe
                    ? 'bg-cream dark:bg-night-elevated border-terracotta/30 active:scale-[0.98]'
                    : 'bg-cream/60 dark:bg-night-elevated/60 border-line/80 dark:border-night-line cursor-default'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[16px] leading-none">{u.avatarEmoji}</span>
                    <span className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] truncate">
                      {u.name}
                    </span>
                  </span>
                  <span className="text-[10px] text-ink-soft dark:text-[#9C9288] shrink-0">
                    {formatRelativeTimeEs(entry.updatedAt).replace('Hace ', '')}
                  </span>
                </div>

                <div className="mt-2.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold leading-none ${meta.bgClass}`}
                  >
                    <span>{meta.emoji}</span>
                    <span className="truncate">{t.moods[meta.id]}</span>
                  </span>
                  {entry.note ? (
                    <p className="text-[11.5px] text-ink-soft dark:text-[#BEB4A9] mt-2 line-clamp-2 leading-snug">
                      “{entry.note}”
                    </p>
                  ) : (
                    <p className="text-[11px] italic text-ink-soft/65 mt-2">
                      {isMe ? t.inicio.noNoteMe : t.inicio.noNotePartner}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-0.5 -mx-1 px-1">
          {MOOD_OPTIONS.map((opt) => {
            const active = state.moods[state.activeUserId].moodId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMood(state.activeUserId, opt.id, state.moods[state.activeUserId].note)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold border transition-all active:scale-95 ${
                  active
                    ? `${opt.bgClass} ${opt.activeRing}`
                    : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-[#B6ACA2]'
                }`}
              >
                <span>{opt.emoji}</span>
                <span>{t.moods[opt.id]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tarjeta periódica: Pregunta para conocerse mejor (base regalos + futura Trivia) */}
      {suggestedQuestion && (
        <section className="rounded-[26px] bg-amber-soft/70 dark:bg-amber/12 border border-amber/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#946212] dark:text-[#F4CB80]">
              <MessageCircleHeart className="w-4 h-4" />
              {t.inicio.questionCardTitle}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/75 dark:bg-black/25 text-[10px] font-bold text-[#946212] dark:text-[#F4CB80]">
              <Bell className="w-2.5 h-2.5" />
              {QUESTION_CATEGORY_LABELS[suggestedQuestion.category][locale]}
            </span>
          </div>

          <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
            {suggestedQuestion.emoji} {suggestedQuestion.text[locale]}
          </p>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              id="inicio-answer-question-btn"
              type="button"
              onClick={openPromptQuestion}
              className="h-9 px-4 rounded-xl bg-amber text-white text-[12.5px] font-bold active:scale-95 transition-transform"
            >
              {t.inicio.answerBtn}
            </button>
            <button
              type="button"
              onClick={() => setPromptSeed((s) => s + 1)}
              className="h-9 px-3 rounded-xl bg-white/75 dark:bg-black/20 text-ink dark:text-[#F4EFEA] text-[12px] font-semibold"
            >
              {t.inicio.anotherQuestion}
            </button>
          </div>
        </section>
      )}

      {/* Sincronización del Ciclo Menstrual */}
      {state.settings.cycle.enabled && (
        <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
              <Droplets className="w-4 h-4 text-rose" />
              {t.inicio.cycleTitle}
            </h3>
            <button
              id="cycle-edit-btn"
              type="button"
              onClick={openCycleModal}
              aria-label={t.inicio.cycleAdjust}
              className="flex items-center gap-1 text-[11.5px] font-semibold text-ink-soft dark:text-[#B6ACA2] px-2.5 py-1 rounded-full bg-cream-deep dark:bg-night-elevated hover:text-ink dark:hover:text-white transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {t.inicio.cycleAdjust}
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-[96px] h-[96px] shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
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
                  stroke={cycleStatus.phase.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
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
                  {cycleStatus.dayOfCycle}
                </span>
                <span className="text-[10px] font-medium text-ink-soft dark:text-[#9C9288] leading-none mt-0.5">
                  {t.inicio.ofLabel} {cycleStatus.cycleLength}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <span
                id="cycle-phase-badge"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold ${cycleStatus.phase.softBgClass} ${cycleStatus.phase.textColorClass}`}
              >
                <span>{cycleStatus.phase.emoji}</span>
                <span>{phaseCopy.label}</span>
              </span>
              <p className="text-[12px] font-semibold text-ink dark:text-[#E7E0D8] mt-2">
                {phaseCopy.energyLevel}
              </p>
              <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95] mt-0.5">
                {t.inicio.nextPeriodPrefix}{' '}
                <strong className="text-ink dark:text-[#F4EFEA]">
                  {cycleStatus.daysUntilNextPeriod} {t.inicio.daysWord}
                </strong>
                .
              </p>
            </div>
          </div>

          {!isCycleOwner ? (
            <div
              id="cycle-partner-translator"
              className={`rounded-2xl p-3.5 ${cycleStatus.phase.softBgClass}`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className={`w-3.5 h-3.5 ${cycleStatus.phase.textColorClass}`} />
                <p className={`text-[12px] font-bold ${cycleStatus.phase.textColorClass}`}>
                  {t.inicio.translatorPrefix} · {phaseCopy.partnerTipTitle}
                </p>
              </div>
              <p className="text-[12.5px] text-ink dark:text-[#EFE9E2] leading-relaxed">
                {phaseCopy.partnerTipBody}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {phaseCopy.partnerIdeas.map((idea) => (
                  <span
                    key={idea}
                    className="text-[10.5px] font-semibold px-2.5 py-1 rounded-full bg-white/75 dark:bg-black/25 text-ink dark:text-[#F4EFEA]"
                  >
                    {idea}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-3.5 bg-cream dark:bg-night-elevated space-y-2.5">
              <p className="text-[12.5px] text-ink dark:text-[#E7E0D8] leading-relaxed">
                {phaseCopy.personalSummary}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-ink-soft dark:text-[#9C9288]">
                  {t.inicio.ownerHint}
                </span>
                <button
                  type="button"
                  onClick={() => updateCycle({ lastPeriodStart: formatLocalISO(new Date()) })}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-rose text-white text-[11.5px] font-bold active:scale-95 transition-transform"
                >
                  {t.inicio.startedToday}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Resumen rápido */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateCasa('compra')}
          className="text-left rounded-[24px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[126px]"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta flex items-center justify-center">
              <ShoppingBasket className="w-[19px] h-[19px]" />
            </span>
            <ArrowRight className="w-4 h-4 text-ink-soft" />
          </div>
          <div className="mt-3">
            <p className="text-[24px] font-extrabold text-ink dark:text-[#F4EFEA] leading-none tabular-nums">
              {cartCount}
            </p>
            <p className="text-[12px] font-semibold text-ink-soft dark:text-[#A89F95] mt-1 leading-tight">
              {cartCount === 1 ? t.inicio.cartCardSingular : t.inicio.cartCardPlural}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('planes')}
          className="text-left rounded-[24px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[126px]"
        >
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage flex items-center justify-center text-[17px]">
              {nextDate ? nextDate.item.emoji : <CalendarHeart className="w-[19px] h-[19px]" />}
            </span>
            <ArrowRight className="w-4 h-4 text-ink-soft" />
          </div>
          <div className="mt-3 min-w-0">
            {nextDate ? (
              <>
                <p className="text-[13px] font-extrabold text-sage dark:text-[#9FD0C1] leading-none">
                  {formatCountdownText(nextDate.days, locale)}
                </p>
                <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] mt-1 leading-tight line-clamp-2">
                  {nextDate.item.title}
                </p>
              </>
            ) : (
              <>
                <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                  {t.inicio.noDatesTitle}
                </p>
                <p className="text-[11.5px] text-ink-soft mt-1">{t.inicio.noDatesSub}</p>
              </>
            )}
          </div>
        </button>
      </section>

      <Modal
        open={moodModalOpen}
        onClose={() => setMoodModalOpen(false)}
        title={t.inicio.moodModalTitle}
        subtitle={t.inicio.moodModalSub}
      >
        <form onSubmit={handleSaveMood} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const active = selectedMood === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMood(opt.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl border text-[12.5px] font-bold transition-all ${
                    active
                      ? `${opt.bgClass} ${opt.activeRing}`
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span className="text-[17px] leading-none">{opt.emoji}</span>
                  <span className="truncate">{t.moods[opt.id]}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.inicio.noteLabel}
            </label>
            <textarea
              rows={2}
              maxLength={120}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder={t.inicio.notePlaceholder}
              className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {t.inicio.saveMood}
          </button>
        </form>
      </Modal>

      <Modal
        open={cycleModalOpen}
        onClose={() => setCycleModalOpen(false)}
        title={t.inicio.cycleAdjust}
        subtitle={`${cycleOwner.name}`}
      >
        <form onSubmit={handleSaveCycle} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
              {t.nosotros.lastPeriodLabel}
            </label>
            <input
              id="cycle-last-period-input"
              type="date"
              required
              value={cycleStartDraft}
              onChange={(e) => setCycleStartDraft(e.target.value)}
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
                value={cycleLengthDraft}
                onChange={(e) => setCycleLengthDraft(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-[#B6ACA2] mb-1.5">
                {t.inicio.daysWord}
              </label>
              <input
                type="number"
                min={2}
                max={10}
                value={periodLengthDraft}
                onChange={(e) => setPeriodLengthDraft(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-[#F4EFEA]"
              />
            </div>
          </div>

          <button
            id="cycle-save-btn"
            type="submit"
            className="w-full h-12 rounded-2xl bg-rose text-white font-bold text-[14px]"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>

      <QuestionFlowModal
        open={questionOpen}
        onClose={() => {
          setQuestionOpen(false);
          setPromptSeed((s) => s + 1);
        }}
        questions={questionModalList}
        mode="single"
      />
    </div>
  );
}
