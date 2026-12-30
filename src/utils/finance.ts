import type {
  CurrencyConfig,
  Expense,
  ExpenseCategory,
  ExpenseSubcategory,
  HouseholdContribution,
  JointAccountConfig,
  JointPriorityItem,
  JointPriorityKind,
  RecurrenceFrequency,
  SplitType,
  UserId,
} from '../types/nexo';

export const SUBCATEGORY_META: Record<ExpenseSubcategory, { label: string; emoji: string }> = {
  supermercado: { label: 'Supermercado', emoji: '🛒' },
  hogar: { label: 'Casa / Hogar', emoji: '🏠' },
  suministros: { label: 'Suministros', emoji: '💡' },
  transporte: { label: 'Transporte / Gasolina', emoji: '⛽' },
  salud: { label: 'Salud / Farmacia', emoji: '💊' },
  restaurantes: { label: 'Restaurantes / Delivery', emoji: '🍽️' },
  ocio: { label: 'Ocio / Suscripciones', emoji: '🎬' },
  compras: { label: 'Compras personales', emoji: '🛍️' },
  familia_mascotas: { label: 'Mascotas / Familia', emoji: '🐾' },
  deudas: { label: 'Préstamos y créditos', emoji: '🏦' },
  otros: { label: 'Otros', emoji: '📦' },
};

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
  monthlyTargetDayByUser: { A: 1, B: 1 },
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

  const clampDay = (val: unknown): number => {
    const n = Math.round(Number(val));
    return Number.isFinite(n) && n >= 1 && n <= 31 ? n : 1;
  };

  return {
    name,
    monthlyTargetByUser: { A: targetA, B: targetB },
    monthlyTargetDayByUser: {
      A: clampDay(raw?.monthlyTargetDayByUser?.A),
      B: clampDay(raw?.monthlyTargetDayByUser?.B),
    },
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
 * Filtra los gastos visibles para el usuario activo: oculta gastos personales
 * marcados como privados (`isPrivate`) que pertenecen al otro miembro.
 */
export function getVisibleExpenses(expenses: Expense[], activeUserId: UserId): Expense[] {
  return expenses.filter((exp) => {
    if (!exp.isPrivate && exp.expenseScope !== 'personal') return true;
    const owner = exp.ownerUserId ?? exp.paidBy;
    return owner === activeUserId;
  });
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
    // Los gastos 100% personales privados tampoco generan deuda
    if (exp.expenseScope === 'personal' || exp.isPrivate) continue;
    // Los aportes extra voluntarios, descuentos del mes siguiente o reembolsos ya devueltos no entran
    if (exp.reimbursementMode === 'extra' || exp.reimbursementMode === 'deduct_next_month') continue;
    if (exp.reimbursementStatus === 'settled') continue;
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
  deductedCreditsByUser: Record<UserId, number>;
  adjustedTargetByUser: Record<UserId, number>;
  pendingReimbursements: Expense[];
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
 * También descuenta del objetivo mensual los adelantos con `reimbursementMode === 'deduct_next_month'`
 * cuyo `deductMonth` coincida con el mes seleccionado.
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

  // Adelantos descontables en este mes (ej. mercado pagado en diciembre con deductMonth = '2027-01')
  let creditCentsA = 0;
  let creditCentsB = 0;
  const pendingReimbursements: Expense[] = [];
  for (const exp of expenses) {
    if (exp.isSettlement || !Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    if (exp.expenseScope === 'personal' || exp.isPrivate) continue;
    if (
      exp.reimbursementMode === 'deduct_next_month' &&
      yearMonth !== 'all' &&
      exp.deductMonth === yearMonth
    ) {
      const c = Math.round(exp.amount * 100);
      if (exp.paidBy === 'A') creditCentsA += c;
      else creditCentsB += c;
    }
    if (exp.reimbursementMode === 'reimburse' && exp.reimbursementStatus !== 'settled') {
      pendingReimbursements.push(exp);
    }
  }

  const adjustedTargetACents = Math.max(0, Math.round(targetA * 100) - creditCentsA);
  const adjustedTargetBCents = Math.max(0, Math.round(targetB * 100) - creditCentsB);
  const targetTotalCents = adjustedTargetACents + adjustedTargetBCents;
  const loggedTotalCents = Math.round(loggedContributions.total * 100);

  const poolSource: 'logged' | 'target' = loggedTotalCents > 0 ? 'logged' : 'target';
  const poolBaseCents = poolSource === 'logged' ? loggedTotalCents : targetTotalCents;

  const missingA = Math.max(0, adjustedTargetACents - Math.round(loggedContributions.byUser.A * 100)) / 100;
  const missingB = Math.max(0, adjustedTargetBCents - Math.round(loggedContributions.byUser.B * 100)) / 100;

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
      total: (Math.round(targetA * 100) + Math.round(targetB * 100)) / 100,
      byUser: { A: targetA, B: targetB },
    },
    deductedCreditsByUser: { A: creditCentsA / 100, B: creditCentsB / 100 },
    adjustedTargetByUser: { A: adjustedTargetACents / 100, B: adjustedTargetBCents / 100 },
    pendingReimbursements,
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

export type ReportScopeFilter = 'all' | 'household' | 'joint' | 'personal';

export interface CustomRangeReport {
  startDate: string;
  endDate: string;
  prevStartDate: string;
  prevEndDate: string;
  daysCount: number;
  scopeFilter: ReportScopeFilter;
  total: number;
  previousTotal: number;
  deltaAmount: number;
  deltaPct: number | null;
  count: number;
  dailyAverage: number;
  fixedTotal: number;
  variableTotal: number;
  extraTotal: number;
  byCategory: { category: ExpenseCategory; amount: number; pct: number }[];
  bySubcategory: { subcategory: ExpenseSubcategory; amount: number; pct: number }[];
  topMerchants: { name: string; amount: number; count: number }[];
  insights: {
    smallFrequent: { count: number; total: number } | null;
    categorySpikes: { category: ExpenseCategory; pct: number; delta: number }[];
    repeatedSubscriptions: { name: string; amount: number; count: number }[];
    personalAdvances: { total: number; count: number };
  };
  sourceBreakdown: {
    jointTotal: number;
    jointCount: number;
    personalHouseholdTotal: number;
    personalHouseholdByUser: Record<UserId, number>;
    personalPrivateTotal: number;
    personalPrivateCount: number;
  };
}

function shiftIsoDays(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function diffDaysInclusive(start: string, end: string): number {
  const [y1, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 30;
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

export function matchesReportScope(exp: Expense, scopeFilter: ReportScopeFilter): boolean {
  const isPersonal = exp.expenseScope === 'personal' || Boolean(exp.isPrivate);
  if (scopeFilter === 'all') return true;
  if (scopeFilter === 'personal') return isPersonal;
  if (scopeFilter === 'joint') return exp.fundingSource === 'joint' && !isPersonal;
  // 'household' = conjunta + personal marcada para la casa
  return !isPersonal;
}

export function calculateCustomRangeReport(
  expenses: Expense[],
  range: { startDate: string; endDate: string },
  scopeFilter: ReportScopeFilter,
  activeUserId: UserId,
  _options?: { prorateCostco?: boolean }
): CustomRangeReport {
  const startDate = range.startDate <= range.endDate ? range.startDate : range.endDate;
  const endDate = range.startDate <= range.endDate ? range.endDate : range.startDate;
  const daysCount = diffDaysInclusive(startDate, endDate);
  const prevEndDate = shiftIsoDays(startDate, -1);
  const prevStartDate = shiftIsoDays(prevEndDate, -(daysCount - 1));

  const visible = getVisibleExpenses(expenses, activeUserId).filter(
    (e) => !e.isSettlement && Number.isFinite(e.amount) && e.amount > 0 && matchesReportScope(e, scopeFilter)
  );

  const cur = visible.filter((e) => e.date >= startDate && e.date <= endDate);
  const prev = visible.filter((e) => e.date >= prevStartDate && e.date <= prevEndDate);

  let totalCents = 0;
  let fixedCents = 0;
  let variableCents = 0;
  let extraCents = 0;
  let smallCount = 0;
  let smallCents = 0;
  let advancesCount = 0;
  let advancesCents = 0;
  let jointCents = 0;
  let jointCount = 0;
  let personalHouseholdCents = 0;
  const personalHouseholdByUserCents: Record<UserId, number> = { A: 0, B: 0 };
  let personalPrivateCents = 0;
  let personalPrivateCount = 0;

  const catCents: Record<ExpenseCategory, number> = {
    supermercado: 0,
    alquiler: 0,
    suministros: 0,
    ocio: 0,
    otros: 0,
  };
  const subCents = new Map<ExpenseSubcategory, number>();
  const merchantMap = new Map<string, { cents: number; count: number }>();
  const subCandidateMap = new Map<string, { name: string; amountCents: number; count: number }>();

  for (const exp of cur) {
    const cents = Math.round(exp.amount * 100);
    totalCents += cents;
    catCents[exp.category] += cents;

    const subKey: ExpenseSubcategory =
      exp.subcategory ??
      (exp.category === 'supermercado'
        ? 'supermercado'
        : exp.category === 'alquiler'
        ? 'hogar'
        : exp.category === 'suministros'
        ? 'suministros'
        : exp.category === 'ocio'
        ? 'ocio'
        : 'otros');
    subCents.set(subKey, (subCents.get(subKey) ?? 0) + cents);

    const isFixed =
      exp.countsTowardWaterfall === true ||
      (exp.countsTowardWaterfall === undefined && (exp.category === 'alquiler' || exp.category === 'suministros'));
    if (isFixed) fixedCents += cents;
    else if (exp.category === 'ocio' || subKey === 'restaurantes' || subKey === 'compras') extraCents += cents;
    else variableCents += cents;

    const mName = (exp.merchant?.trim() || exp.title.trim()).slice(0, 32);
    const mKey = mName.toLowerCase();
    const prevM = merchantMap.get(mKey) ?? { cents: 0, count: 0 };
    merchantMap.set(mKey, { cents: prevM.cents + cents, count: prevM.count + 1 });

    if (cents <= 1500) {
      smallCount++;
      smallCents += cents;
    }

    const bucketKey = `${mKey}|${Math.round(cents / 100)}`;
    const prevSub = subCandidateMap.get(bucketKey) ?? { name: mName, amountCents: cents, count: 0 };
    subCandidateMap.set(bucketKey, { ...prevSub, count: prevSub.count + 1 });

    const isPersonalExp = exp.expenseScope === 'personal' || Boolean(exp.isPrivate);
    if (isPersonalExp) {
      personalPrivateCents += cents;
      personalPrivateCount++;
    } else if (exp.fundingSource === 'joint') {
      jointCents += cents;
      jointCount++;
    } else {
      personalHouseholdCents += cents;
      personalHouseholdByUserCents[exp.paidBy] += cents;
      advancesCount++;
      advancesCents += cents;
    }
  }

  let prevTotalCents = 0;
  const prevCatCents: Record<ExpenseCategory, number> = {
    supermercado: 0,
    alquiler: 0,
    suministros: 0,
    ocio: 0,
    otros: 0,
  };
  for (const exp of prev) {
    const cents = Math.round(exp.amount * 100);
    prevTotalCents += cents;
    prevCatCents[exp.category] += cents;
  }

  const deltaCents = totalCents - prevTotalCents;
  const deltaPct = prevTotalCents > 0 ? Math.round((deltaCents / prevTotalCents) * 100) : null;

  const byCategory = (Object.keys(catCents) as ExpenseCategory[])
    .filter((c) => catCents[c] > 0)
    .map((category) => ({
      category,
      amount: catCents[category] / 100,
      pct: totalCents > 0 ? Math.round((catCents[category] / totalCents) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const bySubcategory = Array.from(subCents.entries())
    .filter(([, c]) => c > 0)
    .map(([subcategory, c]) => ({
      subcategory,
      amount: c / 100,
      pct: totalCents > 0 ? Math.round((c / totalCents) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const topMerchants = Array.from(merchantMap.entries())
    .map(([key, v]) => ({
      name: cur.find((e) => (e.merchant?.trim() || e.title.trim()).slice(0, 32).toLowerCase() === key)?.merchant?.trim() ||
        cur.find((e) => e.title.trim().slice(0, 32).toLowerCase() === key)?.title.trim().slice(0, 32) ||
        key,
      amount: v.cents / 100,
      count: v.count,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const categorySpikes = (Object.keys(catCents) as ExpenseCategory[])
    .map((category) => {
      const cVal = catCents[category];
      const pVal = prevCatCents[category];
      if (pVal <= 1000 || cVal <= pVal) return null;
      const pct = Math.round(((cVal - pVal) / pVal) * 100);
      return pct > 25 ? { category, pct, delta: (cVal - pVal) / 100 } : null;
    })
    .filter((x): x is { category: ExpenseCategory; pct: number; delta: number } => x !== null)
    .sort((a, b) => b.pct - a.pct);

  const repeatedSubscriptions = Array.from(subCandidateMap.values())
    .filter((s) => s.count >= 2 && s.amountCents >= 300)
    .map((s) => ({ name: s.name, amount: s.amountCents / 100, count: s.count }))
    .sort((a, b) => b.amount * b.count - a.amount * a.count)
    .slice(0, 4);

  return {
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    daysCount,
    scopeFilter,
    total: totalCents / 100,
    previousTotal: prevTotalCents / 100,
    deltaAmount: deltaCents / 100,
    deltaPct,
    count: cur.length,
    dailyAverage: Math.round(totalCents / daysCount) / 100,
    fixedTotal: fixedCents / 100,
    variableTotal: variableCents / 100,
    extraTotal: extraCents / 100,
    byCategory,
    bySubcategory,
    topMerchants,
    insights: {
      smallFrequent: smallCount >= 5 ? { count: smallCount, total: smallCents / 100 } : null,
      categorySpikes,
      repeatedSubscriptions,
      personalAdvances: { total: advancesCents / 100, count: advancesCount },
    },
    sourceBreakdown: {
      jointTotal: jointCents / 100,
      jointCount,
      personalHouseholdTotal: personalHouseholdCents / 100,
      personalHouseholdByUser: {
        A: personalHouseholdByUserCents.A / 100,
        B: personalHouseholdByUserCents.B / 100,
      },
      personalPrivateTotal: personalPrivateCents / 100,
      personalPrivateCount,
    },
  };
}

