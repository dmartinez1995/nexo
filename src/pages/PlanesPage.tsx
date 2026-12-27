import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  Wallet,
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
import { ConfettiBurst } from '../components/ui/ConfettiBurst';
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

function resolveMapsUrl(location?: string, mapsUrl?: string): string | null {
  const cleanUrl = mapsUrl?.trim();
  if (cleanUrl && /^https?:\/\//i.test(cleanUrl)) return cleanUrl;
  const cleanLoc = location?.trim();
  if (cleanLoc) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanLoc)}`;
  }
  return null;
}

function resolveSafeUrl(raw?: string): string | null {
  const clean = raw?.trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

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
  const [showConfetti, setShowConfetti] = useState(false);

  // --- Fechas Clave ---
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<ImportantDate | null>(null);
  const [dateTitle, setDateTitle] = useState('');
  const [dateValue, setDateValue] = useState(() => formatLocalISO(new Date()));
  const [dateType, setDateType] = useState<ImportantDate['type']>('cita');
  const [dateEmoji, setDateEmoji] = useState('💛');
  const [dateRecurring, setDateRecurring] = useState(false);
  const [dateNote, setDateNote] = useState('');
  const [dateLocation, setDateLocation] = useState('');
  const [dateMapsUrl, setDateMapsUrl] = useState('');
  const [dateExtraUrl, setDateExtraUrl] = useState('');
  const [dateBudget, setDateBudget] = useState('');

  const [calendarItem, setCalendarItem] = useState<ImportantDate | null>(null);

  // --- Bucket List ---
  const [bucketFilter, setBucketFilter] = useState<BucketCategory | 'all'>('all');
  const [bucketStatus, setBucketStatus] = useState<'pending' | 'completed'>('pending');
  const [bucketModalOpen, setBucketModalOpen] = useState(false);
  const [editingBucket, setEditingBucket] = useState<BucketItem | null>(null);
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketCategory, setBucketCategory] = useState<BucketCategory>('restaurantes');
  const [bucketEmoji, setBucketEmoji] = useState('🍜');
  const [bucketLocation, setBucketLocation] = useState('');
  const [bucketMapsUrl, setBucketMapsUrl] = useState('');
  const [bucketExtraUrl, setBucketExtraUrl] = useState('');
  const [bucketBudget, setBucketBudget] = useState('');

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

  const isEn = locale === 'en';

  const triggerCelebration = () => {
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), 1800);
  };

  const openNewDate = () => {
    setEditingDate(null);
    setDateTitle('');
    setDateValue(formatLocalISO(new Date()));
    setDateType('cita');
    setDateEmoji('💛');
    setDateRecurring(false);
    setDateNote('');
    setDateLocation('');
    setDateMapsUrl('');
    setDateExtraUrl('');
    setDateBudget('');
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
    setDateLocation(item.location ?? '');
    setDateMapsUrl(item.mapsUrl ?? '');
    setDateExtraUrl(item.extraUrl ?? '');
    setDateBudget(item.budget ?? '');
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
      location: dateLocation.trim() || undefined,
      mapsUrl: dateMapsUrl.trim() || undefined,
      extraUrl: dateExtraUrl.trim() || undefined,
      budget: dateBudget.trim() || undefined,
    };
    if (editingDate) {
      updateImportantDate(editingDate.id, payload);
    } else {
      addImportantDate(payload);
      triggerCelebration();
    }
    setDateModalOpen(false);
  };

  const openNewBucket = () => {
    setEditingBucket(null);
    setBucketTitle('');
    setBucketCategory('restaurantes');
    setBucketEmoji(BUCKET_EMOJIS.restaurantes);
    setBucketLocation('');
    setBucketMapsUrl('');
    setBucketExtraUrl('');
    setBucketBudget('');
    setBucketModalOpen(true);
  };

  const openEditBucket = (item: BucketItem) => {
    setEditingBucket(item);
    setBucketTitle(item.title);
    setBucketCategory(item.category);
    setBucketEmoji(item.emoji);
    setBucketLocation(item.location ?? '');
    setBucketMapsUrl(item.mapsUrl ?? '');
    setBucketExtraUrl(item.extraUrl ?? '');
    setBucketBudget(item.budget ?? '');
    setBucketModalOpen(true);
  };

  const handleSaveBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    const extras = {
      location: bucketLocation.trim() || undefined,
      mapsUrl: bucketMapsUrl.trim() || undefined,
      extraUrl: bucketExtraUrl.trim() || undefined,
      budget: bucketBudget.trim() || undefined,
    };
    if (editingBucket) {
      updateBucketItem(editingBucket.id, {
        title: bucketTitle.trim(),
        category: bucketCategory,
        emoji: bucketEmoji,
        ...extras,
      });
      pushToast(t.common.save, { tone: 'success' });
    } else {
      addBucketItem({
        title: bucketTitle,
        category: bucketCategory,
        emoji: bucketEmoji,
        ...extras,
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
    pushToast(t.planes.completeTitle, { emoji: '🎉', tone: 'success' });
    triggerCelebration();
    setCompletingItem(null);
  };

  return (
    <div className="space-y-4">
      <ConfettiBurst active={showConfetti} />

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
              <p className="text-[28px] mb-2 animate-nexo-float inline-block">📅</p>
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
                const mapsHref = resolveMapsUrl(item.location, item.mapsUrl);
                const extraHref = resolveSafeUrl(item.extraUrl);

                const overlapLabel =
                  cycleOverlap === 'period'
                    ? isEn
                      ? 'Est. period'
                      : 'Posible periodo'
                    : cycleOverlap === 'ovulation'
                    ? isEn
                      ? 'Ovulation'
                      : 'Ovulación'
                    : cycleOverlap === 'fertile'
                    ? isEn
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
                    className={`rounded-[24px] p-4 border transition-colors animate-nexo-pop ${
                      isSoon
                        ? 'bg-gradient-to-br from-terracotta-soft/90 to-amber-soft/50 dark:from-terracotta/20 dark:to-night-surface border-terracotta/30'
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

                        {/* Etiquetas extra: ciclo, lugar, presupuesto */}
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {overlapLabel && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${overlapClass}`}
                            >
                              {cycleOverlap === 'period' ? '🩸' : cycleOverlap === 'ovulation' ? '☀️' : '🌱'}{' '}
                              {overlapLabel}
                            </span>
                          )}
                          {item.location && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-soft dark:bg-sky/20 text-sky dark:text-[#93C5FD] text-[10.5px] font-semibold">
                              <MapPin className="w-2.5 h-2.5" /> {item.location}
                            </span>
                          )}
                          {item.budget && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] text-[10.5px] font-semibold">
                              <Wallet className="w-2.5 h-2.5" /> {item.budget}
                            </span>
                          )}
                        </div>

                        {item.note && (
                          <p className="text-[12px] text-ink/80 dark:text-[#D9D0C6] mt-1.5 leading-snug">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap mt-2.5 pt-2.5 border-t border-line/50 dark:border-night-line/60">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setCalendarItem(item)}
                          className="px-2.5 py-1.5 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-transform"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          {t.planes.addToCalendar}
                        </button>

                        {mapsHref && (
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-sky-soft dark:bg-sky/20 text-sky dark:text-[#93C5FD] text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            Maps
                          </a>
                        )}

                        {extraHref && (
                          <a
                            href={extraHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] text-[11px] font-bold flex items-center gap-1"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            Link
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDate(item)}
                          className="px-2 py-1 rounded-xl text-[11px] font-semibold text-ink-soft hover:text-ink dark:hover:text-white flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteImportantDate(item.id)}
                          className="px-2 py-1 rounded-xl text-[11px] font-semibold text-ink-soft hover:text-rose flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
              <p className="text-[28px] mb-2 animate-nexo-float inline-block">
                {bucketStatus === 'pending' ? '✨' : '📖'}
              </p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
                {bucketStatus === 'pending' ? t.planes.noPendingBucket : t.planes.noCompletedBucket}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredBucket.map((item) => {
                const author = state.users[item.createdBy];
                const mapsHref = resolveMapsUrl(item.location, item.mapsUrl);
                const extraHref = resolveSafeUrl(item.extraUrl);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line p-3.5 flex items-start gap-3 animate-nexo-pop"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        item.completed
                          ? updateBucketItem(item.id, { completed: false })
                          : openCompleteModal(item)
                      }
                      aria-label={item.completed ? 'Undo' : 'Complete'}
                      className={`mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all active:scale-90 ${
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
                        {item.budget && (
                          <span className="text-[10.5px] font-semibold text-[#9E6B18] dark:text-[#F2C97D]">
                            · {item.budget}
                          </span>
                        )}
                        {item.completedAt && item.completed && (
                          <span className="text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
                            · {formatFullDateEs(item.completedAt)}
                          </span>
                        )}
                      </div>

                      {(mapsHref || extraHref) && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {mapsHref && (
                            <a
                              href={mapsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-soft dark:bg-sky/20 text-sky text-[10.5px] font-bold"
                            >
                              <MapPin className="w-3 h-3" /> {item.location || 'Maps'}
                            </a>
                          )}
                          {extraHref && (
                            <a
                              href={extraHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] text-[10.5px] font-bold"
                            >
                              <Link2 className="w-3 h-3" /> Link
                            </a>
                          )}
                        </div>
                      )}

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

      {/* Modal: Calendario */}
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

      {/* Modal: Fecha clave con Google Maps y presupuesto */}
      <Modal
        open={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        title={editingDate ? t.planes.editDateTitle : t.planes.newDateTitle}
      >
        <form onSubmit={handleSaveDate} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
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
              <label className="block text-[12px] font-semibold text-ink-soft mb-1">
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
              <label className="block text-[12px] font-semibold text-ink-soft mb-1">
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

          {/* Lugar / Google Maps / Presupuesto */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                📍 {isEn ? 'Place / address' : 'Lugar o dirección'}
              </label>
              <input
                type="text"
                value={dateLocation}
                onChange={(e) => setDateLocation(e.target.value)}
                placeholder="Ej: Restaurante..."
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
                💰 {isEn ? 'Budget (opt.)' : 'Presupuesto (opc.)'}
              </label>
              <input
                type="text"
                value={dateBudget}
                onChange={(e) => setDateBudget(e.target.value)}
                placeholder="Ej: ~80 €"
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
              🗺️ {isEn ? 'Google Maps link (optional)' : 'Enlace de Google Maps (opcional)'}
            </label>
            <input
              type="text"
              value={dateMapsUrl}
              onChange={(e) => setDateMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft mb-1">
              🔗 {isEn ? 'Extra link (menu, tickets...)' : 'Enlace extra (menú, entradas...)'}
            </label>
            <input
              type="text"
              value={dateExtraUrl}
              onChange={(e) => setDateExtraUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
            />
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
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
              {t.inicio.noteLabel}
            </label>
            <input
              type="text"
              value={dateNote}
              onChange={(e) => setDateNote(e.target.value)}
              className="w-full h-10 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-[#F4EFEA]"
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

      {/* Modal: Idea Bucket List con detalles de lugar/Maps */}
      <Modal
        open={bucketModalOpen}
        onClose={() => setBucketModalOpen(false)}
        title={editingBucket ? t.planes.editIdeaTitle : t.planes.newIdeaTitle}
      >
        <form onSubmit={handleSaveBucket} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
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
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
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

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={bucketLocation}
              onChange={(e) => setBucketLocation(e.target.value)}
              placeholder="📍 Lugar (opc.)"
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
            />
            <input
              type="text"
              value={bucketBudget}
              onChange={(e) => setBucketBudget(e.target.value)}
              placeholder="💰 Presupuesto (opc.)"
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <input
            type="text"
            value={bucketMapsUrl}
            onChange={(e) => setBucketMapsUrl(e.target.value)}
            placeholder="🗺️ Google Maps link (opc.)"
            className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
          />

          <input
            type="text"
            value={bucketExtraUrl}
            onChange={(e) => setBucketExtraUrl(e.target.value)}
            placeholder="🔗 Enlace extra (opc.)"
            className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
          />

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px]"
          >
            {editingBucket ? t.common.save : t.planes.addToBucketBtn}
          </button>
        </form>
      </Modal>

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
