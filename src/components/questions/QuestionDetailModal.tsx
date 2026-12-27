import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  X,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  QUESTION_BANK,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../../data/questionBank';
import type { QuestionAnswer, UserId } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

interface QuestionDetailModalProps {
  open: boolean;
  onClose: () => void;
  /** Lista de IDs de preguntas respondidas para navegar Anterior / Siguiente sin cerrar */
  questionIds: string[];
  activeQuestionId: string | null;
  onNavigate: (nextQuestionId: string) => void;
}

function formatAnswerDate(iso: string | undefined, locale: 'es-VE' | 'es-ES' | 'en'): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function parseInitialSelections(
  question: BankQuestion | null,
  locale: 'es-VE' | 'es-ES' | 'en',
  entry?: QuestionAnswer
): { selected: string[]; extra: string } {
  if (!question || !entry) return { selected: [], extra: '' };
  const options = question.options?.[locale] ?? [];
  if (question.type === 'text') return { selected: [], extra: entry.answer };

  if (entry.selectedOptions && entry.selectedOptions.length > 0) {
    return {
      selected: entry.selectedOptions.filter((o) => options.includes(o)),
      extra: entry.selectedOptions.filter((o) => !options.includes(o)).join(', '),
    };
  }

  const parts = entry.answer
    .split(' · ')
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    selected: parts.filter((p) => options.includes(p)),
    extra: parts.filter((p) => !options.includes(p)).join(', '),
  };
}

/**
 * Hoja interactiva de detalle y comparación de Trivia.
 * Permite ver la respuesta de ambos, su fecha, editar/re-responder inline y
 * navegar Anterior / Siguiente sin cerrar la hoja (sin mostrar jamás el total del banco).
 */
export function QuestionDetailModal({
  open,
  onClose,
  questionIds,
  activeQuestionId,
  onNavigate,
}: QuestionDetailModalProps) {
  const { locale, backendMode, state, saveQuestionAnswer, pushToast } = useNexo();
  const isEn = locale === 'en';

  const [editingSlot, setEditingSlot] = useState<UserId | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [draftText, setDraftText] = useState('');

  const questionMap = useMemo(() => {
    const map = new Map<string, BankQuestion>();
    for (const q of QUESTION_BANK) map.set(q.id, q);
    return map;
  }, []);

  const currentIdx = activeQuestionId ? questionIds.indexOf(activeQuestionId) : -1;
  const question = activeQuestionId ? questionMap.get(activeQuestionId) ?? null : null;

  const entryA = state.questionAnswers.A?.find((a) => a.questionId === activeQuestionId);
  const entryB = state.questionAnswers.B?.find((a) => a.questionId === activeQuestionId);

  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < questionIds.length - 1;

  const resetEditState = () => {
    setEditingSlot(null);
    setSelectedOptions([]);
    setDraftText('');
  };

  const handleClose = () => {
    resetEditState();
    onClose();
  };

  const handleNavigate = (nextId: string) => {
    resetEditState();
    onNavigate(nextId);
  };

  // Navegación con flechas de teclado cuando no se está editando texto
  useEffect(() => {
    if (!open || editingSlot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) {
        setEditingSlot(null);
        onNavigate(questionIds[currentIdx - 1]);
      }
      if (e.key === 'ArrowRight' && hasNext) {
        setEditingSlot(null);
        onNavigate(questionIds[currentIdx + 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIdx, editingSlot, hasNext, hasPrev, onNavigate, open, questionIds]);

  if (!open || !activeQuestionId) return null;

  const startEdit = (slot: UserId) => {
    const entry = slot === 'A' ? entryA : entryB;
    const parsed = parseInitialSelections(question, locale, entry);
    setEditingSlot(slot);
    setSelectedOptions(parsed.selected);
    setDraftText(parsed.extra);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    const category = question?.category ?? entryA?.category ?? entryB?.category ?? 'gustos';
    let finalAnswer = '';
    let finalOptions: string[] | undefined;

    if (!question || question.type === 'text') {
      finalAnswer = draftText.trim();
      finalOptions = finalAnswer ? [finalAnswer] : undefined;
    } else if (question.type === 'single_choice') {
      finalAnswer = selectedOptions[0] ?? draftText.trim();
      finalOptions = finalAnswer ? [finalAnswer] : undefined;
    } else {
      const extra = draftText.trim();
      const combined = extra ? [...selectedOptions, extra] : [...selectedOptions];
      finalAnswer = combined.join(' · ');
      finalOptions = combined;
    }

    if (!finalAnswer) return;
    saveQuestionAnswer(editingSlot, activeQuestionId, category, finalAnswer, finalOptions);
    pushToast(isEn ? 'Answer updated' : 'Respuesta actualizada', { emoji: '✨', tone: 'success' });
    setEditingSlot(null);
  };

  const options = question?.options?.[locale] ?? [];

  const renderSlotCard = (slot: UserId, entry?: QuestionAnswer) => {
    const user = state.users[slot];
    const canEdit = backendMode === 'local' || slot === state.activeUserId;
    const isEditingThis = editingSlot === slot;

    return (
      <div
        key={slot}
        className="rounded-2xl bg-white/85 dark:bg-night-elevated/85 border border-line/85 dark:border-night-line p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] text-white shrink-0"
              style={{ backgroundColor: user.accentColor }}
            >
              {user.avatarEmoji}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink dark:text-night-ink truncate">
                {getShortName(user.name)}
              </p>
              {entry?.updatedAt && (
                <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                  {formatAnswerDate(entry.updatedAt, locale)}
                </p>
              )}
            </div>
          </div>

          {canEdit && !isEditingThis && (
            <button
              type="button"
              onClick={() => startEdit(slot)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full nexo-glass-chip border text-[11px] font-bold text-terracotta dark:text-terracotta-light hover:border-terracotta/50 nexo-tactile shrink-0"
            >
              <Pencil className="w-3 h-3" />
              {entry
                ? isEn
                  ? 'Edit'
                  : 'Editar'
                : isEn
                ? 'Answer'
                : 'Responder'}
            </button>
          )}
        </div>

        {isEditingThis ? (
          <form onSubmit={handleSave} className="space-y-2.5 pt-1">
            {question && question.type !== 'text' && options.length > 0 ? (
              <div className="space-y-1.5">
                {options.map((opt) => {
                  const active = selectedOptions.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (question.type === 'single_choice') {
                          setSelectedOptions([opt]);
                        } else {
                          setSelectedOptions((prev) =>
                            prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]
                          );
                        }
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-[12.5px] font-bold flex items-center justify-between gap-2 nexo-tactile ${
                        active
                          ? 'bg-terracotta text-white border-terracotta'
                          : 'bg-cream/80 dark:bg-night-surface border-line dark:border-night-line text-ink dark:text-night-ink'
                      }`}
                    >
                      <span>{opt}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />}
                    </button>
                  );
                })}
                {question.type === 'multi_choice' && (
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={isEn ? 'Extra detail (optional)...' : 'Detalle extra (opcional)...'}
                    className="w-full h-9 px-3 rounded-xl bg-cream dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
                  />
                )}
              </div>
            ) : (
              <textarea
                rows={3}
                autoFocus
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={isEn ? 'Write your answer...' : 'Escribe tu respuesta...'}
                className="w-full p-3 rounded-xl bg-cream dark:bg-night-surface border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink resize-none"
              />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="flex-1 h-9 rounded-xl nexo-glass-chip border text-[12px] font-semibold text-ink-soft dark:text-night-muted inline-flex items-center justify-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                {isEn ? 'Cancel' : 'Cancelar'}
              </button>
              <button
                type="submit"
                className="flex-1 h-9 rounded-xl bg-terracotta text-white text-[12px] font-bold inline-flex items-center justify-center gap-1 nexo-tactile"
              >
                <Check className="w-3.5 h-3.5" />
                {isEn ? 'Save' : 'Guardar'}
              </button>
            </div>
          </form>
        ) : entry ? (
          <div className="space-y-1.5">
            {entry.selectedOptions && entry.selectedOptions.length > 1 ? (
              <div className="flex flex-wrap gap-1.5">
                {entry.selectedOptions.map((opt) => (
                  <span
                    key={opt}
                    className="px-2.5 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light text-[12px] font-bold"
                  >
                    {opt}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[13.5px] font-semibold text-ink dark:text-night-ink leading-relaxed">
                “{entry.answer}”
              </p>
            )}
          </div>
        ) : (
          <p className="text-[12.5px] italic text-ink-soft dark:text-night-muted">
            {isEn ? 'Not answered yet' : 'Sin respuesta todavía'}
          </p>
        )}
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEn ? 'Answered question' : 'Detalle de pregunta'}
      subtitle={
        question
          ? `${question.emoji} ${QUESTION_CATEGORY_LABELS[question.category][locale]}`
          : undefined
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-cream/90 dark:bg-night-elevated/70 border border-line/70 dark:border-night-line p-4">
          <p className="text-[16px] font-extrabold text-ink dark:text-night-ink leading-snug">
            {question ? question.text[locale] : activeQuestionId}
          </p>
        </div>

        <div className="space-y-2.5">
          {renderSlotCard('A', entryA)}
          {renderSlotCard('B', entryB)}
        </div>

        {questionIds.length > 1 && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60 dark:border-night-line">
            <button
              id="trivia-prev-btn"
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && handleNavigate(questionIds[currentIdx - 1])}
              className="h-10 px-3.5 rounded-xl nexo-glass-chip border text-[12.5px] font-bold text-ink dark:text-night-ink inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none nexo-tactile"
            >
              <ChevronLeft className="w-4 h-4" />
              {isEn ? 'Previous' : 'Anterior'}
            </button>

            <span className="text-[11.5px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
              {currentIdx >= 0 ? `${currentIdx + 1} / ${questionIds.length}` : ''}
            </span>

            <button
              id="trivia-next-btn"
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && handleNavigate(questionIds[currentIdx + 1])}
              className="h-10 px-3.5 rounded-xl nexo-glass-chip border text-[12.5px] font-bold text-ink dark:text-night-ink inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none nexo-tactile"
            >
              {isEn ? 'Next' : 'Siguiente'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
