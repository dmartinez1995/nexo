export interface SanitizeResult {
  text: string;
  redactedCount: number;
  types: string[];
}

export interface SanitizeOptions {
  /** Oculta nombres propios tras prefijos bancarios (Transferencia a/de, Bizum a/de, Para:, De:, To/From). Default: true. */
  strictPersonalNames?: boolean;
  /** Nombres propios conocidos del hogar que nunca deben guardarse en conceptos financieros. */
  extraPrivateTerms?: string[];
}

export interface PiiAuditReport {
  clean: boolean;
  totalHits: number;
  counts: {
    iban: number;
    cardOrAccount: number;
    docId: number;
    email: number;
    phone: number;
    personalLabel: number;
  };
}

// IBAN (ES y europeo/internacional completo o parcialmente enmascarado)
const IBAN_STRICT_RE =
  /\b(?:IBAN\s*[:=-]?\s*)?(?:ES|LT|IE|GB|DE|FR|BE|NL|PT|IT|LU|AT|CH|PL|RO|SE|DK|NO|FI|CZ|HU|BG|HR|CY|EE|GR|LV|MT|SK|SI)\d{2}(?:[\s-]?[A-Z0-9*•xX]{4}){2,7}(?:[\s-]?[A-Z0-9*•xX]{1,4})?\b/gi;
const IBAN_GENERIC_RE =
  /\b[A-Z]{2}\d{2}[\s-]?(?:\d{4}[\s-]?){2,7}(?:\d{1,4})?\b/gi;

// Cuenta bancaria española CCC (20 dígitos) con o sin espacios/guiones
const CCC_20_RE = /\b\d{4}[\s-]\d{4}[\s-]\d{2}[\s-]\d{10}\b|\b\d{20}\b/g;

// Números de tarjeta o cuenta (13–19 dígitos contiguos o agrupados en bloques de 4)
const LONG_DIGIT_SEQ_RE = /\b(?:\d[\s-]?){12,23}\d\b/g;

// Tarjetas enmascaradas tipo 416598******2301, **4493*, 4165 98** **** 2301, Tarjeta: **1234
const MASKED_CARD_RE =
  /(?:\b\d{4,6}[\s-]?[*xX•]{2,8}[\s-]?[*xX•\s-]{0,6}\d{2,4}\b|\*{2,}\d{3,6}\*?|\b(?:tarjeta|card)\s*[:=-]?\s*[*xX•]{2,6}\d{3,4}\b)/gi;

// DNI / NIE / CIF español
const ES_ID_RE =
  /\b(?:\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJKLMNPQRSUVW]\d{7}[0-9A-J])\b/gi;

// Emails
const EMAIL_RE = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi;

// Teléfonos (españoles 6/7/8/9xxxxxxxx con o sin +34/0034 o internacionales +cc ...)
const PHONE_RE =
  /(?:\b(?:\+|00)34[\s.-]?[6789]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b|\b[6789]\d{2}[\s.-]\d{3}[\s.-]\d{3}\b|\b(?<![\d.,])[6789]\d{8}(?![\d.,])\b|\+\d{1,3}[\s.-]\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b)/g;

// BIC / SWIFT junto a etiqueta
const BIC_RE = /\b(BIC|SWIFT)\s*[:=-]?\s*[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b/gi;

// Etiquetas explícitas de titular / ordenante / beneficiario / pagador
const HOLDER_LABEL_RE =
  /\b(titular|ordenante|beneficiario|pagador|destinatario|a\s+favor\s+de|account\s+holder)\s*[:=-]\s*[^\n;|,]{2,60}/gi;

// Palabras comerciales / bancarias que NO deben ocultarse tras "Transferencia / To / From / De:"
const COMMERCIAL_ALLOWLIST = new Set([
  'revolut',
  'bbva',
  'santander',
  'caixa',
  'caixabank',
  'imagin',
  'sabadell',
  'bankinter',
  'ing',
  'openbank',
  'n26',
  'wise',
  'paypal',
  'amazon',
  'apple',
  'google',
  'netflix',
  'spotify',
  'disney',
  'hbo',
  'mercadona',
  'lidl',
  'aldi',
  'carrefour',
  'alcampo',
  'dia',
  'costco',
  'ahorramas',
  'supercor',
  'corte',
  'iberdrola',
  'endesa',
  'naturgy',
  'repsol',
  'vodafone',
  'movistar',
  'digi',
  'orange',
  'lowi',
  'pepephone',
  'o2',
  'masmovil',
  'yoigo',
  'pocket',
  'vault',
  'boveda',
  'bolsillo',
  'hucha',
  'ahorro',
  'ahorros',
  'cuenta',
  'conjunta',
  'propia',
  'tarjeta',
  'nomina',
  'fondo',
  'comun',
  'flexible',
  'cash',
  'revpoints',
  'cetelem',
  'cofidis',
  'wizink',
  'klarna',
  'sequra',
  'aplazame',
  'oney',
  'seguro',
  'seguros',
  'comunidad',
  'alquiler',
  'hacienda',
  'seguridad',
  'social',
  'tgss',
  'aeat',
  'ayuntamiento',
  'dgt',
  'correos',
  'renfe',
  'metro',
  'emt',
  'uber',
  'cabify',
  'glovo',
  'just',
  'eat',
  'ikea',
  'leroy',
  'merlin',
  'zara',
  'decathlon',
  'el',
  'la',
  'de',
  'del',
  'en',
  'sl',
  'sa',
  'slu',
  'srl',
  'ltd',
  'gmbh',
  'uab',
  'inc',
  'corp',
  'persona',
  'titular',
  'oculto',
]);

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function looksLikePersonalName(candidate: string): boolean {
  const clean = candidate.replace(/\[.*?\]/g, '').trim();
  if (!clean) return false;
  if (/^\d/.test(clean)) return false;
  const words = clean.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length === 0 || words.length > 5) return false;
  // Si contiene palabras puramente comerciales/bancarias, conservarlo
  for (const w of words) {
    const norm = normalizeToken(w);
    if (!norm) continue;
    if (COMMERCIAL_ALLOWLIST.has(norm)) return false;
  }
  // Si contiene sufijos societarios o abreviaturas de empresa, conservarlo
  if (/\b(S\.?L\.?U?\.?|S\.?A\.?|GmbH|Ltd|Inc|Corp|B\.?V\.?|UAB|Tienda|Market|Farmacia|Clinica|Clínica|Fruteria|Frutería|Panaderia|Panadería|Restaurante|Cafeteria|Cafetería|Hotel|Parking|Gasolinera|Estacion|Estación)\b/i.test(clean)) {
    return false;
  }
  // Al menos una palabra alfabética de >= 3 letras
  return words.some((w) => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]{3,}$/.test(w));
}

// Prefijos bancarios habituales seguidos de un nombre de persona
const TRANSFER_NAME_PREFIX_RE =
  /(\b(?:transferencia(?:\s+(?:recibida|realizada|enviada|inmediata|sepa))?\s+(?:a|de|para|desde)|bizum(?:\s+(?:enviado|recibido))?\s+(?:a|de|para)|pago\s+(?:a|de)|recarga\s+de|transfer\s+(?:to|from)|sent\s+to|received\s+from|money\s+received\s+from|(?:para|de|from|to)\s*:))\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]{1,}(?:\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]{1,}){0,4})/gi;

// "To Nombre Apellido" / "From Nombre Apellido" / "De Nombre Apellido" (2-4 palabras)
const MULTIWORD_PERSON_PREFIX_RE =
  /(^|\s)((?:to|from|de)\s+)([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}(?:\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}){1,4})(?=\s|$|[.,;|•])/gi;

function buildPrivateTermsRegex(extraPrivateTerms: string[]): RegExp | null {
  const expanded = new Set<string>();
  for (const raw of extraPrivateTerms) {
    const trimmed = raw.trim();
    if (trimmed.length < 3) continue;
    expanded.add(trimmed);
    const parts = trimmed.split(/\s+/).filter((p) => p.length >= 4);
    for (const part of parts) {
      const norm = normalizeToken(part);
      if (norm && !COMMERCIAL_ALLOWLIST.has(norm)) {
        expanded.add(part);
      }
    }
  }
  if (expanded.size === 0) return null;
  const sorted = Array.from(expanded).sort((a, b) => b.length - a.length);
  return new RegExp(
    `(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(?:${sorted.map(escapeRegExp).join('|')})(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])`,
    'gi'
  );
}

/**
 * Sanitiza texto financiero en cliente antes de mostrar, guardar o exportar:
 * oculta IBAN, CCC, tarjetas (completas o enmascaradas), DNI/NIE/CIF, emails,
 * teléfonos, BIC/SWIFT, etiquetas de titular y nombres propios en transferencias/Bizum.
 */
export function sanitizeFinanceText(
  raw: string,
  options?: SanitizeOptions
): SanitizeResult {
  if (!raw) return { text: '', redactedCount: 0, types: [] };

  const strictNames = options?.strictPersonalNames ?? true;
  let text = raw;
  let redactedCount = 0;
  const typesSet = new Set<string>();

  text = text.replace(HOLDER_LABEL_RE, (match, label: string) => {
    if (match.includes('[OCULTO]') || match.includes('[TITULAR]')) return match;
    redactedCount++;
    typesSet.add('titular');
    return `${label}: [OCULTO]`;
  });

  text = text.replace(BIC_RE, (match, label: string) => {
    if (match.includes('[OCULTO]')) return match;
    redactedCount++;
    typesSet.add('IBAN');
    return `${label} [OCULTO]`;
  });

  text = text.replace(IBAN_STRICT_RE, (match) => {
    const compact = match.replace(/[\s-]/g, '');
    if (compact.length < 15 || compact.length > 38) return match;
    if (!/\d{4,}/.test(compact)) return match;
    redactedCount++;
    typesSet.add('IBAN');
    return '[IBAN]';
  });

  text = text.replace(IBAN_GENERIC_RE, (match) => {
    const compact = match.replace(/[\s-]/g, '');
    if (compact.length < 15 || compact.length > 34) return match;
    if (!/\d{6,}/.test(compact)) return match;
    redactedCount++;
    typesSet.add('IBAN');
    return '[IBAN]';
  });

  text = text.replace(EMAIL_RE, () => {
    redactedCount++;
    typesSet.add('email');
    return '[EMAIL]';
  });

  text = text.replace(ES_ID_RE, () => {
    redactedCount++;
    typesSet.add('DNI/NIE');
    return '[DOC]';
  });

  text = text.replace(MASKED_CARD_RE, () => {
    redactedCount++;
    typesSet.add('tarjeta');
    return '[TARJETA]';
  });

  text = text.replace(CCC_20_RE, () => {
    redactedCount++;
    typesSet.add('cuenta');
    return '[CUENTA]';
  });

  text = text.replace(PHONE_RE, (match) => {
    // Evitar confundir fechas tipo 2026-12-30
    if (/^\d{4}-\d{2}-\d{2}$/.test(match.trim())) return match;
    redactedCount++;
    typesSet.add('teléfono');
    return '[TELÉFONO]';
  });

  text = text.replace(LONG_DIGIT_SEQ_RE, (match) => {
    const trimmed = match.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return match;
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 13) return match;
    redactedCount++;
    typesSet.add(digits.length <= 19 ? 'tarjeta' : 'cuenta');
    return digits.length <= 19 ? '[TARJETA]' : '[CUENTA]';
  });

  if (options?.extraPrivateTerms && options.extraPrivateTerms.length > 0) {
    const termsRe = buildPrivateTermsRegex(options.extraPrivateTerms);
    if (termsRe) {
      text = text.replace(termsRe, () => {
        redactedCount++;
        typesSet.add('titular');
        return '[TITULAR]';
      });
    }
  }

  if (strictNames) {
    text = text.replace(TRANSFER_NAME_PREFIX_RE, (full, prefix: string, candidate: string) => {
      if (!looksLikePersonalName(candidate)) return full;
      redactedCount++;
      typesSet.add('persona');
      return `${prefix} [persona]`;
    });

    text = text.replace(
      MULTIWORD_PERSON_PREFIX_RE,
      (full, lead: string, prefix: string, candidate: string) => {
        if (!looksLikePersonalName(candidate)) return full;
        redactedCount++;
        typesSet.add('persona');
        return `${lead}${prefix}[persona]`;
      }
    );
  }

  return {
    text: text.replace(/\s+/g, ' ').trim(),
    redactedCount,
    types: Array.from(typesSet),
  };
}

/**
 * Audita textos financieros ya sanitizados para confirmar 0 fugas de PII antes de guardar.
 */
export function auditFinancialTextsForPii(
  texts: string[],
  extraPrivateTerms: string[] = []
): PiiAuditReport {
  const counts = {
    iban: 0,
    cardOrAccount: 0,
    docId: 0,
    email: 0,
    phone: 0,
    personalLabel: 0,
  };

  const termsRe = extraPrivateTerms.length > 0 ? buildPrivateTermsRegex(extraPrivateTerms) : null;

  for (const raw of texts) {
    if (!raw) continue;
    const text = String(raw);

    if (new RegExp(IBAN_STRICT_RE.source, 'i').test(text) || new RegExp(IBAN_GENERIC_RE.source, 'i').test(text)) {
      counts.iban++;
    }
    if (
      new RegExp(CCC_20_RE.source).test(text) ||
      new RegExp(MASKED_CARD_RE.source, 'i').test(text) ||
      Array.from(text.matchAll(new RegExp(LONG_DIGIT_SEQ_RE.source, 'g'))).some(
        (m) => m[0].replace(/\D/g, '').length >= 13 && !/^\d{4}-\d{2}-\d{2}$/.test(m[0].trim())
      )
    ) {
      counts.cardOrAccount++;
    }
    if (new RegExp(ES_ID_RE.source, 'i').test(text)) {
      counts.docId++;
    }
    if (new RegExp(EMAIL_RE.source, 'i').test(text)) {
      counts.email++;
    }
    if (new RegExp(PHONE_RE.source).test(text)) {
      counts.phone++;
    }
    const holderHit =
      new RegExp(HOLDER_LABEL_RE.source, 'i').test(text) &&
      !/\[(?:OCULTO|TITULAR)\]/i.test(text);
    const termHit = termsRe ? new RegExp(termsRe.source, 'i').test(text) : false;
    if (holderHit || termHit) {
      counts.personalLabel++;
    }
  }

  const totalHits =
    counts.iban +
    counts.cardOrAccount +
    counts.docId +
    counts.email +
    counts.phone +
    counts.personalLabel;

  return {
    clean: totalHits === 0,
    totalHits,
    counts,
  };
}
