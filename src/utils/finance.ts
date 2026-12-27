import type { CurrencyConfig, Expense, ExpenseCategory, SplitType, UserId } from '../types/nexo';

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; emoji: string; colorClass: string }
> = {
  supermercado: {
    label: 'Supermercado',
    emoji: '🛒',
    colorClass: 'bg-sage-soft text-sage dark:bg-sage/20 dark:text-[#9FD0C1]',
  },
  alquiler: {
    label: 'Alquiler',
    emoji: '🏠',
    colorClass: 'bg-amber-soft text-[#9E6B18] dark:bg-amber/20 dark:text-[#F2C97D]',
  },
  suministros: {
    label: 'Suministros',
    emoji: '💡',
    colorClass: 'bg-cream-deep text-[#57534E] dark:bg-night-elevated dark:text-[#D5CCC2]',
  },
  ocio: {
    label: 'Ocio',
    emoji: '🍷',
    colorClass: 'bg-rose-soft text-rose dark:bg-rose/20 dark:text-[#F0A6B3]',
  },
  otros: {
    label: 'Otros',
    emoji: '📦',
    colorClass: 'bg-terracotta-soft text-terracotta dark:bg-terracotta/20 dark:text-[#F5B09B]',
  },
};

export interface BalanceSummary {
  /** Positivo si B debe dinero a A; negativo si A debe dinero a B (en euros). */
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
 * Calcula el balance neto global entre A y B trabajando en céntimos enteros
 * para evitar errores de coma flotante.
 */
export function calculateBalance(expenses: Expense[]): BalanceSummary {
  let netCentsA = 0;

  for (const exp of expenses) {
    if (!Number.isFinite(exp.amount) || exp.amount <= 0) continue;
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

/**
 * Total gastado en un mes YYYY-MM (excluye liquidaciones).
 */
export function calculateMonthlyTotal(expenses: Expense[], yearMonth: string): number {
  let cents = 0;
  for (const exp of expenses) {
    if (exp.isSettlement) continue;
    if (exp.date.slice(0, 7) !== yearMonth) continue;
    cents += Math.round(exp.amount * 100);
  }
  return cents / 100;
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
