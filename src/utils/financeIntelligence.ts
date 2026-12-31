import type { Expense, FinanceLoan, Locale, UserId } from '../types/nexo';
import { formatLocalISO } from './dates';
import { EXPENSE_CATEGORY_META, type ReportScopeFilter } from './finance';
import { getVisibleLoans } from './loans';
import { auditFinancialTextsForPii } from './privacySanitizer';

export interface FinanceCoachInsight {
  id: string;
  kind: 'forecast' | 'hike' | 'anomaly' | 'hormiga' | 'debt' | 'positive';
  severity: 'high' | 'medium' | 'good';
  emoji: string;
  title: string;
  body: string;
  potentialSavingsMonthly?: number;
}

export interface FinanceIntelligenceReport {
  healthScore: number;
  healthLabel: string;
  projectedMonthEnd: number;
  monthlyAvg3m: number;
  projectedDeltaPct: number;
  insights: FinanceCoachInsight[];
  anonymizedBriefText: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function prevMonthKey(ym: string, back: number): string {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(y, m - 1 - back, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function normMerchant(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 26);
}

/**
 * Motor local determinista de Inteligencia Financiera ("Nexo Inteligente").
 * Genera puntuación de salud, previsión de cierre de mes, subidas de precio en recurrentes,
 * anomalías de categoría, gastos hormiga, riesgo de deuda y resumen 100% anónimo para IA.
 */
export function analyzeFinanceIntelligence(
  expenses: Expense[],
  loans: FinanceLoan[],
  activeUserId: UserId,
  scope: ReportScopeFilter,
  locale: Locale,
  fmt: (val: number) => string,
  referenceDate: Date = new Date()
): FinanceIntelligenceReport {
  const isEn = locale === 'en';
  const curMonth = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`;
  const dayOfMonth = Math.max(1, referenceDate.getDate());
  const daysInMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0).getDate();
  const prevMonths = [prevMonthKey(curMonth, 1), prevMonthKey(curMonth, 2), prevMonthKey(curMonth, 3)];
  const thirtyDaysAgoISO = formatLocalISO(
    new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 29)
  );

  // Filtrar por privacidad + scope activo
  const scopedExpenses = expenses.filter((e) => {
    if (e.isSettlement) return false;
    if (e.isPrivate && (e.ownerUserId ?? e.paidBy) !== activeUserId) return false;
    const isPersonal = e.expenseScope === 'personal' || Boolean(e.isPrivate);
    if (scope === 'personal') return isPersonal;
    if (scope === 'household') return !isPersonal;
    return true;
  });

  const curMonthTx = scopedExpenses.filter((e) => e.date.startsWith(curMonth));
  const curMonthSpent = round2(curMonthTx.reduce((s, e) => s + e.amount, 0));

  // Media móvil de los últimos 3 meses completos (solo meses que tengan movimientos)
  const prevTotals: number[] = [];
  for (const pm of prevMonths) {
    const sum = scopedExpenses.filter((e) => e.date.startsWith(pm)).reduce((s, e) => s + e.amount, 0);
    if (sum > 0) prevTotals.push(sum);
  }
  const monthlyAvg3m =
    prevTotals.length > 0 ? round2(prevTotals.reduce((a, b) => a + b, 0) / prevTotals.length) : 0;

  // Proyección al cierre del mes (suavizada al principio de mes)
  const paceWeight = Math.min(1, dayOfMonth / 10);
  const rawPace = (curMonthSpent / dayOfMonth) * daysInMonth;
  const projectedMonthEnd = round2(
    monthlyAvg3m > 0 && dayOfMonth < 10
      ? rawPace * paceWeight + monthlyAvg3m * (1 - paceWeight)
      : rawPace
  );
  const projectedDeltaPct =
    monthlyAvg3m > 0 ? Math.round(((projectedMonthEnd - monthlyAvg3m) / monthlyAvg3m) * 100) : 0;

  const insights: FinanceCoachInsight[] = [];
  let score = 82;

  // 1. Previsión de cierre de mes
  if (monthlyAvg3m > 0 && curMonthSpent > 0) {
    if (projectedDeltaPct >= 15) {
      score -= Math.min(20, Math.round(projectedDeltaPct / 2));
      insights.push({
        id: 'forecast-high',
        kind: 'forecast',
        severity: projectedDeltaPct >= 30 ? 'high' : 'medium',
        emoji: '📈',
        title: isEn
          ? `Month-end pace +${projectedDeltaPct}% above average`
          : `Ritmo de gasto +${projectedDeltaPct}% sobre tu media`,
        body: isEn
          ? `At this pace you'll close around ${fmt(projectedMonthEnd)} vs. ${fmt(monthlyAvg3m)}/mo avg.`
          : `A este ritmo cerrarás el mes en ~${fmt(projectedMonthEnd)} frente a tu media de ${fmt(monthlyAvg3m)}/mes.`,
        potentialSavingsMonthly: round2(projectedMonthEnd - monthlyAvg3m),
      });
    } else if (projectedDeltaPct <= -10) {
      score += 8;
      insights.push({
        id: 'forecast-good',
        kind: 'positive',
        severity: 'good',
        emoji: '🌟',
        title: isEn
          ? `Great pace: ${Math.abs(projectedDeltaPct)}% below average`
          : `Buen ritmo: ${Math.abs(projectedDeltaPct)}% por debajo de tu media`,
        body: isEn
          ? `Projected close: ${fmt(projectedMonthEnd)} vs. ${fmt(monthlyAvg3m)} avg.`
          : `Cierre estimado: ${fmt(projectedMonthEnd)} frente a ${fmt(monthlyAvg3m)} habituales.`,
      });
    }
  }

  // 2. Detección de subidas de precio en comercios / suscripciones recurrentes (>= +10%)
  const merchantMonthly = new Map<string, Map<string, number>>();
  const merchantLabel = new Map<string, string>();
  for (const e of scopedExpenses) {
    const key = normMerchant(e.merchant || e.title);
    if (!key || key.length < 3 || /\[persona\]|\[titular\]/i.test(key)) continue;
    const ym = e.date.slice(0, 7);
    if (!merchantMonthly.has(key)) merchantMonthly.set(key, new Map());
    const byMonth = merchantMonthly.get(key)!;
    // Guardar importe medio/total por mes si suele ser 1 cobro
    byMonth.set(ym, (byMonth.get(ym) ?? 0) + e.amount);
    if (!merchantLabel.has(key)) merchantLabel.set(key, (e.merchant || e.title).slice(0, 28));
  }
  for (const [mKey, monthMap] of merchantMonthly.entries()) {
    const curVal = monthMap.get(curMonth);
    if (!curVal || curVal < 8) continue;
    const priorVals = prevMonths
      .map((pm) => monthMap.get(pm))
      .filter((v): v is number => typeof v === 'number' && v > 0);
    if (priorVals.length < 2) continue;
    const prevAvg = priorVals.reduce((a, b) => a + b, 0) / priorVals.length;
    const hikePct = Math.round(((curVal - prevAvg) / prevAvg) * 100);
    if (hikePct >= 10 && curVal - prevAvg >= 3) {
      score -= 6;
      insights.push({
        id: `hike-${mKey}`,
        kind: 'hike',
        severity: hikePct >= 20 ? 'high' : 'medium',
        emoji: '🔺',
        title: isEn
          ? `Price increase in ${merchantLabel.get(mKey)} (+${hikePct}%)`
          : `Subida en ${merchantLabel.get(mKey)} (+${hikePct}%)`,
        body: isEn
          ? `Charged ${fmt(curVal)} this month vs. ${fmt(prevAvg)} previously.`
          : `Este mes marcó ${fmt(curVal)} frente a ${fmt(prevAvg)} de media anterior.`,
        potentialSavingsMonthly: round2(curVal - prevAvg),
      });
      break;
    }
  }

  // 3. Anomalía por categoría (>= +25% vs media 3 meses, >= 40 € delta)
  const catTotalsCur = new Map<string, number>();
  for (const e of curMonthTx) {
    catTotalsCur.set(e.category, (catTotalsCur.get(e.category) ?? 0) + e.amount);
  }
  for (const [cat, curSum] of catTotalsCur.entries()) {
    const prevSums = prevMonths
      .map((pm) =>
        scopedExpenses
          .filter((e) => e.date.startsWith(pm) && e.category === cat)
          .reduce((s, e) => s + e.amount, 0)
      )
      .filter((v) => v > 0);
    if (prevSums.length === 0) continue;
    const avg = prevSums.reduce((a, b) => a + b, 0) / prevSums.length;
    const delta = curSum - avg;
    const pct = Math.round((delta / avg) * 100);
    if (pct >= 25 && delta >= 40) {
      const catMeta = EXPENSE_CATEGORY_META[cat as keyof typeof EXPENSE_CATEGORY_META];
      const label = catMeta?.label ?? cat;
      score -= 8;
      insights.push({
        id: `anomaly-${cat}`,
        kind: 'anomaly',
        severity: pct >= 50 ? 'high' : 'medium',
        emoji: catMeta?.emoji ?? '⚠️',
        title: isEn
          ? `${label} is +${pct}% vs. 3-month avg`
          : `${label}: +${pct}% sobre tu media`,
        body: isEn
          ? `${fmt(curSum)} so far vs. ${fmt(avg)} avg/month (+${fmt(delta)}).`
          : `Llevas ${fmt(curSum)} frente a ${fmt(avg)} de media (+${fmt(delta)}).`,
        potentialSavingsMonthly: round2(delta),
      });
      break;
    }
  }

  // 4. Gastos hormiga (<= 12 €, >= 6 movimientos en los últimos 30 días)
  const hormigaTx = scopedExpenses.filter(
    (e) => e.date >= thirtyDaysAgoISO && e.amount > 0 && e.amount <= 12
  );
  if (hormigaTx.length >= 6) {
    const hTotal = round2(hormigaTx.reduce((s, e) => s + e.amount, 0));
    const annual = round2(hTotal * 12);
    score -= hTotal >= 120 ? 10 : 4;
    insights.push({
      id: 'hormiga-30d',
      kind: 'hormiga',
      severity: hTotal >= 120 ? 'medium' : 'good',
      emoji: '🐜',
      title: isEn
        ? `${hormigaTx.length} small purchases = ${fmt(hTotal)} / 30d`
        : `${hormigaTx.length} gastos hormiga = ${fmt(hTotal)} en 30d`,
      body: isEn
        ? `Small charges (≤12) add up to ~${fmt(annual)} per year.`
        : `Los cargos pequeños (≤12) suman ~${fmt(annual)} al año.`,
      potentialSavingsMonthly: round2(hTotal * 0.3),
    });
  }

  // 5. Riesgo de deuda cara / efecto revolving
  const visibleLoans = getVisibleLoans(loans, activeUserId).filter((l) => {
    if (!l.active || l.remainingBalance <= 0.01) return false;
    if (scope === 'personal') return l.scope === 'personal';
    if (scope === 'household') return l.scope === 'household';
    return true;
  });
  const totalDebt = round2(visibleLoans.reduce((s, l) => s + l.remainingBalance, 0));
  const totalLoanMonthly = round2(visibleLoans.reduce((s, l) => s + l.monthlyPayment, 0));
  const highAprLoan = visibleLoans.find((l) => l.annualInterestRate >= 12);
  if (highAprLoan) {
    score -= 12;
    insights.push({
      id: 'debt-high-apr',
      kind: 'debt',
      severity: 'high',
      emoji: '🏦',
      title: isEn
        ? `High-interest debt (${highAprLoan.annualInterestRate.toFixed(1)}% TIN)`
        : `Deuda con interés alto (${highAprLoan.annualInterestRate.toFixed(1)}% TIN)`,
      body: isEn
        ? `Prioritize extra payments toward your highest-TIN balance (Avalanche) to cut interest fast.`
        : `Priorizar pagos extra a tu saldo con mayor TIN (estrategia Avalancha) reduce intereses mucho más rápido.`,
    });
  } else if (visibleLoans.length === 0 && monthlyAvg3m > 0) {
    score += 6;
  }

  const clampedScore = Math.max(20, Math.min(100, Math.round(score)));
  const healthLabel =
    clampedScore >= 85
      ? isEn ? 'Excellent' : 'Excelente'
      : clampedScore >= 70
      ? isEn ? 'Healthy' : 'Saludable'
      : clampedScore >= 50
      ? isEn ? 'Watch closely' : 'A vigilar'
      : isEn ? 'Needs attention' : 'Requiere ajuste';

  // Ordenar por severidad (máx 4 tarjetas)
  const sevRank = { high: 0, medium: 1, good: 2 };
  const topInsights = [...insights]
    .sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
    .slice(0, 4);

  if (topInsights.length === 0) {
    topInsights.push({
      id: 'all-good',
      kind: 'positive',
      severity: 'good',
      emoji: '✨',
      title: isEn ? 'Finances look steady' : 'Gasto estable y bajo control',
      body: isEn
        ? 'No anomalies, sudden hikes, or high-interest debt alerts detected in this period.'
        : 'Sin anomalías, subidas bruscas ni alertas de interés alto en este periodo.',
    });
  }

  // Resumen 100% anónimo (solo agregados por categoría y ratios, cero comercios/personas/IBAN)
  const scopeName =
    scope === 'personal'
      ? isEn ? 'personal' : 'personal'
      : scope === 'household'
      ? isEn ? 'household' : 'hogar'
      : isEn ? 'combined' : 'combinado';
  const catLines = Array.from(catTotalsCur.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat, val]) => {
      const pct = curMonthSpent > 0 ? Math.round((val / curMonthSpent) * 100) : 0;
      const label = EXPENSE_CATEGORY_META[cat as keyof typeof EXPENSE_CATEGORY_META]?.label ?? cat;
      return `- ${label}: ${round2(val).toFixed(2)} (${pct}%)`;
    });

  const rawBrief = [
    isEn
      ? `Nexo anonymized financial summary (${scopeName}, ${curMonth}):`
      : `Resumen financiero anónimo de Nexo (${scopeName}, ${curMonth}):`,
    isEn
      ? `Health score: ${clampedScore}/100 (${healthLabel})`
      : `Puntuación de salud: ${clampedScore}/100 (${healthLabel})`,
    isEn
      ? `Spent so far: ${curMonthSpent.toFixed(2)} | Projected close: ${projectedMonthEnd.toFixed(2)} | 3m avg: ${monthlyAvg3m.toFixed(2)} (${projectedDeltaPct >= 0 ? '+' : ''}${projectedDeltaPct}%)`
      : `Gasto actual: ${curMonthSpent.toFixed(2)} | Previsión cierre: ${projectedMonthEnd.toFixed(2)} | Media 3m: ${monthlyAvg3m.toFixed(2)} (${projectedDeltaPct >= 0 ? '+' : ''}${projectedDeltaPct}%)`,
    totalDebt > 0
      ? isEn
        ? `Active debt: ${totalDebt.toFixed(2)} | Monthly debt payments: ${totalLoanMonthly.toFixed(2)}`
        : `Deuda viva: ${totalDebt.toFixed(2)} | Cuotas mensuales: ${totalLoanMonthly.toFixed(2)}`
      : isEn
        ? 'Active debt: 0'
        : 'Deuda viva: 0',
    catLines.length > 0 ? (isEn ? 'Categories:' : 'Categorías:') : '',
    ...catLines,
    isEn
      ? '\nQuestion: Give me 3 practical, realistic tips to optimize savings next month based on these proportions.'
      : '\nPregunta: Dame 3 consejos prácticos y realistas para optimizar el ahorro el próximo mes según estas proporciones.',
  ]
    .filter(Boolean)
    .join('\n');

  // Garantizar que el brief copiable pase la auditoría anti-fugas
  const audit = auditFinancialTextsForPii([rawBrief]);
  const anonymizedBriefText = audit.clean ? rawBrief : '';

  return {
    healthScore: clampedScore,
    healthLabel,
    projectedMonthEnd,
    monthlyAvg3m,
    projectedDeltaPct,
    insights: topInsights,
    anonymizedBriefText,
  };
}
