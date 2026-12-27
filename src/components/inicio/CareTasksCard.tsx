import { useState } from 'react';
import { Check, Clock, Plus, Trash2 } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { formatLocalISO } from '../../utils/dates';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

export function CareTasksCard() {
  const { t, locale, state, toggleCareTaskToday, addCareTask, deleteCareTask } = useNexo();
  const [todayISO] = useState(() => formatLocalISO(new Date()));
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [targetType, setTargetType] = useState<'pet' | 'kid'>(
    state.household.hasPets ? 'pet' : 'kid'
  );
  const [emoji, setEmoji] = useState(state.household.hasPets ? '🐾' : '👶');

  const hasAny = state.household.hasPets || state.household.hasKids || state.careTasks.length > 0;
  if (!hasAny) return null;

  const isEn = locale === 'en';
  const petShort = state.household.pets[0]?.name ? getShortName(state.household.pets[0].name) : '';
  const heading =
    state.household.hasPets && state.household.hasKids
      ? isEn
        ? 'Care reminders today'
        : 'Cuidados de hoy'
      : state.household.hasPets
      ? petShort
        ? isEn
          ? `${petShort}'s care today`
          : `Cuidado de ${petShort}`
        : isEn
        ? 'Pet care today'
        : 'Cuidado de mascota'
      : isEn
      ? 'Kids care today'
      : 'Cuidado de los hijos';

  const badgeEmoji =
    state.household.hasPets && state.household.hasKids
      ? '🏡'
      : state.household.hasPets
      ? state.household.pets[0]?.emoji ?? '🐾'
      : '👶';

  const doneCount = state.careTasks.filter((c) => c.lastDoneDate === todayISO).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const targetName =
      targetType === 'pet'
        ? state.household.pets[0]?.name ?? 'Mascota'
        : state.household.kids[0]?.name ?? 'Hijos';
    addCareTask({
      title: title.trim(),
      emoji,
      targetType,
      targetName,
      timeLabel: timeLabel.trim() || undefined,
    });
    setTitle('');
    setTimeLabel('');
    setAddOpen(false);
  };

  return (
    <section
      id="care-tasks-card"
      className="rounded-[26px] bg-white dark:bg-night-surface border border-line/85 dark:border-night-line p-4 sm:p-5 shadow-[0_2px_10px_rgba(29,27,24,0.035)] space-y-3"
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
            <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted mt-0.5 tabular-nums">
              {doneCount}/{state.careTasks.length} {isEn ? 'done today' : 'hechos hoy'}
            </p>
          </div>
        </div>

        <button
          id="care-add-btn"
          type="button"
          onClick={() => setAddOpen(true)}
          aria-label={isEn ? 'Add reminder' : 'Agregar recordatorio'}
          className="h-8 w-8 rounded-full bg-cream dark:bg-night-elevated border border-line dark:border-night-line hover:border-terracotta/50 text-ink dark:text-night-ink flex items-center justify-center active:scale-90 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {state.careTasks.length === 0 ? (
        <p className="text-[12px] text-ink-soft dark:text-night-muted text-center py-2">
          {isEn
            ? 'Add feeding, walks, or diaper reminders.'
            : 'Agrega recordatorios de comida, paseo, bolsas o pañales.'}
        </p>
      ) : (
        <div className="space-y-2">
          {state.careTasks.map((task) => {
            const done = task.lastDoneDate === todayISO;
            const actor = task.doneBy ? state.users[task.doneBy] : null;
            return (
              <div
                key={task.id}
                className={`rounded-2xl px-3 py-2.5 flex items-center gap-2.5 border transition-all ${
                  done
                    ? 'bg-sage-soft/65 dark:bg-sage/18 border-sage/30'
                    : 'bg-cream/65 dark:bg-night-elevated border-line/80 dark:border-night-line hover:border-line'
                }`}
              >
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

                <button
                  type="button"
                  onClick={() => toggleCareTaskToday(task.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <p
                    className={`text-[13px] font-bold leading-snug truncate ${
                      done ? 'line-through text-ink-soft dark:text-night-muted' : 'text-ink dark:text-night-ink'
                    }`}
                  >
                    {task.emoji} {task.title}
                  </p>
                  <div className="flex items-center gap-2 text-[10.5px] text-ink-soft dark:text-night-muted mt-0.5">
                    {task.timeLabel && (
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Clock className="w-2.5 h-2.5" /> {task.timeLabel}
                      </span>
                    )}
                    {done && actor && (
                      <span className="font-semibold text-sage dark:text-sage-light">
                        ✓ {getShortName(actor.name)}
                      </span>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => deleteCareTask(task.id)}
                  aria-label={t.common.delete}
                  className="p-1.5 rounded-lg text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/20 shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={isEn ? 'New care reminder' : 'Nuevo recordatorio'}
        subtitle={isEn ? 'Feeding, walk, poop bags, diapers...' : 'Comida, paseo, bolsas de caca, pañales...'}
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTargetType('pet');
                setEmoji('🐾');
              }}
              className={`h-10 rounded-xl border text-[12.5px] font-bold ${
                targetType === 'pet'
                  ? 'bg-sky-soft border-sky text-sky'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft'
              }`}
            >
              🐾 {isEn ? 'Pet' : 'Mascota'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetType('kid');
                setEmoji('👶');
              }}
              className={`h-10 rounded-xl border text-[12.5px] font-bold ${
                targetType === 'kid'
                  ? 'bg-amber-soft border-amber text-[#9E6B18]'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft'
              }`}
            >
              👶 {isEn ? 'Kids' : 'Hijos'}
            </button>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
              {isEn ? 'Reminder' : 'Recordatorio'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                targetType === 'pet'
                  ? 'Ej: Paseo Benito, revisar bolsas, vitamina...'
                  : 'Ej: Biberón, baño, vitaminación...'
              }
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft mb-1">
              {isEn ? 'Time (optional)' : 'Hora o momento (opcional)'}
            </label>
            <input
              type="text"
              value={timeLabel}
              onChange={(e) => setTimeLabel(e.target.value)}
              placeholder="Ej: 08:30, Tarde, Noche..."
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-[#F4EFEA]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(targetType === 'pet'
              ? ['🥣', '🐾', '🦴', '💩', '🐶', '🐱', '💊', '🛁']
              : ['👶', '🍼', '🥄', '🛁', '🌙', '💊', '🎒', '🧸']
            ).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-10 h-10 rounded-xl text-[20px] border ${
                  emoji === em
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
            {t.common.save}
          </button>
        </form>
      </Modal>
    </section>
  );
}
