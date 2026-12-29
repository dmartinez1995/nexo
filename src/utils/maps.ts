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

export interface ParsedMapsInput {
  placeName?: string;
  placeZone?: string;
  placeNote?: string;
  mapsUrl?: string;
}

/**
 * Extrae nombre, zona/dirección, nota rápida y URL limpia a partir de un enlace
 * o texto compartido desde Google Maps (p. ej. "Restaurante X\nCalle Y, Madrid\nhttps://maps.app.goo.gl/...").
 */
export function parseMapsInput(raw: string): ParsedMapsInput {
  const text = raw.trim();
  if (!text) return {};

  const urlMatch = text.match(/https?:\/\/[^\s]+/i);
  const rawUrl = urlMatch ? urlMatch[0].replace(/[),.;]+$/, '') : undefined;
  const cleanedUrl = rawUrl ? cleanMapsUrl(rawUrl) ?? undefined : undefined;

  let placeName: string | undefined;
  let placeZone: string | undefined;
  let placeNote: string | undefined;

  // Extraer nombre de URL de Google Maps (/maps/place/Nombre+Del+Sitio/ o ?q=...)
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      const placeSeg = parsed.pathname.match(/\/maps\/place\/([^/@]+)/i);
      if (placeSeg?.[1]) {
        const decoded = decodeURIComponent(placeSeg[1].replace(/\+/g, ' ')).trim();
        if (decoded) {
          const parts = decoded.split(',').map((s) => s.trim()).filter(Boolean);
          placeName = parts[0];
          if (parts.length > 1) placeZone = parts.slice(1).join(', ');
        }
      } else {
        const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
        if (q && !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(q.trim())) {
          const parts = q.split(',').map((s) => s.trim()).filter(Boolean);
          placeName = parts[0];
          if (parts.length > 1) placeZone = parts.slice(1).join(', ');
        }
      }
    } catch {
      // Ignorar URL malformada
    }
  }

  // Analizar líneas de texto (fuera de la URL)
  const textWithoutUrl = rawUrl ? text.replace(rawUrl, '').trim() : text;
  const lines = textWithoutUrl
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•·]\s*/, '').trim())
    .filter((l) => l.length > 0);

  if (lines.length === 1 && !lines[0].includes('·') && lines[0].includes(',')) {
    const parts = lines[0].split(',').map((p) => p.trim()).filter(Boolean);
    if (!placeName && parts[0]) placeName = parts[0];
    if (!placeZone && parts.length > 1) placeZone = parts.slice(1).join(', ');
  } else if (lines.length >= 1) {
    if (!placeName) placeName = lines[0].slice(0, 80);
    if (lines.length >= 2 && !placeZone) placeZone = lines[1].slice(0, 120);
    if (lines.length >= 3) placeNote = lines.slice(2).join(' · ').slice(0, 160);
  }

  return {
    placeName: placeName || undefined,
    placeZone: placeZone || undefined,
    placeNote: placeNote || undefined,
    mapsUrl: cleanedUrl,
  };
}

