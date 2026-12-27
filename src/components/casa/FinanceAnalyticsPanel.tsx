import { useMemo, useState } from 'react';
import {
  Package,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ExpenseCategory, UserId } from '../../types/nexo';
import {
  calculateMonthlyAnalytics,
  calculateMonthlyContributions,
  DEFAULT_CATEGORY_BUDGETS,
  EXPENSE_CATEGORY_META,
  formatMonthLabel,
  formatShortDate,
  getPreviousYearMonth,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];

interface FinanceAnalyticsPanelProps {
  selectedMonth: string;
  fmt: (val: number) => string;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function FinanceAnalyticsPanel({ selectedMonth, fmt }: FinanceAnalyticsPanelProps) {
  const {
    t,
    locale,
    state,
    updateFinancePrefs,
    addContribution,
    deleteContribution,
  } = useNexo();
  const isEn = locale === 'en';
  const fin = state.settings.finance;
  const currency = state.settings.currency;

  const analytics = useMemo(
    () =>
      calculateMonthlyAnalytics(state.expenses, selectedMonth, {
        prorateCostco: fin.prorateCostco,
      }),
    [fin.prorateCostco, selectedMonth, state.expenses]
  );

  const contrib = useMemo(
    () => calculateMonthlyContributions(state.contributions, selectedMonth),
    [selectedMonth, state.contributions]
  );

  const monthContributions = useMemo(
    () =>
      state.contributions
        .filter((c) => selectedMonth === 'all' || c.date.slice(0, 7) === selectedMonth)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [selectedMonth, state.contributions]
  );

  // Registro rápido de aporte
  const [ctrOpen, setCtrOpen] = useState(false);
  const [ctrUser, setCtrUser] = useState<UserId>(state.activeUserId);
  const [ctrAmount, setCtrAmount] = useState('');
  const [ctrNote, setCtrNote] = useState('');
  const [ctrDate, setCtrDate] = useState(() => todayISO());

  // Edición de sobres mensuales
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [draftBudgets, setDraftBudgets] = useState<Record<ExpenseCategory, string>>({
    supermercado: String(fin.categoryBudgets.supermercado ?? DEFAULT_CATEGORY_BUDGETS.supermercado),
    alquiler: String(fin.categoryBudgets.alquiler ?? DEFAULT_CATEGORY_BUDGETS.alquiler),
    suministros: String(fin.categoryBudgets.suministros ?? DEFAULT_CATEGORY_BUDGETS.suministros),
    ocio: String(fin.categoryBudgets.ocio ?? DEFAULT_CATEGORY_BUDGETS.ocio),
    otros: String(fin.categoryBudgets.otros ?? DEFAULT_CATEGORY_BUDGETS.otros),
  });

  const handleSaveContribution = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(ctrAmount.trim().replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    addContribution({
      userId: ctrUser,
      amount: Math.round(val * 100) / 100,
      date: ctrDate,
      note: ctrNote.trim() || undefined,
    });
    setCtrAmount('');
    setCtrNote('');
    setCtrOpen(false);
  };

  const openBudgetModal = () => {
    setDraftBudgets({
      supermercado: String(fin.categoryBudgets.supermercado ?? DEFAULT_CATEGORY_BUDGETS.supermercado),
      alquiler: String(fin.categoryBudgets.alquiler ?? DEFAULT_CATEGORY_BUDGETS.alquiler),
      suministros: String(fin.categoryBudgets.suministros ?? DEFAULT_CATEGORY_BUDGETS.suministros),
      ocio: String(fin.categoryBudgets.ocio ?? DEFAULT_CATEGORY_BUDGETS.ocio),
      otros: String(fin.categoryBudgets.otros ?? DEFAULT_CATEGORY_BUDGETS.otros),
    });
    setBudgetModalOpen(true);
  };

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<ExpenseCategory, number>> = {};
    for (const cat of ALL_CATEGORIES) {
      const n = Number(draftBudgets[cat].trim().replace(',', '.'));
      if (Number.isFinite(n) && n >= 0) next[cat] = Math.round(n * 100) / 100;
    }
    updateFinancePrefs({ categoryBudgets: next });
    setBudgetModalOpen(false);
  };

  const prevMonthLabel =
    selectedMonth === 'all' ? '' : formatMonthLabel(getPreviousYearMonth(selectedMonth)).split(' ')[0];

  const isUp = analytics.deltaAmount > 0;

  return (
    <div className="space-y-4">
      {/* Aportaciones al fondo común (separado del saldo de liquidación) */}
      <section className="rounded-[26px] bg-white/90 dark:bg-night-surface/90 border border-line/85 dark:border-night-line p-4 space-y-3 shadow-[0_2px_10px_rgba(29,27,24,0.03)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-bold text-ink dark:text-night-ink flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-sage dark:text-sage-light" />
              {isEn ? 'Contributions (pooled fund)' : 'Aportaciones (fondo común)'}
            </h3>
            <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5">
              {isEn
                ? 'Tracked separately from the settlement balance above.'
                : 'Separado del saldo de liquidación entre ustedes.'}
            </p>
          </div>
          <button
            id="finance-add-contribution-btn"
            type="button"
            onClick={() => setCtrOpen((v) => !v)}
            className="h-8 px-2.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[11px] font-bold inline-flex items-center gap-1 shrink-0 nexo-tactile"
          >
            <Plus className="w-3.5 h-3.5" />
            {isEn ? 'Log' : 'Agregar'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(['A', 'B'] as UserId[]).map((uid) => {
            const u = state.users[uid];
            const pct = uid === 'A' ? contrib.pctA : contrib.pctB;
            return (
              <div
                key={uid}
                className="rounded-2xl bg-cream/85 dark:bg-night-elevated p-3 space-y-1"
              >
                <p className="text-[11.5px] font-bold text-ink-soft dark:text-night-muted flex items-center justify-between">
                  <span className="truncate">
                    {u.avatarEmoji} {getShortName(u.name)}
                  </span>
                  <span className="tabular-nums">{pct}%</span>
                </p>
                <p className="text-[16px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                  {fmt(contrib.byUser[uid])}
                </p>
              </div>
            );
          })}
        </div>

        {/* Barra proporcional */}
        <div className="h-2.5 w-full rounded-full bg-cream-deep dark:bg-night-elevated overflow-hidden flex">
          <div
            className="h-full transition-all"
            style={{ width: `${contrib.pctA}%`, backgroundColor: state.users.A.accentColor }}
          />
          <div
            className="h-full transition-all"
            style={{ width: `${contrib.pctB}%`, backgroundColor: state.users.B.accentColor }}
          />
        </div>

        <p className="text-[11.5px] text-ink-soft dark:text-night-muted flex items-center justify-between tabular-nums">
          <span>
            {isEn ? 'Total pooled' : 'Total aportado'}:{' '}
            <strong className="text-ink dark:text-night-ink">{fmt(contrib.total)}</strong>
          </span>
          <span>
            {isEn ? 'vs. spend' : 'vs. gasto'}:{' '}
            <strong
              className={
                contrib.total >= analytics.effectiveTotal
                  ? 'text-sage dark:text-sage-light'
                  : 'text-terracotta dark:text-terracotta-light'
              }
            >
              {contrib.total >= analytics.effectiveTotal ? '+' : ''}
              {fmt(contrib.total - analytics.effectiveTotal)}
            </strong>
          </span>
        </p>

        {ctrOpen && (
          <form
            onSubmit={handleSaveContribution}
            className="pt-2 border-t border-line/60 dark:border-night-line space-y-2"
          >
            <div className="grid grid-cols-3 gap-2">
              <select
                value={ctrUser}
                onChange={(e) => setCtrUser(e.target.value as UserId)}
                className="h-9 px-2 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12px] font-semibold text-ink dark:text-night-ink"
              >
                <option value="A">{getShortName(state.users.A.name)}</option>
                <option value="B">{getShortName(state.users.B.name)}</option>
              </select>
              <input
                type="text"
                inputMode="decimal"
                required
                value={ctrAmount}
                onChange={(e) => setCtrAmount(e.target.value)}
                placeholder={`0,00 ${currency.symbol}`}
                className="h-9 px-2.5 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
              <input
                type="date"
                value={ctrDate}
                onChange={(e) => setCtrDate(e.target.value)}
                className="h-9 px-2 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[11px] text-ink dark:text-night-ink"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ctrNote}
                onChange={(e) => setCtrNote(e.target.value)}
                placeholder={isEn ? 'Optional note...' : 'Nota (ej: Transferencia mes)...'}
                className="flex-1 h-9 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-sage text-white text-[12px] font-bold nexo-tactile"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        )}

        {monthContributions.length > 0 && (
          <ul className="space-y-1.5 pt-1 border-t border-line/50 dark:border-night-line/60">
            {monthContributions.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 text-[11.5px] text-ink-soft dark:text-night-muted"
              >
                <span className="truncate">
                  <strong className="text-ink dark:text-night-ink">
                    {getShortName(state.users[c.userId].name)}
                  </strong>{' '}
                  · {formatShortDate(c.date)}
                  {c.note ? ` · ${c.note}` : ''}
                </span>
                <span className="flex items-center gap-1.5 shrink-0 tabular-nums font-bold text-ink dark:text-night-ink">
                  {fmt(c.amount)}
                  <button
                    type="button"
                    onClick={() => deleteContribution(c.id)}
                    aria-label={t.common.delete}
                    className="p-0.5 text-ink-soft hover:text-rose"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Comparativa vs. mes anterior + Cálculo inteligente Costco */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {selectedMonth !== 'all' && (
          <section className="rounded-[24px] bg-white/90 dark:bg-night-surface/90 border border-line/85 dark:border-night-line p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? `vs. ${prevMonthLabel}` : `vs. ${prevMonthLabel}`}
            </p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[20px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                {fmt(analytics.effectiveTotal)}
              </p>
              {analytics.previousEffectiveTotal > 0 ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    isUp
                      ? 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light'
                      : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light'
                  }`}
                >
                  {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {analytics.deltaPct !== null ? `${isUp ? '+' : ''}${analytics.deltaPct}%` : fmt(analytics.deltaAmount)}
                </span>
              ) : (
                <span className="text-[11px] text-ink-soft dark:text-night-muted">
                  {isEn ? 'No prev. data' : 'Sin mes previo'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-ink-soft dark:text-night-muted tabular-nums">
              {isEn ? 'Previous month' : 'Mes anterior'}: {fmt(analytics.previousEffectiveTotal)}
            </p>
          </section>
        )}

        {/* Costco inteligente (incluido en total, visible aparte y prorrateable) */}
        <section className="rounded-[24px] bg-indigo-50/75 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/50 p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <Package className="w-4 h-4" />
                {isEn ? 'Smart Costco tracker' : 'Cálculo inteligente Costco'}
              </p>
              <p className="text-[10.5px] text-indigo-800/80 dark:text-indigo-200/80">
                {isEn ? 'Included in total · shown separately' : 'Incluido en el total · desglosado aparte'}
              </p>
            </div>
            <button
              id="costco-prorate-toggle"
              type="button"
              role="switch"
              aria-checked={fin.prorateCostco}
              onClick={() => updateFinancePrefs({ prorateCostco: !fin.prorateCostco })}
              className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                fin.prorateCostco ? 'bg-indigo-600 justify-end' : 'bg-indigo-200 dark:bg-indigo-900 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
            </button>
          </div>
          <div className="flex items-baseline justify-between gap-2 text-[12px] tabular-nums">
            <span className="text-indigo-900/85 dark:text-indigo-200">
              {fin.prorateCostco
                ? isEn
                  ? 'Prorated slice this month'
                  : 'Parte prorrateada del mes'
                : isEn
                ? 'Total spent at Costco'
                : 'Total ticket Costco del mes'}
            </span>
            <strong className="text-[15px] text-indigo-900 dark:text-indigo-100">
              {fmt(fin.prorateCostco ? analytics.costcoProratedTotal : analytics.costcoCashflowTotal)}
            </strong>
          </div>
          {fin.prorateCostco && analytics.costcoCashflowTotal !== analytics.costcoProratedTotal && (
            <p className="text-[10.5px] text-indigo-800/75 dark:text-indigo-300 tabular-nums">
              {isEn ? 'Real cashflow ticket' : 'Caja real del mes'}: {fmt(analytics.costcoCashflowTotal)}
            </p>
          )}
        </section>
      </div>

      {/* Sobres mensuales */}
      <section className="rounded-[26px] bg-white/90 dark:bg-night-surface/90 border border-line/85 dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-ink dark:text-night-ink">
            ✉️ {isEn ? 'Monthly envelopes' : 'Sobres mensuales'}
          </h3>
          <button
            type="button"
            onClick={openBudgetModal}
            className="text-[11.5px] font-bold text-terracotta dark:text-terracotta-light inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 nexo-tactile"
          >
            <Pencil className="w-3 h-3" />
            {isEn ? 'Edit' : 'Editar'}
          </button>
        </div>

        <div className="space-y-2.5">
          {ALL_CATEGORIES.map((cat) => {
            const meta = EXPENSE_CATEGORY_META[cat];
            const spent = analytics.byCategory[cat];
            const budget = fin.categoryBudgets[cat] ?? DEFAULT_CATEGORY_BUDGETS[cat];
            const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
            const over = budget > 0 && spent > budget;
            const near = budget > 0 && spent >= budget * 0.85 && !over;

            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-ink dark:text-night-ink">
                    {meta.emoji} {t.expenseCategories[cat]}
                  </span>
                  <span
                    className={`tabular-nums font-bold ${
                      over
                        ? 'text-rose dark:text-rose-light'
                        : near
                        ? 'text-amber dark:text-amber-light'
                        : 'text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {fmt(spent)} / {fmt(budget)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cream-deep dark:bg-night-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      over ? 'bg-rose' : near ? 'bg-amber' : 'bg-sage'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top categorías */}
      {analytics.topCategories.length > 0 && (
        <section className="rounded-[26px] bg-white/90 dark:bg-night-surface/90 border border-line/85 dark:border-night-line p-4 space-y-2.5">
          <h3 className="text-[14px] font-bold text-ink dark:text-night-ink">
            📊 {isEn ? 'Top categories' : 'Top categorías'}
          </h3>
          <div className="space-y-2">
            {analytics.topCategories.map((entry) => {
              const meta = EXPENSE_CATEGORY_META[entry.category];
              return (
                <div key={entry.category} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-semibold text-ink dark:text-night-ink flex items-center gap-2 min-w-0">
                    <span>{meta.emoji}</span>
                    <span className="truncate">{t.expenseCategories[entry.category]}</span>
                    <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted tabular-nums">
                      {entry.pct}%
                    </span>
                  </span>
                  <span className="font-extrabold text-ink dark:text-night-ink tabular-nums shrink-0">
                    {fmt(entry.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal: Editar sobres mensuales */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title={isEn ? 'Edit monthly envelopes' : 'Editar sobres mensuales'}
      >
        <form onSubmit={handleSaveBudgets} className="space-y-3">
          {ALL_CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold text-ink dark:text-night-ink">
                {EXPENSE_CATEGORY_META[cat].emoji} {t.expenseCategories[cat]}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={draftBudgets[cat]}
                onChange={(e) => setDraftBudgets((prev) => ({ ...prev, [cat]: e.target.value }))}
                className="w-28 h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-bold text-right text-ink dark:text-night-ink tabular-nums"
              />
            </label>
          ))}
          <button
            type="submit"
            className="w-full h-11 rounded-2xl bg-terracotta text-white font-bold text-[14px] nexo-tactile"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>
    </div>
  );
}
