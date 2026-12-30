import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ExpenseFundingSource, ExpenseScope, FinanceLoan, LoanType } from '../../types/nexo';
import { formatLocalISO } from '../../utils/dates';
import {
  calculateFrenchMonthlyPayment,
  calculateTheoreticalTae,
  compareDebtStrategies,
  computeLoanSummary,
  getVisibleLoans,
  LOAN_TYPE_META,
  LOAN_TYPE_ORDER,
  simulateExtraPayment,
} from '../../utils/loans';
import { Modal } from '../ui/Modal';

interface LoansPanelProps {
  fmt: (val: number) => string;
  defaultScope?: 'all' | 'personal' | 'household';
  lockScope?: 'personal' | 'household';
}

interface LoanFormState {
  name: string;
  lender: string;
  loanType: LoanType;
  scope: ExpenseScope;
  fundingSource: ExpenseFundingSource;
  initialAmount: string;
  remainingBalance: string;
  annualInterestRate: string;
  monthlyPayment: string;
  paymentDay: string;
  statementDay: string;
  creditLimit: string;
  startDate: string;
  totalInstallments: string;
  paidInstallments: string;
  note: string;
}

const DEFAULT_FORM = (scope: ExpenseScope): LoanFormState => ({
  name: '',
  lender: '',
  loanType: 'personal_loan',
  scope,
  fundingSource: scope === 'household' ? 'joint' : 'personal',
  initialAmount: '',
  remainingBalance: '',
  annualInterestRate: '',
  monthlyPayment: '',
  paymentDay: '1',
  statementDay: '25',
  creditLimit: '',
  startDate: formatLocalISO(new Date()),
  totalInstallments: '24',
  paidInstallments: '0',
  note: '',
});

function formatMonthYear(iso: string | null, locale: string): string {
  if (!iso) return '—';
  const [y, m] = iso.split('-').map(Number);
  if (!y || !m) return iso;
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-ES', {
      month: 'short',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
  } catch {
    return iso.slice(0, 7);
  }
}

function formatShortDue(iso: string, locale: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-ES', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(y, m - 1, d));
  } catch {
    return iso;
  }
}

function getDaysUntil(iso: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d).getTime();
  return Math.round((target - today) / 86_400_000);
}

function parsePositiveNum(raw: string): number {
  const cleaned = raw.replace(',', '.').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function LoansPanel({ fmt, defaultScope = 'all', lockScope }: LoansPanelProps) {
  const { locale, state, addLoan, updateLoan, deleteLoan, recordLoanPayment, pushToast } = useNexo();
  const isEn = locale === 'en';
  const discreet = Boolean(state.settings.finance.discreetMode);
  const money = (n: number) => (discreet ? '••••' : fmt(n));

  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | 'household'>(
    lockScope ?? defaultScope
  );
  const effectiveScope = lockScope ?? scopeFilter;

  const [showInactive, setShowInactive] = useState(false);
  const [extraMonthlyBudget, setExtraMonthlyBudget] = useState('50');

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LoanFormState>(() => DEFAULT_FORM(lockScope ?? 'personal'));

  // Simulator / Schedule modal state
  const [simLoanId, setSimLoanId] = useState<string | null>(null);
  const [simTab, setSimTab] = useState<'early' | 'schedule'>('early');
  const [lumpSum, setLumpSum] = useState('500');
  const [simMode, setSimMode] = useState<'reduce_term' | 'reduce_payment'>('reduce_term');
  const [simExtraMonthly, setSimExtraMonthly] = useState('0');
  const [showAllSchedule, setShowAllSchedule] = useState(false);

  const visibleLoans = useMemo(() => {
    const allowed = getVisibleLoans(state.loans, state.activeUserId);
    if (effectiveScope === 'all') return allowed;
    return allowed.filter((l) => l.scope === effectiveScope);
  }, [effectiveScope, state.activeUserId, state.loans]);

  const activeLoans = useMemo(
    () => visibleLoans.filter((l) => l.active && l.remainingBalance > 0.01),
    [visibleLoans]
  );

  const inactiveLoans = useMemo(
    () => visibleLoans.filter((l) => !l.active || l.remainingBalance <= 0.01),
    [visibleLoans]
  );

  const summaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLoanSummary>>();
    for (const loan of visibleLoans) {
      map.set(loan.id, computeLoanSummary(loan));
    }
    return map;
  }, [visibleLoans]);

  const kpis = useMemo(() => {
    let totalDebt = 0;
    let totalMonthly = 0;
    let totalInterest = 0;
    let latestPayoff: string | null = null;
    for (const loan of activeLoans) {
      const s = summaries.get(loan.id);
      totalDebt += loan.remainingBalance;
      totalMonthly += loan.monthlyPayment;
      if (s) {
        totalInterest += s.totalRemainingInterest;
        if (s.estimatedPayoffDate && (!latestPayoff || s.estimatedPayoffDate > latestPayoff)) {
          latestPayoff = s.estimatedPayoffDate;
        }
      }
    }
    return {
      totalDebt: Math.round(totalDebt * 100) / 100,
      totalMonthly: Math.round(totalMonthly * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      latestPayoff,
    };
  }, [activeLoans, summaries]);

  const strategyComparison = useMemo(() => {
    if (activeLoans.length < 2) return null;
    return compareDebtStrategies(activeLoans, parsePositiveNum(extraMonthlyBudget));
  }, [activeLoans, extraMonthlyBudget]);

  const simLoan = useMemo(
    () => (simLoanId ? visibleLoans.find((l) => l.id === simLoanId) ?? null : null),
    [simLoanId, visibleLoans]
  );

  const simSummary = useMemo(
    () => (simLoan ? summaries.get(simLoan.id) ?? computeLoanSummary(simLoan) : null),
    [simLoan, summaries]
  );

  const simResult = useMemo(() => {
    if (!simLoan) return null;
    return simulateExtraPayment(simLoan, {
      lumpSum: parsePositiveNum(lumpSum),
      mode: simMode,
      extraMonthly: parsePositiveNum(simExtraMonthly),
    });
  }, [lumpSum, simExtraMonthly, simLoan, simMode]);

  const openCreateModal = () => {
    const initialScope: ExpenseScope =
      lockScope ?? (effectiveScope === 'household' ? 'household' : 'personal');
    setEditingId(null);
    setForm(DEFAULT_FORM(initialScope));
    setFormOpen(true);
  };

  const openEditModal = (loan: FinanceLoan) => {
    setEditingId(loan.id);
    setForm({
      name: loan.name,
      lender: loan.lender ?? '',
      loanType: loan.loanType,
      scope: loan.scope,
      fundingSource: loan.fundingSource,
      initialAmount: String(loan.initialAmount),
      remainingBalance: String(loan.remainingBalance),
      annualInterestRate: String(loan.annualInterestRate),
      monthlyPayment: String(loan.monthlyPayment),
      paymentDay: String(loan.paymentDay),
      statementDay: loan.statementDay != null ? String(loan.statementDay) : '',
      creditLimit: loan.creditLimit != null ? String(loan.creditLimit) : '',
      startDate: loan.startDate,
      totalInstallments: loan.totalInstallments != null ? String(loan.totalInstallments) : '',
      paidInstallments: String(loan.paidInstallments),
      note: loan.note ?? '',
    });
    setFormOpen(true);
  };

  const handleCalculateFrench = () => {
    const principal = parsePositiveNum(form.remainingBalance) || parsePositiveNum(form.initialAmount);
    const tin = parsePositiveNum(form.annualInterestRate);
    const remainingMonths = Math.max(
      1,
      Math.round(parsePositiveNum(form.totalInstallments) || 24)
    );
    if (principal <= 0) {
      pushToast(
        isEn
          ? 'Enter remaining or initial amount first'
          : 'Introduce primero el saldo pendiente o importe inicial',
        { tone: 'neutral' }
      );
      return;
    }
    const payment = calculateFrenchMonthlyPayment(principal, tin, remainingMonths);
    setForm((prev) => ({ ...prev, monthlyPayment: String(payment) }));
    pushToast(
      isEn
        ? `French installment: ${fmt(payment)}/mo`
        : `Cuota Sistema Francés: ${fmt(payment)}/mes`,
      { emoji: '🧮', tone: 'success' }
    );
  };

  const handleSaveForm = () => {
    const name = form.name.trim();
    const initialAmount = parsePositiveNum(form.initialAmount) || parsePositiveNum(form.remainingBalance);
    const remainingBalance =
      form.remainingBalance.trim() !== ''
        ? Math.max(0, Number(form.remainingBalance.replace(',', '.')) || 0)
        : initialAmount;
    const annualInterestRate = Math.max(0, Number(form.annualInterestRate.replace(',', '.')) || 0);
    const monthlyPayment = parsePositiveNum(form.monthlyPayment);
    const paymentDay = Math.min(31, Math.max(1, Math.round(Number(form.paymentDay) || 1)));
    const totalInstallments =
      form.totalInstallments.trim() !== '' ? Math.max(1, Math.round(Number(form.totalInstallments) || 0)) : undefined;
    const paidInstallments = Math.max(0, Math.round(Number(form.paidInstallments) || 0));
    const statementDay =
      form.loanType === 'credit_card' && form.statementDay.trim() !== ''
        ? Math.min(31, Math.max(1, Math.round(Number(form.statementDay) || 1)))
        : undefined;
    const creditLimit =
      form.loanType === 'credit_card' && parsePositiveNum(form.creditLimit) > 0
        ? parsePositiveNum(form.creditLimit)
        : undefined;

    if (!name || initialAmount <= 0 || monthlyPayment <= 0) {
      pushToast(
        isEn
          ? 'Name, amount, and monthly payment are required'
          : 'Completa nombre, importe y cuota mensual',
        { tone: 'neutral' }
      );
      return;
    }

    const finalScope: ExpenseScope = lockScope ?? form.scope;
    const finalFunding: ExpenseFundingSource =
      finalScope === 'household' ? form.fundingSource : 'personal';
    const isPrivate = finalScope === 'personal';

    const payload: Omit<FinanceLoan, 'id' | 'createdAt'> = {
      name,
      lender: form.lender.trim() || undefined,
      loanType: form.loanType,
      scope: finalScope,
      isPrivate,
      ownerUserId: editingId
        ? visibleLoans.find((l) => l.id === editingId)?.ownerUserId ?? state.activeUserId
        : state.activeUserId,
      fundingSource: finalFunding,
      initialAmount,
      remainingBalance,
      annualInterestRate,
      monthlyPayment,
      paymentDay,
      statementDay,
      creditLimit,
      startDate: form.startDate || formatLocalISO(new Date()),
      totalInstallments,
      paidInstallments,
      lastPaidDate: editingId ? visibleLoans.find((l) => l.id === editingId)?.lastPaidDate : undefined,
      active: remainingBalance > 0.01,
      note: form.note.trim() || undefined,
    };

    if (editingId) {
      updateLoan(editingId, payload);
      pushToast(isEn ? 'Loan updated' : 'Préstamo actualizado', { emoji: '✅', tone: 'success' });
    } else {
      addLoan(payload);
    }
    setFormOpen(false);
  };

  const openSimulator = (loan: FinanceLoan) => {
    setSimLoanId(loan.id);
    setSimTab('early');
    setLumpSum(String(Math.min(500, Math.round(loan.remainingBalance / 4) || 500)));
    setSimExtraMonthly('0');
    setSimMode('reduce_term');
    setShowAllSchedule(false);
  };

  const scheduleRows = simSummary?.schedule ?? [];
  const displayedSchedule = showAllSchedule ? scheduleRows : scheduleRows.slice(0, 36);

  return (
    <div className="space-y-4">
      {/* KPI Header */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl nexo-glass-card p-3">
          <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? 'Active debt' : 'Saldo vivo'}
          </p>
          <p className="text-[18px] font-extrabold text-ink dark:text-night-ink mt-0.5 tabular-nums">
            {money(kpis.totalDebt)}
          </p>
        </div>
        <div className="rounded-2xl nexo-glass-card p-3">
          <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? 'Monthly payments' : 'Cuota mensual'}
          </p>
          <p className="text-[18px] font-extrabold text-terracotta dark:text-terracotta-light mt-0.5 tabular-nums">
            {money(kpis.totalMonthly)}
          </p>
        </div>
        <div className="rounded-2xl nexo-glass-card p-3">
          <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? 'Est. interest left' : 'Intereses est.'}
          </p>
          <p className="text-[18px] font-extrabold text-amber dark:text-amber-light mt-0.5 tabular-nums">
            {money(kpis.totalInterest)}
          </p>
        </div>
        <div className="rounded-2xl nexo-glass-card p-3">
          <p className="text-[11px] font-semibold text-ink-soft dark:text-night-muted">
            {isEn ? 'Debt-free date' : 'Libre de deudas'}
          </p>
          <p className="text-[15px] font-extrabold text-sage dark:text-sage-light mt-1">
            {discreet ? '••••' : formatMonthYear(kpis.latestPayoff, locale)}
          </p>
        </div>
      </div>

      {/* Filter pills + Add button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!lockScope ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all' as const, label: isEn ? 'All' : 'Todos' },
                { id: 'personal' as const, label: isEn ? '🔒 Personal' : '🔒 Personales' },
                { id: 'household' as const, label: isEn ? '🏠 Household' : '🏠 Hogar' },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScopeFilter(opt.id)}
                className={`h-8 px-3 rounded-full text-[11.5px] font-bold border nexo-tactile ${
                  scopeFilter === opt.id
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[12px] font-bold text-ink-soft dark:text-night-muted flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            {lockScope === 'personal'
              ? isEn
                ? 'Private loans & cards — only you see them'
                : 'Tus préstamos y tarjetas privados'
              : isEn
                ? 'Shared household loans'
                : 'Préstamos compartidos del hogar'}
          </p>
        )}

        <button
          id="loans-add-btn"
          type="button"
          onClick={openCreateModal}
          className="h-9 px-3.5 rounded-full bg-terracotta text-white text-[12px] font-bold flex items-center gap-1.5 shadow-sm nexo-tactile"
        >
          <Plus className="w-4 h-4" />
          <span>{isEn ? 'Add loan / card' : 'Añadir préstamo / tarjeta'}</span>
        </button>
      </div>

      {/* Empty state */}
      {visibleLoans.length === 0 && (
        <div className="rounded-3xl nexo-glass-card p-6 text-center space-y-2">
          <p className="text-[28px]">🏦</p>
          <p className="text-[14px] font-extrabold text-ink dark:text-night-ink">
            {isEn ? 'No loans or credit cards yet' : 'Sin préstamos ni tarjetas registradas'}
          </p>
          <p className="text-[12px] text-ink-soft dark:text-night-muted max-w-sm mx-auto leading-relaxed">
            {isEn
              ? 'Track balances, TIN/TAE, due dates, credit card utilization, early-payoff savings, and Avalanche vs. Snowball payoff plans.'
              : 'Controla saldo pendiente, TIN/TAE, fechas de pago, uso de tarjetas, alertas revolving y simula amortizaciones o planes Avalancha / Bola de nieve.'}
          </p>
        </div>
      )}

      {/* Active loans list */}
      <div className="space-y-3">
        {activeLoans.map((loan) => {
          const meta = LOAN_TYPE_META[loan.loanType];
          const s = summaries.get(loan.id) ?? computeLoanSummary(loan);
          const tae = calculateTheoreticalTae(loan.annualInterestRate);
          const daysToDue = getDaysUntil(s.nextDueDate);
          const utilColor =
            s.utilizationPct == null
              ? ''
              : s.utilizationPct < 30
                ? 'bg-sage'
                : s.utilizationPct <= 70
                  ? 'bg-amber'
                  : 'bg-rose-500';
          const utilTextColor =
            s.utilizationPct == null
              ? ''
              : s.utilizationPct < 30
                ? 'text-sage dark:text-sage-light'
                : s.utilizationPct <= 70
                  ? 'text-amber dark:text-amber-light'
                  : 'text-rose-600 dark:text-rose-400';

          return (
            <div
              key={loan.id}
              className="rounded-3xl nexo-glass-card p-4 space-y-3 border border-line/70 dark:border-night-line"
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-cream dark:bg-night-elevated text-ink-soft dark:text-night-muted border border-line/70 dark:border-night-line">
                      <span>{meta.emoji}</span>
                      <span>{meta.label[locale]}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                        loan.scope === 'personal'
                          ? 'bg-sky-soft dark:bg-sky/20 text-sky dark:text-sky-light'
                          : 'bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light'
                      }`}
                    >
                      {loan.scope === 'personal'
                        ? isEn
                          ? '🔒 Private'
                          : '🔒 Privado'
                        : isEn
                          ? '🏠 Household'
                          : '🏠 Hogar'}
                    </span>
                  </div>
                  <h4 className="text-[15px] font-extrabold text-ink dark:text-night-ink mt-1.5 truncate">
                    {loan.name}
                  </h4>
                  {loan.lender && (
                    <p className="text-[11.5px] text-ink-soft dark:text-night-muted truncate">
                      {loan.lender}
                      {loan.loanType === 'credit_card' && loan.statementDay
                        ? isEn
                          ? ` · Statement day ${loan.statementDay} · Due day ${loan.paymentDay}`
                          : ` · Cierre día ${loan.statementDay} · Pago día ${loan.paymentDay}`
                        : ''}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[16px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                    {money(loan.remainingBalance)}
                  </p>
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted tabular-nums">
                    {isEn ? 'of' : 'de'} {money(loan.initialAmount)}
                  </p>
                </div>
              </div>

              {/* Revolving trap alert */}
              {s.revolvingTrap && (
                <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300/80 dark:border-rose-700/60 px-3 py-2 flex items-start gap-2 text-rose-700 dark:text-rose-300 text-[11.5px] font-semibold leading-snug">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {isEn
                      ? 'Warning: Monthly payment is less than or equal to monthly interest — debt never shrinks (revolving trap).'
                      : '⚠️ Cuota inferior o igual a los intereses del mes: la deuda nunca baja (efecto revolving).'}
                  </span>
                </div>
              )}

              {/* Amortization progress bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-ink-soft dark:text-night-muted">
                  <span>
                    {isEn ? `${s.paidPct}% paid off` : `${s.paidPct}% amortizado`}
                  </span>
                  <span className="tabular-nums">
                    {s.monthsRemaining > 0
                      ? isEn
                        ? `${s.monthsRemaining} mo left · ${formatMonthYear(s.estimatedPayoffDate, locale)}`
                        : `${s.monthsRemaining} cuotas restantes · Fin ${formatMonthYear(s.estimatedPayoffDate, locale)}`
                      : isEn
                        ? 'Check payment'
                        : 'Revisar cuota'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cream-deep/80 dark:bg-night-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, s.paidPct))}%` }}
                  />
                </div>
              </div>

              {/* Credit card utilization bar */}
              {loan.loanType === 'credit_card' && s.utilizationPct != null && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-ink-soft dark:text-night-muted">
                      {isEn ? 'Credit utilization' : 'Uso del límite de crédito'}
                    </span>
                    <span className={`tabular-nums font-bold ${utilTextColor}`}>
                      {s.utilizationPct.toFixed(0)}% · {money(loan.creditLimit ?? 0)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream-deep/80 dark:bg-night-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${utilColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, s.utilizationPct))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Metrics grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px]">
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated/70 px-2.5 py-2">
                  <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                    {isEn ? 'Monthly payment' : 'Cuota mensual'}
                  </p>
                  <p className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                    {money(loan.monthlyPayment)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated/70 px-2.5 py-2">
                  <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                    TIN / TAE {isEn ? 'est.' : 'teór.'}
                  </p>
                  <p className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                    {loan.annualInterestRate.toFixed(2)}% / {tae.toFixed(2)}%
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated/70 px-2.5 py-2">
                  <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted flex items-center gap-1">
                    <CalendarClock className="w-3 h-3" />
                    {isEn ? 'Next due' : 'Próximo cobro'}
                  </p>
                  <p className="font-extrabold text-ink dark:text-night-ink">
                    {formatShortDue(s.nextDueDate, locale)}{' '}
                    <span className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                      ({daysToDue === 0 ? (isEn ? 'today' : 'hoy') : `${daysToDue}d`})
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated/70 px-2.5 py-2">
                  <p className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                    {isEn ? 'Next split' : 'Próxima cuota'}
                  </p>
                  <p className="font-extrabold text-ink dark:text-night-ink tabular-nums text-[10.5px]">
                    {money(s.nextMonthPrincipal)} cap · {money(s.nextMonthInterest)} int
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => recordLoanPayment(loan.id)}
                    className="h-8 px-3 rounded-full bg-sage text-white text-[11.5px] font-bold flex items-center gap-1 nexo-tactile"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Log payment' : 'Registrar cuota'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSimulator(loan)}
                    className="h-8 px-3 rounded-full nexo-glass-chip text-ink dark:text-night-ink text-[11.5px] font-bold flex items-center gap-1 nexo-tactile"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Simulate / Table' : 'Simular / Cuadro'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(loan)}
                    aria-label={isEn ? 'Edit loan' : 'Editar préstamo'}
                    className="h-8 w-8 rounded-full nexo-glass-chip flex items-center justify-center text-ink-soft hover:text-ink dark:text-night-muted dark:hover:text-night-ink nexo-tactile"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLoan(loan.id)}
                    aria-label={isEn ? 'Delete loan' : 'Eliminar préstamo'}
                    className="h-8 w-8 rounded-full nexo-glass-chip flex items-center justify-center text-ink-soft hover:text-rose-600 dark:text-night-muted dark:hover:text-rose-400 nexo-tactile"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Avalanche vs Snowball Planner */}
      {strategyComparison && (
        <div className="rounded-3xl nexo-glass-card p-4 space-y-3 border border-sage/30 dark:border-sage/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[14px] font-extrabold text-ink dark:text-night-ink flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-sage" />
                {isEn ? 'Avalanche vs. Snowball planner' : 'Planificador Avalancha vs. Bola de nieve'}
              </h4>
              <p className="text-[11px] text-ink-soft dark:text-night-muted">
                {isEn
                  ? 'Rolls freed-up payments into the next debt automatically.'
                  : 'Redirige automáticamente cada cuota saldada hacia la siguiente deuda.'}
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink dark:text-night-ink">
              <span>{isEn ? '+Extra/mo' : '+€ extra/mes'}</span>
              <input
                type="number"
                min="0"
                step="10"
                value={extraMonthlyBudget}
                onChange={(e) => setExtraMonthlyBudget(e.target.value)}
                className="w-20 h-8 px-2.5 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-right font-extrabold tabular-nums text-[12px]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                {
                  key: 'avalanche' as const,
                  title: isEn ? '🏔️ Avalanche (Highest TIN)' : '🏔️ Avalancha (Mayor TIN)',
                  subtitle: isEn
                    ? 'Saves the most in interest'
                    : 'Ahorra el máximo en intereses',
                  data: strategyComparison.avalanche,
                  accent: 'border-sage/50 bg-sage-soft/45 dark:bg-sage/10',
                },
                {
                  key: 'snowball' as const,
                  title: isEn ? '❄️ Snowball (Lowest balance)' : '❄️ Bola de nieve (Menor saldo)',
                  subtitle: isEn
                    ? 'Quickest psychological win'
                    : 'Cierra deudas antes para ganar impulso',
                  data: strategyComparison.snowball,
                  accent: 'border-sky/40 bg-sky-soft/45 dark:bg-sky/10',
                },
              ]
            ).map((card) => (
              <div key={card.key} className={`rounded-2xl border p-3 space-y-2 ${card.accent}`}>
                <div>
                  <p className="text-[12.5px] font-extrabold text-ink dark:text-night-ink">
                    {card.title}
                  </p>
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted">{card.subtitle}</p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <div>
                    <p className="text-[10px] text-ink-soft dark:text-night-muted">
                      {isEn ? 'Free by' : 'Fin est.'}
                    </p>
                    <p className="font-extrabold text-ink dark:text-night-ink">
                      {discreet ? '••••' : formatMonthYear(card.data.debtFreeDate, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-soft dark:text-night-muted">
                      {isEn ? 'Saved' : 'Meses menos'}
                    </p>
                    <p className="font-extrabold text-sage dark:text-sage-light tabular-nums">
                      -{card.data.monthsSaved} m
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-soft dark:text-night-muted">
                      {isEn ? 'Interest saved' : 'Ahorro int.'}
                    </p>
                    <p className="font-extrabold text-sage dark:text-sage-light tabular-nums">
                      {money(card.data.interestSaved)}
                    </p>
                  </div>
                </div>
                {card.data.order.length > 0 && (
                  <ol className="text-[10.5px] text-ink-soft dark:text-night-muted space-y-0.5 pt-1 border-t border-line/40 dark:border-night-line/60">
                    {card.data.order.map((step, idx) => (
                      <li key={step.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          <strong className="text-ink dark:text-night-ink">{idx + 1}.</strong>{' '}
                          {step.name}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatMonthYear(step.payoffDate, locale)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Paid-off / Inactive loans */}
      {inactiveLoans.length > 0 && (
        <div className="rounded-2xl nexo-glass-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowInactive((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-[12px] font-bold text-ink-soft dark:text-night-muted"
          >
            <span>
              🎉{' '}
              {isEn
                ? `Paid off / archived (${inactiveLoans.length})`
                : `Saldados / archivados (${inactiveLoans.length})`}
            </span>
            {showInactive ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showInactive && (
            <div className="px-4 pb-3 space-y-2 border-t border-line/50 dark:border-night-line/70 pt-2">
              {inactiveLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="flex items-center justify-between gap-2 text-[12px] py-1"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-ink dark:text-night-ink truncate">
                      {LOAN_TYPE_META[loan.loanType].emoji} {loan.name}
                    </p>
                    <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                      {isEn ? 'Initial' : 'Inicial'}: {money(loan.initialAmount)} ·{' '}
                      {loan.paidInstallments} {isEn ? 'payments' : 'cuotas'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(loan)}
                      className="h-7 w-7 rounded-full nexo-glass-chip flex items-center justify-center text-ink-soft"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLoan(loan.id)}
                      className="h-7 w-7 rounded-full nexo-glass-chip flex items-center justify-center text-ink-soft hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Loan Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingId
            ? isEn
              ? 'Edit loan or credit card'
              : 'Editar préstamo o tarjeta'
            : isEn
              ? 'New loan or credit card'
              : 'Nuevo préstamo o tarjeta'
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Name *' : 'Nombre *'}
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={isEn ? 'e.g. Car loan, Visa Oro' : 'ej. Préstamo coche, Visa Oro'}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Lender / Bank' : 'Entidad / Banco'}
              </span>
              <input
                type="text"
                value={form.lender}
                onChange={(e) => setForm((p) => ({ ...p, lender: e.target.value }))}
                placeholder="BBVA, Cetelem, WiZink..."
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Type' : 'Tipo'}
              </span>
              <select
                value={form.loanType}
                onChange={(e) => setForm((p) => ({ ...p, loanType: e.target.value as LoanType }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              >
                {LOAN_TYPE_ORDER.map((lt) => (
                  <option key={lt} value={lt}>
                    {LOAN_TYPE_META[lt].emoji} {LOAN_TYPE_META[lt].label[locale]}
                  </option>
                ))}
              </select>
            </label>

            {!lockScope && (
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Privacy / Scope' : 'Ámbito / Privacidad'}
                </span>
                <select
                  value={form.scope}
                  onChange={(e) => {
                    const nextScope = e.target.value as ExpenseScope;
                    setForm((p) => ({
                      ...p,
                      scope: nextScope,
                      fundingSource: nextScope === 'household' ? 'joint' : 'personal',
                    }));
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
                >
                  <option value="personal">
                    {isEn ? '🔒 Personal (private)' : '🔒 Personal (privado)'}
                  </option>
                  <option value="household">
                    {isEn ? '🏠 Household (shared)' : '🏠 Hogar (compartido)'}
                  </option>
                </select>
              </label>
            )}
          </div>

          {(lockScope ?? form.scope) === 'household' && (
            <label className="space-y-1 block">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Paid from' : 'Se paga desde'}
              </span>
              <select
                value={form.fundingSource}
                onChange={(e) =>
                  setForm((p) => ({ ...p, fundingSource: e.target.value as ExpenseFundingSource }))
                }
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              >
                <option value="joint">
                  {isEn ? '💳 Joint account (Revolut)' : '💳 Cuenta conjunta (Revolut)'}
                </option>
                <option value="personal">
                  {isEn ? '👤 Personal account' : '👤 Cuenta personal'}
                </option>
              </select>
            </label>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Initial amount *' : 'Importe inicial *'}
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.initialAmount}
                onChange={(e) => setForm((p) => ({ ...p, initialAmount: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Remaining balance' : 'Saldo pendiente'}
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.remainingBalance}
                onChange={(e) => setForm((p) => ({ ...p, remainingBalance: e.target.value }))}
                placeholder={form.initialAmount || '0'}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
            <label className="space-y-1 col-span-2 sm:col-span-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Annual TIN (%)' : 'TIN anual (%)'}
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.annualInterestRate}
                onChange={(e) => setForm((p) => ({ ...p, annualInterestRate: e.target.value }))}
                placeholder="7.5"
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-cream/70 dark:bg-night-elevated/70 p-2.5 space-y-2 border border-line/60 dark:border-night-line">
            <div className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 flex-1 min-w-[130px]">
                <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Monthly payment *' : 'Cuota mensual *'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.monthlyPayment}
                  onChange={(e) => setForm((p) => ({ ...p, monthlyPayment: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13px] font-bold tabular-nums"
                />
              </label>
              <button
                type="button"
                onClick={handleCalculateFrench}
                className="h-10 px-3 rounded-xl bg-sage-soft dark:bg-sage/20 border border-sage/35 text-sage dark:text-sage-light text-[11.5px] font-bold flex items-center gap-1.5 nexo-tactile"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>{isEn ? 'French formula' : 'Calcular cuota (Sistema Francés)'}</span>
              </button>
            </div>
            {parsePositiveNum(form.annualInterestRate) > 0 && (
              <p className="text-[10.5px] text-ink-soft dark:text-night-muted">
                {isEn ? 'Theoretical TAE (no fees):' : 'TAE teórica equivalente (sin comisiones):'}{' '}
                <strong className="text-ink dark:text-night-ink">
                  {calculateTheoreticalTae(parsePositiveNum(form.annualInterestRate)).toFixed(2)}%
                </strong>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Payment day (1-31)' : 'Día de cobro (1-31)'}
              </span>
              <input
                type="number"
                min="1"
                max="31"
                value={form.paymentDay}
                onChange={(e) => setForm((p) => ({ ...p, paymentDay: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Total months' : 'Plazo (cuotas)'}
              </span>
              <input
                type="number"
                min="1"
                value={form.totalInstallments}
                onChange={(e) => setForm((p) => ({ ...p, totalInstallments: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
            <label className="space-y-1 col-span-2 sm:col-span-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Paid count' : 'Cuotas pagadas'}
              </span>
              <input
                type="number"
                min="0"
                value={form.paidInstallments}
                onChange={(e) => setForm((p) => ({ ...p, paidInstallments: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
              />
            </label>
          </div>

          {form.loanType === 'credit_card' && (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Statement day (1-31)' : 'Día cierre extracto'}
                </span>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.statementDay}
                  onChange={(e) => setForm((p) => ({ ...p, statementDay: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                  {isEn ? 'Credit limit (€)' : 'Límite de crédito'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={form.creditLimit}
                  onChange={(e) => setForm((p) => ({ ...p, creditLimit: e.target.value }))}
                  placeholder="3000"
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] tabular-nums"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Start date' : 'Fecha de inicio'}
              </span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                {isEn ? 'Note' : 'Nota opcional'}
              </span>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                placeholder={isEn ? 'e.g. Zero early payoff fee' : 'ej. Sin comisión por amortizar'}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-10 px-4 rounded-full nexo-glass-chip text-[12.5px] font-bold"
            >
              {isEn ? 'Cancel' : 'Cancelar'}
            </button>
            <button
              type="button"
              onClick={handleSaveForm}
              className="h-10 px-5 rounded-full bg-terracotta text-white text-[12.5px] font-bold nexo-tactile"
            >
              {editingId ? (isEn ? 'Save changes' : 'Guardar cambios') : isEn ? 'Add loan' : 'Guardar préstamo'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Simulator & Amortization Table Modal */}
      <Modal
        open={Boolean(simLoan)}
        onClose={() => setSimLoanId(null)}
        title={
          simLoan
            ? `${LOAN_TYPE_META[simLoan.loanType].emoji} ${simLoan.name}`
            : ''
        }
      >
        {simLoan && simSummary && (
          <div className="space-y-3">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSimTab('early')}
                className={`flex-1 h-9 rounded-full text-[12px] font-bold border nexo-tactile ${
                  simTab === 'early'
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                }`}
              >
                {isEn ? 'Early payoff' : 'Amortización anticipada'}
              </button>
              <button
                type="button"
                onClick={() => setSimTab('schedule')}
                className={`flex-1 h-9 rounded-full text-[12px] font-bold border nexo-tactile ${
                  simTab === 'schedule'
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                }`}
              >
                {isEn ? 'Amortization table' : 'Cuadro de amortización'}
              </button>
            </div>

            {simTab === 'early' && simResult && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                      {isEn ? 'One-time extra (€)' : 'Aporte puntual (€)'}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      value={lumpSum}
                      onChange={(e) => setLumpSum(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] font-bold tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-ink-soft dark:text-night-muted">
                      {isEn ? 'Extra monthly (€)' : 'Extra mensual (€)'}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={simExtraMonthly}
                      onChange={(e) => setSimExtraMonthly(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] font-bold tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimMode('reduce_term')}
                    className={`h-9 rounded-2xl text-[12px] font-bold border nexo-tactile ${
                      simMode === 'reduce_term'
                        ? 'bg-sage text-white border-sage'
                        : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {isEn ? 'Reduce term' : 'Reducir plazo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimMode('reduce_payment')}
                    className={`h-9 rounded-2xl text-[12px] font-bold border nexo-tactile ${
                      simMode === 'reduce_payment'
                        ? 'bg-sage text-white border-sage'
                        : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {isEn ? 'Reduce payment' : 'Reducir cuota'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-sage-soft/60 dark:bg-sage/15 border border-sage/30 p-3">
                    <p className="text-[10.5px] font-semibold text-sage dark:text-sage-light">
                      {isEn ? 'Interest saved' : 'Intereses ahorrados'}
                    </p>
                    <p className="text-[18px] font-extrabold text-sage dark:text-sage-light tabular-nums">
                      {money(simResult.interestSaved)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated border border-line/70 dark:border-night-line p-3">
                    <p className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                      {isEn ? 'Months saved' : 'Meses ahorrados'}
                    </p>
                    <p className="text-[18px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                      {simResult.monthsSaved} m
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated border border-line/70 dark:border-night-line p-3">
                    <p className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                      {isEn ? 'New monthly payment' : 'Nueva cuota mensual'}
                    </p>
                    <p className="text-[15px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                      {money(simResult.newMonthlyPayment)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated border border-line/70 dark:border-night-line p-3">
                    <p className="text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                      {isEn ? 'New payoff date' : 'Nueva fecha de fin'}
                    </p>
                    <p className="text-[15px] font-extrabold text-ink dark:text-night-ink">
                      {discreet ? '••••' : formatMonthYear(simResult.newPayoffDate, locale)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {simTab === 'schedule' && (
              <div className="space-y-2">
                {scheduleRows.length === 0 ? (
                  <p className="text-[12px] text-ink-soft dark:text-night-muted text-center py-6">
                    {isEn
                      ? 'Adjust payment above monthly interest to generate the schedule.'
                      : 'Sube la cuota por encima de los intereses mensuales para generar el cuadro.'}
                  </p>
                ) : (
                  <>
                    <div className="max-h-72 overflow-auto rounded-2xl border border-line/70 dark:border-night-line">
                      <table className="w-full text-[11px] tabular-nums">
                        <thead className="sticky top-0 bg-cream dark:bg-night-elevated text-ink-soft dark:text-night-muted">
                          <tr>
                            <th className="py-2 px-2 text-left">#</th>
                            <th className="py-2 px-2 text-left">{isEn ? 'Date' : 'Fecha'}</th>
                            <th className="py-2 px-2 text-right">{isEn ? 'Pay' : 'Cuota'}</th>
                            <th className="py-2 px-2 text-right">{isEn ? 'Int.' : 'Int.'}</th>
                            <th className="py-2 px-2 text-right">{isEn ? 'Prin.' : 'Cap.'}</th>
                            <th className="py-2 px-2 text-right">{isEn ? 'Left' : 'Pend.'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {displayedSchedule.map((row) => (
                            <tr
                              key={row.monthIndex}
                              className="border-t border-line/40 dark:border-night-line/50"
                            >
                              <td className="py-1.5 px-2 text-ink-soft">{row.monthIndex}</td>
                              <td className="py-1.5 px-2">{formatShortDue(row.date, locale)}</td>
                              <td className="py-1.5 px-2 text-right font-semibold">
                                {money(row.payment)}
                              </td>
                              <td className="py-1.5 px-2 text-right text-amber dark:text-amber-light">
                                {money(row.interest)}
                              </td>
                              <td className="py-1.5 px-2 text-right text-sage dark:text-sage-light">
                                {money(row.principal)}
                              </td>
                              <td className="py-1.5 px-2 text-right font-bold">
                                {money(row.endingBalance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {scheduleRows.length > 36 && !showAllSchedule && (
                      <button
                        type="button"
                        onClick={() => setShowAllSchedule(true)}
                        className="w-full h-9 rounded-full nexo-glass-chip text-[11.5px] font-bold text-ink dark:text-night-ink"
                      >
                        {isEn
                          ? `Show all ${scheduleRows.length} payments`
                          : `Mostrar las ${scheduleRows.length} cuotas`}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
