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
import type { MatchCategory, MatchIdea } from '../../types/nexo';
import { Modal } from '../ui/Modal';

const CATEGORY_META: Record<MatchCategory, { label: string; emoji: string }> = {
  cenas: { label: 'Cenas', emoji: '🍽️' },
  finde: { label: 'Finde', emoji: '🌤️' },
  en_casa: { label: 'En casa', emoji: '🛋️' },
};

const MATCH_KEYS = Object.keys(CATEGORY_META) as MatchCategory[];
const MATCH_EMOJIS = ['🌮', '🍣', '🍕', '🍝', '🍷', '🎬', '🎲', '🍦', '🥞', '🏡', '🕯️', '🌿'];

export function MatchDeck() {
  const {
    state,
    activeUser,
    partnerUser,
    voteMatchIdea,
    resetMatchVote,
    saveMatchToBucket,
    addMatchIdea,
  } = useNexo();

  const [filter, setFilter] = useState<MatchCategory | 'all'>('all');
  const [matchedModalIdea, setMatchedModalIdea] = useState<MatchIdea | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<MatchCategory>('cenas');
  const [newEmoji, setNewEmoji] = useState('🌮');

  // Estado para arrastre táctil/ratón tipo swipe
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);

  const activeId = state.activeUserId;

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
    setDragX(0);
    setIsDragging(false);
    const res = voteMatchIdea(idea.id, vote);
    if (res.matched && res.idea) {
      setMatchedModalIdea({
        ...res.idea,
        votes: { ...res.idea.votes, [activeId]: 'like' },
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentCard) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || startXRef.current === null) return;
    setDragX(e.clientX - startXRef.current);
  };

  const handlePointerUp = () => {
    if (!isDragging || !currentCard) return;
    const delta = dragX;
    startXRef.current = null;
    setIsDragging(false);
    if (delta > 85) {
      handleVote(currentCard, 'like');
    } else if (delta < -85) {
      handleVote(currentCard, 'pass');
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

  const rotation = Math.max(-14, Math.min(14, dragX / 16));
  const likeOpacity = Math.min(1, Math.max(0, dragX / 80));
  const passOpacity = Math.min(1, Math.max(0, -dragX / 80));

  return (
    <div className="space-y-4">
      {/* Cabecera de filtros */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
              filter === 'all'
                ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
            }`}
          >
            Todos
          </button>
          {MATCH_KEYS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
                filter === cat
                  ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                  : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
              }`}
            >
              <span>{CATEGORY_META[cat].emoji}</span>
              <span>{CATEGORY_META[cat].label}</span>
            </button>
          ))}
        </div>

        <button
          id="match-add-btn"
          type="button"
          onClick={() => setAddModalOpen(true)}
          aria-label="Añadir propuesta"
          className="h-9 w-9 rounded-full bg-terracotta text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Nota contextual del usuario activo */}
      <p className="text-[12px] text-ink-soft dark:text-[#A89F95] text-center">
        Votando como <strong className="text-ink dark:text-[#F4EFEA]">{activeUser.name}</strong> ·
        cambia de vista arriba para probar el ¡Match! con {partnerUser.name}
      </p>

      {/* Mazo tipo Swipe */}
      {currentCard ? (
        <div className="space-y-4">
          <div className="relative h-[290px] flex items-center justify-center touch-pan-y">
            {/* Tarjeta trasera decorativa */}
            {pendingCards[1] && (
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-3 bottom-1 rounded-[30px] bg-cream-deep dark:bg-night-elevated border border-line/70 dark:border-night-line scale-[0.95] opacity-75"
              />
            )}

            {/* Tarjeta principal deslizable */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: `translateX(${dragX}px) rotate(${rotation}deg)`,
                transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full h-full rounded-[30px] bg-white dark:bg-night-surface border border-line dark:border-night-line shadow-md p-6 flex flex-col items-center justify-between text-center select-none cursor-grab active:cursor-grabbing"
            >
              {/* Sellos de arrastre */}
              <span
                style={{ opacity: likeOpacity }}
                className="absolute top-5 left-5 px-3 py-1 rounded-xl border-2 border-sage text-sage font-extrabold text-[13px] tracking-wider -rotate-12 pointer-events-none"
              >
                ME GUSTA
              </span>
              <span
                style={{ opacity: passOpacity }}
                className="absolute top-5 right-5 px-3 py-1 rounded-xl border-2 border-ink-soft text-ink-soft font-extrabold text-[13px] tracking-wider rotate-12 pointer-events-none"
              >
                PASO
              </span>

              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#C4B9AD]">
                {CATEGORY_META[currentCard.category].emoji} {CATEGORY_META[currentCard.category].label}
              </span>

              <div className="space-y-3 my-auto">
                <span className="text-[64px] leading-none block">{currentCard.emoji}</span>
                <h3
                  id="match-card-title"
                  className="text-[22px] font-extrabold tracking-tight text-ink dark:text-[#F4EFEA] leading-tight"
                >
                  {currentCard.title}
                </h3>
                <p className="text-[13.5px] text-ink-soft dark:text-[#B6ACA2] max-w-[260px] mx-auto leading-relaxed">
                  {currentCard.description}
                </p>
              </div>

              <span className="text-[11px] font-medium text-ink-soft/75 dark:text-[#9C9288]">
                Quedan {pendingCards.length} por votar · Desliza o usa los botones
              </span>
            </div>
          </div>

          {/* Botones Paso / Me gusta */}
          <div className="flex items-center justify-center gap-6">
            <button
              id="match-pass-btn"
              type="button"
              onClick={() => handleVote(currentCard, 'pass')}
              aria-label="Paso"
              className="w-16 h-16 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-ink-soft dark:text-[#C4B9AD] shadow-sm flex items-center justify-center hover:text-ink active:scale-90 transition-all"
            >
              <X className="w-7 h-7" strokeWidth={2.5} />
            </button>

            <button
              id="match-like-btn"
              type="button"
              onClick={() => handleVote(currentCard, 'like')}
              aria-label="Me gusta"
              className="w-16 h-16 rounded-full bg-rose text-white shadow-md flex items-center justify-center active:scale-90 transition-all"
            >
              <Heart className="w-7 h-7 fill-current" />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[28px] bg-white dark:bg-night-surface border border-dashed border-line dark:border-night-line p-8 text-center space-y-3">
          <p className="text-[36px] leading-none">🎉</p>
          <p className="text-[15px] font-bold text-ink dark:text-[#F4EFEA]">
            ¡Ya votaste todas estas ideas!
          </p>
          <p className="text-[12.5px] text-ink-soft dark:text-[#A89F95]">
            Añade propuestas nuevas o cambia a la vista de {partnerUser.name} para descubrir coincidencias.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetMyVotes}
              className="px-4 py-2 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] text-[12.5px] font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Repasar
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="px-4 py-2 rounded-2xl bg-terracotta text-white text-[12.5px] font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva idea
            </button>
          </div>
        </div>
      )}

      {/* Matches conseguidos */}
      <section className="pt-2 space-y-2.5">
        <h3 className="text-[14px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2 px-0.5">
          <Sparkles className="w-4 h-4 text-rose" />
          Vuestros Matches
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-soft dark:bg-rose/20 text-rose">
            {matchedCards.length}
          </span>
        </h3>

        {matchedCards.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft dark:text-[#9C9288] bg-white/60 dark:bg-night-surface/60 border border-line/70 dark:border-night-line rounded-2xl p-4 text-center">
            Cuando ambos deis «Me gusta» al mismo plan, aparecerá aquí.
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
                  <p className="text-[13.5px] font-bold text-ink dark:text-[#F4EFEA] truncate">
                    {idea.title}
                  </p>
                  <p className="text-[11px] text-ink-soft dark:text-[#A89F95] truncate">
                    {CATEGORY_META[idea.category].label} · Coincidencia mutua
                  </p>
                </div>
                {idea.savedToBucket ? (
                  <span className="px-2.5 py-1 rounded-full bg-sage-soft dark:bg-sage/20 text-sage text-[10.5px] font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-3 h-3" /> En lista
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => saveMatchToBucket(idea)}
                    className="px-2.5 py-1.5 rounded-xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" /> Guardar
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal: ¡Match! */}
      <Modal
        open={Boolean(matchedModalIdea)}
        onClose={() => setMatchedModalIdea(null)}
        title="¡Match!"
        subtitle={`A ${state.users.A.name} y a ${state.users.B.name} os apetece lo mismo`}
      >
        {matchedModalIdea && (
          <div className="text-center space-y-4 py-2">
            <div className="relative inline-flex items-center justify-center">
              <span className="w-24 h-24 rounded-full bg-rose-soft dark:bg-rose/25 flex items-center justify-center text-[48px] animate-nexo-pop">
                {matchedModalIdea.emoji}
              </span>
              <span className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-rose text-white flex items-center justify-center shadow-md">
                <Heart className="w-4 h-4 fill-current" />
              </span>
            </div>

            <div>
              <h3 className="text-[20px] font-extrabold text-ink dark:text-[#F4EFEA]">
                {matchedModalIdea.title}
              </h3>
              <p className="text-[13px] text-ink-soft dark:text-[#B6ACA2] mt-1">
                {matchedModalIdea.description}
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setMatchedModalIdea(null)}
                className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13.5px]"
              >
                Seguir votando
              </button>
              <button
                type="button"
                onClick={() => {
                  saveMatchToBucket(matchedModalIdea);
                  setMatchedModalIdea(null);
                }}
                className="flex-1 h-11 rounded-2xl bg-rose text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5"
              >
                <BookmarkPlus className="w-4 h-4" />
                A Bucket List
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Añadir propuesta */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Nueva propuesta"
        subtitle="Entrará en el mazo con tu «Me gusta»"
      >
        <form onSubmit={handleAddIdea} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Idea</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej: Noche de crepes salados"
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Por qué os va a encantar..."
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
                <span>{CATEGORY_META[cat].emoji}</span>
                <span>{CATEGORY_META[cat].label}</span>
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
            Añadir propuesta
          </button>
        </form>
      </Modal>
    </div>
  );
}
