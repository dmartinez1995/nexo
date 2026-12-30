import { useMemo, useState } from 'react';
import {
  Package,
  Pencil,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ExpenseCategory } from '../../types/nexo';
import {
  calculateMonthlyAnalytics,
  DEFAULT_CATEGORY_BUDGETS,
  EXPENSE_CATEGORY_META,
  formatMonthLabel,
  getPreviousYearMonth,
  getVisibleExpenses,
  matchesReportScope,
  type ReportScopeFilter,
} from '../../utils/finance';
import { Modal } from '../ui/Modal';

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];

interface FinanceAnalyticsPanelProps {
  selectedMonth: string;
  fmt: (val: number) => string;
  scope?: ReportScopeFilter;
}

export function FinanceAnalyticsPanel({
  selectedMonth,
  fmt,
  scope = 'household',
}: FinanceAnalyticsPanelProps) {
  const {
    t,
    locale,
    state,
    updateFinancePrefs,
  } = useNexo();
  const isEn = locale === 'en';
  const fin = state.settings.finance;

  const scopedExpenses = useMemo(
    () =>
      getVisibleExpenses(state.expenses, state.activeUserId).filter((e) =>
        matchesReportScope(e, scope)
      ),
    [scope, state.activeUserId, state.expenses]
  );

  const analytics = useMemo(
    () =>
      calculateMonthlyAnalytics(scopedExpenses, selectedMonth, {
        prorateCostco: fin.prorateCostco,
      }),
    [fin.prorateCostco, scopedExpenses, selectedMonth]
  );

  // Edición de sobres mensuales
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [draftBudgets, setDraftBudgets] = useState<Record<ExpenseCategory, string>>({
    supermercado: String(fin.categoryBudgets.supermercado ?? DEFAULT_CATEGORY_BUDGETS.supermercado),
    alquiler: String(fin.categoryBudgets.alquiler ?? DEFAULT_CATEGORY_BUDGETS.alquiler),
    suministros: String(fin.categoryBudgets.suministros ?? DEFAULT_CATEGORY_BUDGETS.suministros),
    ocio: String(fin.categoryBudgets.ocio ?? DEFAULT_CATEGORY_BUDGETS.ocio),
    otros: String(fin.categoryBudgets.otros ?? DEFAULT_CATEGORY_BUDGETS.otros),
  });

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
      {/* Comparativa vs. mes anterior + Cálculo inteligente Costco */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {selectedMonth !== 'all' && (
          <section className="rounded-[28px] nexo-glass-card border p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              vs. {prevMonthLabel}
            </p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[22px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                {fmt(analytics.effectiveTotal)}
              </p>
              {analytics.previousEffectiveTotal > 0 ? (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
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
        <section className="rounded-[28px] bg-indigo-50/80 dark:bg-indigo-950/38 backdrop-blur-md border border-indigo-200/80 dark:border-indigo-700/40 p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12.5px] font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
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
      <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
            ✉️ {isEn ? 'Monthly envelopes' : 'Sobres mensuales'}
          </h3>
          <button
            type="button"
            onClick={openBudgetModal}
            className="text-[11.5px] font-bold text-terracotta dark:text-terracotta-light inline-flex items-center gap-1 px-3 py-1 rounded-full bg-terracotta-soft dark:bg-terracotta/20 nexo-tactile"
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
                <div className="h-2.5 rounded-full bg-cream-deep dark:bg-night-elevated overflow-hidden">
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
        <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-2.5">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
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
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-cream-deep dark:bg-night-elevated text-ink-soft dark:text-night-muted tabular-nums">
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
                className="w-28 h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-bold text-right text-ink dark:text-night-ink tabular-nums"
              />
            </label>
          ))}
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
