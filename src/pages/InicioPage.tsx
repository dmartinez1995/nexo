import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarHeart,
  Heart,
  MessageCircleHeart,
  ShoppingBasket,
} from 'lucide-react';
import { useNexo } from '../context/useNexo';
import {
  pickRandomUnanswered,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../data/questionBank';
import { formatCountdownText } from '../i18n/translations';
import type { CasaSubTab, MainTab, MoodId, UserId } from '../types/nexo';
import { formatRelativeTimeEs, getCountdownDays } from '../utils/dates';
import { CareTasksCard } from '../components/inicio/CareTasksCard';
import { CycleModule } from '../components/inicio/CycleModule';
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
  const { t, locale, state, activeUser, partnerUser, setMood } = useNexo();

  const [moodModalOpen, setMoodModalOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<MoodId>(state.moods[state.activeUserId].moodId);
  const [moodNote, setMoodNote] = useState(state.moods[state.activeUserId].note);

  const [questionOpen, setQuestionOpen] = useState(false);
  const [promptSeed, setPromptSeed] = useState(0);

  const answeredSet = useMemo(() => {
    const list = state.questionAnswers[state.activeUserId] ?? [];
    return new Set(list.map((q) => q.questionId));
  }, [state.activeUserId, state.questionAnswers]);

  const suggestedQuestion: BankQuestion | undefined = useMemo(() => {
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

      {/* Grid adaptativo: 1 columna en móvil vertical, 2 columnas en tablet / horizontal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          {/* Termómetro de Estado de Ánimo */}
          <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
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
                    onClick={() =>
                      setMood(state.activeUserId, opt.id, state.moods[state.activeUserId].note)
                    }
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

          {/* Tarjeta periódica: Pregunta rápida (sin mostrar total) */}
          {suggestedQuestion && (
            <section className="rounded-[26px] bg-amber-soft/70 dark:bg-amber/12 border border-amber/30 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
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
                  onClick={() => setQuestionOpen(true)}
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

          {/* Resumen rápido */}
          <section className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigateCasa('compra')}
              className="text-left rounded-[24px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[120px]"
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
              className="text-left rounded-[24px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 shadow-xs active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[120px]"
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

          {/* Cuidados diarios (Benito / mascotas / bebés) */}
          <CareTasksCard />
        </div>

        {/* Columna derecha en tablet/horizontal: Módulo completo del Ciclo */}
        <div>
          <CycleModule />
        </div>
      </div>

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

      <QuestionFlowModal
        open={questionOpen}
        onClose={() => {
          setQuestionOpen(false);
          setPromptSeed((s) => s + 1);
        }}
        initialQuestion={suggestedQuestion}
        mode="continuous"
      />
    </div>
  );
}
