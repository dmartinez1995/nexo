import { useMemo, useState } from 'react';
import { ArrowRight, Check, Shuffle, Sparkles } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  pickNextUnanswered,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../../data/questionBank';
import { Modal } from '../ui/Modal';

interface QuestionFlowModalProps {
  open: boolean;
  onClose: () => void;
  initialQuestion?: BankQuestion | null;
  mode: 'onboarding' | 'continuous';
}

/**
 * Flujo continuo de preguntas (selección simple y abiertas).
 * Nunca muestra cuántas preguntas hay en total: pueden responder todas las que quieran
 * o cerrar cuando deseen.
 */
export function QuestionFlowModal({
  open,
  onClose,
  initialQuestion,
  mode,
}: QuestionFlowModalProps) {
  const { t, locale, state, saveQuestionAnswer, setOnboardingDone, markQuestionPromptSeen } =
    useNexo();

  const answeredSet = useMemo(() => {
    const list = state.questionAnswers[state.activeUserId] ?? [];
    return new Set(list.map((q) => q.questionId));
  }, [state.activeUserId, state.questionAnswers]);

  const [current, setCurrent] = useState<BankQuestion | null>(() => {
    if (initialQuestion) return initialQuestion;
    return pickNextUnanswered(answeredSet);
  });
  const [draft, setDraft] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [answeredInSession, setAnsweredInSession] = useState(0);

  if (!open) return null;

  const activeQuestion = current ?? initialQuestion ?? pickNextUnanswered(answeredSet);
  if (!activeQuestion) return null;

  const handleClose = () => {
    setDraft('');
    setSelectedChoice(null);
    setAnsweredInSession(0);
    if (mode === 'onboarding') {
      setOnboardingDone(state.activeUserId);
    } else {
      markQuestionPromptSeen(state.activeUserId);
    }
    onClose();
  };

  const advanceToNext = (justAnsweredId?: string) => {
    const nextAnswered = new Set(answeredSet);
    if (justAnsweredId) nextAnswered.add(justAnsweredId);
    setDraft('');
    setSelectedChoice(null);
    setCurrent(pickNextUnanswered(nextAnswered, activeQuestion.id));
  };

  const handleChooseOption = (option: string) => {
    setSelectedChoice(option);
    saveQuestionAnswer(state.activeUserId, activeQuestion.id, activeQuestion.category, option);
    setAnsweredInSession((n) => n + 1);
    window.setTimeout(() => {
      advanceToNext(activeQuestion.id);
    }, 220);
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim()) {
      saveQuestionAnswer(state.activeUserId, activeQuestion.id, activeQuestion.category, draft);
      setAnsweredInSession((n) => n + 1);
      advanceToNext(activeQuestion.id);
    } else {
      advanceToNext();
    }
  };

  const options = activeQuestion.options?.[locale] ?? [];

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={mode === 'onboarding' ? t.auth.onboardingTitle : t.inicio.questionCardTitle}
      subtitle={mode === 'onboarding' ? t.auth.onboardingSubtitle : t.inicio.questionCardSub}
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-cream dark:bg-night-elevated p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface text-[11px] font-bold text-terracotta border border-line/70 dark:border-night-line">
              <span>{activeQuestion.emoji}</span>
              <span>{QUESTION_CATEGORY_LABELS[activeQuestion.category][locale]}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
              <Sparkles className="w-3 h-3" />
              {answeredInSession > 0 ? `+${answeredInSession} ✓` : t.inicio.triviaSoonTag}
            </span>
          </div>

          <p className="text-[16.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
            {activeQuestion.text[locale]}
          </p>
        </div>

        {activeQuestion.type === 'single_choice' && options.length > 0 ? (
          <div className="space-y-2">
            {options.map((opt) => {
              const selected = selectedChoice === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleChooseOption(opt)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border text-[13.5px] font-bold flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                    selected
                      ? 'bg-terracotta text-white border-terracotta shadow-sm'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#F4EFEA] hover:border-terracotta/50'
                  }`}
                >
                  <span>{opt}</span>
                  {selected && <Check className="w-4 h-4 shrink-0" strokeWidth={2.8} />}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleSubmitText} className="space-y-3">
            <textarea
              rows={3}
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={activeQuestion.placeholder?.[locale] ?? ''}
              className="w-full p-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30 resize-none"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-sm"
            >
              {draft.trim() ? t.common.save : t.auth.onboardingNext}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => advanceToNext()}
            className="h-10 px-3.5 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#C4B9AD] text-[12.5px] font-semibold flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" />
            {t.inicio.anotherQuestion}
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="h-10 px-4 rounded-xl bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink text-[12.5px] font-bold"
          >
            {mode === 'onboarding'
              ? answeredInSession > 0
                ? t.auth.onboardingFinish
                : t.auth.onboardingSkip
              : t.common.close}
          </button>
        </div>
      </div>
    </Modal>
  );
}
