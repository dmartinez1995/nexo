import type { FinanceLoan, LoanType, Locale, UserId } from '../types/nexo';
import { formatLocalISO } from './dates';

export interface LoanTypeMeta {
  id: LoanType;
  emoji: string;
  label: Record<Locale, string>;
}

export const LOAN_TYPE_META: Record<LoanType, LoanTypeMeta> = {
  personal_loan: {
    id: 'personal_loan',
    emoji: '🏦',
    label: { 'es-VE': 'Préstamo personal', 'es-ES': 'Préstamo personal', en: 'Personal loan' },
  },
  credit_card: {
    id: 'credit_card',
    emoji: '💳',
    label: { 'es-VE': 'Tarjeta de crédito', 'es-ES': 'Tarjeta de crédito', en: 'Credit card' },
  },
  auto_loan: {
    id: 'auto_loan',
    emoji: '🚗',
    label: { 'es-VE': 'Financiación coche', 'es-ES': 'Financiación coche', en: 'Auto loan' },
  },
  mortgage: {
    id: 'mortgage',
    emoji: '🏠',
    label: { 'es-VE': 'Hipoteca', 'es-ES': 'Hipoteca', en: 'Mortgage' },
  },
  installment: {
    id: 'installment',
    emoji: '🛍️',
    label: { 'es-VE': 'Compra financiada', 'es-ES': 'Compra financiada', en: 'BNPL / Installment' },
  },
  family_loan: {
    id: 'family_loan',
    emoji: '🤝',
    label: { 'es-VE': 'Préstamo familiar', 'es-ES': 'Préstamo familiar', en: 'Family loan' },
  },
};

export const LOAN_TYPE_ORDER: LoanType[] = [
  'personal_loan',
  'credit_card',
  'installment',
  'auto_loan',
  'mortgage',
  'family_loan',
];

const MAX_SCHEDULE_MONTHS = 480;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clampDayInMonth(year: number, monthIndex: number, day: number): Date {
  const maxDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(Math.max(1, Math.round(day)), maxDay));
}

export function getVisibleLoans(loans: FinanceLoan[], activeUserId: UserId): FinanceLoan[] {
  return loans.filter((loan) => !loan.isPrivate || loan.ownerUserId === activeUserId);
}

/**
 * Cuota mensual constante según el sistema de amortización francés (estándar en España).
 */
export function calculateFrenchMonthlyPayment(
  principal: number,
  annualTinPct: number,
  months: number
): number {
  const P = Math.max(0, principal);
  const n = Math.max(1, Math.round(months));
  if (P <= 0) return 0;
  const r = Math.max(0, annualTinPct) / 1200;
  if (r === 0) return round2(P / n);
  const factor = Math.pow(1 + r, n);
  return round2((P * (r * factor)) / (factor - 1));
}

/**
 * TAE teórica equivalente sin comisiones a partir del TIN anual capitalizable mensualmente.
 */
export function calculateTheoreticalTae(annualTinPct: number): number {
  const tin = Math.max(0, annualTinPct);
  if (tin === 0) return 0;
  return round2((Math.pow(1 + tin / 1200, 12) - 1) * 100);
}

/**
 * Próxima fecha de pago YYYY-MM-DD según día del mes (ajustando a fin de mes en feb/meses de 30d).
 */
export function getNextPaymentDateISO(
  paymentDay: number,
  reference: Date = new Date()
): string {
  const today = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const thisMonth = clampDayInMonth(today.getFullYear(), today.getMonth(), paymentDay);
  if (thisMonth >= today) return formatLocalISO(thisMonth);
  const nextMonth = clampDayInMonth(today.getFullYear(), today.getMonth() + 1, paymentDay);
  return formatLocalISO(nextMonth);
}

export interface AmortizationRow {
  monthIndex: number;
  date: string;
  payment: number;
  interest: number;
  principal: number;
  endingBalance: number;
}

export interface LoanSummary {
  monthsRemaining: number;
  estimatedPayoffDate: string | null;
  totalRemainingInterest: number;
  totalRemainingCost: number;
  nextMonthInterest: number;
  nextMonthPrincipal: number;
  nextDueDate: string;
  paidPct: number;
  utilizationPct: number | null;
  revolvingTrap: boolean;
  schedule: AmortizationRow[];
}

function buildSchedule(
  startingBalance: number,
  annualTinPct: number,
  monthlyPayment: number,
  paymentDay: number,
  extraMonthly = 0,
  reference: Date = new Date()
): { schedule: AmortizationRow[]; totalInterestCents: number; totalPaidCents: number; revolvingTrap: boolean } {
  let balanceCents = Math.max(0, Math.round(startingBalance * 100));
  const monthlyRate = Math.max(0, annualTinPct) / 1200;
  const basePayCents = Math.max(0, Math.round(monthlyPayment * 100));
  const extraCents = Math.max(0, Math.round(extraMonthly * 100));
  const effectivePayCents = basePayCents + extraCents;

  if (balanceCents === 0 || effectivePayCents === 0) {
    return { schedule: [], totalInterestCents: 0, totalPaidCents: 0, revolvingTrap: false };
  }

  const firstInterestCents = Math.round(balanceCents * monthlyRate);
  if (monthlyRate > 0 && effectivePayCents <= firstInterestCents) {
    return { schedule: [], totalInterestCents: 0, totalPaidCents: 0, revolvingTrap: true };
  }

  const firstDue = getNextPaymentDateISO(paymentDay, reference);
  const [fy, fm] = firstDue.split('-').map(Number);

  const schedule: AmortizationRow[] = [];
  let totalInterestCents = 0;
  let totalPaidCents = 0;

  for (let i = 0; i < MAX_SCHEDULE_MONTHS && balanceCents > 0; i++) {
    const interestCents = Math.round(balanceCents * monthlyRate);
    let principalCents = effectivePayCents - interestCents;
    let paymentCents = effectivePayCents;
    if (principalCents >= balanceCents) {
      principalCents = balanceCents;
      paymentCents = principalCents + interestCents;
    }
    balanceCents -= principalCents;
    totalInterestCents += interestCents;
    totalPaidCents += paymentCents;

    const dt = clampDayInMonth(fy, fm - 1 + i, paymentDay);
    schedule.push({
      monthIndex: i + 1,
      date: formatLocalISO(dt),
      payment: paymentCents / 100,
      interest: interestCents / 100,
      principal: principalCents / 100,
      endingBalance: balanceCents / 100,
    });
  }

  return { schedule, totalInterestCents, totalPaidCents, revolvingTrap: false };
}

export function computeLoanSummary(
  loan: FinanceLoan,
  reference: Date = new Date()
): LoanSummary {
  const balance = Math.max(0, loan.remainingBalance);
  const monthlyRate = Math.max(0, loan.annualInterestRate) / 1200;
  const nextMonthInterestCents = Math.round(Math.round(balance * 100) * monthlyRate);
  const nextMonthInterest = nextMonthInterestCents / 100;
  const nextMonthPrincipal = Math.max(
    0,
    Math.min(balance, round2(loan.monthlyPayment - nextMonthInterest))
  );
  const nextDueDate = getNextPaymentDateISO(loan.paymentDay, reference);

  const built = buildSchedule(
    balance,
    loan.annualInterestRate,
    loan.monthlyPayment,
    loan.paymentDay,
    0,
    reference
  );

  const paidPct =
    loan.initialAmount > 0
      ? Math.max(0, Math.min(100, Math.round(((loan.initialAmount - balance) / loan.initialAmount) * 100)))
      : balance <= 0
      ? 100
      : 0;

  const utilizationPct =
    loan.creditLimit && loan.creditLimit > 0
      ? Math.round((balance / loan.creditLimit) * 100)
      : null;

  return {
    monthsRemaining: built.revolvingTrap ? 0 : built.schedule.length,
    estimatedPayoffDate:
      built.schedule.length > 0 ? built.schedule[built.schedule.length - 1].date : null,
    totalRemainingInterest: built.totalInterestCents / 100,
    totalRemainingCost: built.totalPaidCents / 100,
    nextMonthInterest,
    nextMonthPrincipal,
    nextDueDate,
    paidPct,
    utilizationPct,
    revolvingTrap: built.revolvingTrap,
    schedule: built.schedule,
  };
}

export interface ExtraPaymentSimulation {
  baselineMonths: number;
  baselineInterest: number;
  newMonths: number;
  newInterest: number;
  newMonthlyPayment: number;
  monthsSaved: number;
  interestSaved: number;
  newPayoffDate: string | null;
}

/**
 * Simula una amortización anticipada puntual (reducir plazo o cuota) y/o un aporte extra mensual.
 */
export function simulateExtraPayment(
  loan: FinanceLoan,
  params: {
    lumpSum?: number;
    mode?: 'reduce_term' | 'reduce_payment';
    extraMonthly?: number;
  },
  reference: Date = new Date()
): ExtraPaymentSimulation {
  const base = buildSchedule(
    loan.remainingBalance,
    loan.annualInterestRate,
    loan.monthlyPayment,
    loan.paymentDay,
    0,
    reference
  );
  const lump = Math.max(0, Math.min(loan.remainingBalance, params.lumpSum ?? 0));
  const newBalance = Math.max(0, round2(loan.remainingBalance - lump));
  const extraMonthly = Math.max(0, params.extraMonthly ?? 0);
  const mode = params.mode ?? 'reduce_term';

  let nextMonthlyPayment = loan.monthlyPayment;
  if (mode === 'reduce_payment' && base.schedule.length > 0 && newBalance > 0) {
    nextMonthlyPayment = calculateFrenchMonthlyPayment(
      newBalance,
      loan.annualInterestRate,
      base.schedule.length
    );
  }

  const next = buildSchedule(
    newBalance,
    loan.annualInterestRate,
    nextMonthlyPayment,
    loan.paymentDay,
    extraMonthly,
    reference
  );

  const baselineInterest = base.totalInterestCents / 100;
  const newInterest = next.totalInterestCents / 100;

  return {
    baselineMonths: base.schedule.length,
    baselineInterest,
    newMonths: next.schedule.length,
    newInterest,
    newMonthlyPayment: round2(nextMonthlyPayment + extraMonthly),
    monthsSaved: Math.max(0, base.schedule.length - next.schedule.length),
    interestSaved: Math.max(0, round2(baselineInterest - newInterest)),
    newPayoffDate: next.schedule.length > 0 ? next.schedule[next.schedule.length - 1].date : null,
  };
}

export interface StrategyPlanResult {
  totalMonths: number;
  debtFreeDate: string | null;
  totalInterest: number;
  interestSaved: number;
  monthsSaved: number;
  order: { id: string; name: string; payoffMonth: number; payoffDate: string }[];
}

function runPayoffStrategy(
  loans: FinanceLoan[],
  strategy: 'baseline' | 'avalanche' | 'snowball',
  extraMonthlyBudget: number,
  reference: Date
): Omit<StrategyPlanResult, 'interestSaved' | 'monthsSaved'> {
  const active = loans.filter((l) => l.active && l.remainingBalance > 0.01 && l.monthlyPayment > 0);
  if (active.length === 0) {
    return { totalMonths: 0, debtFreeDate: null, totalInterest: 0, order: [] };
  }

  const items = active.map((l) => ({
    id: l.id,
    name: l.name,
    rate: Math.max(0, l.annualInterestRate) / 1200,
    tin: Math.max(0, l.annualInterestRate),
    minCents: Math.max(0, Math.round(l.monthlyPayment * 100)),
    balCents: Math.max(0, Math.round(l.remainingBalance * 100)),
    paidOffMonth: 0,
  }));

  const extraPoolCents = strategy === 'baseline' ? 0 : Math.max(0, Math.round(extraMonthlyBudget * 100));
  const totalMonthlyBudgetCents = items.reduce((s, it) => s + it.minCents, 0) + extraPoolCents;

  let totalInterestCents = 0;
  let month = 0;
  const order: { id: string; name: string; payoffMonth: number; payoffDate: string }[] = [];

  const getDateForMonth = (m: number) =>
    formatLocalISO(new Date(reference.getFullYear(), reference.getMonth() + m, 1));

  while (month < MAX_SCHEDULE_MONTHS && items.some((it) => it.balCents > 0)) {
    month++;
    let remainingBudget = strategy === 'baseline' ? 0 : totalMonthlyBudgetCents;

    // 1. Intereses del mes + cuota mínima
    for (const it of items) {
      if (it.balCents <= 0) continue;
      const interestCents = Math.round(it.balCents * it.rate);
      totalInterestCents += interestCents;
      it.balCents += interestCents;

      const minPay = Math.min(it.balCents, it.minCents);
      it.balCents -= minPay;
      if (strategy !== 'baseline') remainingBudget -= minPay;

      if (it.balCents <= 0 && it.paidOffMonth === 0) {
        it.balCents = 0;
        it.paidOffMonth = month;
        order.push({
          id: it.id,
          name: it.name,
          payoffMonth: month,
          payoffDate: getDateForMonth(month),
        });
      }
    }

    // 2. Rollover de cuotas liberadas + extra mensual (avalanche / snowball)
    if (strategy !== 'baseline' && remainingBudget > 0) {
      const sortedTargets = items
        .filter((it) => it.balCents > 0)
        .sort((a, b) =>
          strategy === 'avalanche' ? b.tin - a.tin || a.balCents - b.balCents : a.balCents - b.balCents || b.tin - a.tin
        );

      for (const target of sortedTargets) {
        if (remainingBudget <= 0) break;
        const pay = Math.min(target.balCents, remainingBudget);
        target.balCents -= pay;
        remainingBudget -= pay;
        if (target.balCents <= 0 && target.paidOffMonth === 0) {
          target.balCents = 0;
          target.paidOffMonth = month;
          order.push({
            id: target.id,
            name: target.name,
            payoffMonth: month,
            payoffDate: getDateForMonth(month),
          });
        }
      }
    }
  }

  return {
    totalMonths: month,
    debtFreeDate: month > 0 ? getDateForMonth(month) : null,
    totalInterest: totalInterestCents / 100,
    order,
  };
}

/**
 * Compara estrategia base (solo cuotas mínimas) vs Avalancha (mayor TIN) vs Bola de nieve (menor saldo).
 */
export function compareDebtStrategies(
  loans: FinanceLoan[],
  extraMonthlyBudget: number,
  reference: Date = new Date()
): {
  baseline: StrategyPlanResult;
  avalanche: StrategyPlanResult;
  snowball: StrategyPlanResult;
} {
  const base = runPayoffStrategy(loans, 'baseline', 0, reference);
  const aval = runPayoffStrategy(loans, 'avalanche', extraMonthlyBudget, reference);
  const snow = runPayoffStrategy(loans, 'snowball', extraMonthlyBudget, reference);

  return {
    baseline: { ...base, interestSaved: 0, monthsSaved: 0 },
    avalanche: {
      ...aval,
      interestSaved: Math.max(0, round2(base.totalInterest - aval.totalInterest)),
      monthsSaved: Math.max(0, base.totalMonths - aval.totalMonths),
    },
    snowball: {
      ...snow,
      interestSaved: Math.max(0, round2(base.totalInterest - snow.totalInterest)),
      monthsSaved: Math.max(0, base.totalMonths - snow.totalMonths),
    },
  };
}
