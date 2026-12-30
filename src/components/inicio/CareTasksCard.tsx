import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarClock,
  Check,
  Clock,
  Pencil,
  Plus,
  Repeat,
  Syringe,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { CareIntervalUnit, CareTask } from '../../types/nexo';
import {
  diffDaysLocal,
  formatLocalISO,
  formatRecurrenceLabel,
  parseLocalDate,
} from '../../utils/dates';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

interface PeriodicTemplate {
  id: string;
  label: string;
  title: string;
  emoji: string;
  targetType: 'pet' | 'kid';
  intervalValue: number;
  intervalUnit: CareIntervalUnit;
  note: string;
}

const PERIODIC_TEMPLATES_ES: PeriodicTemplate[] = [
  {
    id: 'vaccine',
    label: '💉 Vacuna (1 año)',
    title: 'Vacuna anual',
    emoji: '💉',
    targetType: 'pet',
    intervalValue: 1,
    intervalUnit: 'years',
    note: 'Revisar cartilla / veterinario',
  },
  {
    id: 'pipette',
    label: '🦟 Pipeta / Antiparasitario (1 mes)',
    title: 'Pipeta / Antiparasitario',
    emoji: '🦟',
    targetType: 'pet',
    intervalValue: 1,
    intervalUnit: 'months',
    note: 'Pipeta o pastilla antiparasitaria',
  },
  {
    id: 'deworm',
    label: '💊 Desparasitación (3 meses)',
    title: 'Desparasitación interna',
    emoji: '💊',
    targetType: 'pet',
    intervalValue: 3,
    intervalUnit: 'months',
    note: 'Comprobar dosis según peso',
  },
  {
    id: 'bath',
    label: '🛁 Baño / Peluquería (3 sem)',
    title: 'Baño y peluquería',
    emoji: '🛁',
    targetType: 'pet',
    intervalValue: 3,
    intervalUnit: 'weeks',
    note: 'Uñas, oídos y cepillado',
  },
  {
    id: 'pediatrician',
    label: '🩺 Pediatra / Revisión (6 meses)',
    title: 'Revisión pediatra',
    emoji: '🩺',
    targetType: 'kid',
    intervalValue: 6,
    intervalUnit: 'months',
    note: 'Control y vacunas infantiles',
  },
];

const PERIODIC_TEMPLATES_EN: PeriodicTemplate[] = [
  {
    id: 'vaccine',
    label: '💉 Vaccine (1 yr)',
    title: 'Annual vaccine',
    emoji: '💉',
    targetType: 'pet',
    intervalValue: 1,
    intervalUnit: 'years',
    note: 'Check vet card',
  },
  {
    id: 'pipette',
    label: '🦟 Flea / Tick (1 mo)',
    title: 'Flea & tick pipette',
    emoji: '🦟',
    targetType: 'pet',
    intervalValue: 1,
    intervalUnit: 'months',
    note: 'Topical or chewable dose',
  },
  {
    id: 'deworm',
    label: '💊 Deworming (3 mo)',
    title: 'Internal deworming',
    emoji: '💊',
    targetType: 'pet',
    intervalValue: 3,
    intervalUnit: 'months',
    note: 'Check dose by weight',
  },
  {
    id: 'bath',
    label: '🛁 Bath / Grooming (3 wks)',
    title: 'Bath & grooming',
    emoji: '🛁',
    targetType: 'pet',
    intervalValue: 3,
    intervalUnit: 'weeks',
    note: 'Nails, ears and brush',
  },
  {
    id: 'pediatrician',
    label: '🩺 Pediatric check (6 mo)',
    title: 'Pediatric checkup',
    emoji: '🩺',
    targetType: 'kid',
    intervalValue: 6,
    intervalUnit: 'months',
    note: 'Routine check & vaccines',
  },
];

const PET_EMOJIS = ['🥣', '🐾', '🦴', '💩', '🐶', '🐱', '💉', '🦟', '💊', '🛁', '🩺', '✂️'];
const KID_EMOJIS = ['👶', '🍼', '🥄', '🛁', '🌙', '💊', '💉', '🩺', '🎒', '🧸', '🦷', '🌡️'];

export function CareTasksCard() {
  const {
    t,
    locale,
    state,
    toggleCareTaskToday,
    addCareTask,
    updateCareTask,
    reorderCareTasks,
    deleteCareTask,
  } = useNexo();

  const [todayISO] = useState(() => formatLocalISO(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CareTask | null>(null);
  const [reorderMode, setReorderMode] = useState(false);

  const [frequency, setFrequency] = useState<'daily' | 'interval'>('daily');
  const [title, setTitle] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [note, setNote] = useState('');
  const [targetType, setTargetType] = useState<'pet' | 'kid'>(
    state.household.hasPets ? 'pet' : 'kid'
  );
  const [targetName, setTargetName] = useState(
    state.household.hasPets
      ? state.household.pets[0]?.name ?? 'Mascota'
      : state.household.kids[0]?.name ?? 'Hijos'
  );
  const [emoji, setEmoji] = useState(state.household.hasPets ? '🐾' : '👶');
  const [intervalValue, setIntervalValue] = useState(1);
  const [intervalUnit, setIntervalUnit] = useState<CareIntervalUnit>('months');
  const [nextDueDate, setNextDueDate] = useState(todayISO);

  const isEn = locale === 'en';
  const hasAny = state.household.hasPets || state.household.hasKids || state.careTasks.length > 0;

  const dailyTasks = useMemo(
    () =>
      state.careTasks
        .filter((task) => task.frequency !== 'interval')
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [state.careTasks]
  );

  const intervalTasks = useMemo(
    () =>
      state.careTasks
        .filter((task) => task.frequency === 'interval')
        .sort((a, b) => {
          const da = a.nextDueDate ?? '9999-12-31';
          const db = b.nextDueDate ?? '9999-12-31';
          return da.localeCompare(db);
        }),
    [state.careTasks]
  );

  if (!hasAny) return null;

  const petShort = state.household.pets[0]?.name ? getShortName(state.household.pets[0].name) : '';
  const heading =
    state.household.hasPets && state.household.hasKids
      ? isEn
        ? 'Care & treatments'
        : 'Cuidados de hoy'
      : state.household.hasPets
      ? petShort
        ? isEn
          ? `${petShort}'s care`
          : `Cuidado de ${petShort}`
        : isEn
        ? 'Pet care'
        : 'Cuidado de mascota'
      : isEn
      ? 'Kids care'
      : 'Cuidado de los hijos';

  const badgeEmoji =
    state.household.hasPets && state.household.hasKids
      ? '🏡'
      : state.household.hasPets
      ? state.household.pets[0]?.emoji ?? '🐾'
      : '👶';

  const dailyDoneCount = dailyTasks.filter((c) => c.lastDoneDate === todayISO).length;
  const overdueOrSoonCount = intervalTasks.filter((c) => {
    if (!c.nextDueDate) return false;
    return diffDaysLocal(parseLocalDate(c.nextDueDate)) <= 7;
  }).length;

  const membersForType = (type: 'pet' | 'kid') =>
    type === 'pet' ? state.household.pets : state.household.kids;

  const openCreateModal = (defaultFreq: 'daily' | 'interval' = 'daily') => {
    const defaultType: 'pet' | 'kid' = state.household.hasPets ? 'pet' : 'kid';
    setEditingTask(null);
    setFrequency(defaultFreq);
    setTitle('');
    setTimeLabel('');
    setNote('');
    setTargetType(defaultType);
    setTargetName(
      defaultType === 'pet'
        ? state.household.pets[0]?.name ?? 'Mascota'
        : state.household.kids[0]?.name ?? 'Hijos'
    );
    setEmoji(defaultFreq === 'interval' ? '💉' : defaultType === 'pet' ? '🐾' : '👶');
    setIntervalValue(1);
    setIntervalUnit('months');
    setNextDueDate(todayISO);
    setModalOpen(true);
  };

  const openEditModal = (task: CareTask) => {
    setEditingTask(task);
    setFrequency(task.frequency === 'interval' ? 'interval' : 'daily');
    setTitle(task.title);
    setTimeLabel(task.timeLabel ?? '');
    setNote(task.note ?? '');
    setTargetType(task.targetType);
    setTargetName(task.targetName);
    setEmoji(task.emoji);
    setIntervalValue(task.intervalValue ?? 1);
    setIntervalUnit(task.intervalUnit ?? 'months');
    setNextDueDate(task.nextDueDate ?? todayISO);
    setModalOpen(true);
  };

  const applyTemplate = (tpl: PeriodicTemplate) => {
    setFrequency('interval');
    setTitle(tpl.title);
    setEmoji(tpl.emoji);
    setTargetType(tpl.targetType);
    setTargetName(
      tpl.targetType === 'pet'
        ? state.household.pets[0]?.name ?? 'Mascota'
        : state.household.kids[0]?.name ?? 'Hijos'
    );
    setIntervalValue(tpl.intervalValue);
    setIntervalUnit(tpl.intervalUnit);
    setNote(tpl.note);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const resolvedName =
      targetName.trim() ||
      (targetType === 'pet'
        ? state.household.pets[0]?.name ?? 'Mascota'
        : state.household.kids[0]?.name ?? 'Hijos');

    const safeInterval = Math.max(1, Math.min(365, Math.round(intervalValue || 1)));
    const payload: Omit<CareTask, 'id'> = {
      title: title.trim(),
      emoji,
      targetType,
      targetName: resolvedName,
      timeLabel: frequency === 'daily' ? timeLabel.trim() || undefined : undefined,
      note: note.trim() || undefined,
      frequency,
      intervalValue: frequency === 'interval' ? safeInterval : 1,
      intervalUnit: frequency === 'interval' ? intervalUnit : 'months',
      nextDueDate: frequency === 'interval' ? nextDueDate || todayISO : undefined,
    };

    if (editingTask) {
      updateCareTask(editingTask.id, payload);
    } else {
      addCareTask(payload);
    }
    setModalOpen(false);
  };

  const moveDailyTask = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= dailyTasks.length) return;
    const reorderedDaily = [...dailyTasks];
    const [moved] = reorderedDaily.splice(index, 1);
    reorderedDaily.splice(nextIndex, 0, moved);
    const orderedIds = [
      ...reorderedDaily.map((task) => task.id),
      ...intervalTasks.map((task) => task.id),
    ];
    reorderCareTasks(orderedIds);
  };

  const formatShortDate = (iso: string) =>
    new Intl.DateTimeFormat(isEn ? 'en-GB' : 'es-ES', {
      day: 'numeric',
      month: 'short',
    }).format(parseLocalDate(iso));

  const renderDueBadge = (task: CareTask) => {
    if (!task.nextDueDate) return null;
    const days = diffDaysLocal(parseLocalDate(task.nextDueDate));
    if (days < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-soft dark:bg-rose/25 text-rose dark:text-rose-light tabular-nums">
          {isEn ? `Overdue ${Math.abs(days)}d` : `Atrasado ${Math.abs(days)}d`}
        </span>
      );
    }
    if (days === 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-soft dark:bg-amber/25 text-[#9E6B18] dark:text-[#F2C97D]">
          {isEn ? 'Today' : 'Hoy'}
        </span>
      );
    }
    if (days <= 7) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] tabular-nums">
          {isEn ? `In ${days}d` : `En ${days}d`}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light tabular-nums">
        {isEn ? `Next: ${formatShortDate(task.nextDueDate)}` : `Próxima: ${formatShortDate(task.nextDueDate)}`}
      </span>
    );
  };

  const templates = isEn ? PERIODIC_TEMPLATES_EN : PERIODIC_TEMPLATES_ES;
  const activeMembers = membersForType(targetType);
  const emojiChoices = targetType === 'pet' ? PET_EMOJIS : KID_EMOJIS;

  return (
    <section
      id="care-tasks-card"
      className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-2xl bg-sky-soft dark:bg-sky/20 flex items-center justify-center text-[18px] shrink-0">
            {badgeEmoji}
          </span>
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-ink dark:text-night-ink truncate">
              {heading}
            </h3>
            <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap">
              <span>
                {dailyDoneCount}/{dailyTasks.length} {isEn ? 'daily' : 'hechos hoy'}
              </span>
              {intervalTasks.length > 0 && (
                <>
                  <span>·</span>
                  <span
                    className={
                      overdueOrSoonCount > 0 ? 'text-[#9E6B18] dark:text-[#F2C97D] font-bold' : ''
                    }
                  >
                    {overdueOrSoonCount > 0
                      ? isEn
                        ? `${overdueOrSoonCount} due soon`
                        : `${overdueOrSoonCount} próximo${overdueOrSoonCount > 1 ? 's' : ''}`
                      : isEn
                      ? `${intervalTasks.length} periodic`
                      : `${intervalTasks.length} periódico${intervalTasks.length > 1 ? 's' : ''}`}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {dailyTasks.length > 1 && (
            <button
              id="care-reorder-btn"
              type="button"
              onClick={() => setReorderMode((prev) => !prev)}
              aria-pressed={reorderMode}
              className={`h-8 px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-all ${
                reorderMode
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
              }`}
            >
              <ArrowUpDown className="w-3 h-3" />
              {reorderMode ? (isEn ? 'Done' : 'Listo') : isEn ? 'Order' : 'Ordenar'}
            </button>
          )}
          <button
            id="care-add-btn"
            type="button"
            onClick={() => openCreateModal('daily')}
            aria-label={isEn ? 'Add reminder' : 'Agregar recordatorio'}
            className="h-8 w-8 rounded-full bg-cream dark:bg-night-elevated border border-line dark:border-night-line hover:border-terracotta/50 text-ink dark:text-night-ink flex items-center justify-center active:scale-90 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {state.careTasks.length === 0 ? (
        <div className="text-center py-3 space-y-2">
          <p className="text-[12px] text-ink-soft dark:text-night-muted">
            {isEn
              ? 'Add feeding, walks, vaccines or pediatric checkups.'
              : 'Agrega comida, paseos, vacunas, pipetas o controles pediátricos.'}
          </p>
          <button
            type="button"
            onClick={() => openCreateModal('interval')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light text-[11.5px] font-bold active:scale-95 transition-all"
          >
            <Syringe className="w-3.5 h-3.5" />
            {isEn ? 'Add vaccine / treatment' : 'Añadir vacuna o tratamiento'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Rutina diaria */}
          {dailyTasks.length > 0 && (
            <div className="space-y-2">
              {intervalTasks.length > 0 && (
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-soft dark:text-night-muted px-0.5">
                  {isEn ? 'Daily routine' : 'Rutina diaria'}
                </p>
              )}
              {dailyTasks.map((task, idx) => {
                const done = task.lastDoneDate === todayISO;
                const actor = task.doneBy ? state.users[task.doneBy] : null;
                const showTarget = membersForType(task.targetType).length > 1;
                return (
                  <div
                    key={task.id}
                    className={`rounded-2xl px-3 py-2.5 flex items-center gap-2 border transition-all ${
                      done
                        ? 'bg-sage-soft/65 dark:bg-sage/18 border-sage/30'
                        : 'bg-cream/65 dark:bg-night-elevated border-line/80 dark:border-night-line hover:border-line'
                    }`}
                  >
                    {reorderMode ? (
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveDailyTask(idx, -1)}
                          disabled={idx === 0}
                          aria-label={isEn ? 'Move up' : 'Subir'}
                          className="w-6 h-5 rounded-md bg-white dark:bg-night-surface border border-line dark:border-night-line flex items-center justify-center text-ink dark:text-night-ink disabled:opacity-30 active:scale-90"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDailyTask(idx, 1)}
                          disabled={idx === dailyTasks.length - 1}
                          aria-label={isEn ? 'Move down' : 'Bajar'}
                          className="w-6 h-5 rounded-md bg-white dark:bg-night-surface border border-line dark:border-night-line flex items-center justify-center text-ink dark:text-night-ink disabled:opacity-30 active:scale-90"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleCareTaskToday(task.id)}
                        aria-label={task.title}
                        className={`w-7 h-7 rounded-full flex items-center justify-center border-2 shrink-0 transition-all active:scale-90 ${
                          done
                            ? 'bg-sage border-sage text-white'
                            : 'border-line dark:border-night-line bg-white dark:bg-night-surface text-transparent hover:border-sage'
                        }`}
                      >
                        <Check className="w-4 h-4" strokeWidth={3} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => (reorderMode ? openEditModal(task) : toggleCareTaskToday(task.id))}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p
                        className={`text-[13px] font-bold leading-snug truncate ${
                          done
                            ? 'line-through text-ink-soft dark:text-night-muted'
                            : 'text-ink dark:text-night-ink'
                        }`}
                      >
                        {task.emoji} {task.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10.5px] text-ink-soft dark:text-night-muted mt-0.5 flex-wrap">
                        {task.timeLabel && (
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Clock className="w-2.5 h-2.5" /> {task.timeLabel}
                          </span>
                        )}
                        {showTarget && (
                          <span className="font-semibold text-sky dark:text-[#93C5FD]">
                            {getShortName(task.targetName)}
                          </span>
                        )}
                        {task.note && (
                          <span className="truncate max-w-[160px] opacity-85">{task.note}</span>
                        )}
                        {done && actor && (
                          <span className="font-semibold text-sage dark:text-sage-light">
                            ✓ {getShortName(actor.name)}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        aria-label={t.common.edit}
                        className="p-1.5 rounded-lg text-ink-soft dark:text-night-muted hover:text-terracotta dark:hover:text-terracotta-light hover:bg-terracotta-soft/50 dark:hover:bg-terracotta/20 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCareTask(task.id)}
                        aria-label={t.common.delete}
                        className="p-1.5 rounded-lg text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/20 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tratamientos, vacunas y controles periódicos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-soft dark:text-night-muted inline-flex items-center gap-1">
                <CalendarClock className="w-3 h-3" />
                {isEn ? 'Treatments, vaccines & checks' : 'Tratamientos, vacunas y controles'}
              </p>
              <button
                type="button"
                onClick={() => openCreateModal('interval')}
                className="text-[10.5px] font-bold text-terracotta dark:text-terracotta-light hover:underline"
              >
                + {isEn ? 'Periodic' : 'Periódico'}
              </button>
            </div>

            {intervalTasks.length === 0 ? (
              <button
                type="button"
                onClick={() => openCreateModal('interval')}
                className="w-full rounded-2xl border border-dashed border-line dark:border-night-line px-3 py-2.5 text-[11.5px] text-ink-soft dark:text-night-muted hover:border-terracotta/50 hover:text-ink dark:hover:text-night-ink transition-colors text-left flex items-center gap-2"
              >
                <Syringe className="w-3.5 h-3.5 shrink-0 text-terracotta" />
                <span>
                  {isEn
                    ? 'Track vaccines, antiparasitic pipettes or checkups with custom dates.'
                    : 'Programa vacunas, pipetas antiparasitarias o revisiones con fechas personalizadas.'}
                </span>
              </button>
            ) : (
              intervalTasks.map((task) => {
                const showTarget = membersForType(task.targetType).length > 1;
                const recLabel = formatRecurrenceLabel(
                  task.intervalUnit ?? 'months',
                  task.intervalValue ?? 1,
                  locale
                );
                const appliedToday = task.lastDoneDate === todayISO;
                const actor = task.doneBy ? state.users[task.doneBy] : null;
                return (
                  <div
                    key={task.id}
                    className="rounded-2xl px-3 py-2.5 bg-cream/65 dark:bg-night-elevated border border-line/80 dark:border-night-line space-y-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-[19px] leading-none pt-0.5 shrink-0">{task.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-ink dark:text-night-ink leading-snug">
                          {task.title}
                        </p>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          {renderDueBadge(task)}
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 dark:bg-night-surface border border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted">
                            <Repeat className="w-2.5 h-2.5" /> {recLabel}
                          </span>
                          {showTarget && (
                            <span className="text-[10.5px] font-semibold text-sky dark:text-[#93C5FD]">
                              {getShortName(task.targetName)}
                            </span>
                          )}
                        </div>
                        {(task.note || (appliedToday && actor)) && (
                          <p className="text-[11px] text-ink-soft dark:text-night-muted mt-1 leading-snug">
                            {task.note}
                            {task.note && appliedToday && actor ? ' · ' : ''}
                            {appliedToday && actor
                              ? isEn
                                ? `Logged today by ${getShortName(actor.name)}`
                                : `Aplicado hoy por ${getShortName(actor.name)}`
                              : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          aria-label={t.common.edit}
                          className="p-1.5 rounded-lg text-ink-soft dark:text-night-muted hover:text-terracotta dark:hover:text-terracotta-light hover:bg-terracotta-soft/50 dark:hover:bg-terracotta/20 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCareTask(task.id)}
                          aria-label={t.common.delete}
                          className="p-1.5 rounded-lg text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/20 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCareTaskToday(task.id)}
                      className="w-full h-8 rounded-xl bg-sage-soft/85 dark:bg-sage/20 hover:bg-sage hover:text-white text-sage dark:text-sage-light border border-sage/30 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      {isEn ? 'Mark applied · schedule next' : 'Aplicado ✓ · programar siguiente'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingTask
            ? isEn
              ? 'Edit care reminder'
              : 'Editar recordatorio'
            : isEn
            ? 'New care reminder'
            : 'Nuevo recordatorio'
        }
        subtitle={
          frequency === 'interval'
            ? isEn
              ? 'Vaccines, antiparasitics, grooming or checkups'
              : 'Vacunas, antiparasitarios, baños o controles'
            : isEn
            ? 'Feeding, walks, diapers or daily meds'
            : 'Comida, paseo, pañales o rutina diaria'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Tipo de frecuencia */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-cream-deep/80 dark:bg-night-elevated border border-line/70 dark:border-night-line">
            <button
              type="button"
              onClick={() => setFrequency('daily')}
              className={`h-9 rounded-xl text-[12px] font-bold transition-all ${
                frequency === 'daily'
                  ? 'bg-white dark:bg-night-surface text-ink dark:text-night-ink shadow-xs'
                  : 'text-ink-soft dark:text-night-muted'
              }`}
            >
              ☀️ {isEn ? 'Daily routine' : 'Rutina diaria'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFrequency('interval');
                if (!editingTask && (emoji === '🐾' || emoji === '👶')) setEmoji('💉');
              }}
              className={`h-9 rounded-xl text-[12px] font-bold transition-all ${
                frequency === 'interval'
                  ? 'bg-white dark:bg-night-surface text-ink dark:text-night-ink shadow-xs'
                  : 'text-ink-soft dark:text-night-muted'
              }`}
            >
              💉 {isEn ? 'Periodic' : 'Periódico'}
            </button>
          </div>

          {/* Plantillas rápidas para tratamientos periódicos */}
          {frequency === 'interval' && !editingTask && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Quick templates' : 'Plantillas rápidas'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="px-2.5 py-1.5 rounded-full bg-cream dark:bg-night-elevated border border-line dark:border-night-line hover:border-terracotta/50 text-[11px] font-semibold text-ink dark:text-night-ink active:scale-95 transition-all"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mascota / Hijos */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTargetType('pet');
                setTargetName(state.household.pets[0]?.name ?? 'Mascota');
                if (!editingTask && frequency === 'daily') setEmoji('🐾');
              }}
              className={`h-10 rounded-xl border text-[12.5px] font-bold transition-all ${
                targetType === 'pet'
                  ? 'bg-sky-soft dark:bg-sky/20 border-sky text-sky dark:text-[#93C5FD]'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              🐾 {isEn ? 'Pet' : 'Mascota'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetType('kid');
                setTargetName(state.household.kids[0]?.name ?? 'Hijos');
                if (!editingTask && frequency === 'daily') setEmoji('👶');
              }}
              className={`h-10 rounded-xl border text-[12.5px] font-bold transition-all ${
                targetType === 'kid'
                  ? 'bg-amber-soft dark:bg-amber/20 border-amber text-[#9E6B18] dark:text-[#F2C97D]'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              👶 {isEn ? 'Kids' : 'Hijos'}
            </button>
          </div>

          {activeMembers.length > 1 && (
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {targetType === 'pet'
                  ? isEn
                    ? 'Which pet?'
                    : '¿Para qué mascota?'
                  : isEn
                  ? 'Which child?'
                  : '¿Para quién?'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {activeMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setTargetName(member.name)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-bold border transition-all ${
                      targetName === member.name
                        ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta dark:text-terracotta-light'
                        : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {member.emoji} {getShortName(member.name)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Reminder' : 'Recordatorio'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                frequency === 'interval'
                  ? isEn
                    ? 'e.g. Rabies vaccine, flea pipette...'
                    : 'Ej: Vacuna rabia, pipeta, desparasitación...'
                  : targetType === 'pet'
                  ? 'Ej: Paseo Beni, cena, revisar bolsas...'
                  : 'Ej: Biberón, baño, vitaminas...'
              }
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
            />
          </div>

          {frequency === 'daily' ? (
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Time (optional)' : 'Hora o momento (opcional)'}
              </label>
              <input
                type="text"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                placeholder="Ej: 08:30, Tarde, Noche..."
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
              />
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl p-3 bg-cream/60 dark:bg-night-elevated/70 border border-line/80 dark:border-night-line">
              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                  {isEn ? 'Repeat every' : 'Repetir cada'}
                </label>
                <div className="grid grid-cols-[88px_1fr] gap-2">
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={intervalValue}
                    onChange={(e) =>
                      setIntervalValue(Math.max(1, Math.min(365, Number(e.target.value) || 1)))
                    }
                    className="h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums text-center"
                  />
                  <select
                    value={intervalUnit}
                    onChange={(e) => setIntervalUnit(e.target.value as CareIntervalUnit)}
                    className="h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13.5px] font-semibold text-ink dark:text-night-ink"
                  >
                    <option value="days">{isEn ? 'Days' : 'Días'}</option>
                    <option value="weeks">{isEn ? 'Weeks' : 'Semanas'}</option>
                    <option value="months">{isEn ? 'Months' : 'Meses'}</option>
                    <option value="years">{isEn ? 'Years' : 'Años'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                  {isEn ? 'Next due date' : 'Próxima fecha'}
                </label>
                <input
                  type="date"
                  required
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13.5px] text-ink dark:text-night-ink"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Note / dose (optional)' : 'Nota o dosis (opcional)'}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                frequency === 'interval'
                  ? isEn
                    ? 'e.g. Brand, clinic, weight dose...'
                    : 'Ej: Marca, clínica, dosis según peso...'
                  : isEn
                  ? 'e.g. Mix with Food for Joe...'
                  : 'Ej: Mezclar pienso con Food for Joe...'
              }
              className="w-full h-10 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] text-ink dark:text-night-ink"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {emojiChoices.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-9 h-9 rounded-xl text-[19px] border transition-all active:scale-90 ${
                  emoji === em
                    ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] active:scale-[0.98] transition-transform"
          >
            {editingTask ? (isEn ? 'Save changes' : 'Guardar cambios') : t.common.save}
          </button>
        </form>
      </Modal>
    </section>
  );
}
