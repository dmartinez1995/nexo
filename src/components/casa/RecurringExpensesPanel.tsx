import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type {
  ExpenseCategory,
  RecurrenceFrequency,
  RecurringExpense,
  SplitType,
  UserId,
} from '../../types/nexo';
import { EXPENSE_CATEGORY_META, formatShortDate } from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

const FREQ_LABELS: Record<RecurrenceFrequency, { es: string; en: string }> = {
  weekly: { es: 'Semanal', en: 'Weekly' },
  biweekly: { es: 'Quincenal', en: 'Biweekly' },
  monthly: { es: 'Mensual', en: 'Monthly' },
  quarterly: { es: 'Trimestral', en: 'Quarterly' },
  yearly: { es: 'Anual', en: 'Yearly' },
};

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];
const ALL_FREQS = Object.keys(FREQ_LABELS) as RecurrenceFrequency[];

interface RecurringExpensesPanelProps {
  fmt: (val: number) => string;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function RecurringExpensesPanel({ fmt }: RecurringExpensesPanelProps) {
  const {
    t,
    locale,
    state,
    addRecurringExpense,
    updateRecurringExpense,
    deleteRecurringExpense,
    confirmRecurringExpense,
  } = useNexo();
  const isEn = locale === 'en';
  const currency = state.settings.currency;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringExpense | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('suministros');
  const [paidBy, setPaidBy] = useState<UserId>(state.activeUserId);
  const [splitType, setSplitType] = useState<SplitType>('50_50');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(() => todayISO());
  const [dueDay, setDueDay] = useState('');
  const [fundingSource, setFundingSource] = useState<'joint' | 'personal'>('joint');
  const [isCostco, setIsCostco] = useState(false);
  const [prorateMonths, setProrateMonths] = useState(1);

  const sorted = useMemo(
    () =>
      [...state.recurringExpenses].sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        return a.nextDueDate.localeCompare(b.nextDueDate);
      }),
    [state.recurringExpenses]
  );

  const today = todayISO();

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setAmountInput('');
    setCategory('suministros');
    setPaidBy(state.activeUserId);
    setSplitType('50_50');
    setFrequency('monthly');
    setNextDueDate(today);
    setDueDay('');
    setFundingSource('joint');
    setIsCostco(false);
    setProrateMonths(1);
    setModalOpen(true);
  };

  const openEdit = (r: RecurringExpense) => {
    setEditing(r);
    setTitle(r.title);
    setAmountInput(r.amount.toFixed(2).replace('.', ','));
    setCategory(r.category);
    setPaidBy(r.paidBy);
    setSplitType(r.splitType);
    setFrequency(r.frequency);
    setNextDueDate(r.nextDueDate);
    setDueDay(typeof r.dueDay === 'number' ? String(r.dueDay) : '');
    setFundingSource(r.fundingSource === 'joint' ? 'joint' : 'personal');
    setIsCostco(Boolean(r.isCostco));
    setProrateMonths(r.prorateMonths ?? 1);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amountInput.trim().replace(',', '.'));
    if (!title.trim() || !Number.isFinite(val) || val <= 0) return;
    const pctA = state.settings.defaultSplitPercentA;
    const dayNum = Math.round(Number(dueDay));
    const parsedDueDay = dueDay.trim() && Number.isFinite(dayNum) && dayNum >= 1 && dayNum <= 31 ? dayNum : undefined;
    const payload = {
      title: title.trim(),
      amount: Math.round(val * 100) / 100,
      category,
      paidBy,
      splitType,
      splitPercentA: splitType === '50_50' ? 50 : splitType === 'proportional' ? pctA : paidBy === 'A' ? 0 : 100,
      frequency,
      nextDueDate,
      dueDay: parsedDueDay,
      active: editing ? editing.active : true,
      fundingSource,
      isCostco,
      prorateMonths: isCostco ? Math.max(1, Math.min(12, prorateMonths)) : 1,
    };
    if (editing) updateRecurringExpense(editing.id, payload);
    else addRecurringExpense(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] text-ink-soft dark:text-night-muted">
          {isEn
            ? 'Rent, utilities, subscriptions & bulk restocks with 1-tap logging.'
            : 'Alquiler, suministros, suscripciones y reposiciones con confirmación rápida.'}
        </p>
        <button
          id="recurring-add-btn"
          type="button"
          onClick={openNew}
          className="h-9 px-3 rounded-full bg-terracotta text-white text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 nexo-tactile"
        >
          <Plus className="w-3.5 h-3.5" />
          {isEn ? 'Add' : 'Nuevo'}
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-6 text-center space-y-1">
          <p className="text-[26px]">🔁</p>
          <p className="text-[13px] font-bold text-ink dark:text-night-ink">
            {isEn ? 'No recurring expenses yet' : 'Sin gastos recurrentes aún'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((item) => {
            const meta = EXPENSE_CATEGORY_META[item.category];
            const isOverdue = item.active && item.nextDueDate <= today;
            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white/90 dark:bg-night-surface/90 border p-3.5 space-y-2.5 transition-opacity ${
                  item.active
                    ? isOverdue
                      ? 'border-amber/60'
                      : 'border-line/85 dark:border-night-line'
                    : 'border-dashed border-line dark:border-night-line opacity-65'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-[18px] shrink-0 ${meta.colorClass}`}>
                    {meta.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                        {item.title}
                      </p>
                      <span className="text-[14.5px] font-extrabold text-ink dark:text-night-ink tabular-nums shrink-0">
                        {fmt(item.amount)}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Repeat className="w-3 h-3" /> {FREQ_LABELS[item.frequency][isEn ? 'en' : 'es']}
                      </span>
                      <span>·</span>
                      <span className={isOverdue ? 'font-bold text-amber dark:text-amber-light' : ''}>
                        {isEn ? 'Due' : 'Vence'}: {formatShortDate(item.nextDueDate)}
                        {typeof item.dueDay === 'number' ? ` (${isEn ? 'Day' : 'Día'} ${item.dueDay})` : ''}
                      </span>
                      <span>·</span>
                      <span>{getShortName(state.users[item.paidBy].name)}</span>
                      {item.isCostco && (
                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 text-[9.5px] font-bold">
                          📦 Costco
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/50 dark:border-night-line/60">
                  <button
                    type="button"
                    disabled={!item.active}
                    onClick={() => confirmRecurringExpense(item.id)}
                    className="h-8 px-3 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[11.5px] font-bold inline-flex items-center gap-1 disabled:opacity-45 nexo-tactile"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isEn ? 'Confirm payment' : 'Confirmar pago'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateRecurringExpense(item.id, { active: !item.active })}
                      aria-label={item.active ? 'Pausar' : 'Reactivar'}
                      className="w-8 h-8 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted"
                    >
                      {item.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={t.common.edit}
                      className="w-8 h-8 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRecurringExpense(item.id)}
                      aria-label={t.common.delete}
                      className="w-8 h-8 rounded-lg nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted hover:text-rose"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? isEn
              ? 'Edit recurring expense'
              : 'Editar recurrente'
            : isEn
            ? 'New recurring expense'
            : 'Nuevo gasto recurrente'
        }
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isEn ? 'e.g. Rent, Fiber, Netflix...' : 'Ej: Alquiler, fibra, suscripción...'}
            className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              inputMode="decimal"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={`0,00 ${currency.symbol}`}
              className="h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums"
            />
            <input
              type="date"
              required
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="h-11 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            />
          </div>
          <label className="block">
            <span className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
              {isEn ? 'Usual charge day of month (1–31, optional)' : 'Día habitual de pago del mes (1–31, opcional)'}
            </span>
            <input
              type="number"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              placeholder={isEn ? 'e.g. 1, 15, 22' : 'ej. 1, 15, 22'}
              className="mt-1 w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink tabular-nums"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            >
              {ALL_FREQS.map((f) => (
                <option key={f} value={f}>
                  {FREQ_LABELS[f][isEn ? 'en' : 'es']}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {EXPENSE_CATEGORY_META[c].emoji} {t.expenseCategories[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'joint' as const, label: isEn ? '💳 Joint fund' : '💳 Fondo común' },
                { id: 'personal' as const, label: isEn ? '👤 Personal' : '👤 Personal' },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFundingSource(opt.id)}
                className={`h-10 rounded-full border text-[12px] font-bold nexo-tactile ${
                  fundingSource === opt.id
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {fundingSource === 'personal' && (
            <div className="grid grid-cols-2 gap-2">
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value as UserId)}
                className="h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              >
                <option value="A">{getShortName(state.users.A.name)}</option>
                <option value="B">{getShortName(state.users.B.name)}</option>
              </select>
              <select
                value={splitType}
                onChange={(e) => setSplitType(e.target.value as SplitType)}
                className="h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              >
                <option value="50_50">50 / 50</option>
                <option value="proportional">{state.settings.defaultSplitPercentA}% / {100 - state.settings.defaultSplitPercentA}%</option>
                <option value="100_other">100% otro</option>
              </select>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !isCostco;
                setIsCostco(next);
                if (next && prorateMonths < 2) setProrateMonths(2);
              }}
              className={`h-9 px-3 rounded-full border text-[12px] font-bold nexo-tactile ${
                isCostco
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              📦 Costco / reposición
            </button>
            {isCostco && (
              <select
                value={prorateMonths}
                onChange={(e) => setProrateMonths(Number(e.target.value))}
                className="h-9 px-2.5 rounded-full bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink"
              >
                {[1, 2, 3, 4, 6].map((m) => (
                  <option key={m} value={m}>
                    {m} {m === 1 ? 'mes' : 'meses'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-terracotta text-white font-bold text-[14px] nexo-tactile"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>
    </div>
  );
}
