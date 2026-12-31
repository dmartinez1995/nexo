import type { ShoppingItem } from '../types/nexo';

export type SuggestionReason = 'due' | 'frequent' | 'recent';

export interface ShoppingSuggestion {
  item: ShoppingItem;
  reason: SuggestionReason;
  label: string;
  score: number;
}

const MS_PER_DAY = 86_400_000;

function daysBetween(isoDate: string | undefined, nowMs: number): number | null {
  if (!isoDate) return null;
  const ms = Date.parse(isoDate);
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, (nowMs - ms) / MS_PER_DAY);
}

/**
 * Sugerencias 100% locales y deterministas (sin llamadas a LLM).
 * Pondera:
 * 1) Ratio de recurrencia (días desde última compra / intervalo medio)
 * 2) Frecuencia histórica (`buyCount`)
 * 3) Recencia de uso (`updatedAt` / `lastBoughtAt`)
 */
export function computeShoppingSuggestions(
  items: ShoppingItem[],
  now: Date = new Date(),
  limit = 8
): ShoppingSuggestion[] {
  const nowMs = now.getTime();
  const candidates: ShoppingSuggestion[] = [];

  for (const item of items) {
    if (item.inCart) continue;
    const buyCount = item.buyCount ?? 0;
    const interval = item.avgIntervalDays && item.avgIntervalDays > 0 ? item.avgIntervalDays : null;
    const daysSinceLast = daysBetween(item.lastBoughtAt, nowMs);
    const daysSinceUpdate = daysBetween(item.updatedAt, nowMs);

    let score = 0;
    let reason: SuggestionReason = 'recent';
    let label = 'Reciente';

    if (interval && daysSinceLast !== null) {
      const ratio = daysSinceLast / interval;
      if (ratio >= 0.85) {
        score += 65 + Math.min(35, (ratio - 0.85) * 40);
        reason = 'due';
        label =
          ratio >= 1.15
            ? `Tocaba (~${Math.round(interval)} d)`
            : `Cada ${Math.round(interval)} d`;
      } else {
        score += ratio * 35;
      }
    }

    if (buyCount >= 2) {
      score += Math.min(40, buyCount * 6);
      if (reason !== 'due') {
        reason = 'frequent';
        label = `${buyCount}× comprado`;
      }
    }

    if (daysSinceUpdate !== null && daysSinceUpdate <= 14) {
      score += Math.max(4, 24 - daysSinceUpdate * 1.4);
      if (reason === 'recent') {
        label = daysSinceUpdate < 1 ? 'Hoy' : `Hace ${Math.round(daysSinceUpdate)} d`;
      }
    } else if (daysSinceLast !== null && daysSinceLast <= 21) {
      score += Math.max(3, 18 - daysSinceLast * 0.7);
      if (reason === 'recent') {
        label = daysSinceLast < 1 ? 'Hoy' : `Hace ${Math.round(daysSinceLast)} d`;
      }
    }

    if (item.urgency === 'alta') score += 12;
    if (item.isBulkRestock && interval && daysSinceLast !== null && daysSinceLast / interval >= 0.8) {
      score += 10;
    }

    if (score >= 8) {
      candidates.push({ item, reason, label, score });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'es'))
    .slice(0, limit);
}

/**
 * Recalcula el intervalo medio en días a partir del historial de compras (ISO timestamps).
 */
export function calculateAvgIntervalDays(history: string[]): number | undefined {
  const validMs = history
    .map((iso) => Date.parse(iso))
    .filter((ms) => Number.isFinite(ms))
    .sort((a, b) => a - b);
  if (validMs.length < 2) return undefined;
  let totalDays = 0;
  let count = 0;
  for (let i = 1; i < validMs.length; i++) {
    const diffDays = (validMs[i] - validMs[i - 1]) / MS_PER_DAY;
    if (diffDays >= 0.5) {
      totalDays += diffDays;
      count++;
    }
  }
  if (count === 0) return undefined;
  return Math.round((totalDays / count) * 10) / 10;
}
