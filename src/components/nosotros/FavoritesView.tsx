import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Footprints,
  Gift,
  MessageCircleHeart,
  Pencil,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  pickRandomUnanswered,
  QUESTION_BANK,
  QUESTION_CATEGORY_LABELS,
  type BankQuestion,
} from '../../data/questionBank';
import type { QuestionAnswer, UserId } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { QuestionDetailModal } from '../questions/QuestionDetailModal';
import { QuestionFlowModal } from '../questions/QuestionFlowModal';

export function FavoritesView() {
  const { t, locale, backendMode, state, updateUserFavorites } = useNexo();
  const [selectedUserId, setSelectedUserId] = useState<UserId>(state.activeUserId === 'A' ? 'B' : 'A');
  const [newGift, setNewGift] = useState('');

  const [questionOpen, setQuestionOpen] = useState(false);
  const [questionList, setQuestionList] = useState<BankQuestion[]>([]);
  const [editingEntry, setEditingEntry] = useState<QuestionAnswer | null>(null);
  const [detailQuestionId, setDetailQuestionId] = useState<string | null>(null);
  const [answerQuery, setAnswerQuery] = useState('');

  const user = state.users[selectedUserId];
  const fav = user.favorites;
  const answers = state.questionAnswers[selectedUserId] ?? [];
  const canEditAnswers = backendMode === 'local' || selectedUserId === state.activeUserId;

  const [editing, setEditing] = useState(false);
  const [clothingSize, setClothingSize] = useState(fav.clothingSize);
  const [shoeSize, setShoeSize] = useState(fav.shoeSize);
  const [deliveryOrder, setDeliveryOrder] = useState(fav.deliveryOrder);
  const [allergiesAndPrefs, setAllergiesAndPrefs] = useState(fav.allergiesAndPrefs);

  const questionMap = useMemo(() => {
    const map = new Map<string, BankQuestion>();
    for (const q of QUESTION_BANK) map.set(q.id, q);
    return map;
  }, []);

  const switchProfile = (uid: UserId) => {
    setSelectedUserId(uid);
    const nextFav = state.users[uid].favorites;
    setClothingSize(nextFav.clothingSize);
    setShoeSize(nextFav.shoeSize);
    setDeliveryOrder(nextFav.deliveryOrder);
    setAllergiesAndPrefs(nextFav.allergiesAndPrefs);
    setEditing(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserFavorites(selectedUserId, {
      clothingSize: clothingSize.trim(),
      shoeSize: shoeSize.trim(),
      deliveryOrder: deliveryOrder.trim(),
      allergiesAndPrefs: allergiesAndPrefs.trim(),
    });
    setEditing(false);
  };

  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newGift.trim();
    if (!clean) return;
    updateUserFavorites(selectedUserId, {
      giftIdeas: [clean, ...fav.giftIdeas],
    });
    setNewGift('');
  };

  const handleRemoveGift = (index: number) => {
    updateUserFavorites(selectedUserId, {
      giftIdeas: fav.giftIdeas.filter((_, i) => i !== index),
    });
  };

  const openAnswerRandom = () => {
    const answered = new Set((state.questionAnswers[state.activeUserId] ?? []).map((a) => a.questionId));
    setQuestionList(pickRandomUnanswered(answered, 1));
    setQuestionOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {(['A', 'B'] as UserId[]).map((uid) => {
          const u = state.users[uid];
          const active = selectedUserId === uid;
          return (
            <button
              key={uid}
              type="button"
              onClick={() => switchProfile(uid)}
              title={u.name}
              className={`h-12 rounded-2xl border flex items-center justify-center gap-2 px-3 text-[13.5px] font-bold transition-all ${
                active
                  ? 'text-white border-transparent shadow-xs'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink dark:text-night-ink hover:border-terracotta/40'
              }`}
              style={active ? { backgroundColor: u.accentColor } : undefined}
            >
              <span className="text-[18px] shrink-0">{u.avatarEmoji}</span>
              <span className="truncate">{getShortName(u.name)}</span>
            </button>
          );
        })}
      </div>

      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-night-ink truncate">
            {t.nosotros.profileCardTitle} {getShortName(user.name)}
          </h3>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setClothingSize(fav.clothingSize);
                setShoeSize(fav.shoeSize);
                setDeliveryOrder(fav.deliveryOrder);
                setAllergiesAndPrefs(fav.allergiesAndPrefs);
                setEditing(true);
              }}
              className="text-[12px] font-bold text-terracotta dark:text-terracotta-light px-2.5 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 shrink-0"
            >
              {t.common.edit}
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                {t.nosotros.clothing}
              </label>
              <input
                type="text"
                value={clothingSize}
                onChange={(e) => setClothingSize(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                {t.nosotros.shoes}
              </label>
              <input
                type="text"
                value={shoeSize}
                onChange={(e) => setShoeSize(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                {t.nosotros.deliveryOrder}
              </label>
              <textarea
                rows={2}
                value={deliveryOrder}
                onChange={(e) => setDeliveryOrder(e.target.value)}
                className="w-full p-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA] resize-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                {t.nosotros.allergiesPrefs}
              </label>
              <textarea
                rows={2}
                value={allergiesAndPrefs}
                onChange={(e) => setAllergiesAndPrefs(e.target.value)}
                className="w-full p-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA] resize-none"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex-1 h-10 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13px]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-xl bg-terracotta text-white font-bold text-[13px]"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                  <Shirt className="w-3.5 h-3.5" /> {t.nosotros.clothing}
                </div>
                <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
                  {fav.clothingSize || '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                  <Footprints className="w-3.5 h-3.5" /> {t.nosotros.shoes}
                </div>
                <p className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
                  {fav.shoeSize || '—'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                <Utensils className="w-3.5 h-3.5" /> {t.nosotros.deliveryOrder}
              </div>
              <p className="text-[13px] font-medium text-ink dark:text-[#F4EFEA] leading-relaxed">
                {fav.deliveryOrder || '—'}
              </p>
            </div>

            <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft mb-1">
                <AlertCircle className="w-3.5 h-3.5" /> {t.nosotros.allergiesPrefs}
              </div>
              <p className="text-[13px] font-medium text-ink dark:text-[#F4EFEA] leading-relaxed">
                {fav.allergiesAndPrefs || '—'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Base de respuestas e intereses (hoja interactiva de comparación y edición) */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-bold text-ink dark:text-night-ink flex items-center gap-2">
              <MessageCircleHeart className="w-4 h-4 text-rose dark:text-rose-light" />
              {t.nosotros.answersSectionTitle}
            </h3>
            <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-sage dark:text-sage-light" />
              {locale === 'en'
                ? 'Tap any question to compare answers & edit'
                : 'Toca una pregunta para comparar, ver fecha y editar'}
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light text-[11px] font-bold shrink-0">
            {answers.length}
          </span>
        </div>

        {answers.length >= 5 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-soft dark:text-night-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={answerQuery}
              onChange={(e) => setAnswerQuery(e.target.value)}
              placeholder={locale === 'en' ? 'Search answers...' : 'Buscar respuesta o pregunta...'}
              className="w-full h-9 pl-8 pr-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink"
            />
          </div>
        )}

        {answers.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted text-center py-2">
            {t.nosotros.noAnswersYet}
          </p>
        ) : (
          <div className="space-y-2">
            {(() => {
              const filtered = answers.filter((entry) => {
                const qText = questionMap.get(entry.questionId)?.text[locale] ?? '';
                const clean = answerQuery.trim().toLowerCase();
                if (!clean) return true;
                return (
                  entry.answer.toLowerCase().includes(clean) ||
                  qText.toLowerCase().includes(clean) ||
                  QUESTION_CATEGORY_LABELS[entry.category][locale].toLowerCase().includes(clean)
                );
              });
              const partnerSlot: UserId = selectedUserId === 'A' ? 'B' : 'A';
              const partnerAnswers = state.questionAnswers[partnerSlot] ?? [];

              return filtered.map((entry) => {
                const q = questionMap.get(entry.questionId);
                const bothAnswered = partnerAnswers.some((p) => p.questionId === entry.questionId);
                const shortDate = entry.updatedAt
                  ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
                      day: 'numeric',
                      month: 'short',
                    }).format(new Date(entry.updatedAt))
                  : '';

                return (
                  <button
                    key={entry.questionId}
                    type="button"
                    onClick={() => {
                      setEditingEntry(null);
                      setDetailQuestionId(entry.questionId);
                    }}
                    className="w-full text-left rounded-2xl bg-cream/85 dark:bg-night-elevated/85 border border-line/70 dark:border-night-line hover:border-terracotta/45 p-3 space-y-1 nexo-tactile"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-terracotta dark:text-terracotta-light flex items-center gap-1.5 flex-wrap">
                        <span>
                          {q?.emoji ?? '💬'} {QUESTION_CATEGORY_LABELS[entry.category][locale]}
                        </span>
                        {bothAnswered && (
                          <span className="px-1.5 py-0.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[9.5px] font-bold">
                            {locale === 'en' ? 'Both' : 'Ambos'}
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-ink-soft dark:text-night-muted shrink-0">
                        {shortDate}
                        {canEditAnswers && q && <Pencil className="w-2.5 h-2.5 text-terracotta dark:text-terracotta-light" />}
                      </span>
                    </div>
                    <p className="text-[11.5px] font-semibold text-ink-soft dark:text-night-muted leading-snug">
                      {q ? q.text[locale] : entry.questionId}
                    </p>
                    <p className="text-[13px] font-bold text-ink dark:text-night-ink leading-snug">
                      “{entry.answer}”
                    </p>
                  </button>
                );
              });
            })()}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setEditingEntry(null);
            openAnswerRandom();
          }}
          className="w-full h-10 rounded-xl bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light font-bold text-[12.5px] flex items-center justify-center gap-1.5 nexo-tactile"
        >
          <Plus className="w-4 h-4" />
          {t.nosotros.answerNewQuestion} ({getShortName(state.users[state.activeUserId].name)})
        </button>
      </section>

      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-night-ink flex items-center gap-2 truncate">
          <Gift className="w-4 h-4 text-amber dark:text-amber-light shrink-0" />
          {t.nosotros.giftIdeasTitle} {getShortName(user.name)}
        </h3>

        <form onSubmit={handleAddGift} className="flex gap-2">
          <input
            type="text"
            value={newGift}
            onChange={(e) => setNewGift(e.target.value)}
            placeholder={t.nosotros.giftPlaceholder}
            className="flex-1 h-10 px-3.5 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
          />
          <button
            type="submit"
            aria-label={t.common.add}
            className="w-10 h-10 rounded-xl bg-terracotta text-white flex items-center justify-center shrink-0 nexo-tactile"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {fav.giftIdeas.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted text-center py-2">
            {t.nosotros.noGiftsYet}
          </p>
        ) : (
          <ul className="space-y-2">
            {fav.giftIdeas.map((gift, idx) => (
              <li
                key={`${gift}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-amber-soft/60 dark:bg-amber/15 text-[13px] font-medium text-ink dark:text-night-ink"
              >
                <span className="truncate">🎁 {gift}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveGift(idx)}
                  aria-label={t.common.delete}
                  className="text-ink-soft dark:text-night-muted hover:text-rose p-0.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <QuestionFlowModal
        open={questionOpen}
        onClose={() => {
          setQuestionOpen(false);
          setEditingEntry(null);
        }}
        initialQuestion={
          editingEntry ? questionMap.get(editingEntry.questionId) ?? null : questionList[0] ?? null
        }
        mode={editingEntry ? 'edit' : 'continuous'}
        targetUserId={editingEntry ? selectedUserId : state.activeUserId}
        editingAnswer={editingEntry?.answer}
        editingSelectedOptions={editingEntry?.selectedOptions}
      />

      <QuestionDetailModal
        open={Boolean(detailQuestionId)}
        onClose={() => setDetailQuestionId(null)}
        questionIds={answers
          .filter((entry) => {
            const qText = questionMap.get(entry.questionId)?.text[locale] ?? '';
            const clean = answerQuery.trim().toLowerCase();
            if (!clean) return true;
            return (
              entry.answer.toLowerCase().includes(clean) ||
              qText.toLowerCase().includes(clean) ||
              QUESTION_CATEGORY_LABELS[entry.category][locale].toLowerCase().includes(clean)
            );
          })
          .map((e) => e.questionId)}
        activeQuestionId={detailQuestionId}
        onNavigate={(nextId) => setDetailQuestionId(nextId)}
      />
    </div>
  );
}
