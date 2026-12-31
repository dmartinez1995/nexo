import { lazy, Suspense, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Coffee,
  Download,
  Printer,
  Repeat,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import { formatLocalISO } from '../../utils/dates';
import {
  calculateCustomRangeReport,
  EXPENSE_CATEGORY_META,
  formatShortDate,
  SUBCATEGORY_META,
  type ReportScopeFilter,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { computeLoanSummary, getVisibleLoans } from '../../utils/loans';
import { exportSanitizedExpensesCsv } from '../../utils/statementParser';
import { FinanceAnalyticsPanel } from './FinanceAnalyticsPanel';

const FinanceIntelligenceCard = lazy(() =>
  import('./FinanceIntelligenceCard').then((m) => ({ default: m.FinanceIntelligenceCard }))
);

type RangePreset = 'this_month' | 'last_month' | 'last_30' | 'quarter' | 'year' | 'custom';

function getPresetRange(preset: RangePreset): { startDate: string; endDate: string } {
  const now = new Date();
  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: formatLocalISO(start), endDate: formatLocalISO(end) };
  }
  if (preset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startDate: formatLocalISO(start), endDate: formatLocalISO(end) };
  }
  if (preset === 'last_30') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    return { startDate: formatLocalISO(start), endDate: formatLocalISO(now) };
  }
  if (preset === 'quarter') {
    const qStart = Math.floor(now.getMonth() / 3) * 3;
    const start = new Date(now.getFullYear(), qStart, 1);
    return { startDate: formatLocalISO(start), endDate: formatLocalISO(now) };
  }
  const start = new Date(now.getFullYear(), 0, 1);
  return { startDate: formatLocalISO(start), endDate: formatLocalISO(now) };
}

interface FinanceReportsPanelProps {
  selectedMonth: string;
  fmt: (val: number) => string;
  defaultScope?: ReportScopeFilter;
}

export function FinanceReportsPanel({
  selectedMonth,
  fmt,
  defaultScope = 'household',
}: FinanceReportsPanelProps) {
  const { locale, t, state, pushToast } = useNexo();
  const isEn = locale === 'en';
  const fin = state.settings.finance;
  const showJointOption = (fin.financeMode ?? 'joint_and_personal') === 'joint_and_personal';

  const [preset, setPreset] = useState<RangePreset>('this_month');
  const [customStart, setCustomStart] = useState(() => getPresetRange('this_month').startDate);
  const [customEnd, setCustomEnd] = useState(() => getPresetRange('this_month').endDate);
  const [scope, setScope] = useState<ReportScopeFilter>(defaultScope);
  const [showEnvelopes, setShowEnvelopes] = useState(true);

  const activeRange = useMemo(
    () => (preset === 'custom' ? { startDate: customStart, endDate: customEnd } : getPresetRange(preset)),
    [customEnd, customStart, preset]
  );

  const report = useMemo(
    () =>
      calculateCustomRangeReport(state.expenses, activeRange, scope, state.activeUserId, {
        prorateCostco: Boolean(fin.prorateCostco),
      }),
    [activeRange, fin.prorateCostco, scope, state.activeUserId, state.expenses]
  );

  const loansSummary = useMemo(() => {
    const visible = getVisibleLoans(state.loans, state.activeUserId).filter(
      (l) => l.active && l.remainingBalance > 0.01
    );
    const matching = scope === 'all' ? visible : visible.filter((l) => l.scope === scope);
    if (matching.length === 0) return null;
    let totalDebt = 0;
    let totalMonthly = 0;
    let totalInterest = 0;
    for (const loan of matching) {
      totalDebt += loan.remainingBalance;
      totalMonthly += loan.monthlyPayment;
      totalInterest += computeLoanSummary(loan).totalRemainingInterest;
    }
    return {
      count: matching.length,
      totalDebt: Math.round(totalDebt * 100) / 100,
      totalMonthly: Math.round(totalMonthly * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
    };
  }, [scope, state.activeUserId, state.loans]);

  const isUp = report.deltaAmount > 0;
  const sumSplit = Math.max(0.01, report.fixedTotal + report.variableTotal + report.extraTotal);
  const fixedPct = Math.round((report.fixedTotal / sumSplit) * 100);
  const varPct = Math.round((report.variableTotal / sumSplit) * 100);
  const extraPct = Math.max(0, 100 - fixedPct - varPct);

  const handleExportReportCsv = () => {
    const filtered = state.expenses.filter(
      (e) => !e.isSettlement && e.date >= report.startDate && e.date <= report.endDate
    );
    const csv = exportSanitizedExpensesCsv(filtered, {
      A: state.users.A.name,
      B: state.users.B.name,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-informe-${report.startDate}-${report.endDate}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast(isEn ? 'Sanitized report exported' : 'Informe CSV sanitizado descargado', {
      emoji: '📊',
      tone: 'success',
    });
  };

  const hasInsights =
    Boolean(report.insights.smallFrequent) ||
    report.insights.categorySpikes.length > 0 ||
    report.insights.repeatedSubscriptions.length > 0 ||
    report.insights.personalAdvances.total > 0;

  return (
    <div className="space-y-4">
      {/* Selector de rango y vista */}
      <section className="rounded-[28px] nexo-glass-card border p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['this_month', isEn ? 'This month' : 'Este mes'],
              ['last_month', isEn ? 'Last month' : 'Mes pasado'],
              ['last_30', isEn ? '30 days' : 'Últ. 30 días'],
              ['quarter', isEn ? 'Quarter' : 'Trimestre'],
              ['year', isEn ? 'Year' : 'Año'],
              ['custom', isEn ? 'Custom' : 'Fechas libres'],
            ] as [RangePreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPreset(id)}
              className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold border nexo-tactile ${
                preset === id
                  ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                  : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10.5px] font-semibold text-ink-soft">{isEn ? 'From' : 'Desde'}</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-ink-soft">{isEn ? 'To' : 'Hasta'}</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] tabular-nums"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['household', isEn ? '🏠 Household' : '🏠 Casa'],
              ...(showJointOption ? [['joint', isEn ? '💳 Joint' : '💳 Conjunta'] as const] : []),
              ['personal', isEn ? '🔒 My pocket' : '🔒 Mi bolsillo'],
              ['all', isEn ? 'All' : 'Todo'],
            ] as readonly [ReportScopeFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border nexo-tactile ${
                scope === id
                  ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta dark:text-terracotta-light'
                  : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Resumen principal + Fijos/Variables/Extras */}
      <section className="rounded-[30px] nexo-glass-card border p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {formatShortDate(report.startDate)} → {formatShortDate(report.endDate)} · {report.daysCount} d
            </p>
            <p className="text-[28px] font-extrabold text-ink dark:text-night-ink tabular-nums leading-tight mt-0.5">
              {fmt(report.total)}
            </p>
            <p className="text-[11.5px] text-ink-soft dark:text-night-muted tabular-nums">
              {report.count} {isEn ? 'movements' : 'movimientos'} · {fmt(report.dailyAverage)}/{isEn ? 'day' : 'día'}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {report.previousTotal > 0 ? (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums ${
                  isUp
                    ? 'bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light'
                    : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light'
                }`}
              >
                {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {report.deltaPct !== null ? `${isUp ? '+' : ''}${report.deltaPct}%` : fmt(report.deltaAmount)}
              </span>
            ) : (
              <span className="text-[10.5px] text-ink-soft">{isEn ? 'No prev. period' : 'Sin periodo previo'}</span>
            )}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleExportReportCsv}
                aria-label="Exportar CSV"
                className="p-2 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink-soft hover:text-ink"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Imprimir informe"
                className="p-2 rounded-xl bg-cream-deep dark:bg-night-elevated text-ink-soft hover:text-ink"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {report.total > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="h-3 rounded-full overflow-hidden flex bg-cream-deep dark:bg-night-elevated">
              <div className="bg-amber h-full" style={{ width: `${fixedPct}%` }} />
              <div className="bg-sage h-full" style={{ width: `${varPct}%` }} />
              <div className="bg-rose h-full" style={{ width: `${extraPct}%` }} />
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-ink-soft dark:text-night-muted tabular-nums">
              <span>🟡 {isEn ? 'Fixed' : 'Fijos'}: {fmt(report.fixedTotal)} ({fixedPct}%)</span>
              <span>🟢 {isEn ? 'Variable' : 'Variables'}: {fmt(report.variableTotal)} ({varPct}%)</span>
              <span>🔴 {isEn ? 'Extras' : 'Extras'}: {fmt(report.extraTotal)} ({extraPct}%)</span>
            </div>
          </div>
        )}

        {loansSummary && (
          <div
            id="report-active-loans-summary"
            className="rounded-2xl bg-cream/75 dark:bg-night-elevated/75 border border-line/70 dark:border-night-line p-3 space-y-2"
          >
            <p className="text-[11px] font-extrabold text-ink dark:text-night-ink">
              🏦{' '}
              {isEn
                ? `Active loans & credit cards (${loansSummary.count})`
                : `Préstamos y créditos activos (${loansSummary.count})`}
            </p>
            <div className="grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
              <div>
                <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Balance left' : 'Saldo vivo'}
                </p>
                <p className="font-extrabold text-ink dark:text-night-ink">
                  {fmt(loansSummary.totalDebt)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Monthly total' : 'Cuota mensual'}
                </p>
                <p className="font-extrabold text-terracotta dark:text-terracotta-light">
                  {fmt(loansSummary.totalMonthly)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Est. interest' : 'Intereses est.'}
                </p>
                <p className="font-extrabold text-amber dark:text-amber-light">
                  {fmt(loansSummary.totalInterest)}
                </p>
              </div>
            </div>
          </div>
        )}

        <Suspense
          fallback={
            <div className="h-24 rounded-[28px] bg-cream-deep/50 dark:bg-night-elevated/50 animate-pulse" />
          }
        >
          <FinanceIntelligenceCard fmt={fmt} scope={scope} />
        </Suspense>

        {/* Origen del gasto: separa Cuenta conjunta (ambos) de aportes personales */}
        {report.total > 0 && scope !== 'personal' && (
          <div
            id="report-source-breakdown"
            className="pt-2.5 border-t border-line/60 dark:border-night-line space-y-1.5"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? 'Expense source' : 'Origen del gasto'}
            </p>
            <div className="space-y-1.5 text-[11.5px]">
              {report.sourceBreakdown.jointTotal > 0 && (
                <div className="rounded-xl bg-sage-soft/65 dark:bg-sage/15 border border-sage/25 px-3 py-2 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sage dark:text-sage-light">
                      💳 {isEn ? 'Joint account (both)' : 'Cuenta conjunta (ambos)'}
                    </span>
                    <span className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                      {fmt(report.sourceBreakdown.jointTotal)} (
                      {Math.round((report.sourceBreakdown.jointTotal / report.total) * 100)}%)
                    </span>
                  </div>
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                    {isEn
                      ? `${report.sourceBreakdown.jointCount} movements attributed to the shared fund, not to one person.`
                      : `${report.sourceBreakdown.jointCount} movimientos imputados al fondo común, sin atribuirlos a una sola persona.`}
                  </p>
                </div>
              )}

              {report.sourceBreakdown.personalHouseholdTotal > 0 && (
                <div className="rounded-xl bg-cream/75 dark:bg-night-elevated border border-line/70 dark:border-night-line px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink dark:text-night-ink">
                      🏠{' '}
                      {isEn
                        ? 'Paid personally for household'
                        : 'Pagado desde cuentas personales para la casa'}
                    </span>
                    <span className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                      {fmt(report.sourceBreakdown.personalHouseholdTotal)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10.5px] font-semibold tabular-nums">
                    {report.sourceBreakdown.personalHouseholdByUser.A > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-night-surface border border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted">
                        {getShortName(state.users.A.name)}:{' '}
                        {fmt(report.sourceBreakdown.personalHouseholdByUser.A)}
                      </span>
                    )}
                    {report.sourceBreakdown.personalHouseholdByUser.B > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-night-surface border border-line/70 dark:border-night-line text-ink-soft dark:text-night-muted">
                        {getShortName(state.users.B.name)}:{' '}
                        {fmt(report.sourceBreakdown.personalHouseholdByUser.B)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {scope === 'all' && report.sourceBreakdown.personalPrivateTotal > 0 && (
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-sky-soft/60 dark:bg-sky/15 border border-sky/25 text-sky dark:text-sky-light">
                  <span className="font-bold">
                    🔒 {isEn ? 'Your private pocket' : 'Tu bolsillo privado'}
                  </span>
                  <span className="font-extrabold tabular-nums">
                    {fmt(report.sourceBreakdown.personalPrivateTotal)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ¿Qué podemos mejorar? */}
      {hasInsights && (
        <section className="rounded-[28px] nexo-glass-card border p-4 space-y-2.5">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
            💡 {isEn ? 'What we can improve' : 'Qué podemos mejorar'}
          </h3>
          <div className="space-y-2">
            {report.insights.smallFrequent && (
              <div className="rounded-2xl bg-amber-soft/65 dark:bg-amber/15 border border-amber/25 p-3 flex items-start gap-2.5 text-[12px]">
                <Coffee className="w-4 h-4 text-amber shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-ink dark:text-night-ink">
                    {isEn ? 'Small frequent spends' : 'Gastos hormiga detectados'}
                  </p>
                  <p className="text-ink-soft dark:text-night-muted tabular-nums">
                    {report.insights.smallFrequent.count}{' '}
                    {isEn ? 'payments ≤ 15 totaling' : 'pagos ≤ 15 € que suman'}{' '}
                    <strong>{fmt(report.insights.smallFrequent.total)}</strong>.
                  </p>
                </div>
              </div>
            )}

            {report.insights.categorySpikes.map((sp) => (
              <div
                key={sp.category}
                className="rounded-2xl bg-rose-soft/60 dark:bg-rose/15 border border-rose/25 p-3 flex items-start gap-2.5 text-[12px]"
              >
                <AlertTriangle className="w-4 h-4 text-rose shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-ink dark:text-night-ink">
                    {EXPENSE_CATEGORY_META[sp.category].emoji} {t.expenseCategories[sp.category]} (+{sp.pct}%)
                  </p>
                  <p className="text-ink-soft dark:text-night-muted tabular-nums">
                    {isEn ? 'Up by' : 'Subió'} <strong>{fmt(sp.delta)}</strong>{' '}
                    {isEn ? 'vs previous equivalent period.' : 'frente al periodo anterior equivalente.'}
                  </p>
                </div>
              </div>
            ))}

            {report.insights.repeatedSubscriptions.length > 0 && (
              <div className="rounded-2xl bg-sky-soft/65 dark:bg-sky/15 border border-sky/25 p-3 flex items-start gap-2.5 text-[12px]">
                <Repeat className="w-4 h-4 text-sky shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-bold text-ink dark:text-night-ink">
                    {isEn ? 'Repeated charges / subscriptions' : 'Cargos repetitivos / suscripciones'}
                  </p>
                  <p className="text-ink-soft dark:text-night-muted truncate">
                    {report.insights.repeatedSubscriptions
                      .map((s) => `${s.name} (${s.count}× ${fmt(s.amount)})`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            )}

            {report.insights.personalAdvances.total > 0 && scope !== 'personal' && (
              <div className="rounded-2xl bg-sage-soft/65 dark:bg-sage/15 border border-sage/25 p-3 text-[12px]">
                <p className="font-bold text-ink dark:text-night-ink">
                  🏠 {isEn ? 'Personal advances for household' : 'Adelantos personales para la casa'}
                </p>
                <p className="text-ink-soft dark:text-night-muted tabular-nums">
                  {report.insights.personalAdvances.count}{' '}
                  {isEn ? 'expenses totaling' : 'gastos por'}{' '}
                  <strong>{fmt(report.insights.personalAdvances.total)}</strong>{' '}
                  {isEn ? 'paid outside the joint fund.' : 'pagados desde cuentas personales.'}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Desglose por subcategoría y Top 5 comercios */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <section className="rounded-[28px] nexo-glass-card border p-4 space-y-2.5">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
            📊 {isEn ? 'Where money goes' : '¿En qué se va el dinero?'}
          </h3>
          {report.bySubcategory.length === 0 ? (
            <p className="text-[12px] text-ink-soft">{isEn ? 'No data in this range.' : 'Sin gastos en este rango.'}</p>
          ) : (
            <div className="space-y-2">
              {report.bySubcategory.map((entry) => {
                const meta = SUBCATEGORY_META[entry.subcategory];
                return (
                  <div key={entry.subcategory} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-ink dark:text-night-ink">
                        {meta.emoji} {meta.label}
                      </span>
                      <span className="font-bold tabular-nums text-ink-soft dark:text-night-muted">
                        {fmt(entry.amount)} ({entry.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-cream-deep dark:bg-night-elevated overflow-hidden">
                      <div className="h-full rounded-full bg-terracotta" style={{ width: `${entry.pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-[28px] nexo-glass-card border p-4 space-y-2.5">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink flex items-center gap-1.5">
            <Store className="w-4 h-4 text-terracotta" />
            {isEn ? 'Top 5 merchants' : 'Top 5 comercios'}
          </h3>
          {report.topMerchants.length === 0 ? (
            <p className="text-[12px] text-ink-soft">{isEn ? 'No merchants yet.' : 'Sin comercios aún.'}</p>
          ) : (
            <div className="space-y-2">
              {report.topMerchants.map((m, idx) => (
                <div key={m.name} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="min-w-0 truncate font-semibold text-ink dark:text-night-ink">
                    <span className="text-ink-soft mr-1.5 tabular-nums">{idx + 1}.</span>
                    {m.name}
                    <span className="text-[10.5px] text-ink-soft ml-1.5">({m.count}×)</span>
                  </span>
                  <span className="font-extrabold tabular-nums text-ink dark:text-night-ink shrink-0">
                    {fmt(m.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Sobres mensuales + Costco (panel existente plegable) */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowEnvelopes((v) => !v)}
          className="text-[12px] font-bold text-ink-soft dark:text-night-muted hover:text-ink px-1"
        >
          {showEnvelopes
            ? isEn
              ? '▾ Hide monthly envelopes & Costco tracker'
              : '▾ Ocultar sobres mensuales y Costco'
            : isEn
            ? '▸ Show monthly envelopes & Costco tracker'
            : '▸ Ver sobres mensuales y Costco'}
        </button>
        {showEnvelopes && (
          <FinanceAnalyticsPanel selectedMonth={selectedMonth} fmt={fmt} scope={scope} />
        )}
      </div>
    </div>
  );
}
