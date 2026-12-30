import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarPlus,
  Check,
  Copy,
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
  RecurrenceUnit,
} from '../types/nexo';
import { buildGoogleCalendarUrl, downloadICSFile } from '../utils/calendar';
import { checkDateCycleOverlap, predictNextCycles } from '../utils/cycle';
import {
  formatFullDateEs,
  formatLocalISO,
  formatRecurrenceLabel,
  getCountdownDays,
  getNextOccurrenceDate,
  resolveDateRecurrence,
} from '../utils/dates';
import { buildPlaceShareText, cleanMapsUrl, copyToClipboard, parseMapsInput } from '../utils/maps';
import { getShortName } from '../utils/names';
import { ConfettiBurst } from '../components/ui/ConfettiBurst';
import { FilterPillBar } from '../components/ui/FilterPillBar';
import { Modal } from '../components/ui/Modal';
import { SegmentedControl } from '../components/ui/SegmentedControl';

const FutureProjectsView = lazy(() =>
  import('../components/planes/FutureProjectsView').then((m) => ({
    default: m.FutureProjectsView,
  }))
);

const PLACE_CATEGORY_CHIPS = [
  'Restaurante',
  'Cafetería',
  'Bar / Copas',
  'Mirador',
  'Naturaleza',
  'Museo / Cultura',
  'Tienda / Mercado',
  'Plan en casa',
];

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
  return cleanMapsUrl(mapsUrl, location);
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
    duplicateBucketItem,
    reorderBucketItems,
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
  const [dateRecUnit, setDateRecUnit] = useState<RecurrenceUnit>('none');
  const [dateRecInterval, setDateRecInterval] = useState(1);
  const [customRecOpen, setCustomRecOpen] = useState(false);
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
  const [bucketPlaceName, setBucketPlaceName] = useState('');
  const [bucketPlaceZone, setBucketPlaceZone] = useState('');
  const [bucketPlaceCategory, setBucketPlaceCategory] = useState('');
  const [bucketPlaceNote, setBucketPlaceNote] = useState('');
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
      .map((item) => {
        const nextDate = getNextOccurrenceDate(item);
        const rec = resolveDateRecurrence(item);
        return {
          item,
          nextDate,
          rec,
          days: getCountdownDays(item),
          cycleOverlap: checkDateCycleOverlap(nextDate, state.settings.cycle, cyclePredictions),
        };
      })
      .sort((a, b) => {
        const aFuture = a.days >= 0;
        const bFuture = b.days >= 0;
        if (aFuture !== bFuture) return aFuture ? -1 : 1;
        return aFuture ? a.days - b.days : b.days - a.days;
      });
  }, [cyclePredictions, state.importantDates, state.settings.cycle]);

  const filteredBucket = useMemo(() => {
    return state.bucketList
      .filter((item) => {
        if (bucketStatus === 'pending' && item.completed) return false;
        if (bucketStatus === 'completed' && !item.completed) return false;
        if (bucketFilter !== 'all' && item.category !== bucketFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const oa = a.sortOrder ?? 0;
        const ob = b.sortOrder ?? 0;
        if (oa !== ob) return oa - ob;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [bucketFilter, bucketStatus, state.bucketList]);

  const pendingBucketCount = state.bucketList.filter((b) => !b.completed).length;
  const activeProjectsCount = (state.futureProjects ?? []).filter(
    (p) => p.status !== 'done' && p.status !== 'discarded'
  ).length;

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
    setDateRecUnit('none');
    setDateRecInterval(1);
    setCustomRecOpen(false);
    setDateNote('');
    setDateLocation('');
    setDateMapsUrl('');
    setDateExtraUrl('');
    setDateBudget('');
    setDateModalOpen(true);
  };

  const openEditDate = (item: ImportantDate) => {
    const rec = resolveDateRecurrence(item);
    const isPreset =
      rec.unit === 'none' ||
      (rec.unit === 'weeks' && rec.interval === 1) ||
      (rec.unit === 'months' && (rec.interval === 1 || rec.interval === 3)) ||
      (rec.unit === 'years' && rec.interval === 1);
    setEditingDate(item);
    setDateTitle(item.title);
    setDateValue(item.date);
    setDateType(item.type);
    setDateEmoji(item.emoji);
    setDateRecUnit(rec.unit);
    setDateRecInterval(rec.interval);
    setCustomRecOpen(!isPreset);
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
    const safeInterval = Math.max(1, Math.min(365, Math.round(dateRecInterval || 1)));
    const payload = {
      title: dateTitle.trim(),
      date: dateValue,
      type: dateType,
      emoji: dateEmoji,
      recurringYearly: dateRecUnit === 'years' && safeInterval === 1,
      recurrenceUnit: dateRecUnit,
      recurrenceInterval: dateRecUnit === 'none' ? 1 : safeInterval,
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
    setBucketPlaceName('');
    setBucketPlaceZone('');
    setBucketPlaceCategory('');
    setBucketPlaceNote('');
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
    setBucketPlaceName(item.placeName ?? item.location ?? '');
    setBucketPlaceZone(item.placeZone ?? '');
    setBucketPlaceCategory(item.placeCategory ?? '');
    setBucketPlaceNote(item.placeNote ?? '');
    setBucketMapsUrl(item.mapsUrl ?? '');
    setBucketExtraUrl(item.extraUrl ?? '');
    setBucketBudget(item.budget ?? '');
    setBucketModalOpen(true);
  };

  const handleSaveBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    const cleanedMaps = bucketMapsUrl.trim()
      ? cleanMapsUrl(bucketMapsUrl.trim()) ?? bucketMapsUrl.trim()
      : undefined;
    const extras = {
      location: bucketPlaceName.trim() || undefined,
      placeName: bucketPlaceName.trim() || undefined,
      placeZone: bucketPlaceZone.trim() || undefined,
      placeCategory: bucketPlaceCategory.trim() || undefined,
      placeNote: bucketPlaceNote.trim() || undefined,
      mapsUrl: cleanedMaps,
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
      pushToast(isEn ? 'Plan updated' : 'Plan actualizado', { emoji: '✨', tone: 'success' });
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

  const handleQuickToggleDone = (item: BucketItem) => {
    const wasCompleted = item.completed;
    const prevDate = item.completedAt;
    if (wasCompleted) {
      updateBucketItem(item.id, { completed: false });
      pushToast(isEn ? 'Moved back to pending' : 'Vuelto a pendientes', {
        emoji: '↩️',
        tone: 'neutral',
        actionLabel: isEn ? 'Undo' : 'Deshacer',
        onAction: () => updateBucketItem(item.id, { completed: true, completedAt: prevDate }),
      });
    } else {
      const today = formatLocalISO(new Date());
      updateBucketItem(item.id, { completed: true, completedAt: today });
      triggerCelebration();
      pushToast(isEn ? 'Marked as done!' : '¡Plan completado!', {
        emoji: '🎉',
        tone: 'success',
        actionLabel: isEn ? 'Undo' : 'Deshacer',
        onAction: () => updateBucketItem(item.id, { completed: false }),
      });
    }
  };

  const handleMoveBucket = (itemId: string, dir: -1 | 1) => {
    const idx = filteredBucket.findIndex((b) => b.id === itemId);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= filteredBucket.length) return;
    const nextFiltered = filteredBucket.map((b) => b.id);
    [nextFiltered[idx], nextFiltered[swapIdx]] = [nextFiltered[swapIdx], nextFiltered[idx]];
    const visibleSet = new Set(nextFiltered);
    const others = state.bucketList
      .filter((b) => !visibleSet.has(b.id))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((b) => b.id);
    reorderBucketItems([...nextFiltered, ...others]);
  };

  const handleCopyPlace = async (item: BucketItem) => {
    const ok = await copyToClipboard(buildPlaceShareText(item));
    pushToast(
      ok
        ? isEn
          ? 'Place copied!'
          : 'Datos del lugar copiados'
        : isEn
        ? 'Could not copy'
        : 'No se pudo copiar',
      { emoji: ok ? '📋' : 'ℹ️', tone: ok ? 'success' : 'neutral' }
    );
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
          { id: 'proyectos', label: t.planes.tabProyectos, badge: activeProjectsCount },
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
              {sortedDates.map(({ item, nextDate, rec, days, cycleOverlap }) => {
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
                    className={`rounded-[28px] p-4 border nexo-tactile animate-nexo-pop ${
                      isSoon
                        ? 'bg-gradient-to-br from-terracotta-soft/90 to-amber-soft/55 dark:from-terracotta/22 dark:to-night-surface/90 border-terracotta/30 backdrop-blur-md'
                        : 'nexo-glass-card'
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
                          <span>
                            {rec.unit !== 'none' && nextDate !== item.date
                              ? `${isEn ? 'Next' : 'Próxima'}: ${formatFullDateEs(nextDate)}`
                              : formatFullDateEs(item.date)}
                          </span>
                          {rec.unit !== 'none' && (
                            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-sage dark:text-[#9FD0C1]">
                              <Repeat className="w-3 h-3" />{' '}
                              {formatRecurrenceLabel(rec.unit, rec.interval, locale)}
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
                            {isEn ? 'Open in Maps' : 'Abrir en Maps'}
                          </a>
                        )}

                        {(item.location || item.placeZone) && (
                          <button
                            type="button"
                            onClick={async () => {
                              const addr = [item.placeName || item.location, item.placeZone]
                                .filter(Boolean)
                                .join(', ');
                              const ok = await copyToClipboard(addr);
                              pushToast(
                                ok
                                  ? isEn
                                    ? 'Address copied'
                                    : 'Dirección copiada'
                                  : addr,
                                { emoji: '📋', tone: ok ? 'success' : 'neutral' }
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-[#D9D0C6] text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            {isEn ? 'Copy' : 'Copiar'}
                          </button>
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
      ) : subTab === 'proyectos' ? (
        <Suspense
          fallback={
            <div className="h-44 rounded-[28px] bg-cream-deep/60 dark:bg-night-elevated/60 animate-pulse" />
          }
        >
          <FutureProjectsView onPromotedToDate={() => setSubTab('fechas')} />
        </Suspense>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <SegmentedControl<'pending' | 'completed'>
                ariaLabel={t.planes.tabBucket}
                compact
                value={bucketStatus}
                onChange={setBucketStatus}
                options={[
                  { id: 'pending', label: `${t.planes.pending} (${pendingBucketCount})` },
                  {
                    id: 'completed',
                    label: `${t.planes.completed} (${state.bucketList.length - pendingBucketCount})`,
                  },
                ]}
              />
            </div>
            <button
              id="bucket-add-btn"
              type="button"
              onClick={openNewBucket}
              aria-label={t.planes.newIdeaTitle}
              className="h-10 w-10 rounded-xl bg-terracotta text-white flex items-center justify-center shadow-sm hover:brightness-95 active:scale-95 transition-all shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <FilterPillBar<BucketCategory | 'all'>
            ariaLabel={t.planes.tagLabel}
            value={bucketFilter}
            onChange={setBucketFilter}
            options={[
              { id: 'all', label: t.common.all },
              ...BUCKET_KEYS.map((cat) => ({
                id: cat,
                label: t.bucketCategories[cat],
                emoji: BUCKET_EMOJIS[cat],
              })),
            ]}
          />

          {filteredBucket.length === 0 ? (
            <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
              <p className="text-[28px] mb-2 animate-nexo-float inline-block">
                {bucketStatus === 'pending' ? '✨' : '📖'}
              </p>
              <p className="text-[13.5px] font-semibold text-ink dark:text-night-ink">
                {bucketStatus === 'pending' ? t.planes.noPendingBucket : t.planes.noCompletedBucket}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredBucket.map((item, idx) => {
                const author = state.users[item.createdBy];
                const placeLabel = item.placeName?.trim() || item.location?.trim();
                const mapsHref = cleanMapsUrl(item.mapsUrl, placeLabel, item.placeZone);
                const extraHref = resolveSafeUrl(item.extraUrl);
                const hasPlaceDetails = Boolean(
                  placeLabel || item.placeZone || item.placeCategory || item.placeNote || mapsHref
                );

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openEditBucket(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openEditBucket(item);
                      }
                    }}
                    className="rounded-[22px] bg-white/92 dark:bg-night-surface/92 border border-line/85 dark:border-night-line hover:border-terracotta/45 p-3.5 space-y-2.5 transition-all cursor-pointer animate-nexo-pop"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickToggleDone(item);
                        }}
                        aria-label={item.completed ? 'Deshacer completado' : 'Marcar como hecho'}
                        className={`mt-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 nexo-tactile ${
                          item.completed
                            ? 'bg-sage border-sage text-white'
                            : 'border-line dark:border-night-line text-transparent hover:border-sage'
                        }`}
                      >
                        {item.completed ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-4 h-4" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <span className="text-[16px] leading-snug shrink-0">{item.emoji}</span>
                            <p
                              className={`text-[13.5px] font-bold leading-snug ${
                                item.completed
                                  ? 'text-ink-soft dark:text-night-muted line-through'
                                  : 'text-ink dark:text-night-ink'
                              }`}
                            >
                              {item.title}
                            </p>
                          </div>
                          <span className="text-[10px] font-semibold text-ink-soft/75 dark:text-night-muted shrink-0">
                            {isEn ? 'Edit' : 'Editar'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted">
                            {t.bucketCategories[item.category]}
                          </span>
                          <span className="text-[10.5px] text-ink-soft dark:text-night-muted">
                            {t.planes.byPrefix} {getShortName(author.name)}
                          </span>
                          {item.budget && (
                            <span className="text-[10.5px] font-semibold text-amber dark:text-amber-light">
                              · {item.budget}
                            </span>
                          )}
                          {item.completedAt && item.completed && (
                            <span className="text-[10.5px] font-semibold text-sage dark:text-sage-light">
                              · {formatFullDateEs(item.completedAt)}
                            </span>
                          )}
                        </div>

                        {/* Bloque estructurado de lugar / Google Maps */}
                        {hasPlaceDetails && (
                          <div className="mt-2 rounded-xl bg-cream/85 dark:bg-night-elevated/75 border border-line/65 dark:border-night-line px-2.5 py-2 space-y-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="min-w-0">
                                {placeLabel && (
                                  <p className="text-[11.5px] font-bold text-ink dark:text-night-ink truncate flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-sky dark:text-sky-light shrink-0" />
                                    <span className="truncate">{placeLabel}</span>
                                  </p>
                                )}
                                {(item.placeZone || item.placeCategory) && (
                                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted truncate">
                                    {[item.placeCategory, item.placeZone].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {mapsHref && (
                                  <a
                                    href={mapsHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-soft dark:bg-sky/20 text-sky dark:text-sky-light text-[10px] font-bold nexo-tactile"
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" /> Maps
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleCopyPlace(item);
                                  }}
                                  aria-label={isEn ? 'Copy place details' : 'Copiar lugar'}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg nexo-glass-chip border text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink text-[10px] font-bold nexo-tactile"
                                >
                                  <Copy className="w-2.5 h-2.5" /> {isEn ? 'Copy' : 'Copiar'}
                                </button>
                              </div>
                            </div>
                            {item.placeNote && (
                              <p className="text-[10.5px] text-ink-soft dark:text-night-muted leading-snug">
                                {item.placeNote}
                              </p>
                            )}
                          </div>
                        )}

                        {extraHref && (
                          <div className="mt-1.5">
                            <a
                              href={extraHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink text-[10.5px] font-bold"
                            >
                              <Link2 className="w-3 h-3" /> {isEn ? 'Extra link' : 'Enlace extra'}
                            </a>
                          </div>
                        )}

                        {item.completed && item.memoryNote && (
                          <p className="mt-2 text-[12px] italic text-ink/85 dark:text-[#DDD3C9] bg-sage-soft/60 dark:bg-sage/15 rounded-xl px-3 py-2 leading-relaxed">
                            “{item.memoryNote}”
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Barra de acciones rápidas translúcida */}
                    <div
                      className="flex items-center justify-between gap-1.5 pt-2 border-t border-line/50 dark:border-night-line/60 flex-wrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleQuickToggleDone(item)}
                          className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 nexo-tactile ${
                            item.completed
                              ? 'nexo-glass-chip border text-ink-soft dark:text-night-muted'
                              : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light'
                          }`}
                        >
                          {item.completed ? (
                            <>
                              <RotateCcw className="w-3 h-3" /> {isEn ? 'Undo' : 'Deshacer'}
                            </>
                          ) : (
                            <>
                              <Check className="w-3 h-3" /> {isEn ? 'Done' : 'Hecho'}
                            </>
                          )}
                        </button>
                        {!item.completed && (
                          <button
                            type="button"
                            onClick={() => openCompleteModal(item)}
                            className="h-7 px-2 rounded-lg nexo-glass-chip border text-[10.5px] font-semibold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink nexo-tactile"
                          >
                            {isEn ? 'Memory' : '+ Recuerdo'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveBucket(item.id, -1)}
                          aria-label={isEn ? 'Move up' : 'Subir'}
                          className="w-7 h-7 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted disabled:opacity-35 nexo-tactile"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredBucket.length - 1}
                          onClick={() => handleMoveBucket(item.id, 1)}
                          aria-label={isEn ? 'Move down' : 'Bajar'}
                          className="w-7 h-7 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted disabled:opacity-35 nexo-tactile"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateBucketItem(item.id)}
                          aria-label={isEn ? 'Duplicate plan' : 'Duplicar plan'}
                          title={isEn ? 'Duplicate' : 'Duplicar'}
                          className="w-7 h-7 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted hover:text-terracotta dark:hover:text-terracotta-light nexo-tactile"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBucketItem(item.id)}
                          aria-label={t.common.delete}
                          className="w-7 h-7 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light nexo-tactile"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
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

          {/* Bloque Google Maps inteligente */}
          <div className="rounded-2xl bg-sky-soft/40 dark:bg-sky/10 border border-sky/20 p-3 space-y-2.5">
            <div>
              <label className="block text-[11.5px] font-bold text-ink dark:text-[#F4EFEA] mb-1">
                🗺️ {isEn ? 'Google Maps link or shared text' : 'Enlace o texto de Google Maps'}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={dateMapsUrl}
                  onChange={(e) => setDateMapsUrl(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text');
                    const parsed = parseMapsInput(pasted);
                    if (parsed.mapsUrl || parsed.placeName || parsed.placeZone) {
                      e.preventDefault();
                      if (parsed.mapsUrl) setDateMapsUrl(parsed.mapsUrl);
                      const combined = [parsed.placeName, parsed.placeZone].filter(Boolean).join(', ');
                      if (combined && !dateLocation.trim()) setDateLocation(combined);
                      if (parsed.placeNote && !dateNote.trim()) setDateNote(parsed.placeNote);
                      pushToast(isEn ? 'Place detected from Maps' : 'Datos extraídos de Maps', {
                        emoji: '🗺️',
                        tone: 'success',
                      });
                    }
                  }}
                  placeholder={isEn ? 'Paste Google Maps link or text…' : 'Pega enlace o texto de Google Maps…'}
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-[#F4EFEA]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseMapsInput(dateMapsUrl);
                    if (parsed.mapsUrl) setDateMapsUrl(parsed.mapsUrl);
                    const combined = [parsed.placeName, parsed.placeZone].filter(Boolean).join(', ');
                    if (combined) setDateLocation(combined);
                    if (parsed.placeNote && !dateNote.trim()) setDateNote(parsed.placeNote);
                    if (parsed.mapsUrl || combined) {
                      pushToast(isEn ? 'Fields updated' : 'Campos rellenados', { emoji: '✨', tone: 'success' });
                    }
                  }}
                  className="px-2.5 h-9 rounded-xl bg-sky text-white text-[11px] font-bold shrink-0"
                >
                  {isEn ? 'Fill' : 'Extraer'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-0.5">
                  📍 {isEn ? 'Place / zone' : 'Lugar o dirección'}
                </label>
                <input
                  type="text"
                  value={dateLocation}
                  onChange={(e) => setDateLocation(e.target.value)}
                  placeholder="Ej: Restaurante, barrio…"
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-0.5">
                  💰 {isEn ? 'Budget (opt.)' : 'Presupuesto (opc.)'}
                </label>
                <input
                  type="text"
                  value={dateBudget}
                  onChange={(e) => setDateBudget(e.target.value)}
                  placeholder="Ej: ~80 €"
                  className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
            </div>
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

          <div className="space-y-2.5 p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA]">
                  {isEn ? 'Recurrence' : 'Repetición'}
                </p>
                <p className="text-[11px] text-ink-soft dark:text-night-muted">
                  {formatRecurrenceLabel(dateRecUnit, dateRecInterval, locale)}
                </p>
              </div>
              <Repeat className="w-4 h-4 text-sage dark:text-[#9FD0C1] shrink-0" />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'none', unit: 'none', interval: 1, label: isEn ? 'One-time' : 'Una vez' },
                  { id: 'week', unit: 'weeks', interval: 1, label: isEn ? 'Weekly' : 'Cada semana' },
                  { id: 'month', unit: 'months', interval: 1, label: isEn ? 'Monthly' : 'Cada mes' },
                  { id: 'quarter', unit: 'months', interval: 3, label: isEn ? 'Every 3 mo' : 'Cada 3 meses' },
                  { id: 'year', unit: 'years', interval: 1, label: isEn ? 'Yearly' : 'Cada año' },
                ] as const
              ).map((preset) => {
                const selected =
                  !customRecOpen &&
                  dateRecUnit === preset.unit &&
                  (preset.unit === 'none' || dateRecInterval === preset.interval);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDateRecUnit(preset.unit);
                      setDateRecInterval(preset.interval);
                      setCustomRecOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-full text-[11.5px] font-bold border transition-all active:scale-95 ${
                      selected
                        ? 'bg-sage text-white border-sage'
                        : 'bg-cream dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setCustomRecOpen(true);
                  if (dateRecUnit === 'none') {
                    setDateRecUnit('months');
                    setDateRecInterval(2);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-full text-[11.5px] font-bold border transition-all active:scale-95 ${
                  customRecOpen
                    ? 'bg-terracotta text-white border-terracotta'
                    : 'bg-cream dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
                }`}
              >
                {isEn ? 'Custom' : 'Personalizado'}
              </button>
            </div>

            {dateRecUnit !== 'none' && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[12px] font-semibold text-ink-soft dark:text-night-muted shrink-0">
                  {isEn ? 'Every' : 'Cada'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={dateRecInterval}
                  onChange={(e) => {
                    setDateRecInterval(Math.max(1, Math.min(365, Number(e.target.value) || 1)));
                    setCustomRecOpen(true);
                  }}
                  aria-label={isEn ? 'Recurrence interval' : 'Intervalo de repetición'}
                  className="w-20 h-9 px-2.5 rounded-xl bg-cream/70 dark:bg-night-surface border border-line dark:border-night-line text-[13.5px] font-bold text-ink dark:text-night-ink text-center tabular-nums"
                />
                <select
                  value={dateRecUnit}
                  onChange={(e) => {
                    setDateRecUnit(e.target.value as RecurrenceUnit);
                    setCustomRecOpen(true);
                  }}
                  aria-label={isEn ? 'Recurrence unit' : 'Unidad de repetición'}
                  className="flex-1 h-9 px-2.5 rounded-xl bg-cream/70 dark:bg-night-surface border border-line dark:border-night-line text-[13px] font-semibold text-ink dark:text-night-ink"
                >
                  <option value="days">{isEn ? 'Days' : 'Días'}</option>
                  <option value="weeks">{isEn ? 'Weeks' : 'Semanas'}</option>
                  <option value="months">{isEn ? 'Months' : 'Meses'}</option>
                  <option value="years">{isEn ? 'Years' : 'Años'}</option>
                </select>
              </div>
            )}
          </div>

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

          {/* Bloque estructurado de Lugar y Google Maps */}
          <div className="rounded-2xl bg-cream-soft/80 dark:bg-night-elevated/70 border border-line/80 dark:border-white/10 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-light" />
                {isEn ? 'Place & Google Maps' : 'Lugar y Google Maps'}
              </p>
              {bucketMapsUrl.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseMapsInput(bucketMapsUrl.trim());
                    const cleaned =
                      parsed.mapsUrl || cleanMapsUrl(bucketMapsUrl.trim(), bucketPlaceName.trim() || undefined);
                    if (cleaned) setBucketMapsUrl(cleaned);
                    if (parsed.placeName && !bucketPlaceName.trim()) setBucketPlaceName(parsed.placeName);
                    if (parsed.placeZone && !bucketPlaceZone.trim()) setBucketPlaceZone(parsed.placeZone);
                    if (parsed.placeNote && !bucketPlaceNote.trim()) setBucketPlaceNote(parsed.placeNote);
                    if (cleaned || parsed.placeName) {
                      pushToast(
                        isEn ? 'Link cleaned & fields filled' : 'Enlace limpiado y datos extraídos',
                        { emoji: '🗺️', tone: 'success' }
                      );
                    }
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sage-soft dark:bg-sage/25 text-sage dark:text-sage-light nexo-tactile"
                >
                  {isEn ? 'Clean & extract' : 'Extraer y limpiar'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={bucketPlaceName}
                onChange={(e) => setBucketPlaceName(e.target.value)}
                placeholder={isEn ? 'Place name (e.g. La Mar)' : 'Nombre del lugar (ej: La Mar)'}
                className="h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              />
              <input
                type="text"
                value={bucketPlaceZone}
                onChange={(e) => setBucketPlaceZone(e.target.value)}
                placeholder={isEn ? 'Area / address' : 'Zona o dirección'}
                className="h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              />
            </div>

            <div className="space-y-1.5">
              <input
                type="text"
                value={bucketPlaceCategory}
                onChange={(e) => setBucketPlaceCategory(e.target.value)}
                placeholder={isEn ? 'Type (e.g. Cafe, Viewpoint)' : 'Categoría del lugar (ej: Cafetería, Mirador)'}
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
              />
              <div className="flex flex-wrap gap-1.5">
                {PLACE_CATEGORY_CHIPS.map((chip) => {
                  const active = bucketPlaceCategory.toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setBucketPlaceCategory(active ? '' : chip)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border nexo-tactile ${
                        active
                          ? 'bg-terracotta text-white border-terracotta'
                          : 'nexo-glass-chip text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            <input
              type="text"
              value={bucketMapsUrl}
              onChange={(e) => setBucketMapsUrl(e.target.value)}
              placeholder={isEn ? 'Google Maps URL (strips tracking)' : 'Enlace de Google Maps (se limpia solo)'}
              className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
            />

            <textarea
              rows={2}
              value={bucketPlaceNote}
              onChange={(e) => setBucketPlaceNote(e.target.value)}
              placeholder={isEn ? 'Practical note: hours, parking, what to order...' : 'Nota práctica: horarios, qué pedir, parking...'}
              className="w-full p-2.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={bucketBudget}
              onChange={(e) => setBucketBudget(e.target.value)}
              placeholder={isEn ? '💰 Budget (opt.)' : '💰 Presupuesto (opc.)'}
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            />
            <input
              type="text"
              value={bucketExtraUrl}
              onChange={(e) => setBucketExtraUrl(e.target.value)}
              placeholder={isEn ? '🔗 Extra link (opt.)' : '🔗 Enlace extra (menú, web...)'}
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] nexo-tactile"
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
