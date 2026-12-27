import { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { QUESTION_CATEGORY_LABELS, type BankQuestion } from '../../data/questionBank';
import { Modal } from '../ui/Modal';

interface QuestionFlowModalProps {
  open: boolean;
  onClose: () => void;
  questions: BankQuestion[];
  mode: 'onboarding' | 'single';
}

export function QuestionFlowModal({ open, onClose, questions, mode }: QuestionFlowModalProps) {
  const { t, locale, state, saveQuestionAnswer, setOnboardingDone, markQuestionPromptSeen } =
    useNexo();
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState('');

  if (!open || questions.length === 0) return null;

  const safeIdx = Math.min(stepIndex, questions.length - 1);
  const current = questions[safeIdx];
  const isLast = safeIdx >= questions.length - 1;

  const handleClose = () => {
    setStepIndex(0);
    setDraft('');
    if (mode === 'onboarding') {
      setOnboardingDone(state.activeUserId);
    } else {
      markQuestionPromptSeen(state.activeUserId);
    }
    onClose();
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim()) {
      saveQuestionAnswer(state.activeUserId, current.id, current.category, draft);
    }
    if (isLast) {
      setStepIndex(0);
      setDraft('');
      if (mode === 'onboarding') {
        setOnboardingDone(state.activeUserId);
      }
      onClose();
    } else {
      setStepIndex(safeIdx + 1);
      setDraft('');
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={mode === 'onboarding' ? t.auth.onboardingTitle : t.inicio.questionCardTitle}
      subtitle={mode === 'onboarding' ? t.auth.onboardingSubtitle : t.inicio.questionCardSub}
    >
      <form onSubmit={handleNext} className="space-y-4">
        {/* Progreso */}
        {questions.length > 1 && (
          <div className="flex items-center gap-1.5">
            {questions.map((q, idx) => (
              <span
                key={q.id}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx <= safeIdx ? 'bg-terracotta' : 'bg-cream-deep dark:bg-night-elevated'
                }`}
              />
            ))}
          </div>
        )}

        <div className="rounded-2xl bg-cream dark:bg-night-elevated p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface text-[11px] font-bold text-terracotta border border-line/70 dark:border-night-line">
              <span>{current.emoji}</span>
              <span>{QUESTION_CATEGORY_LABELS[current.category][locale]}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
              <Sparkles className="w-3 h-3" />
              {t.inicio.triviaSoonTag}
            </span>
          </div>

          <p className="text-[16px] font-bold text-ink dark:text-[#F4EFEA] leading-snug pt-1">
            {current.text[locale]}
          </p>
        </div>

        <textarea
          rows={3}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={current.placeholder[locale]}
          className="w-full p-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA] focus:outline-none focus:ring-2 focus:ring-terracotta/30 resize-none"
        />

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="h-12 px-4 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#C4B9AD] font-semibold text-[13px]"
          >
            {mode === 'onboarding' ? t.auth.onboardingSkip : t.common.close}
          </button>

          <button
            type="submit"
            className="flex-1 h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-sm"
          >
            {isLast ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                {mode === 'onboarding' ? t.auth.onboardingFinish : t.common.save}
              </>
            ) : (
              <>
                {t.auth.onboardingNext}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
