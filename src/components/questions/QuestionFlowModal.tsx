import { useMemo, useState } from 'react';
import { ArrowRight, Check, Shuffle, Sparkles } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  pickNextUnanswered,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../../data/questionBank';
import type { UserId } from '../../types/nexo';
import { Modal } from '../ui/Modal';

interface QuestionFlowModalProps {
  open: boolean;
  onClose: () => void;
  initialQuestion?: BankQuestion | null;
  mode: 'onboarding' | 'continuous' | 'edit';
  targetUserId?: UserId;
  editingAnswer?: string;
  editingSelectedOptions?: string[];
}

function parseInitialSelections(
  question: BankQuestion | null,
  locale: 'es-VE' | 'es-ES' | 'en',
  editingAnswer?: string,
  editingSelectedOptions?: string[]
): { selected: string[]; extra: string } {
  if (!question || !editingAnswer) return { selected: [], extra: '' };
  const options = question.options?.[locale] ?? [];
  if (question.type === 'text') return { selected: [], extra: editingAnswer };

  if (editingSelectedOptions && editingSelectedOptions.length > 0) {
    const known = editingSelectedOptions.filter((o) => options.includes(o));
    const extras = editingSelectedOptions.filter((o) => !options.includes(o));
    return { selected: known, extra: extras.join(', ') };
  }

  const parts = editingAnswer
    .split(' · ')
    .map((p) => p.trim())
    .filter(Boolean);
  const known: string[] = [];
  const extras: string[] = [];
  for (const part of parts) {
    if (options.includes(part)) known.push(part);
    else extras.push(part);
  }
  return { selected: known, extra: extras.join(', ') };
}

function isExclusiveOption(opt: string): boolean {
  const lower = opt.toLowerCase().trim();
  return lower.startsWith('no por ahora') || lower.startsWith('not right now');
}

/**
 * Flujo continuo y edición de preguntas (selección múltiple, selección simple y abiertas).
 * Nunca muestra cuántas preguntas hay en total.
 */
export function QuestionFlowModal({
  open,
  onClose,
  initialQuestion,
  mode,
  targetUserId,
  editingAnswer,
  editingSelectedOptions,
}: QuestionFlowModalProps) {
  const { t, locale, state, saveQuestionAnswer, setOnboardingDone, markQuestionPromptSeen } =
    useNexo();
  const isEn = locale === 'en';
  const isEdit = mode === 'edit';
  const ownerUserId: UserId = targetUserId ?? state.activeUserId;

  const answeredSet = useMemo(() => {
    const list = state.questionAnswers[ownerUserId] ?? [];
    return new Set(list.map((q) => q.questionId));
  }, [ownerUserId, state.questionAnswers]);

  const initialActive = initialQuestion ?? pickNextUnanswered(answeredSet);
  const initParsed = useMemo(
    () => parseInitialSelections(initialActive, locale, editingAnswer, editingSelectedOptions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialQuestion?.id, editingAnswer, mode, open]
  );

  const [current, setCurrent] = useState<BankQuestion | null>(() => initialActive);
  const [selectedOptions, setSelectedOptions] = useState<string[]>(() => initParsed.selected);
  const [draft, setDraft] = useState<string>(() => initParsed.extra);
  const [answeredInSession, setAnsweredInSession] = useState(0);
  const [lastSeedKey, setLastSeedKey] = useState('');

  const activeQuestion = isEdit
    ? initialQuestion ?? null
    : current ?? initialQuestion ?? pickNextUnanswered(answeredSet);

  // Reiniciar selecciones al cambiar la pregunta o abrir en modo edición
  const seedKey = `${open ? '1' : '0'}:${mode}:${ownerUserId}:${activeQuestion?.id ?? ''}:${editingAnswer ?? ''}`;
  if (open && seedKey !== lastSeedKey) {
    setLastSeedKey(seedKey);
    if (isEdit && activeQuestion) {
      const parsed = parseInitialSelections(
        activeQuestion,
        locale,
        editingAnswer,
        editingSelectedOptions
      );
      setSelectedOptions(parsed.selected);
      setDraft(parsed.extra);
    } else if (!isEdit) {
      setSelectedOptions([]);
      setDraft('');
    }
  }

  if (!open || !activeQuestion) return null;

  const handleClose = () => {
    setDraft('');
    setSelectedOptions([]);
    setAnsweredInSession(0);
    setLastSeedKey('');
    if (mode === 'onboarding') {
      setOnboardingDone(ownerUserId);
    } else if (mode === 'continuous') {
      markQuestionPromptSeen(ownerUserId);
    }
    onClose();
  };

  const advanceToNext = (justAnsweredId?: string) => {
    if (isEdit) {
      handleClose();
      return;
    }
    const nextAnswered = new Set(answeredSet);
    if (justAnsweredId) nextAnswered.add(justAnsweredId);
    setDraft('');
    setSelectedOptions([]);
    setCurrent(pickNextUnanswered(nextAnswered, activeQuestion.id));
  };

  const handleSingleChoice = (option: string) => {
    setSelectedOptions([option]);
    if (!isEdit) {
      saveQuestionAnswer(
        ownerUserId,
        activeQuestion.id,
        activeQuestion.category,
        option,
        [option]
      );
      setAnsweredInSession((n) => n + 1);
      window.setTimeout(() => {
        advanceToNext(activeQuestion.id);
      }, 220);
    }
  };

  const handleToggleMulti = (option: string) => {
    setSelectedOptions((prev) => {
      if (prev.includes(option)) {
        return prev.filter((item) => item !== option);
      }
      if (isExclusiveOption(option)) {
        return [option];
      }
      const withoutExclusive = prev.filter((item) => !isExclusiveOption(item));
      return [...withoutExclusive, option];
    });
  };

  const handleSaveMulti = (e: React.FormEvent) => {
    e.preventDefault();
    const extra = draft.trim();
    const combined = extra ? [...selectedOptions, extra] : [...selectedOptions];
    if (combined.length === 0) {
      advanceToNext();
      return;
    }
    saveQuestionAnswer(
      ownerUserId,
      activeQuestion.id,
      activeQuestion.category,
      combined.join(' · '),
      combined
    );
    setAnsweredInSession((n) => n + 1);
    advanceToNext(activeQuestion.id);
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim()) {
      saveQuestionAnswer(
        ownerUserId,
        activeQuestion.id,
        activeQuestion.category,
        draft.trim(),
        [draft.trim()]
      );
      setAnsweredInSession((n) => n + 1);
      advanceToNext(activeQuestion.id);
    } else {
      advanceToNext();
    }
  };

  const options = activeQuestion.options?.[locale] ?? [];
  const modalTitle = isEdit
    ? isEn
      ? 'Edit answer'
      : 'Modificar respuesta'
    : mode === 'onboarding'
    ? t.auth.onboardingTitle
    : t.inicio.questionCardTitle;

  const modalSubtitle = isEdit
    ? isEn
      ? 'Update your choice anytime — it syncs with your partner.'
      : 'Actualiza tu respuesta cuando quieras; se sincroniza con tu pareja.'
    : mode === 'onboarding'
    ? t.auth.onboardingSubtitle
    : t.inicio.questionCardSub;

  return (
    <Modal open={open} onClose={handleClose} title={modalTitle} subtitle={modalSubtitle}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-cream dark:bg-night-elevated p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-night-surface text-[11px] font-bold text-terracotta border border-line/70 dark:border-night-line">
              <span>{activeQuestion.emoji}</span>
              <span>{QUESTION_CATEGORY_LABELS[activeQuestion.category][locale]}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
              <Sparkles className="w-3 h-3" />
              {answeredInSession > 0
                ? `+${answeredInSession} ✓`
                : activeQuestion.type === 'multi_choice'
                ? isEn
                  ? 'Select multiple'
                  : 'Selección múltiple'
                : t.inicio.triviaSoonTag}
            </span>
          </div>

          <p className="text-[16.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
            {activeQuestion.text[locale]}
          </p>
        </div>

        {activeQuestion.type === 'multi_choice' && options.length > 0 ? (
          <form onSubmit={handleSaveMulti} className="space-y-3">
            <div className="space-y-2">
              {options.map((opt) => {
                const selected = selectedOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleToggleMulti(opt)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border text-[13.5px] font-bold flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                      selected
                        ? 'bg-terracotta text-white border-terracotta shadow-sm'
                        : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#F4EFEA] hover:border-terracotta/50'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-white/25 border-white/60 text-white'
                          : 'border-line dark:border-night-line'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                isEn
                  ? 'Other or extra detail (optional)...'
                  : 'Otra opción o detalle extra (opcional)...'
              }
              className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
            />

            <button
              id="question-save-multi-btn"
              type="submit"
              className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-sm"
            >
              {isEdit
                ? isEn
                  ? 'Save changes'
                  : 'Guardar cambios'
                : selectedOptions.length > 0 || draft.trim()
                ? isEn
                  ? `Save (${selectedOptions.length + (draft.trim() ? 1 : 0)}) & next`
                  : `Guardar (${selectedOptions.length + (draft.trim() ? 1 : 0)}) y siguiente`
                : t.auth.onboardingNext}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : activeQuestion.type === 'single_choice' && options.length > 0 ? (
          <form onSubmit={handleSaveMulti} className="space-y-2.5">
            <div className="space-y-2">
              {options.map((opt) => {
                const selected = selectedOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSingleChoice(opt)}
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
            {isEdit && (
              <button
                type="submit"
                className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[14px] flex items-center justify-center gap-1.5 shadow-sm"
              >
                {isEn ? 'Save changes' : 'Guardar cambios'}
                <Check className="w-4 h-4" />
              </button>
            )}
          </form>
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
              {isEdit
                ? isEn
                  ? 'Save changes'
                  : 'Guardar cambios'
                : draft.trim()
                ? t.common.save
                : t.auth.onboardingNext}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {!isEdit ? (
            <button
              type="button"
              onClick={() => advanceToNext()}
              className="h-10 px-3.5 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#C4B9AD] text-[12.5px] font-semibold flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {t.inicio.anotherQuestion}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={handleClose}
            className="h-10 px-4 rounded-xl bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink text-[12.5px] font-bold"
          >
            {isEdit
              ? t.common.cancel
              : mode === 'onboarding'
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
