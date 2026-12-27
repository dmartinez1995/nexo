import { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../context/useNexo';
import type {
  BucketCategory,
  BucketItem,
  ImportantDate,
  PlanesSubTab,
} from '../types/nexo';
import {
  formatCountdownBadge,
  formatFullDateEs,
  formatLocalISO,
  getCountdownDays,
} from '../utils/dates';
import { Modal } from '../components/ui/Modal';
import { SegmentedControl } from '../components/ui/SegmentedControl';

const DATE_TYPES: Record<ImportantDate['type'], { label: string; emoji: string }> = {
  aniversario: { label: 'Aniversario', emoji: '💛' },
  cumple: { label: 'Cumpleaños', emoji: '🎂' },
  viaje: { label: 'Viaje', emoji: '✈️' },
  cita: { label: 'Cita / Plan', emoji: '🍷' },
  otro: { label: 'Otro', emoji: '📌' },
};

const DATE_EMOJIS = ['💛', '🎂', '✈️', '🌊', '🏔️', '🍷', '💍', '🎟️', '🏡', '🎉', '🎄', '📌'];

const BUCKET_CATEGORIES: Record<BucketCategory, { label: string; emoji: string }> = {
  restaurantes: { label: 'Restaurantes', emoji: '🍜' },
  escapadas: { label: 'Escapadas', emoji: '🏔️' },
  pelis_series: { label: 'Pelis y Series', emoji: '🎬' },
  en_casa: { label: 'En casa', emoji: '🍕' },
  aventura: { label: 'Aventura', emoji: '🌅' },
};

const BUCKET_KEYS = Object.keys(BUCKET_CATEGORIES) as BucketCategory[];
const DATE_TYPE_KEYS = Object.keys(DATE_TYPES) as ImportantDate['type'][];

export function PlanesPage() {
  const {
    state,
    addImportantDate,
    updateImportantDate,
    deleteImportantDate,
    addBucketItem,
    updateBucketItem,
    deleteBucketItem,
    pushToast,
  } = useNexo();

  const [subTab, setSubTab] = useState<PlanesSubTab>('fechas');

  // --- Fechas Clave ---
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<ImportantDate | null>(null);
  const [dateTitle, setDateTitle] = useState('');
  const [dateValue, setDateValue] = useState(() => formatLocalISO(new Date()));
  const [dateType, setDateType] = useState<ImportantDate['type']>('cita');
  const [dateEmoji, setDateEmoji] = useState('💛');
  const [dateRecurring, setDateRecurring] = useState(false);
  const [dateNote, setDateNote] = useState('');

  // --- Bucket List ---
  const [bucketFilter, setBucketFilter] = useState<BucketCategory | 'all'>('all');
  const [bucketStatus, setBucketStatus] = useState<'pending' | 'completed'>('pending');
  const [bucketModalOpen, setBucketModalOpen] = useState(false);
  const [editingBucket, setEditingBucket] = useState<BucketItem | null>(null);
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketCategory, setBucketCategory] = useState<BucketCategory>('restaurantes');
  const [bucketEmoji, setBucketEmoji] = useState('🍜');

  // Modal recuerdo al completar
  const [completingItem, setCompletingItem] = useState<BucketItem | null>(null);
  const [memoryDate, setMemoryDate] = useState(() => formatLocalISO(new Date()));
  const [memoryNote, setMemoryNote] = useState('');

  const sortedDates = useMemo(() => {
    return state.importantDates
      .map((item) => ({ item, days: getCountdownDays(item) }))
      .sort((a, b) => {
        const aFuture = a.days >= 0;
        const bFuture = b.days >= 0;
        if (aFuture !== bFuture) return aFuture ? -1 : 1;
        return aFuture ? a.days - b.days : b.days - a.days;
      });
  }, [state.importantDates]);

  const filteredBucket = useMemo(() => {
    return state.bucketList.filter((item) => {
      if (bucketStatus === 'pending' && item.completed) return false;
      if (bucketStatus === 'completed' && !item.completed) return false;
      if (bucketFilter !== 'all' && item.category !== bucketFilter) return false;
      return true;
    });
  }, [bucketFilter, bucketStatus, state.bucketList]);

  const pendingBucketCount = state.bucketList.filter((b) => !b.completed).length;

  const openNewDate = () => {
    setEditingDate(null);
    setDateTitle('');
    setDateValue(formatLocalISO(new Date()));
    setDateType('cita');
    setDateEmoji('💛');
    setDateRecurring(false);
    setDateNote('');
    setDateModalOpen(true);
  };

  const openEditDate = (item: ImportantDate) => {
    setEditingDate(item);
    setDateTitle(item.title);
    setDateValue(item.date);
    setDateType(item.type);
    setDateEmoji(item.emoji);
    setDateRecurring(item.recurringYearly);
    setDateNote(item.note ?? '');
    setDateModalOpen(true);
  };

  const handleSaveDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateTitle.trim() || !dateValue) return;
    const payload = {
      title: dateTitle.trim(),
      date: dateValue,
      type: dateType,
      emoji: dateEmoji,
      recurringYearly: dateRecurring,
      note: dateNote.trim(),
    };
    if (editingDate) {
      updateImportantDate(editingDate.id, payload);
    } else {
      addImportantDate(payload);
    }
    setDateModalOpen(false);
  };

  const openNewBucket = () => {
    setEditingBucket(null);
    setBucketTitle('');
    setBucketCategory('restaurantes');
    setBucketEmoji(BUCKET_CATEGORIES.restaurantes.emoji);
    setBucketModalOpen(true);
  };

  const openEditBucket = (item: BucketItem) => {
    setEditingBucket(item);
    setBucketTitle(item.title);
    setBucketCategory(item.category);
    setBucketEmoji(item.emoji);
    setBucketModalOpen(true);
  };

  const handleSaveBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    if (editingBucket) {
      updateBucketItem(editingBucket.id, {
        title: bucketTitle.trim(),
        category: bucketCategory,
        emoji: bucketEmoji,
      });
      pushToast('Idea actualizada', { tone: 'success' });
    } else {
      addBucketItem({
        title: bucketTitle,
        category: bucketCategory,
        emoji: bucketEmoji,
      });
    }
    setBucketModalOpen(false);
  };

  const openCompleteModal = (item: BucketItem) => {
    setCompletingItem(item);
    setMemoryDate(item.completedAt ?? formatLocalISO(new Date()));
    setMemoryNote(item.memoryNote ?? '');
  };

  const handleCompleteBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingItem) return;
    updateBucketItem(completingItem.id, {
      completed: true,
      completedAt: memoryDate,
      memoryNote: memoryNote.trim(),
    });
    pushToast('¡Un recuerdo más juntos!', { emoji: '✨', tone: 'success' });
    setCompletingItem(null);
  };

  return (
    <div className="space-y-4">
      <SegmentedControl<PlanesSubTab>
        ariaLabel="Secciones de Planes"
        value={subTab}
        onChange={setSubTab}
        options={[
          { id: 'fechas', label: 'Fechas clave' },
          { id: 'bucket', label: 'Bucket List', badge: pendingBucketCount },
        ]}
      />

      {subTab === 'fechas' ? (
        <div className="space-y-3">
          <button
            id="date-add-btn"
            type="button"
            onClick={openNewDate}
            className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            Añadir fecha importante
          </button>

          {sortedDates.length === 0 ? (
            <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
              <p className="text-[28px] mb-2">📅</p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
                Sin cuentas atrás todavía
              </p>
              <p className="text-[12px] text-ink-soft mt-1">
                Guarda vuestro aniversario, cumpleaños o próximo viaje.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedDates.map(({ item, days }) => {
                const isSoon = days >= 0 && days <= 7;
                const isPast = days < 0;

                return (
                  <div
                    key={item.id}
                    className={`rounded-[24px] p-4 border transition-colors ${
                      isSoon
                        ? 'bg-terracotta-soft/75 dark:bg-terracotta/15 border-terracotta/30'
                        : 'bg-white dark:bg-night-surface border-line dark:border-night-line'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-11 h-11 rounded-2xl bg-cream dark:bg-night-elevated border border-line/70 dark:border-night-line flex items-center justify-center text-[22px] shrink-0">
                        {item.emoji}
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] leading-snug">
                            {item.title}
                          </h3>
                          <span
                            className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold leading-none ${
                              isSoon
                                ? 'bg-terracotta text-white'
                                : isPast
                                ? 'bg-cream-deep dark:bg-night-elevated text-ink-soft'
                                : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]'
                            }`}
                          >
                            {formatCountdownBadge(days)}
                          </span>
                        </div>

                        <p className="text-[12px] text-ink-soft dark:text-[#A89F95] mt-1 flex items-center gap-1.5 flex-wrap">
                          <span>{formatFullDateEs(item.date)}</span>
                          {item.recurringYearly && (
                            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
                              <Repeat className="w-3 h-3" /> Anual
                            </span>
                          )}
                        </p>

                        {item.note && (
                          <p className="text-[12px] text-ink/80 dark:text-[#D9D0C6] mt-1.5 leading-snug">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1 mt-2 pt-2 border-t border-line/50 dark:border-night-line/60">
                      <button
                        type="button"
                        onClick={() => openEditDate(item)}
                        className="px-2.5 py-1 rounded-xl text-[11.5px] font-semibold text-ink-soft hover:text-ink dark:hover:text-white flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteImportantDate(item.id)}
                        className="px-2.5 py-1 rounded-xl text-[11.5px] font-semibold text-ink-soft hover:text-rose flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Borrar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line flex-1">
              <button
                type="button"
                onClick={() => setBucketStatus('pending')}
                className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold transition-colors ${
                  bucketStatus === 'pending'
                    ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink'
                    : 'text-ink-soft dark:text-[#A89F95]'
                }`}
              >
                Pendientes ({pendingBucketCount})
              </button>
              <button
                type="button"
                onClick={() => setBucketStatus('completed')}
                className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold transition-colors ${
                  bucketStatus === 'completed'
                    ? 'bg-sage text-white'
                    : 'text-ink-soft dark:text-[#A89F95]'
                }`}
              >
                Hechos ({state.bucketList.length - pendingBucketCount})
              </button>
            </div>
            <button
              id="bucket-add-btn"
              type="button"
              onClick={openNewBucket}
              aria-label="Nueva idea"
              className="h-10 w-10 rounded-xl bg-terracotta text-white flex items-center justify-center shadow-sm active:scale-95 transition-transform shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4">
            <button
              type="button"
              onClick={() => setBucketFilter('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
                bucketFilter === 'all'
                  ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                  : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
              }`}
            >
              Todas
            </button>
            {BUCKET_KEYS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBucketFilter(cat)}
                className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
                  bucketFilter === cat
                    ? 'bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink border-transparent'
                    : 'bg-white dark:bg-night-surface text-ink-soft dark:text-[#B6ACA2] border-line dark:border-night-line'
                }`}
              >
                <span>{BUCKET_CATEGORIES[cat].emoji}</span>
                <span>{BUCKET_CATEGORIES[cat].label}</span>
              </button>
            ))}
          </div>

          {filteredBucket.length === 0 ? (
            <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
              <p className="text-[28px] mb-2">{bucketStatus === 'pending' ? '✨' : '📖'}</p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
                {bucketStatus === 'pending'
                  ? 'No hay ideas pendientes aquí'
                  : 'Todavía no hay recuerdos completados'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBucket.map((item) => {
                const cat = BUCKET_CATEGORIES[item.category];
                const author = state.users[item.createdBy];
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line p-3.5 flex items-start gap-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        item.completed
                          ? updateBucketItem(item.id, { completed: false })
                          : openCompleteModal(item)
                      }
                      aria-label={item.completed ? 'Marcar como pendiente' : 'Marcar como hecho'}
                      className={`mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        item.completed
                          ? 'bg-sage border-sage text-white'
                          : 'border-line dark:border-night-line text-transparent hover:border-sage'
                      }`}
                    >
                      {item.completed ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-1.5">
                        <span className="text-[16px] leading-snug shrink-0">{item.emoji}</span>
                        <p
                          className={`text-[13.5px] font-bold leading-snug ${
                            item.completed
                              ? 'text-ink-soft dark:text-[#9C9288] line-through'
                              : 'text-ink dark:text-[#F4EFEA]'
                          }`}
                        >
                          {item.title}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#B6ACA2]">
                          {cat.label}
                        </span>
                        <span className="text-[10.5px] text-ink-soft dark:text-[#9C9288]">
                          Por {author.name}
                        </span>
                        {item.completedAt && item.completed && (
                          <span className="text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
                            · {formatFullDateEs(item.completedAt)}
                          </span>
                        )}
                      </div>

                      {item.completed && item.memoryNote && (
                        <p className="mt-2 text-[12px] italic text-ink/85 dark:text-[#DDD3C9] bg-sage-soft/60 dark:bg-sage/15 rounded-xl px-3 py-2 leading-relaxed">
                          “{item.memoryNote}”
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditBucket(item)}
                        aria-label="Editar idea"
                        className="p-1.5 rounded-lg text-ink-soft hover:text-ink dark:hover:text-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBucketItem(item.id)}
                        aria-label="Eliminar idea"
                        className="p-1.5 rounded-lg text-ink-soft hover:text-rose"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Fecha clave */}
      <Modal
        open={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        title={editingDate ? 'Editar fecha' : 'Nueva fecha clave'}
      >
        <form onSubmit={handleSaveDate} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Título</label>
            <input
              type="text"
              required
              value={dateTitle}
              onChange={(e) => setDateTitle(e.target.value)}
              placeholder="Ej: Aniversario, viaje a Lisboa..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Fecha</label>
              <input
                type="date"
                required
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Tipo</label>
              <select
                value={dateType}
                onChange={(e) => {
                  const next = e.target.value as ImportantDate['type'];
                  setDateType(next);
                  setDateEmoji(DATE_TYPES[next].emoji);
                }}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
              >
                {DATE_TYPE_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {DATE_TYPES[k].emoji} {DATE_TYPES[k].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Icono</label>
            <div className="grid grid-cols-6 gap-1.5">
              {DATE_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDateEmoji(em)}
                  className={`h-10 rounded-xl text-[20px] border ${
                    dateEmoji === em
                      ? 'bg-terracotta-soft border-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line cursor-pointer">
            <div>
              <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">Repetir cada año</p>
              <p className="text-[11px] text-ink-soft">Ideal para aniversarios y cumpleaños</p>
            </div>
            <input
              type="checkbox"
              checked={dateRecurring}
              onChange={(e) => setDateRecurring(e.target.checked)}
              className="w-5 h-5 accent-terracotta"
            />
          </label>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Nota (opcional)</label>
            <input
              type="text"
              value={dateNote}
              onChange={(e) => setDateNote(e.target.value)}
              placeholder="Ej: Reservar mesa con antelación"
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {editingDate ? 'Guardar cambios' : 'Guardar fecha'}
          </button>
        </form>
      </Modal>

      {/* Modal: Idea de Bucket List */}
      <Modal
        open={bucketModalOpen}
        onClose={() => setBucketModalOpen(false)}
        title={editingBucket ? 'Editar idea' : 'Nueva idea de plan'}
      >
        <form onSubmit={handleSaveBucket} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Plan o deseo</label>
            <input
              type="text"
              required
              value={bucketTitle}
              onChange={(e) => setBucketTitle(e.target.value)}
              placeholder="Ej: Ver auroras boreales, probar brunch nuevo..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">Etiqueta</label>
            <div className="grid grid-cols-2 gap-1.5">
              {BUCKET_KEYS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setBucketCategory(cat);
                    setBucketEmoji(BUCKET_CATEGORIES[cat].emoji);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium ${
                    bucketCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span>{BUCKET_CATEGORIES[cat].emoji}</span>
                  <span>{BUCKET_CATEGORIES[cat].label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {editingBucket ? 'Guardar cambios' : 'Añadir a Bucket List'}
          </button>
        </form>
      </Modal>

      {/* Modal: Guardar recuerdo al completar */}
      <Modal
        open={Boolean(completingItem)}
        onClose={() => setCompletingItem(null)}
        title="¡Plan completado!"
        subtitle={completingItem?.title}
      >
        <form onSubmit={handleCompleteBucket} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              ¿Cuándo lo hicisteis?
            </label>
            <input
              type="date"
              required
              value={memoryDate}
              onChange={(e) => setMemoryDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              Nota o recuerdo (opcional)
            </label>
            <textarea
              rows={3}
              value={memoryNote}
              onChange={(e) => setMemoryNote(e.target.value)}
              placeholder="Qué es lo que más os gustó..."
              className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-sage text-white font-bold text-[14px]"
          >
            Guardar recuerdo
          </button>
        </form>
      </Modal>
    </div>
  );
}
