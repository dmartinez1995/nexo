export interface SanitizeResult {
  text: string;
  redactedCount: number;
  types: string[];
}

// Patrón IBAN (ES y europeo/internacional de 15 a 34 caracteres, con o sin espacios)
const IBAN_RE = /\b[A-Z]{2}\d{2}(?:[\s-]?\d{4}){2,7}(?:[\s-]?\d{1,4})?\b|\b[A-Z]{2}\d{2}[\s-]?[A-Z0-9]{4}(?:[\s-]?[A-Z0-9]{4}){2,6}(?:[\s-]?[A-Z0-9]{1,4})?\b/gi;

// Secuencias de cuenta/tarjeta de 10 a 24 dígitos (con espacios o guiones intermedios)
const ACCOUNT_NUM_RE = /\b(?:\d[\s-]?){10,24}\d\b/g;

// DNI / NIE / CIF español
const ES_ID_RE = /\b(?:\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJKLMNPQRSUVW]\d{7}[0-9A-J])\b/gi;

// Tarjetas enmascaradas tipo 416598******2301 o **4493* o 4165 98** **** 2301
const MASKED_CARD_RE =
  /(?:\b\d{4,6}[\s-]?[*xX•]{4,8}[\s-]?\d{2,4}\b|\*{2,}\d{3,6}\*?)/g;

// Etiquetas habituales de titular/ordenante/beneficiario en extractos bancarios
const HOLDER_LABEL_RE =
  /\b(titular|ordenante|beneficiario|pagador|account\s+holder)\s*[:=-]\s*[^\n;|,]{2,60}/gi;

/**
 * Sanitiza texto financiero en cliente antes de guardar o exportar:
 * oculta IBAN, números de cuenta/tarjeta (completos o enmascarados), DNI/NIE/CIF
 * y nombres junto a etiquetas de titular/ordenante/beneficiario.
 */
export function sanitizeFinanceText(raw: string): SanitizeResult {
  if (!raw) return { text: '', redactedCount: 0, types: [] };

  let text = raw;
  let redactedCount = 0;
  const typesSet = new Set<string>();

  text = text.replace(HOLDER_LABEL_RE, (match, label: string) => {
    redactedCount++;
    typesSet.add('titular');
    return match.includes('[TITULAR OCULTO]') ? match : `${label}: [TITULAR OCULTO]`;
  });

  text = text.replace(IBAN_RE, (match) => {
    const compact = match.replace(/[\s-]/g, '');
    if (compact.length < 15 || compact.length > 34) return match;
    if (!/\d{6,}/.test(compact)) return match;
    redactedCount++;
    typesSet.add('IBAN');
    return `${compact.slice(0, 4)} •••• ${compact.slice(-4)}`;
  });

  text = text.replace(ES_ID_RE, () => {
    redactedCount++;
    typesSet.add('DNI/NIE');
    return '[DOC OCULTO]';
  });

  text = text.replace(MASKED_CARD_RE, (match) => {
    const digits = match.replace(/\D/g, '');
    const last = digits.slice(-4) || '••••';
    redactedCount++;
    typesSet.add('tarjeta');
    return `tarjeta •••• ${last}`;
  });

  text = text.replace(ACCOUNT_NUM_RE, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length < 10) return match;
    // Evitar confundir fechas tipo 2026-12-27 con cuentas
    if (/^\d{4}-\d{2}-\d{2}$/.test(match.trim())) return match;
    redactedCount++;
    typesSet.add('cuenta');
    return `•••• ${digits.slice(-4)}`;
  });

  return {
    text,
    redactedCount,
    types: Array.from(typesSet),
  };
}

export function sanitizeDraftList<
  T extends { title: string; merchant?: string; note?: string },
>(drafts: T[]): { items: T[]; totalRedactions: number; types: string[] } {
  let totalRedactions = 0;
  const allTypes = new Set<string>();

  const items = drafts.map((d) => {
    const t = sanitizeFinanceText(d.title);
    const m = sanitizeFinanceText(d.merchant ?? '');
    const n = sanitizeFinanceText(d.note ?? '');
    totalRedactions += t.redactedCount + m.redactedCount + n.redactedCount;
    for (const ty of [...t.types, ...m.types, ...n.types]) allTypes.add(ty);
    return {
      ...d,
      title: t.text,
      merchant: d.merchant !== undefined ? m.text : undefined,
      note: d.note !== undefined ? n.text : undefined,
    };
  });

  return { items, totalRedactions, types: Array.from(allTypes) };
}
