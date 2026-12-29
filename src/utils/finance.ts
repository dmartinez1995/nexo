import type {
  CurrencyConfig,
  Expense,
  ExpenseCategory,
  HouseholdContribution,
  JointAccountConfig,
  JointPriorityItem,
  JointPriorityKind,
  RecurrenceFrequency,
  SplitType,
  UserId,
} from '../types/nexo';

export const DEFAULT_CATEGORY_BUDGETS: Record<ExpenseCategory, number> = {
  supermercado: 450,
  alquiler: 950,
  suministros: 150,
  ocio: 200,
  otros: 120,
};

export const DEFAULT_JOINT_ACCOUNT: JointAccountConfig = {
  name: 'Fondo común Revolut',
  monthlyTargetByUser: { A: 950, B: 950 },
  priorities: [
    {
      id: 'jp-rent',
      label: 'Alquiler / renta',
      emoji: '🏠',
      kind: 'fixed',
      estimatedAmount: 1050,
      note: 'Día 1–3 de cada mes',
    },
    {
      id: 'jp-tv-net',
      label: 'TV e internet',
      emoji: '📡',
      kind: 'fixed',
      estimatedAmount: 45,
      note: 'Fibra y plataformas',
    },
    {
      id: 'jp-utilities',
      label: 'Luz y gas',
      emoji: '⚡',
      kind: 'fixed',
      estimatedAmount: 110,
      note: 'Recibos del hogar',
    },
    {
      id: 'jp-market',
      label: 'Mercado / Costco',
      emoji: '🛒',
      kind: 'variable',
      estimatedAmount: 420,
      note: 'Supermercado semanal y reposición',
    },
    {
      id: 'jp-extras',
      label: 'Caprichos / extras del hogar',
      emoji: '✨',
      kind: 'variable',
      estimatedAmount: 160,
      note: 'Detalles, casa y salidas',
    },
  ],
};

function sanitizeMoney(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num * 100) / 100;
}

export function normalizeJointAccount(
  raw?: Partial<JointAccountConfig> | null
): JointAccountConfig {
  const name =
    typeof raw?.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 48)
      : DEFAULT_JOINT_ACCOUNT.name;

  const targetA = sanitizeMoney(
    raw?.monthlyTargetByUser?.A,
    DEFAULT_JOINT_ACCOUNT.monthlyTargetByUser.A
  );
  const targetB = sanitizeMoney(
    raw?.monthlyTargetByUser?.B,
    DEFAULT_JOINT_ACCOUNT.monthlyTargetByUser.B
  );

  let priorities: JointPriorityItem[];
  if (Array.isArray(raw?.priorities)) {
    priorities = raw.priorities
      .filter((item): item is JointPriorityItem => Boolean(item && typeof item === 'object'))
      .map((item, idx) => {
        const kind: JointPriorityKind = item.kind === 'variable' ? 'variable' : 'fixed';
        const actualByMonth: Record<string, number> = {};
        if (item.actualByMonth && typeof item.actualByMonth === 'object') {
          for (const [ym, val] of Object.entries(item.actualByMonth)) {
            if (/^\d{4}-\d{2}$/.test(ym) && Number.isFinite(Number(val)) && Number(val) >= 0) {
              actualByMonth[ym] = Math.round(Number(val) * 100) / 100;
            }
          }
        }
        const paidMonths = Array.isArray(item.paidMonths)
          ? Array.from(
              new Set(item.paidMonths.filter((m): m is string => typeof m === 'string' && /^\d{4}-\d{2}$/.test(m)))
            )
          : [];
        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `jp-${idx}`,
          label: typeof item.label === 'string' && item.label.trim() ? item.label.trim().slice(0, 48) : 'Prioridad',
          emoji: typeof item.emoji === 'string' && item.emoji.trim() ? item.emoji.trim() : '📌',
          kind,
          estimatedAmount: sanitizeMoney(item.estimatedAmount, 0),
          actualByMonth: Object.keys(actualByMonth).length > 0 ? actualByMonth : undefined,
          paidMonths: paidMonths.length > 0 ? paidMonths : undefined,
          note: typeof item.note === 'string' && item.note.trim() ? item.note.trim().slice(0, 80) : undefined,
        };
      });
  } else {
    priorities = DEFAULT_JOINT_ACCOUNT.priorities.map((p) => ({ ...p }));
  }

  return {
    name,
    monthlyTargetByUser: { A: targetA, B: targetB },
    priorities,
  };
}

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; emoji: string; colorClass: string }
> = {
  supermercado: {
    label: 'Supermercado',
    emoji: '🛒',
    colorClass: 'bg-sage-soft text-sage dark:bg-sage/20 dark:text-sage-light',
  },
  alquiler: {
    label: 'Alquiler',
    emoji: '🏠',
    colorClass: 'bg-amber-soft text-amber dark:bg-amber/20 dark:text-amber-light',
  },
  suministros: {
    label: 'Suministros',
    emoji: '💡',
    colorClass: 'bg-cream-deep text-ink-soft dark:bg-night-elevated dark:text-night-muted',
  },
  ocio: {
    label: 'Ocio',
    emoji: '🍷',
    colorClass: 'bg-rose-soft text-rose dark:bg-rose/20 dark:text-rose-light',
  },
  otros: {
    label: 'Otros',
    emoji: '📦',
    colorClass: 'bg-terracotta-soft text-terracotta dark:bg-terracotta/20 dark:text-terracotta-light',
  },
};

export interface BalanceSummary {
  /** Positivo si B debe dinero a A; negativo si A debe dinero a B. */
  netA: number;
  debtorId: UserId | null;
  creditorId: UserId | null;
  /** Importe absoluto pendiente (>= 0), redondeado a 2 decimales. */
  amount: number;
}

/**
 * Calcula qué parte (en céntimos) debe asumir el Usuario A para un gasto dado.
 */
export function getShareCentsForA(expense: Expense): number {
  const totalCents = Math.round(expense.amount * 100);

  if (expense.isSettlement) {
    // Una liquidación es un pago directo de quien paga hacia el otro usuario.
    // Si paga A, A entrega `totalCents` a B -> la parte que "consume" A es 0.
    return expense.paidBy === 'A' ? 0 : totalCents;
  }

  if (expense.splitType === '50_50') {
    return Math.round(totalCents / 2);
  }

  if (expense.splitType === 'proportional') {
    const pct = Math.min(100, Math.max(0, expense.splitPercentA));
    return Math.round((totalCents * pct) / 100);
  }

  // '100_other': quien pagó asume 0%, el otro usuario asume 100%
  return expense.paidBy === 'A' ? 0 : totalCents;
}

/**
 * Calcula el balance neto global de liquidación entre A y B (separado de
 * aportaciones y análisis de presupuesto). Trabaja en céntimos enteros.
 */
export function calculateBalance(expenses: Expense[]): BalanceSummary {
  let netCentsA = 0;

  for (const exp of expenses) {
    if (!Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    // Los gastos pagados desde el fondo común Revolut no generan deuda personal entre A y B
    if (exp.fundingSource === 'joint') continue;
    const totalCents = Math.round(exp.amount * 100);
    const paidCentsA = exp.paidBy === 'A' ? totalCents : 0;
    const shareCentsA = getShareCentsForA(exp);
    netCentsA += paidCentsA - shareCentsA;
  }

  const netA = Math.round(netCentsA) / 100;
  const absCents = Math.abs(netCentsA);

  if (absCents < 1) {
    return { netA: 0, debtorId: null, creditorId: null, amount: 0 };
  }

  return {
    netA,
    debtorId: netCentsA > 0 ? 'B' : 'A',
    creditorId: netCentsA > 0 ? 'A' : 'B',
    amount: absCents / 100,
  };
}

export function addMonthsToYearMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getPreviousYearMonth(yearMonth: string): string {
  return addMonthsToYearMonth(yearMonth, -1);
}

/**
 * Total gastado en un mes YYYY-MM (excluye liquidaciones).
 */
export function calculateMonthlyTotal(expenses: Expense[], yearMonth: string): number {
  let cents = 0;
  for (const exp of expenses) {
    if (exp.isSettlement) continue;
    if (yearMonth !== 'all' && exp.date.slice(0, 7) !== yearMonth) continue;
    cents += Math.round(exp.amount * 100);
  }
  return cents / 100;
}

export function isExpenseCostco(exp: Expense): boolean {
  if (exp.isCostco) return true;
  return /\bcostco\b|\bkirkland\b/i.test(`${exp.title} ${exp.merchant ?? ''}`);
}

export interface MonthlyAnalytics {
  yearMonth: string;
  cashflowTotal: number;
  effectiveTotal: number;
  costcoCashflowTotal: number;
  costcoProratedTotal: number;
  costcoVisitCount: number;
  byCategory: Record<ExpenseCategory, number>;
  topCategories: { category: ExpenseCategory; amount: number; pct: number }[];
  previousEffectiveTotal: number;
  deltaAmount: number;
  deltaPct: number | null;
}

function monthSliceCentsForExpense(
  exp: Expense,
  targetMonth: string,
  prorateCostco: boolean
): number {
  if (exp.isSettlement || !Number.isFinite(exp.amount) || exp.amount <= 0) return 0;
  const expMonth = exp.date.slice(0, 7);
  if (targetMonth === 'all') return Math.round(exp.amount * 100);

  const months =
    prorateCostco && isExpenseCostco(exp)
      ? Math.max(1, Math.min(12, Math.round(exp.prorateMonths ?? 1)))
      : 1;

  if (months === 1) {
    return expMonth === targetMonth ? Math.round(exp.amount * 100) : 0;
  }

  for (let offset = 0; offset < months; offset++) {
    if (addMonthsToYearMonth(expMonth, offset) === targetMonth) {
      return Math.round((exp.amount * 100) / months);
    }
  }
  return 0;
}

export function calculateMonthlyAnalytics(
  expenses: Expense[],
  yearMonth: string,
  options: { prorateCostco: boolean }
): MonthlyAnalytics {
  const { prorateCostco } = options;
  const categories: ExpenseCategory[] = ['supermercado', 'alquiler', 'suministros', 'ocio', 'otros'];
  const byCategoryCents: Record<ExpenseCategory, number> = {
    supermercado: 0,
    alquiler: 0,
    suministros: 0,
    ocio: 0,
    otros: 0,
  };

  let cashflowCents = 0;
  let effectiveCents = 0;
  let costcoCashflowCents = 0;
  let costcoProratedCents = 0;
  let costcoVisitCount = 0;

  for (const exp of expenses) {
    if (exp.isSettlement || !Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    const isCostco = isExpenseCostco(exp);
    const inExactMonth = yearMonth === 'all' || exp.date.slice(0, 7) === yearMonth;
    if (inExactMonth) {
      const c = Math.round(exp.amount * 100);
      cashflowCents += c;
      if (isCostco) costcoCashflowCents += c;
    }

    const slice = monthSliceCentsForExpense(exp, yearMonth, prorateCostco);
    if (slice > 0) {
      effectiveCents += slice;
      byCategoryCents[exp.category] += slice;
      if (isCostco) {
        costcoProratedCents += slice;
        costcoVisitCount++;
      }
    }
  }

  const prevMonth = yearMonth === 'all' ? 'all' : getPreviousYearMonth(yearMonth);
  let prevEffectiveCents = 0;
  if (prevMonth !== 'all') {
    for (const exp of expenses) {
      prevEffectiveCents += monthSliceCentsForExpense(exp, prevMonth, prorateCostco);
    }
  }

  const byCategory: Record<ExpenseCategory, number> = {
    supermercado: byCategoryCents.supermercado / 100,
    alquiler: byCategoryCents.alquiler / 100,
    suministros: byCategoryCents.suministros / 100,
    ocio: byCategoryCents.ocio / 100,
    otros: byCategoryCents.otros / 100,
  };

  const effectiveTotal = effectiveCents / 100;
  const topCategories = categories
    .map((category) => ({
      category,
      amount: byCategory[category],
      pct: effectiveTotal > 0 ? Math.round((byCategory[category] / effectiveTotal) * 100) : 0,
    }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const previousEffectiveTotal = prevEffectiveCents / 100;
  const deltaAmount = (effectiveCents - prevEffectiveCents) / 100;
  const deltaPct =
    prevEffectiveCents > 0
      ? Math.round(((effectiveCents - prevEffectiveCents) / prevEffectiveCents) * 100)
      : null;

  return {
    yearMonth,
    cashflowTotal: cashflowCents / 100,
    effectiveTotal,
    costcoCashflowTotal: costcoCashflowCents / 100,
    costcoProratedTotal: costcoProratedCents / 100,
    costcoVisitCount,
    byCategory,
    topCategories,
    previousEffectiveTotal,
    deltaAmount,
    deltaPct,
  };
}

export interface ContributionsSummary {
  total: number;
  byUser: Record<UserId, number>;
  pctA: number;
  pctB: number;
}

/**
 * Resume cuánto aportó cada persona al fondo común en el mes (separado del
 * saldo de liquidación de gastos).
 */
export function calculateMonthlyContributions(
  contributions: HouseholdContribution[],
  yearMonth: string
): ContributionsSummary {
  let centsA = 0;
  let centsB = 0;
  for (const c of contributions) {
    if (!Number.isFinite(c.amount) || c.amount <= 0) continue;
    if (yearMonth !== 'all' && c.date.slice(0, 7) !== yearMonth) continue;
    if (c.userId === 'A') centsA += Math.round(c.amount * 100);
    else centsB += Math.round(c.amount * 100);
  }
  const totalCents = centsA + centsB;
  const pctA = totalCents > 0 ? Math.round((centsA / totalCents) * 100) : 50;
  return {
    total: totalCents / 100,
    byUser: { A: centsA / 100, B: centsB / 100 },
    pctA,
    pctB: totalCents > 0 ? 100 - pctA : 50,
  };
}

export interface ResolvedJointPriority extends JointPriorityItem {
  effectiveAmount: number;
  isActual: boolean;
  isPaid: boolean;
}

export interface JointFundSummary {
  yearMonth: string;
  loggedContributions: ContributionsSummary;
  targetContributions: { total: number; byUser: Record<UserId, number> };
  poolBase: number;
  poolSource: 'logged' | 'target';
  missingToTargetByUser: Record<UserId, number>;
  priorities: ResolvedJointPriority[];
  committedFixedTotal: number;
  paidFixedTotal: number;
  plannedVariableTotal: number;
  jointVariableSpent: number;
  jointFixedExpensesLogged: number;
  personalExpensesTotal: number;
  remainingCushion: number;
  projectedCushion: number;
  cushionAfterPlannedVariables: number;
}

/**
 * Calcula el colchón mensual del fondo común (p. ej. cuenta conjunta Revolut):
 * Colchón restante = Aportes base − Fijos comprometidos (cascada) − Gasto variable del fondo común.
 * Los gastos de 'alquiler' y 'suministros' pagados desde el fondo común se reportan aparte en
 * `jointFixedExpensesLogged` para evitar descontarlos dos veces junto a la cascada de fijos.
 *
 * TODO(auditoria): Reemplazar inferencia por categoría ('alquiler'/'suministros') por flag
 * explícito `countsTowardWaterfall` (o `waterfallPriorityId`) para cubrir fijos en otras
 * categorías, gastos puntuales fuera de cascada y reembolsos (hoy se omiten importes <= 0).
 * TODO(auditoria): `households.finance_prefs` se sincroniza completo (last-write-wins en
 * `UPDATE_HOUSEHOLD_SETTINGS`); evaluar fusión por clave/mes, tabla separada o RPC atómica
 * para `actualByMonth`, `paidMonths`, orden de prioridades y `discreetMode` local.
 */
export function calculateJointFundSummary(
  expenses: Expense[],
  contributions: HouseholdContribution[],
  jointAccount: JointAccountConfig,
  yearMonth: string,
  options: { prorateCostco: boolean }
): JointFundSummary {
  const loggedContributions = calculateMonthlyContributions(contributions, yearMonth);
  const targetA = sanitizeMoney(jointAccount.monthlyTargetByUser.A, 0);
  const targetB = sanitizeMoney(jointAccount.monthlyTargetByUser.B, 0);
  const targetTotalCents = Math.round(targetA * 100) + Math.round(targetB * 100);
  const loggedTotalCents = Math.round(loggedContributions.total * 100);

  const poolSource: 'logged' | 'target' = loggedTotalCents > 0 ? 'logged' : 'target';
  const poolBaseCents = poolSource === 'logged' ? loggedTotalCents : targetTotalCents;

  const missingA = Math.max(0, Math.round(targetA * 100) - Math.round(loggedContributions.byUser.A * 100)) / 100;
  const missingB = Math.max(0, Math.round(targetB * 100) - Math.round(loggedContributions.byUser.B * 100)) / 100;

  let committedFixedCents = 0;
  let paidFixedCents = 0;
  let plannedVariableCents = 0;

  const priorities: ResolvedJointPriority[] = jointAccount.priorities.map((item) => {
    const hasActual =
      yearMonth !== 'all' &&
      item.actualByMonth !== undefined &&
      typeof item.actualByMonth[yearMonth] === 'number' &&
      Number.isFinite(item.actualByMonth[yearMonth]);
    const effectiveAmount = hasActual
      ? sanitizeMoney(item.actualByMonth![yearMonth], item.estimatedAmount)
      : sanitizeMoney(item.estimatedAmount, 0);
    const isPaid = yearMonth !== 'all' && Boolean(item.paidMonths?.includes(yearMonth));
    const cents = Math.round(effectiveAmount * 100);

    if (item.kind === 'fixed') {
      committedFixedCents += cents;
      if (isPaid) paidFixedCents += cents;
    } else {
      plannedVariableCents += cents;
    }

    return {
      ...item,
      effectiveAmount,
      isActual: hasActual,
      isPaid,
    };
  });

  let jointVariableCents = 0;
  let jointFixedLoggedCents = 0;
  let personalExpensesCents = 0;

  for (const exp of expenses) {
    if (exp.isSettlement || !Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    const slice = monthSliceCentsForExpense(exp, yearMonth, options.prorateCostco);
    if (slice <= 0) continue;

    if (exp.fundingSource === 'joint') {
      const isWaterfallFixed =
        typeof exp.countsTowardWaterfall === 'boolean'
          ? exp.countsTowardWaterfall
          : exp.category === 'alquiler' || exp.category === 'suministros';
      if (isWaterfallFixed) {
        jointFixedLoggedCents += slice;
      } else {
        jointVariableCents += slice;
      }
    } else {
      personalExpensesCents += slice;
    }
  }

  const remainingCushionCents = poolBaseCents - committedFixedCents - jointVariableCents;
  const projectedBaseCents = Math.max(loggedTotalCents, targetTotalCents);
  const projectedCushionCents = projectedBaseCents - committedFixedCents - jointVariableCents;
  const cushionAfterPlannedVarCents =
    poolBaseCents - committedFixedCents - Math.max(plannedVariableCents, jointVariableCents);

  return {
    yearMonth,
    loggedContributions,
    targetContributions: {
      total: targetTotalCents / 100,
      byUser: { A: targetA, B: targetB },
    },
    poolBase: poolBaseCents / 100,
    poolSource,
    missingToTargetByUser: { A: missingA, B: missingB },
    priorities,
    committedFixedTotal: committedFixedCents / 100,
    paidFixedTotal: paidFixedCents / 100,
    plannedVariableTotal: plannedVariableCents / 100,
    jointVariableSpent: jointVariableCents / 100,
    jointFixedExpensesLogged: jointFixedLoggedCents / 100,
    personalExpensesTotal: personalExpensesCents / 100,
    remainingCushion: remainingCushionCents / 100,
    projectedCushion: projectedCushionCents / 100,
    cushionAfterPlannedVariables: cushionAfterPlannedVarCents / 100,
  };
}

export function advanceDueDate(isoDate: string, frequency: RecurrenceFrequency): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  if (frequency === 'weekly' || frequency === 'biweekly') {
    const dt = new Date(y, m - 1, d + (frequency === 'weekly' ? 7 : 14));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  const addMonths = frequency === 'monthly' ? 1 : frequency === 'quarterly' ? 3 : 12;
  const totalMonths = (m - 1) + addMonths;
  const targetYear = y + Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const maxDay = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const safeDay = Math.min(d, maxDay);
  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

/**
 * Devuelve una etiqueta legible del reparto de un gasto.
 */
export function formatSplitLabel(splitType: SplitType, splitPercentA: number, paidBy: UserId): string {
  if (splitType === '50_50') return '50 / 50';
  if (splitType === 'proportional') {
    const a = Math.round(splitPercentA);
    return `${a}% / ${100 - a}%`;
  }
  return paidBy === 'A' ? '100% pareja' : '100% otro';
}

export const CURRENCY_PRESETS: (CurrencyConfig & { label: string; flag: string })[] = [
  { code: 'EUR', symbol: '€', position: 'after', label: 'Euro', flag: '🇪🇺' },
  { code: 'USD', symbol: '$', position: 'before', label: 'Dólar (USD)', flag: '🇺🇸' },
  { code: 'VES', symbol: 'Bs.', position: 'before', label: 'Bolívar (VES)', flag: '🇻🇪' },
  { code: 'COP', symbol: 'COP$', position: 'before', label: 'Peso colombiano', flag: '🇨🇴' },
  { code: 'MXN', symbol: 'MX$', position: 'before', label: 'Peso mexicano', flag: '🇲🇽' },
  { code: 'ARS', symbol: 'AR$', position: 'before', label: 'Peso argentino', flag: '🇦🇷' },
  { code: 'CLP', symbol: 'CLP$', position: 'before', label: 'Peso chileno', flag: '🇨🇱' },
  { code: 'PEN', symbol: 'S/', position: 'before', label: 'Sol peruano', flag: '🇵🇪' },
  { code: 'GBP', symbol: '£', position: 'before', label: 'Libra (GBP)', flag: '🇬🇧' },
];

export function formatMoney(
  amount: number,
  currency: CurrencyConfig = { code: 'EUR', symbol: '€', position: 'after' }
): string {
  const num = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  const sym = currency.symbol?.trim() || currency.code || '€';
  return currency.position === 'before' ? `${sym}\u00A0${num}` : `${num}\u00A0${sym}`;
}

export function formatEuro(amount: number): string {
  return formatMoney(amount, { code: 'EUR', symbol: '€', position: 'after' });
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const date = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(
    new Date(y, m - 1, d)
  );
}
