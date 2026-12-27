import type { BucketItem } from '../types/nexo';

const TRACKING_PARAMS = new Set([
  'entry',
  'g_ep',
  'coh',
  'sa',
  'ved',
  'usg',
  'hl',
  'gl',
  'source',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'skid',
  'ucbcb',
]);

/**
 * Limpia parámetros de seguimiento de URLs de Google Maps y genera un enlace
 * de búsqueda limpio si solo se dispone de nombre/zona.
 */
export function cleanMapsUrl(
  rawUrl?: string,
  placeName?: string,
  placeZone?: string
): string | null {
  const candidate = rawUrl?.trim();
  if (candidate) {
    const normalized = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        for (const key of Array.from(parsed.searchParams.keys())) {
          if (TRACKING_PARAMS.has(key.toLowerCase())) {
            parsed.searchParams.delete(key);
          }
        }
        return parsed.toString();
      }
    } catch {
      // Continuar con búsqueda por nombre si la URL no es válida
    }
  }

  const queryParts = [placeName?.trim(), placeZone?.trim()].filter(Boolean);
  if (queryParts.length > 0) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryParts.join(' '))}`;
  }
  return null;
}

export function formatCleanUrlLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    return host.length > 26 ? `${host.slice(0, 25)}…` : host;
  } catch {
    return 'Maps';
  }
}

export function buildPlaceShareText(item: BucketItem): string {
  const lines: string[] = [`${item.emoji} ${item.title}`];
  const nameOrLoc = item.placeName?.trim() || item.location?.trim();
  if (nameOrLoc) lines.push(`Lugar: ${nameOrLoc}`);
  if (item.placeZone?.trim()) lines.push(`Zona/Dirección: ${item.placeZone.trim()}`);
  if (item.placeCategory?.trim()) lines.push(`Tipo: ${item.placeCategory.trim()}`);
  if (item.placeNote?.trim()) lines.push(`Nota: ${item.placeNote.trim()}`);
  if (item.budget?.trim()) lines.push(`Presupuesto: ${item.budget.trim()}`);
  const maps = cleanMapsUrl(item.mapsUrl, item.placeName || item.location, item.placeZone);
  if (maps) lines.push(`Maps: ${maps}`);
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Usar respaldo con textarea
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
