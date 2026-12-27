import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../context/useNexo';
import { formatCountdownText } from '../i18n/translations';
import type {
  BucketCategory,
  BucketItem,
  ImportantDate,
  PlanesSubTab,
} from '../types/nexo';
import { buildGoogleCalendarUrl, downloadICSFile } from '../utils/calendar';
import { checkDateCycleOverlap, predictNextCycles } from '../utils/cycle';
import { formatFullDateEs, formatLocalISO, getCountdownDays } from '../utils/dates';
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

const BUCKET_EMOJIS: Record<BucketCategory, string> = {
  restaurantes: '🍜',
  escapadas: '🏔️',
  pelis_series: '🎬',
  en_casa: '🍕',
  aventura: '🌅',
};

const BUCKET_KEYS = Object.keys(BUCKET_EMOJIS) as BucketCategory[];
const DATE_TYPE_KEYS = Object.keys(DATE_TYPES) as ImportantDate['type'][];

export function PlanesPage() {
  const {
    t,
    locale,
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

  // Modal de calendario (Google Calendar / Apple .ics)
  const [calendarItem, setCalendarItem] = useState<ImportantDate | null>(null);

  // --- Bucket List ---
  const [bucketFilter, setBucketFilter] = useState<BucketCategory | 'all'>('all');
  const [bucketStatus, setBucketStatus] = useState<'pending' | 'completed'>('pending');
  const [bucketModalOpen, setBucketModalOpen] = useState(false);
  const [editingBucket, setEditingBucket] = useState<BucketItem | null>(null);
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketCategory, setBucketCategory] = useState<BucketCategory>('restaurantes');
  const [bucketEmoji, setBucketEmoji] = useState('🍜');

  const [completingItem, setCompletingItem] = useState<BucketItem | null>(null);
  const [memoryDate, setMemoryDate] = useState(() => formatLocalISO(new Date()));
  const [memoryNote, setMemoryNote] = useState('');

  const cyclePredictions = useMemo(
    () => predictNextCycles(state.settings.cycle, 6),
    [state.settings.cycle]
  );

  const sortedDates = useMemo(() => {
    return state.importantDates
      .map((item) => ({
        item,
        days: getCountdownDays(item),
        cycleOverlap: checkDateCycleOverlap(item.date, state.settings.cycle, cyclePredictions),
      }))
      .sort((a, b) => {
        const aFuture = a.days >= 0;
        const bFuture = b.days >= 0;
        if (aFuture !== bFuture) return aFuture ? -1 : 1;
        return aFuture ? a.days - b.days : b.days - a.days;
      });
  }, [cyclePredictions, state.importantDates, state.settings.cycle]);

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
    setBucketEmoji(BUCKET_EMOJIS.restaurantes);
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
      pushToast(t.common.save, { tone: 'success' });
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
    pushToast(t.planes.completeTitle, { emoji: '✨', tone: 'success' });
    setCompletingItem(null);
  };

  return (
    <div className="space-y-4">
      <SegmentedControl<PlanesSubTab>
        ariaLabel={t.header.planes.title}
        value={subTab}
        onChange={setSubTab}
        options={[
          { id: 'fechas', label: t.planes.tabFechas },
          { id: 'bucket', label: t.planes.tabBucket, badge: pendingBucketCount },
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
            {t.planes.addDateBtn}
          </button>

          {sortedDates.length === 0 ? (
            <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
              <p className="text-[28px] mb-2">📅</p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
                {t.planes.noDatesTitle}
              </p>
              <p className="text-[12px] text-ink-soft mt-1">{t.planes.noDatesSub}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {sortedDates.map(({ item, days, cycleOverlap }) => {
                const isSoon = days >= 0 && days <= 7;
                const isPast = days < 0;

                const overlapLabel =
                  cycleOverlap === 'period'
                    ? locale === 'en'
                      ? 'Est. period'
                      : 'Posible periodo'
                    : cycleOverlap === 'ovulation'
                    ? locale === 'en'
                      ? 'Ovulation'
                      : 'Ovulación'
                    : cycleOverlap === 'fertile'
                    ? locale === 'en'
                      ? 'Fertile window'
                      : 'Ventana fértil'
                    : null;

                const overlapClass =
                  cycleOverlap === 'period'
                    ? 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-[#F4B4C0]'
                    : cycleOverlap === 'ovulation'
                    ? 'bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D]'
                    : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1]';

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
                            {formatCountdownText(days, locale)}
                          </span>
                        </div>

                        <p className="text-[12px] text-ink-soft dark:text-[#A89F95] mt-1 flex items-center gap-1.5 flex-wrap">
                          <span>{formatFullDateEs(item.date)}</span>
                          {item.recurringYearly && (
                            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
                              <Repeat className="w-3 h-3" /> {t.planes.yearly}
                            </span>
                          )}
                        </p>

                        {overlapLabel && (
                          <span
                            className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${overlapClass}`}
                          >
                            {cycleOverlap === 'period' ? '🩸' : cycleOverlap === 'ovulation' ? '☀️' : '🌱'}{' '}
                            {overlapLabel}
                          </span>
                        )}

                        {item.note && (
                          <p className="text-[12px] text-ink/80 dark:text-[#D9D0C6] mt-1.5 leading-snug">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-line/50 dark:border-night-line/60">
                      <button
                        type="button"
                        onClick={() => setCalendarItem(item)}
                        className="px-3 py-1.5 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] text-[11.5px] font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        {t.planes.addToCalendar}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDate(item)}
                          className="px-2.5 py-1 rounded-xl text-[11.5px] font-semibold text-ink-soft hover:text-ink dark:hover:text-white flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> {t.common.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteImportantDate(item.id)}
                          className="px-2.5 py-1 rounded-xl text-[11.5px] font-semibold text-ink-soft hover:text-rose flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> {t.common.delete}
                        </button>
                      </div>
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
                {t.planes.pending} ({pendingBucketCount})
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
                {t.planes.completed} ({state.bucketList.length - pendingBucketCount})
              </button>
            </div>
            <button
              id="bucket-add-btn"
              type="button"
              onClick={openNewBucket}
              aria-label={t.planes.newIdeaTitle}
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
              {t.common.all}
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
                <span>{BUCKET_EMOJIS[cat]}</span>
                <span>{t.bucketCategories[cat]}</span>
              </button>
            ))}
          </div>

          {filteredBucket.length === 0 ? (
            <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
              <p className="text-[28px] mb-2">{bucketStatus === 'pending' ? '✨' : '📖'}</p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
                {bucketStatus === 'pending' ? t.planes.noPendingBucket : t.planes.noCompletedBucket}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBucket.map((item) => {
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
                      aria-label={item.completed ? 'Undo' : 'Complete'}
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
                          {t.bucketCategories[item.category]}
                        </span>
                        <span className="text-[10.5px] text-ink-soft dark:text-[#9C9288]">
                          {t.planes.byPrefix} {author.name}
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
                        aria-label={t.common.edit}
                        className="p-1.5 rounded-lg text-ink-soft hover:text-ink dark:hover:text-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBucketItem(item.id)}
                        aria-label={t.common.delete}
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

      {/* Modal: Agregar al calendario */}
      <Modal
        open={Boolean(calendarItem)}
        onClose={() => setCalendarItem(null)}
        title={t.planes.addToCalendar}
        subtitle={calendarItem?.title}
      >
        {calendarItem && (
          <div className="space-y-2.5">
            <a
              href={buildGoogleCalendarUrl(calendarItem)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                pushToast(t.planes.calendarAddedToast, { emoji: '📅', tone: 'success' });
                setCalendarItem(null);
              }}
              className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm"
            >
              <ExternalLink className="w-4 h-4" />
              {t.planes.googleCalendar}
            </a>

            <button
              type="button"
              onClick={() => {
                downloadICSFile(calendarItem);
                pushToast(t.planes.calendarAddedToast, { emoji: '📲', tone: 'success' });
                setCalendarItem(null);
              }}
              className="w-full h-12 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] font-bold text-[14px] flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              {t.planes.appleIcsCalendar}
            </button>
          </div>
        )}
      </Modal>

      {/* Modal: Fecha clave */}
      <Modal
        open={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        title={editingDate ? t.planes.editDateTitle : t.planes.newDateTitle}
      >
        <form onSubmit={handleSaveDate} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.planes.titleLabel}
            </label>
            <input
              type="text"
              required
              value={dateTitle}
              onChange={(e) => setDateTitle(e.target.value)}
              placeholder="Ej: Aniversario, viaje..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
                {t.casa.dateLabel}
              </label>
              <input
                type="date"
                required
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
                {t.planes.typeLabel}
              </label>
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

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line cursor-pointer">
            <div>
              <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                {t.planes.repeatYearlyTitle}
              </p>
              <p className="text-[11px] text-ink-soft">{t.planes.repeatYearlySub}</p>
            </div>
            <input
              type="checkbox"
              checked={dateRecurring}
              onChange={(e) => setDateRecurring(e.target.checked)}
              className="w-5 h-5 accent-terracotta"
            />
          </label>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.inicio.noteLabel}
            </label>
            <input
              type="text"
              value={dateNote}
              onChange={(e) => setDateNote(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>

      {/* Modal: Idea Bucket List */}
      <Modal
        open={bucketModalOpen}
        onClose={() => setBucketModalOpen(false)}
        title={editingBucket ? t.planes.editIdeaTitle : t.planes.newIdeaTitle}
      >
        <form onSubmit={handleSaveBucket} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.planes.ideaLabel}
            </label>
            <input
              type="text"
              required
              value={bucketTitle}
              onChange={(e) => setBucketTitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.planes.tagLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {BUCKET_KEYS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setBucketCategory(cat);
                    setBucketEmoji(BUCKET_EMOJIS[cat]);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-medium ${
                    bucketCategory === cat
                      ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta'
                      : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-[#E7E0D8]'
                  }`}
                >
                  <span>{BUCKET_EMOJIS[cat]}</span>
                  <span>{t.bucketCategories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {editingBucket ? t.common.save : t.planes.addToBucketBtn}
          </button>
        </form>
      </Modal>

      {/* Modal: Guardar recuerdo */}
      <Modal
        open={Boolean(completingItem)}
        onClose={() => setCompletingItem(null)}
        title={t.planes.completeTitle}
        subtitle={completingItem?.title}
      >
        <form onSubmit={handleCompleteBucket} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1.5">
              {t.planes.whenDidYou}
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
              {t.planes.memoryLabel}
            </label>
            <textarea
              rows={3}
              value={memoryNote}
              onChange={(e) => setMemoryNote(e.target.value)}
              placeholder={t.planes.memoryPlaceholder}
              className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-sage text-white font-bold text-[14px]"
          >
            {t.planes.saveMemoryBtn}
          </button>
        </form>
      </Modal>
    </div>
  );
}
