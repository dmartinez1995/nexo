import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarHeart,
  Check,
  Heart,
  MessageCircleHeart,
  Pencil,
  Plus,
  Search,
  ShoppingBasket,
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
          {/* Termómetro de Estado de Ánimo (Selección múltiple + buscador + custom) */}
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
                const ids = entry.moodIds?.length > 0 ? entry.moodIds : [entry.moodId];
                const isMe = uid === state.activeUserId;

                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={isMe ? openMoodModal : undefined}
                    className={`text-left rounded-2xl p-2.5 border transition-all flex flex-col justify-between min-h-[124px] ${
                      isMe
                        ? 'bg-cream dark:bg-night-elevated border-terracotta/30 active:scale-[0.98]'
                        : 'bg-cream/60 dark:bg-night-elevated/60 border-line/80 dark:border-night-line cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="flex items-center gap-1 min-w-0">
                        <span className="text-[16px] leading-none">{u.avatarEmoji}</span>
                        <span className="text-[12.5px] font-bold text-ink dark:text-[#F4EFEA] truncate">
                          {u.name}
                        </span>
                      </span>
                      <span className="text-[10px] text-ink-soft dark:text-[#9C9288] shrink-0">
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
                        <p className="text-[11px] text-ink-soft dark:text-[#BEB4A9] line-clamp-2 leading-snug">
                          “{entry.note}”
                        </p>
                      ) : (
                        <p className="text-[10.5px] italic text-ink-soft/65">
                          {isMe ? t.inicio.noNoteMe : t.inicio.noNotePartner}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Barra rápida de selección múltiple + buscador */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-0.5 -mx-1 px-1">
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
                        : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-[#B6ACA2]'
                    }`}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}

              <button
                id="mood-search-more-btn"
                type="button"
                onClick={openMoodModal}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold border border-dashed border-terracotta/50 text-terracotta bg-terracotta-soft/60 dark:bg-terracotta/15 active:scale-95"
              >
                <Search className="w-3 h-3" />
                {isEn ? 'More moods' : 'Más / Buscar'}
              </button>
            </div>
          </section>

          {/* Tarjeta periódica: Pregunta rápida (sin mostrar total del banco) */}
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

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  id="inicio-answer-question-btn"
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setQuestionOpen(true);
                  }}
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
                {myAnswers.length > 0 && (
                  <button
                    id="inicio-review-answers-btn"
                    type="button"
                    onClick={() => setAnswersListOpen(true)}
                    className="h-9 px-3 rounded-xl bg-white/75 dark:bg-black/20 text-[#946212] dark:text-[#F4CB80] text-[12px] font-bold"
                  >
                    {isEn ? `My answers (${myAnswers.length})` : `Mis respuestas (${myAnswers.length})`}
                  </button>
                )}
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

          {/* Cuidados diarios (mascotas / hijos) */}
          <CareTasksCard />
        </div>

        {/* Columna derecha en tablet/horizontal: Módulo completo del Ciclo */}
        <div>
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
