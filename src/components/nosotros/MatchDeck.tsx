import { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Heart,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { DEFAULT_MATCH_IDEAS } from '../../data/matchPlansCatalog';
import type { MatchCategory, MatchIdea } from '../../types/nexo';
import { getShortName } from '../../utils/names';
import { ConfettiBurst } from '../ui/ConfettiBurst';
import { FilterPillBar } from '../ui/FilterPillBar';
import { Modal } from '../ui/Modal';

const CATEGORY_EMOJI: Record<MatchCategory, string> = {
  cenas: '🍽️',
  finde: '🌤️',
  en_casa: '🛋️',
};

const MATCH_KEYS = Object.keys(CATEGORY_EMOJI) as MatchCategory[];
const MATCH_EMOJIS = ['🫓', '🧀', '🌮', '🍣', '🍕', '🍝', '🍷', '🎬', '🎲', '🍦', '🥞', '🏡', '🕯️', '🌿', '🎤', '🧺'];

const AXIS_LOCK_THRESHOLD = 16;
const COMMIT_DISTANCE = 135;
const FLICK_MIN_DISTANCE = 95;
const FLICK_MIN_VELOCITY = 0.65; // px/ms

function triggerHaptic(vote: 'like' | 'pass') {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(vote === 'like' ? 18 : [12, 24, 12]);
    }
  } catch {
    // No todos los navegadores permiten vibración
  }
}

export function MatchDeck() {
  const {
    t,
    locale,
    backendMode,
    state,
    activeUser,
    partnerUser,
    voteMatchIdea,
    resetMatchVote,
    saveMatchToBucket,
    addMatchIdea,
    pushToast,
  } = useNexo();

  const isEn = locale === 'en';
  const [filter, setFilter] = useState<MatchCategory | 'all'>('all');
  const [matchedModalIdea, setMatchedModalIdea] = useState<MatchIdea | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<MatchCategory>('cenas');
  const [newEmoji, setNewEmoji] = useState('🫓');

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDir, setExitDir] = useState<'like' | 'pass' | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    id: number;
    vote: 'like' | 'pass';
  } | null>(null);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const axisLockRef = useRef<'x' | 'y' | null>(null);
  const votingLockRef = useRef(false);

  const activeId = state.activeUserId;

  const missingCuratedIdeas = useMemo(() => {
    const existingIds = new Set(state.matchIdeas.map((m) => m.id));
    const existingTitles = new Set(
      state.matchIdeas.map((m) => m.title.trim().toLowerCase())
    );
    return DEFAULT_MATCH_IDEAS.filter(
      (c) => !existingIds.has(c.id) && !existingTitles.has(c.title.trim().toLowerCase())
    );
  }, [state.matchIdeas]);

  const handleLoadCuratedIdeas = () => {
    if (missingCuratedIdeas.length === 0) return;
    for (const idea of missingCuratedIdeas) {
      addMatchIdea({
        title: idea.title,
        description: idea.description,
        category: idea.category,
        emoji: idea.emoji,
      });
    }
    pushToast(
      isEn
        ? `Added ${missingCuratedIdeas.length} new date ideas!`
        : `¡Cargadas ${missingCuratedIdeas.length} ideas nuevas!`,
      { emoji: '✨', tone: 'success' }
    );
  };

  const pendingCards = useMemo(() => {
    return state.matchIdeas.filter((idea) => {
      if (filter !== 'all' && idea.category !== filter) return false;
      return !idea.votes[activeId];
    });
  }, [activeId, filter, state.matchIdeas]);

  const matchedCards = useMemo(() => {
    return state.matchIdeas
      .filter((idea) => idea.votes.A === 'like' && idea.votes.B === 'like')
      .sort((a, b) => (b.matchedAt ?? '').localeCompare(a.matchedAt ?? ''));
  }, [state.matchIdeas]);

  const currentCard = pendingCards[0] ?? null;

  const handleVote = (idea: MatchIdea, vote: 'like' | 'pass') => {
    if (votingLockRef.current) return;
    votingLockRef.current = true;
    setIsDragging(false);
    setDragX(0);
    setExitDir(vote);
    setFeedbackBanner({ id: Date.now(), vote });
    triggerHaptic(vote);

    window.setTimeout(() => {
      const res = voteMatchIdea(idea.id, vote);
      setExitDir(null);
      votingLockRef.current = false;
      if (res.matched && res.idea) {
        setMatchedModalIdea({
          ...res.idea,
          votes: { ...res.idea.votes, [activeId]: 'like' },
        });
        setShowConfetti(true);
        window.setTimeout(() => setShowConfetti(false), 1800);
      }
    }, 360);

    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur?.vote === vote ? null : cur));
    }, 700);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentCard || votingLockRef.current) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    startTimeRef.current = performance.now();
    axisLockRef.current = null;
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null || startYRef.current === null || votingLockRef.current) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (axisLockRef.current === 'y') return;

    if (axisLockRef.current === null) {
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
        axisLockRef.current = 'y';
        return;
      }
      if (Math.abs(dx) > AXIS_LOCK_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.45) {
        axisLockRef.current = 'x';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignorar si ya fue liberado
        }
      } else {
        return;
      }
    }

    setDragX(dx * 0.85);
  };

  const handlePointerUp = () => {
    if (startXRef.current === null || votingLockRef.current) return;
    const delta = dragX;
    const elapsed = Math.max(16, performance.now() - startTimeRef.current);
    const velocity = Math.abs(delta) / elapsed;
    const wasLockedX = axisLockRef.current === 'x';

    startXRef.current = null;
    startYRef.current = null;
    axisLockRef.current = null;
    setIsDragging(false);

    if (!wasLockedX || !currentCard) {
      setDragX(0);
      return;
    }

    const shouldCommit =
      Math.abs(delta) >= COMMIT_DISTANCE ||
      (Math.abs(delta) >= FLICK_MIN_DISTANCE && velocity >= FLICK_MIN_VELOCITY);

    if (shouldCommit) {
      handleVote(currentCard, delta > 0 ? 'like' : 'pass');
    } else {
      setDragX(0);
    }
  };

  const handleAddIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addMatchIdea({
      title: newTitle,
      description: newDesc,
      category: newCategory,
      emoji: newEmoji,
    });
    setNewTitle('');
    setNewDesc('');
    setAddModalOpen(false);
  };

  const handleResetMyVotes = () => {
    const candidates = state.matchIdeas.filter(
      (idea) =>
        (filter === 'all' || idea.category === filter) &&
        idea.votes[activeId] &&
        !(idea.votes.A === 'like' && idea.votes.B === 'like')
    );
    for (const c of candidates) {
      resetMatchVote(c.id);
    }
  };

  const dragProgress = Math.min(1, Math.abs(dragX) / COMMIT_DISTANCE);
  const likeOpacity = exitDir === 'like' ? 1 : Math.min(1, Math.max(0, dragX / 100));
  const passOpacity = exitDir === 'pass' ? 1 : Math.min(1, Math.max(0, -dragX / 100));

  const cardTransform =
    exitDir === 'like'
      ? 'translateX(135%) rotate(22deg) scale(0.95)'
      : exitDir === 'pass'
      ? 'translateX(-135%) rotate(-22deg) scale(0.95)'
      : `translateX(${dragX}px) rotate(${Math.max(-14, Math.min(14, dragX / 16))}deg)`;

  const cardBorderTone =
    exitDir === 'like'
      ? 'ring-4 ring-emerald-500 border-emerald-500'
      : exitDir === 'pass'
      ? 'ring-4 ring-red-500 border-red-500'
      : dragX > 24
      ? 'border-emerald-400'
      : dragX < -24
      ? 'border-red-400'
      : 'border-line dark:border-night-line';

  return (
    <div className="space-y-4">
      <ConfettiBurst active={showConfetti} />

      <div className="flex items-center justify-between gap-2">
        <FilterPillBar
          className="flex-1 min-w-0"
          ariaLabel={isEn ? 'Filter ideas by category' : 'Filtrar ideas por categoría'}
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all' as const, label: t.common.all },
            ...MATCH_KEYS.map((cat) => ({
              id: cat,
              label: t.matchCategories[cat],
              emoji: CATEGORY_EMOJI[cat],
            })),
          ]}
        />

        <button
          id="match-add-btn"
          type="button"
          onClick={() => setAddModalOpen(true)}
          aria-label={t.nosotros.newProposalTitle}
          className="h-9 w-9 rounded-full bg-terracotta hover:bg-[#9E3A22] text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <p className="text-[12px] text-ink-soft dark:text-night-muted text-center">
        {t.nosotros.votingAs}{' '}
        <strong className="text-ink dark:text-night-ink">{getShortName(activeUser.name)}</strong> ·{' '}
        {backendMode === 'supabase'
          ? isEn
            ? 'when your partner also taps Like, you get a Match!'
            : 'cuando tu pareja también vote «Me gusta», hacen ¡Match!'
          : t.nosotros.switchHint}
      </p>

      {currentCard ? (
        <div className="space-y-4 max-w-[420px] mx-auto w-full relative">
          {/* Píldora llamativa de confirmación verde/roja */}
          {feedbackBanner && (
            <div
              key={feedbackBanner.id}
              id="match-feedback-pill"
              className={`pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full text-[13px] font-extrabold text-white shadow-lg animate-nexo-feedback-flash whitespace-nowrap ${
                feedbackBanner.vote === 'like' ? 'bg-emerald-600' : 'bg-red-600'
              }`}
            >
              {feedbackBanner.vote === 'like'
                ? isEn
                  ? '💚 Accepted!'
                  : '💚 ¡Aceptado!'
                : isEn
                ? '✕ Passed'
                : '✕ Descartado'}
            </div>
          )}

          <div className="relative h-[300px] flex items-center justify-center touch-pan-y">
            {pendingCards[1] && (
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-3 bottom-1 rounded-[30px] bg-cream-deep dark:bg-night-elevated border border-line/70 dark:border-night-line scale-[0.95] opacity-75"
              />
            )}

            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: cardTransform,
                opacity: exitDir ? 0 : 1,
                transition: isDragging
                  ? 'none'
                  : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease, border-color 180ms ease',
              }}
              className={`relative w-full h-full rounded-[30px] bg-white dark:bg-night-surface border-2 shadow-[0_8px_24px_rgba(29,27,24,0.08)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] p-6 flex flex-col items-center justify-between text-center select-none cursor-grab active:cursor-grabbing overflow-hidden ${cardBorderTone}`}
            >
              {/* Barra superior de progreso durante el arrastre */}
              {dragX !== 0 && !exitDir && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-cream-deep dark:bg-night-elevated overflow-hidden"
                >
                  <div
                    className={`h-full transition-none ${
                      dragX > 0 ? 'bg-emerald-500 ml-auto' : 'bg-red-500 mr-auto'
                    }`}
                    style={{ width: `${Math.round(dragProgress * 100)}%` }}
                  />
                </div>
              )}

              {/* Overlay verde al aceptar / rojo al rechazar */}
              {(exitDir === 'like' || dragX > 18) && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-emerald-500/20 flex items-center justify-center transition-opacity"
                  style={{ opacity: exitDir === 'like' ? 1 : dragProgress * 0.85 }}
                >
                  <span className="px-5 py-2.5 rounded-2xl border-4 border-emerald-500 bg-white/95 dark:bg-night-surface/95 text-emerald-700 dark:text-emerald-300 font-black text-[22px] tracking-wider -rotate-12 shadow-xl">
                    💚 {t.nosotros.likeStamp}
                  </span>
                </div>
              )}

              {(exitDir === 'pass' || dragX < -18) && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-red-500/20 flex items-center justify-center transition-opacity"
                  style={{ opacity: exitDir === 'pass' ? 1 : dragProgress * 0.85 }}
                >
                  <span className="px-5 py-2.5 rounded-2xl border-4 border-red-500 bg-white/95 dark:bg-night-surface/95 text-red-700 dark:text-red-300 font-black text-[22px] tracking-wider rotate-12 shadow-xl">
                    ✕ {t.nosotros.passStamp}
                  </span>
                </div>
              )}

              <span style={{ opacity: likeOpacity }} className="sr-only">
                {t.nosotros.likeStamp}
              </span>
              <span style={{ opacity: passOpacity }} className="sr-only">
                {t.nosotros.passStamp}
              </span>

              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted">
                {CATEGORY_EMOJI[currentCard.category]} {t.matchCategories[currentCard.category]}
              </span>

              <div className="space-y-3 my-auto">
                <span className="text-[64px] leading-none block">{currentCard.emoji}</span>
                <h3
                  id="match-card-title"
                  className="text-[22px] font-extrabold tracking-tight text-ink dark:text-night-ink leading-tight"
                >
                  {currentCard.title}
                </h3>
                <p className="text-[13.5px] text-ink-soft dark:text-night-muted max-w-[260px] mx-auto leading-relaxed">
                  {currentCard.description}
                </p>
              </div>

              <span className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
                {t.nosotros.leftToVotePrefix} {pendingCards.length} {t.nosotros.leftToVoteSuffix}
              </span>
            </div>
          </div>

          <div className="flex items-start justify-center gap-8">
            <div className="flex flex-col items-center gap-1.5">
              <button
                id="match-pass-btn"
                type="button"
                onClick={() => handleVote(currentCard, 'pass')}
                aria-label={t.nosotros.passStamp}
                className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/40 border-2 border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 shadow-sm flex items-center justify-center hover:bg-red-600 hover:border-red-600 hover:text-white hover:shadow-md hover:shadow-red-500/25 active:scale-90 transition-all"
              >
                <X className="w-7 h-7" strokeWidth={2.8} />
              </button>
              <span className="text-[11.5px] font-bold text-red-700 dark:text-red-300">
                {isEn ? 'Pass' : 'Paso'}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                id="match-like-btn"
                type="button"
                onClick={() => handleVote(currentCard, 'like')}
                aria-label={t.nosotros.likeStamp}
                className="w-16 h-16 rounded-full bg-emerald-600 border-2 border-emerald-600 text-white shadow-md shadow-emerald-600/25 flex items-center justify-center hover:bg-emerald-700 hover:border-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-90 transition-all"
              >
                <Heart className="w-7 h-7 fill-current" />
              </button>
              <span className="text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300">
                {isEn ? 'Like' : 'Me gusta'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-ink-soft dark:text-night-muted text-center">
            {isEn
              ? 'Tap the buttons or swipe firmly left / right'
              : 'Pulsa los botones o desliza con firmeza a izquierda / derecha'}
          </p>
        </div>
      ) : (
        <div className="rounded-[28px] bg-white dark:bg-night-surface border border-dashed border-line dark:border-night-line p-8 text-center space-y-3">
          <p className="text-[36px] leading-none">🎉</p>
          <p className="text-[15px] font-bold text-ink dark:text-night-ink">
            {t.nosotros.allVotedTitle}
          </p>
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted">
            {t.nosotros.allVotedSub} ({getShortName(partnerUser.name)})
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {missingCuratedIdeas.length > 0 && (
              <button
                id="match-load-curated-btn"
                type="button"
                onClick={handleLoadCuratedIdeas}
                className="px-4 py-2 rounded-2xl bg-sage text-white text-[12.5px] font-bold flex items-center gap-1.5 hover:brightness-95 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isEn
                  ? `Load new ideas (+${missingCuratedIdeas.length})`
                  : `Cargar nuevas ideas (+${missingCuratedIdeas.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={handleResetMyVotes}
              className="px-4 py-2 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold flex items-center gap-1.5 hover:bg-line/70 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.nosotros.reviewBtn}
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="px-4 py-2 rounded-2xl bg-terracotta hover:bg-[#9E3A22] text-white text-[12.5px] font-bold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> {t.nosotros.newIdeaBtn}
            </button>
          </div>
        </div>
      )}

      <section className="pt-2 space-y-2.5">
        <h3 className="text-[14px] font-bold text-ink dark:text-night-ink flex items-center gap-2 px-0.5">
          <Sparkles className="w-4 h-4 text-rose dark:text-rose-light" />
          {t.nosotros.matchesHeading}
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light">
            {matchedCards.length}
          </span>
        </h3>

        {matchedCards.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted bg-white/60 dark:bg-night-surface/60 border border-line/70 dark:border-night-line rounded-2xl p-4 text-center">
            {t.nosotros.matchesEmpty}
          </p>
        ) : (
          <div className="space-y-2">
            {matchedCards.map((idea) => (
              <div
                key={idea.id}
                className="rounded-2xl bg-white dark:bg-night-surface border border-rose/25 dark:border-rose/30 px-3.5 py-3 flex items-center gap-3"
              >
                <span className="w-10 h-10 rounded-xl bg-rose-soft dark:bg-rose/20 flex items-center justify-center text-[20px] shrink-0">
                  {idea.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                    {idea.title}
                  </p>
                  <p className="text-[11px] text-ink-soft dark:text-night-muted truncate">
                    {t.matchCategories[idea.category]} · {t.nosotros.mutualMatchSub}
                  </p>
                </div>
                {idea.savedToBucket ? (
                  <span className="px-2.5 py-1 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[10.5px] font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-3 h-3" /> {t.nosotros.savedInList}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => saveMatchToBucket(idea)}
                    className="px-2.5 py-1.5 rounded-xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light text-[11px] font-bold flex items-center gap-1 shrink-0 hover:bg-terracotta hover:text-white transition-colors"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> {t.nosotros.saveToBucketBtn}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(matchedModalIdea)}
        onClose={() => setMatchedModalIdea(null)}
        title={t.nosotros.matchModalTitle}
        subtitle={t.nosotros.matchModalSub}
      >
        {matchedModalIdea && (
          <div className="text-center space-y-4 py-2">
            <div className="relative inline-flex items-center justify-center">
              <span className="w-24 h-24 rounded-full bg-rose-soft dark:bg-rose/25 flex items-center justify-center text-[48px] animate-nexo-pop">
                {matchedModalIdea.emoji}
              </span>
              <span className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md">
                <Heart className="w-4 h-4 fill-current" />
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[12px] font-bold">
                {getShortName(activeUser.name)} 💚 {getShortName(partnerUser.name)}
              </p>
              <h3 className="text-[20px] font-extrabold text-ink dark:text-night-ink">
                {matchedModalIdea.title}
              </h3>
              <p className="text-[13px] text-ink-soft dark:text-night-muted">
                {matchedModalIdea.description}
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setMatchedModalIdea(null)}
                className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink font-semibold text-[13.5px]"
              >
                {t.nosotros.keepVoting}
              </button>
              <button
                type="button"
                onClick={() => {
                  saveMatchToBucket(matchedModalIdea);
                  setMatchedModalIdea(null);
                }}
                className="flex-1 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 transition-colors"
              >
                <BookmarkPlus className="w-4 h-4" />
                Bucket List
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={t.nosotros.newProposalTitle}
        subtitle={t.nosotros.newProposalSub}
      >
        <form onSubmit={handleAddIdea} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.nosotros.proposalLabel}
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.nosotros.descLabel}
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MATCH_KEYS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNewCategory(cat)}
                className={`py-2 px-2 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1 ${
                  newCategory === cat
                    ? 'bg-terracotta-soft border-terracotta text-terracotta'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                }`}
              >
                <span>{CATEGORY_EMOJI[cat]}</span>
                <span>{t.matchCategories[cat]}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {MATCH_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setNewEmoji(em)}
                className={`h-10 rounded-xl text-[20px] border ${
                  newEmoji === em
                    ? 'bg-terracotta-soft border-terracotta'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {t.common.add}
          </button>
        </form>
      </Modal>
    </div>
  );
}
