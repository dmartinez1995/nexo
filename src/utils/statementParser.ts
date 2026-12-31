import { isCostcoStore } from '../data/stores';
import type {
  Expense,
  ExpenseCategory,
  ExpenseFundingSource,
  ExpenseScope,
  ExpenseSubcategory,
  MerchantRule,
  ReimbursementMode,
  SplitType,
  UserId,
} from '../types/nexo';
import {
  classifyMerchantLocal,
  suggestLikelyHousehold,
  type ClassificationSource,
} from './merchantIntelligence';
import { sanitizeFinanceText } from './privacySanitizer';

export type StatementFormat = 'iso' | 'revolut' | 'bbva' | 'generic';

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
  delimiter: string;
  format: StatementFormat;
}

export interface ColumnMapping {
  date: number;
  title: number;
  amount: number;
  outflow: number;
  inflow: number;
  category: number;
  merchant: number;
  paidBy: number;
  type: number;
}

export interface ExpenseImportDraft {
  id: string;
  include: boolean;
  /** YYYY-MM-DD o '' si no pudo parsearse (nunca se rellena con la fecha de hoy). */
  date: string;
  rawDate?: string;
  dateInvalid: boolean;
  title: string;
  /** Importe siempre positivo en € (o divisa). */
  amount: number;
  direction: 'expense' | 'income';
  category: ExpenseCategory;
  subcategory: ExpenseSubcategory;
  merchant: string;
  paidBy: UserId;
  splitType: SplitType;
  fundingSource: ExpenseFundingSource;
  expenseScope: ExpenseScope;
  reimbursementMode: ReimbursementMode;
  classificationSource: ClassificationSource;
  likelyHousehold: boolean;
  countsTowardWaterfall: boolean;
  isCostco: boolean;
  prorateMonths: number;
  redactions: number;
  isInternalTransfer?: boolean;
  possibleDuplicate?: boolean;
  duplicateReason?: 'exact' | 'fuzzy_window' | 'cross_account_mirror';
  duplicateMatchTitle?: string;
}

export interface ImportSummary {
  format: StatementFormat;
  formatLabel: string;
  dateMin: string | null;
  dateMax: string | null;
  expenseCount: number;
  incomeCount: number;
  outflowTotal: number;
  inflowTotal: number;
  invalidDateCount: number;
  duplicateCount: number;
  internalCount: number;
  totalRedactions: number;
}

const SPANISH_MONTHS: Record<string, string> = {
  ene: '01',
  enero: '01',
  jan: '01',
  feb: '02',
  febrero: '02',
  mar: '03',
  marzo: '03',
  abr: '04',
  abril: '04',
  apr: '04',
  may: '05',
  mayo: '05',
  jun: '06',
  junio: '06',
  jul: '07',
  julio: '07',
  ago: '08',
  agosto: '08',
  aug: '08',
  sep: '09',
  sept: '09',
  septiembre: '09',
  set: '09',
  oct: '10',
  octubre: '10',
  nov: '11',
  noviembre: '11',
  dic: '12',
  diciembre: '12',
  dec: '12',
};

const DATE_TOKEN_RE =
  /(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:ene|enero|jan|feb|febrero|mar|marzo|abr|abril|apr|may|mayo|jun|junio|jul|julio|ago|agosto|aug|sept?|septiembre|set|oct|octubre|nov|noviembre|dic|diciembre|dec)\.?\s+\d{2,4})/i;

const BBVA_FOOTER_RE =
  /BANCO BILBAO VIZCAYA|ARGENTARIA|REGISTRO MERCANTIL|NIF\s+[A-Z]-?\d|Página\s+\d+\s+de\s+\d+|^\s*\d{1,3}\/\d{1,3}\s*$/i;

export interface StatementParseOptions {
  memberNames?: string[];
  historicalOnly?: boolean;
  /** Invierte signo (+/-) para extractos de tarjetas de crédito que listan compras en positivo. */
  invertSigns?: boolean;
}

const INTERNAL_TRANSFER_RE =
  /(traspaso\s+programa\s+tu\s+cuenta|traspaso\s+a\s+tarjeta|traspaso\s+a\s+ahorro|traspaso\s+entre\s+cuentas|traspaso\s+interno|traspaso\s+a\s+revolut|traspaso\s+a\s+bbva|trp\s+redondeo|redondeo\s+tarjeta|trp\s+ahorro|ahorro\s+nomina|transferencia\s+a\s+revolut|transferencia\s+a\s+bbva|transferencia\s+a\s+cuenta\s+propia|transferencia\s+entre\s+cuentas|envio\s+a\s+cuenta\s+conjunta|cuenta\s+conjunta|fondo\s+comun|recarga\s+(?:de\s+|con\s+tarjeta|revolut)|top[\s-]?up\s+revolut|hucha\s+bbva|apartado\s+ahorro|mi\s+meta|cuenta\s+remunerada|cuenta\s+ahorro|fondos\s+flexibles|flexible\s+cash|revpoints|caja\s+fuerte|\bbolsillo\b|\bpocket\b|\bvault\b|\bboveda\b|pago\s+recibo\s+tarjeta|recibo\s+tarjeta|cargo\s+tarjeta|cuota\s+tarjeta|pago\s+tarjeta\s+credito|cargo\s+liquidacion\s+tarjeta|liquidacion\s+tarjeta|amortizacion\s+tarjeta|cambio\s+de\s+divisa|compra\s+de\s+divisa|venta\s+de\s+divisa|exchanged\s+to|desde\s+pocket|a\s+pocket|to\s+pocket|from\s+pocket|to\s+vault|from\s+vault)/i;

const FORMAT_LABELS: Record<StatementFormat, string> = {
  revolut: 'Revolut',
  bbva: 'BBVA',
  iso: 'Nexo / ISO normalizado',
  generic: 'CSV / Extracto genérico',
};

export function getFormatLabel(format: StatementFormat): string {
  return FORMAT_LABELS[format];
}

function normHeader(h: string): string {
  return h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function isValidCalendarDate(y: number, m: number, d: number): boolean {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Parsea fechas ISO, españolas numéricas y españolas textuales SIN usar `new Date()`
 * como fallback. Devuelve `null` si la fecha es inválida o irreconocible.
 */
export function parseFlexibleDateStrict(raw: string): string | null {
  const clean = raw.trim().replace(/,+/g, ' ').replace(/\s+/g, ' ');
  if (!clean) return null;

  // ISO: YYYY-MM-DD (opcional hora detrás)
  const iso = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    if (isValidCalendarDate(y, m, d)) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Numérica española: DD/MM/YYYY o DD-MM-YYYY o DD/MM/YY
  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s+.*)?$/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const y = dmy[3].length === 2 ? Number(`20${dmy[3]}`) : Number(dmy[3]);
    if (isValidCalendarDate(y, m, d)) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Textual española: "31 dic 2024", "2 ene 2025", "1 sept 2026", "28 dic. 2026"
  const textMatch = clean.match(/^(\d{1,2})\s+(?:de\s+)?([a-záéíóú]+)\.?\s+(?:de\s+)?(\d{2,4})$/i);
  if (textMatch) {
    const d = Number(textMatch[1]);
    const monKey = normHeader(textMatch[2]);
    const mStr = SPANISH_MONTHS[monKey];
    const y = textMatch[3].length === 2 ? Number(`20${textMatch[3]}`) : Number(textMatch[3]);
    if (mStr && isValidCalendarDate(y, Number(mStr), d)) {
      return `${String(y).padStart(4, '0')}-${mStr}-${String(d).padStart(2, '0')}`;
    }
  }

  return null;
}

function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/).find((l) => l.trim().length > 0) ?? '';
  const semis = (firstLine.match(/;/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis >= commas && semis > 0) return ';';
  return ',';
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function detectStatementFormatFromHeaders(headers: string[]): StatementFormat {
  const joined = headers.map(normHeader).join(' | ');
  if (
    /dinero saliente|dinero entrante|money out|money in/.test(joined) &&
    /fecha de la transaccion|descripcion|description/.test(joined)
  ) {
    return 'revolut';
  }
  if (/fechavalor/.test(joined) && /concepto/.test(joined) && /tipo/.test(joined)) {
    return 'iso';
  }
  if (/fecha valor/.test(joined) && /concepto/.test(joined) && /importe/.test(joined)) {
    return 'bbva';
  }
  if (/fecha/.test(joined) && /concepto/.test(joined) && /movimiento/.test(joined) && /disponible/.test(joined)) {
    return 'bbva';
  }
  if (/fecha/.test(joined) && /concepto/.test(joined) && /importe/.test(joined) && /saldo/.test(joined)) {
    return 'iso';
  }
  return 'generic';
}

export function parseCsvRaw(rawText: string): ParsedCsvTable {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { headers: [], rows: [], delimiter: ',', format: 'generic' };
  const delimiter = detectDelimiter(cleaned);
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !BBVA_FOOTER_RE.test(l));
  if (lines.length === 0) return { headers: [], rows: [], delimiter, format: 'generic' };

  const headers = splitCsvLine(lines[0], delimiter);
  const rows = lines.slice(1).map((line) => splitCsvLine(line, delimiter));
  const format = detectStatementFormatFromHeaders(headers);
  return { headers, rows, delimiter, format };
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    date: -1,
    title: -1,
    amount: -1,
    outflow: -1,
    inflow: -1,
    category: -1,
    merchant: -1,
    paidBy: -1,
    type: -1,
  };

  headers.forEach((h, idx) => {
    const n = normHeader(h);
    if (/(disponible|saldo|balance|divisa|currency|observaciones)/.test(n)) {
      return;
    }
    if (mapping.outflow === -1 && /(dinero\s*saliente|saliente|money\s*out|debito|cargo)/.test(n)) {
      mapping.outflow = idx;
    } else if (mapping.inflow === -1 && /(dinero\s*entrante|entrante|money\s*in|credito|abono)/.test(n)) {
      mapping.inflow = idx;
    } else if (
      mapping.date === -1 &&
      /(fecha\s*de\s*la\s*transaccion|^fecha$|date|operaci)/.test(n)
    ) {
      mapping.date = idx;
    } else if (
      mapping.title === -1 &&
      /(concepto|descrip|detalle|title|concept)/.test(n)
    ) {
      mapping.title = idx;
    } else if (mapping.amount === -1 && /(importe|monto|amount|total)/.test(n)) {
      mapping.amount = idx;
    } else if (mapping.type === -1 && /(^tipo$|^movimiento$)/.test(n)) {
      mapping.type = idx;
    } else if (mapping.category === -1 && /(categor|grupo)/.test(n)) {
      mapping.category = idx;
    } else if (mapping.merchant === -1 && /(comercio|tienda|merchant|establec)/.test(n)) {
      mapping.merchant = idx;
    } else if (mapping.paidBy === -1 && /(pagado|usuario|quien|payer)/.test(n)) {
      mapping.paidBy = idx;
    }
  });

  if (mapping.title === -1) {
    headers.forEach((h, idx) => {
      if (mapping.title === -1 && /movimiento/.test(normHeader(h))) mapping.title = idx;
    });
  }

  if (mapping.date === -1) {
    headers.forEach((h, idx) => {
      if (mapping.date === -1 && /fecha|valor/.test(normHeader(h))) mapping.date = idx;
    });
  }

  if (mapping.title === -1 && headers.length >= 2) {
    mapping.title = mapping.date === 0 ? 1 : 0;
  }
  if (mapping.amount === -1 && mapping.outflow === -1 && mapping.inflow === -1 && headers.length >= 2) {
    mapping.amount = headers.length - 1;
  }
  return mapping;
}

export function parseLocalizedAmount(raw: string): number | null {
  if (!raw) return null;
  let clean = raw.replace(/[€$£\sA-Za-z\u00A0]/g, '').trim();
  if (!clean) return null;
  const negative =
    clean.startsWith('-') ||
    clean.endsWith('-') ||
    (clean.startsWith('(') && clean.endsWith(')'));
  clean = clean.replace(/^[+-]/, '').replace(/[+-]$/, '').replace(/[()]/g, '');
  if (!clean) return null;

  const lastComma = clean.lastIndexOf(',');
  const lastDot = clean.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const decimals = clean.length - lastComma - 1;
    clean = decimals === 3 ? clean.replace(/,/g, '') : clean.replace(',', '.');
  } else if (lastDot > -1) {
    const decimals = clean.length - lastDot - 1;
    if (decimals === 3) clean = clean.replace(/\./g, '');
  }

  const num = Number(clean);
  if (!Number.isFinite(num) || num === 0) return null;
  return Math.round((negative ? -num : num) * 100) / 100;
}

export function guessExpenseCategory(text: string): ExpenseCategory {
  const n = normHeader(text);
  if (
    /(mercadona|carrefour|lidl|aldi|dia|alcampo|supercor|ahorramas|costco|fruteria|super|compra|panaderia|carniceria|hipercor|primaprix|bonarea)/.test(
      n
    )
  )
    return 'supermercado';
  if (/(alquiler|renta|hipoteca|comunidad|vivienda|inmobiliaria)/.test(n)) return 'alquiler';
  if (
    /(luz|iberdrola|endesa|naturgy|gas|agua|fibra|internet|digi|movistar|orange|vodafone|o2|lowi|electric|telefonia)/.test(
      n
    )
  )
    return 'suministros';
  if (
    /(cine|restaurante|bar|cafe|netflix|spotify|disney|hbo|ocio|teatro|uber eats|glovo|cena|viaje|hotel|ryanair|renfe|vueling|amazon|zara)/.test(
      n
    )
  )
    return 'ocio';
  return 'otros';
}

function normalizeCategoryInput(raw: string | undefined, concept: string): ExpenseCategory {
  const n = normHeader(raw ?? '');
  if (n.includes('super') || n.includes('mercado')) return 'supermercado';
  if (n.includes('alqui') || n.includes('rent')) return 'alquiler';
  if (n.includes('sumin') || n.includes('util')) return 'suministros';
  if (n.includes('ocio') || n.includes('leis')) return 'ocio';
  if (n === 'otros' || n === 'other') return 'otros';
  return guessExpenseCategory(concept);
}

export function isLikelyInternalTransfer(text: string): boolean {
  return INTERNAL_TRANSFER_RE.test(normHeader(text));
}

function isTransferToHouseholdMember(text: string, memberNames?: string[]): boolean {
  if (!memberNames || memberNames.length === 0) return false;
  const norm = normHeader(text);
  const hasTransferKeyword = /(transferencia|traspaso|bizum|envio|pago\s+a\b|\bto\s+|\ba\s+)/.test(norm);
  if (!hasTransferKeyword) return false;

  for (const rawName of memberNames) {
    const cleanFull = normHeader(rawName);
    if (cleanFull.length >= 3 && norm.includes(cleanFull)) return true;
    const tokens = cleanFull.split(/\s+/).filter((tok) => tok.length >= 3);
    for (const tok of tokens) {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`).test(norm)) return true;
    }
  }
  return false;
}

function buildDraft(params: {
  id: string;
  rawDate: string;
  rawTitle: string;
  rawMerchant?: string;
  rawCategory?: string;
  rawType?: string;
  signedAmount: number;
  paidBy: UserId;
  defaultFundingSource: ExpenseFundingSource;
  merchantRules?: MerchantRule[];
  options?: StatementParseOptions;
}): ExpenseImportDraft {
  const parsedDate = parseFlexibleDateStrict(params.rawDate);
  const dateInvalid = parsedDate === null;

  const sanitizeOpts = {
    strictPersonalNames: true,
    extraPrivateTerms: params.options?.memberNames,
  };
  const rawCombinedForInternal = `${params.rawTitle ?? ''} ${params.rawMerchant ?? ''} ${params.rawType ?? ''}`;
  const isInternal =
    isLikelyInternalTransfer(rawCombinedForInternal) ||
    isTransferToHouseholdMember(rawCombinedForInternal, params.options?.memberNames);

  const sTitle = sanitizeFinanceText(
    params.rawTitle || params.rawMerchant || params.rawType || 'Movimiento importado',
    sanitizeOpts
  );
  const sMerchant = sanitizeFinanceText(params.rawMerchant ?? '', sanitizeOpts);
  const cleanTitle = sTitle.text.replace(/\s+/g, ' ').trim();
  const fullText = `${cleanTitle} ${sMerchant.text}`;

  const localClass = classifyMerchantLocal(fullText, params.merchantRules ?? []);
  const explicitCat = params.rawCategory ? normHeader(params.rawCategory) : '';
  const hasExplicitCat =
    explicitCat.includes('super') ||
    explicitCat.includes('mercado') ||
    explicitCat.includes('alqui') ||
    explicitCat.includes('rent') ||
    explicitCat.includes('sumin') ||
    explicitCat.includes('util') ||
    explicitCat.includes('ocio') ||
    explicitCat.includes('leis');
  const category = hasExplicitCat
    ? normalizeCategoryInput(params.rawCategory, fullText)
    : localClass.category;
  const isCostco = localClass.isCostco || isCostcoStore(fullText);
  const effectiveSigned = params.options?.invertSigns
    ? -params.signedAmount
    : params.signedAmount;
  const direction: 'expense' | 'income' = effectiveSigned > 0 ? 'income' : 'expense';
  const countsTowardWaterfall =
    direction === 'expense' &&
    (typeof localClass.countsTowardWaterfall === 'boolean'
      ? localClass.countsTowardWaterfall
      : category === 'alquiler' || category === 'suministros');

  const likelyHousehold = suggestLikelyHousehold(fullText, category, localClass.subcategory);
  const historicalOnly = Boolean(params.options?.historicalOnly);
  const expenseScope: ExpenseScope =
    params.defaultFundingSource === 'joint'
      ? 'household'
      : historicalOnly
      ? 'personal'
      : localClass.source === 'rule'
      ? localClass.scope
      : likelyHousehold
      ? 'household'
      : 'personal';
  const reimbursementMode: ReimbursementMode = historicalOnly
    ? 'none'
    : params.defaultFundingSource === 'personal' && expenseScope === 'household'
    ? (localClass.reimbursementMode ?? 'extra')
    : 'none';

  return {
    id: params.id,
    include: direction === 'expense' && !isInternal && !dateInvalid,
    date: parsedDate ?? '',
    rawDate: params.rawDate || undefined,
    dateInvalid,
    title: cleanTitle.slice(0, 90) || 'Movimiento importado',
    amount: Math.abs(effectiveSigned),
    direction,
    category,
    subcategory: localClass.subcategory,
    merchant: (sMerchant.text || (isCostco ? 'Costco' : '') || (localClass.matchedLabel ?? '')).slice(0, 50),
    paidBy: params.paidBy,
    splitType: '50_50',
    fundingSource: params.defaultFundingSource,
    expenseScope,
    reimbursementMode,
    classificationSource: localClass.source,
    likelyHousehold,
    countsTowardWaterfall,
    isCostco,
    prorateMonths: isCostco ? 2 : 1,
    redactions: sTitle.redactedCount + sMerchant.redactedCount,
    isInternalTransfer: isInternal,
  };
}

export function mapCsvRowsToDrafts(
  rows: string[][],
  mapping: ColumnMapping,
  defaultPaidBy: UserId,
  _unusedFallbackISO?: string,
  defaultFundingSource: ExpenseFundingSource = 'joint',
  merchantRules: MerchantRule[] = [],
  options?: StatementParseOptions
): ExpenseImportDraft[] {
  const drafts = rows
    .map((row, idx): ExpenseImportDraft | null => {
      const rawTitle = (mapping.title >= 0 ? row[mapping.title] : '') ?? '';
      const rawMerchant = (mapping.merchant >= 0 ? row[mapping.merchant] : '') ?? '';
      const rawDate = (mapping.date >= 0 ? row[mapping.date] : '') ?? '';
      const rawCategory = (mapping.category >= 0 ? row[mapping.category] : undefined) ?? undefined;
      const rawType = normHeader((mapping.type >= 0 ? row[mapping.type] : '') ?? '');

      if (!rawTitle.trim() && !rawMerchant.trim() && !rawDate.trim()) return null;

      let signedAmt: number | null = null;
      if (mapping.outflow >= 0 || mapping.inflow >= 0) {
        const out = mapping.outflow >= 0 ? parseLocalizedAmount(row[mapping.outflow] ?? '') : null;
        const inc = mapping.inflow >= 0 ? parseLocalizedAmount(row[mapping.inflow] ?? '') : null;
        if (out !== null && Math.abs(out) >= 0.01) signedAmt = -Math.abs(out);
        else if (inc !== null && Math.abs(inc) >= 0.01) signedAmt = Math.abs(inc);
      }
      if (signedAmt === null && mapping.amount >= 0) {
        const parsed = parseLocalizedAmount(row[mapping.amount] ?? '');
        if (parsed !== null && Math.abs(parsed) >= 0.01) {
          signedAmt = parsed;
          if (/gasto|cargo|debito|salida/.test(rawType) && signedAmt > 0) signedAmt = -signedAmt;
          if (/ingreso|abono|entrada/.test(rawType) && signedAmt < 0) signedAmt = Math.abs(signedAmt);
        }
      }
      if (signedAmt === null) return null;

      const paidRaw = normHeader((mapping.paidBy >= 0 ? row[mapping.paidBy] : '') ?? '');
      const paidBy: UserId = paidRaw === 'b' ? 'B' : paidRaw === 'a' ? 'A' : defaultPaidBy;

      return buildDraft({
        id: `imp-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        rawDate,
        rawTitle,
        rawMerchant,
        rawCategory,
        rawType,
        signedAmount: signedAmt,
        paidBy,
        defaultFundingSource,
        merchantRules,
        options,
      });
    })
    .filter((d): d is ExpenseImportDraft => d !== null);

  return drafts;
}

function parseBbvaPdfText(
  rawText: string,
  defaultPaidBy: UserId,
  defaultFundingSource: ExpenseFundingSource,
  merchantRules: MerchantRule[] = [],
  options?: StatementParseOptions
): ExpenseImportDraft[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !BBVA_FOOTER_RE.test(l));

  const drafts: ExpenseImportDraft[] = [];
  const twoDateStartRe = /^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}\/\d{2}\/\d{4})\s*(.*)$/;
  const singleDateStartRe = /^(\d{2}\/\d{2}\/\d{4})\s+(.+)$/;
  const valueDatePrefixRe = /^FECHA\s+VALOR\s+\d{2}\/\d{2}\/\d{4}\s*/i;
  const amountTokenRe = /([+\-−–]?\s*\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*€/g;

  const blocks: { date: string; firstLine: string; extraLines: string[] }[] = [];
  let current: { date: string; firstLine: string; extraLines: string[] } | null = null;

  for (const line of lines) {
    if (
      /^(?:FECHA\s+(?:FECHA\s+VALOR|CONCEPTO)|ÚLTIMOS\s+MOVIMIENTOS|ULTIMOS\s+MOVIMIENTOS|SALDO\s+DISPONIBLE)/i.test(
        line
      )
    ) {
      continue;
    }
    if (valueDatePrefixRe.test(line)) {
      if (current) {
        const cleaned = line.replace(valueDatePrefixRe, '').trim();
        if (cleaned) current.extraLines.push(cleaned);
      }
      continue;
    }
    const m2 = line.match(twoDateStartRe);
    if (m2) {
      if (current) blocks.push(current);
      current = { date: m2[1], firstLine: m2[3] || '', extraLines: [] };
      continue;
    }
    const m1 = line.match(singleDateStartRe);
    if (m1) {
      if (current) blocks.push(current);
      current = { date: m1[1], firstLine: m1[2], extraLines: [] };
      continue;
    }
    if (current) {
      current.extraLines.push(line);
    }
  }
  if (current) blocks.push(current);

  blocks.forEach((blk, idx) => {
    // Buscar primero los importes en la línea principal del movimiento (Importe + Saldo al final)
    const firstMatches = Array.from(blk.firstLine.matchAll(amountTokenRe));
    const joinedAll = [blk.firstLine, ...blk.extraLines].join(' ').replace(/\s+/g, ' ').trim();
    const useMatches =
      firstMatches.length > 0 ? firstMatches : Array.from(joinedAll.matchAll(amountTokenRe));
    if (useMatches.length === 0) return;

    // En BBVA PDF vienen [Importe, Saldo] al final -> SIEMPRE tomar Importe (penúltimo), nunca Saldo
    const amtMatch = useMatches.length >= 2 ? useMatches[useMatches.length - 2] : useMatches[0];
    const cleanAmtStr = amtMatch[1].replace(/[−–]/g, '-').replace(/\s+/g, '');
    const parsedAmt = parseLocalizedAmount(cleanAmtStr);
    if (parsedAmt === null || Math.abs(parsedAmt) < 0.01) return;

    const conceptSource =
      firstMatches.length > 0
        ? blk.firstLine.slice(0, amtMatch.index).trim()
        : joinedAll.slice(0, amtMatch.index).trim();
    const rawType = blk.extraLines.join(' ').replace(/\s+/g, ' ').trim();
    const concept = conceptSource || rawType || 'Movimiento BBVA';

    drafts.push(
      buildDraft({
        id: `bbva-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        rawDate: blk.date,
        rawTitle: concept,
        rawType,
        signedAmount: parsedAmt,
        paidBy: defaultPaidBy,
        defaultFundingSource,
        merchantRules,
        options,
      })
    );
  });

  // BBVA lista en orden descendente -> invertir a cronológico ascendente
  return drafts.reverse();
}

function parseRevolutPdfText(
  rawText: string,
  defaultPaidBy: UserId,
  defaultFundingSource: ExpenseFundingSource,
  merchantRules: MerchantRule[] = [],
  options?: StatementParseOptions
): ExpenseImportDraft[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 0 &&
        !/^(Fecha de la transacción|Revolut Ltd|Revolut Bank UAB|Página\s+\d+|Resumen de saldo|Saldo inicial|Transacciones pendientes)/i.test(
          l
        )
    );

  const drafts: ExpenseImportDraft[] = [];
  const lineDateRe =
    /^(\d{1,2}\s+(?:ene|enero|feb|febrero|mar|marzo|abr|abril|may|mayo|jun|junio|jul|julio|ago|agosto|sept?|septiembre|set|oct|octubre|nov|noviembre|dic|diciembre)\.?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})[\t ]+(.*)$/i;
  const moneyRe = /([+-]?\s*\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*€/g;

  lines.forEach((line, idx) => {
    // Formato exacto separado por tabuladores emitido por pdfStatementReader.ts
    if (line.includes('\t')) {
      const parts = line.split('\t').map((p) => p.trim());
      if (parts.length >= 3) {
        const rawDate = parts[0];
        const concept = parts[1];
        const rawAmt = parts[2].replace(/[−–]/g, '-').replace(/€/g, '').replace(/\s+/g, '');
        const parsedAmt = parseLocalizedAmount(rawAmt);
        if (parsedAmt !== null && Math.abs(parsedAmt) >= 0.01) {
          drafts.push(
            buildDraft({
              id: `rev-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              rawDate,
              rawTitle: concept || 'Movimiento Revolut',
              signedAmount: parsedAmt,
              paidBy: defaultPaidBy,
              defaultFundingSource,
              merchantRules,
              options,
            })
          );
          return;
        }
      }
    }

    const m = line.match(lineDateRe);
    if (!m) return;
    const rawDate = m[1];
    const rest = m[2];
    const matches = Array.from(rest.matchAll(moneyRe));
    if (matches.length === 0) return;

    // En Revolut PDF suele haber [Saliente/Entrante, Saldo] al final de la línea
    const amountMatch = matches.length >= 2 ? matches[matches.length - 2] : matches[0];
    const rawToken = amountMatch[1].replace(/[−–]/g, '-').replace(/\s+/g, '');
    const hasExplicitSign = /^[+-]/.test(rawToken);
    const parsedAmt = parseLocalizedAmount(rawToken);
    if (parsedAmt === null || Math.abs(parsedAmt) < 0.01) return;

    const concept = rest
      .slice(0, amountMatch.index)
      .replace(DATE_TOKEN_RE, '')
      .replace(/\s+/g, ' ')
      .trim();

    let signedAmount = parsedAmt;
    if (!hasExplicitSign) {
      // Fallback solo para texto pegado manualmente sin tabuladores ni signo explícito
      const conceptNorm = normHeader(concept);
      const looksIncome =
        /^(transferencia de|transferencia recibida|abono|reembolso|devoluci|ingreso|recarga|pago recibido|recibido de|bizum recibido|nomina|intereses|cashback|de\s+|from\s+|money added|added from|top[\s-]?up by|refund|desde\s+pocket|desde\s+boveda|from\s+pocket|from\s+vault)/i.test(
          conceptNorm
        );
      signedAmount = looksIncome ? Math.abs(parsedAmt) : -Math.abs(parsedAmt);
    }

    drafts.push(
      buildDraft({
        id: `rev-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        rawDate,
        rawTitle: concept || 'Movimiento Revolut',
        signedAmount,
        paidBy: defaultPaidBy,
        defaultFundingSource,
        merchantRules,
        options,
      })
    );
  });

  return drafts;
}

/**
 * Extrae borradores de texto pegado o PDF extraído en local (Revolut, BBVA, ISO o genérico).
 * Nunca inventa la fecha de hoy si falta una fecha válida.
 */
export function parseStatementLines(
  rawText: string,
  defaultPaidBy: UserId,
  _unusedFallbackISO?: string,
  defaultFundingSource: ExpenseFundingSource = 'joint',
  merchantRules: MerchantRule[] = [],
  options?: StatementParseOptions
): { drafts: ExpenseImportDraft[]; totalRedactions: number; format: StatementFormat } {
  const norm = normHeader(rawText.slice(0, 2000));
  let format: StatementFormat = 'generic';
  let drafts: ExpenseImportDraft[] = [];

  const headerNorm = normHeader(rawText.slice(0, 350));
  if (
    rawText.includes('\t') ||
    /dinero saliente|dinero entrante|fecha de la transaccion|extracto de cuenta/.test(headerNorm)
  ) {
    format = 'revolut';
    drafts = parseRevolutPdfText(rawText, defaultPaidBy, defaultFundingSource, merchantRules, options);
  } else if (
    /ultimos movimientos|banco bilbao vizcaya|fecha concepto importe saldo/.test(headerNorm) ||
    /\d{2}\/\d{2}\/\d{4}\s+\d{2}\/\d{2}\/\d{4}/.test(rawText) ||
    /traspaso programa tu cuenta|abono de nomina|fecha valor/.test(norm)
  ) {
    format = 'bbva';
    drafts = parseBbvaPdfText(rawText, defaultPaidBy, defaultFundingSource, merchantRules, options);
  } else if (/revolut|dinero saliente|dinero entrante|fecha de la transaccion/.test(norm)) {
    format = 'revolut';
    drafts = parseRevolutPdfText(rawText, defaultPaidBy, defaultFundingSource, merchantRules, options);
  }

  // Fallback genérico línea a línea si no hubo coincidencia específica
  if (drafts.length === 0) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !BBVA_FOOTER_RE.test(l));

    lines.forEach((line, idx) => {
      const dateMatch = line.match(DATE_TOKEN_RE);
      const rawDate = dateMatch ? dateMatch[1] : '';
      const amountMatches = Array.from(
        line.matchAll(/[+-]?\d{1,3}(?:[.,]\d{3})*[.,]\d{2}\s*€?|\b\d+\s*€/g)
      );
      if (amountMatches.length === 0) return;

      const lastAmt = amountMatches[amountMatches.length - 1][0];
      const parsedAmt = parseLocalizedAmount(lastAmt);
      if (parsedAmt === null || Math.abs(parsedAmt) < 0.01) return;

      const concept = line
        .replace(dateMatch?.[0] ?? '', '')
        .replace(lastAmt, '')
        .replace(/[|;\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '')
        .trim();

      drafts.push(
        buildDraft({
          id: `line-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          rawDate,
          rawTitle: concept || 'Movimiento importado',
          signedAmount: parsedAmt,
          paidBy: defaultPaidBy,
          defaultFundingSource,
          merchantRules,
          options,
        })
      );
    });
  }

  const totalRedactions = drafts.reduce((acc, d) => acc + d.redactions, 0);
  return { drafts, totalRedactions, format };
}

const DEDUP_STOPWORDS = new Set([
  'pago', 'con', 'tarjeta', 'compra', 'en', 'de', 'del', 'la', 'el', 'los', 'las', 'por',
  'para', 'es', 'madrid', 'spain', 'espana', 'eur', 'movimiento', 'importado', 'bizum',
  'transferencia', 'recibo', 'cargo', 'the', 'at', 'to', 'from', 'payment', 'card',
]);

const MIRROR_TRANSFER_RE =
  /(traspaso|transferencia|recarga|top[\s-]?up|revolut|bbva|cuenta\s+conjunta|fondo\s+comun|recibo\s+tarjeta|liquidacion\s+tarjeta|cargo\s+tarjeta)/i;

function meaningfulTokens(text: string): Set<string> {
  const norm = normHeader(text).replace(/[^a-z0-9\s]/g, ' ');
  const out = new Set<string>();
  for (const w of norm.split(/\s+/)) {
    if (w.length < 2 || DEDUP_STOPWORDS.has(w)) continue;
    if (/^\d+$/.test(w)) continue;
    out.add(w);
  }
  return out;
}

function tokenSimilarity(a: string, b: string): number {
  const ta = meaningfulTokens(a);
  const tb = meaningfulTokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const tok of ta) {
    if (tb.has(tok)) inter++;
  }
  return (2 * inter) / (ta.size + tb.size); // Dice coefficient
}

function daysBetweenIso(isoA: string, isoB: string): number {
  const a = Date.parse(`${isoA}T00:00:00Z`);
  const b = Date.parse(`${isoB}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 9999;
  return Math.round(Math.abs(a - b) / 86_400_000);
}

/**
 * Deduplicación inteligente en 3 niveles:
 * 1. Exacto: misma fecha, importe ±0,02 € y título muy similar (Dice >= 0.70 o prefijo 16 chars).
 * 2. Ventana difusa (±2 días): captura desfases Fecha / Fecha valor entre Excel, PDF y bancos.
 * 3. Espejo entre cuentas (±3 días): detecta traspasos/recibos entre cuenta personal y conjunta.
 */
export function markPossibleDuplicates(
  drafts: ExpenseImportDraft[],
  existing: Expense[],
  _options?: { lastImportedDate?: string }
): ExpenseImportDraft[] {
  const indexed = existing.map((e) => ({
    date: e.date,
    amountCents: Math.round(e.amount * 100),
    title: e.title,
    normTitle16: normHeader(e.title).slice(0, 16),
    normMerchant: normHeader(e.merchant ?? ''),
    fundingSource: e.fundingSource ?? 'personal',
    hasMirrorKeyword: MIRROR_TRANSFER_RE.test(e.title),
  }));

  return drafts.map((d) => {
    if (!d.date) {
      return { ...d, possibleDuplicate: false, duplicateReason: undefined, duplicateMatchTitle: undefined };
    }
    const dCents = Math.round(d.amount * 100);
    const dNorm16 = normHeader(d.title).slice(0, 16);
    const dMerch = normHeader(d.merchant ?? '');
    const dHasMirror = MIRROR_TRANSFER_RE.test(d.title);

    let matchedReason: ExpenseImportDraft['duplicateReason'];
    let matchedTitle: string | undefined;

    for (const e of indexed) {
      if (Math.abs(e.amountCents - dCents) > 2) continue;
      const dayDiff = daysBetweenIso(d.date, e.date);
      if (dayDiff > 3) continue;

      if (dayDiff === 0) {
        if (
          (dNorm16.length >= 4 && dNorm16 === e.normTitle16) ||
          tokenSimilarity(d.title, e.title) >= 0.7
        ) {
          matchedReason = 'exact';
          matchedTitle = e.title;
          break;
        }
      }

      if (dayDiff <= 2 && !matchedReason) {
        const sameMerchant = dMerch.length >= 3 && e.normMerchant.length >= 3 && dMerch === e.normMerchant;
        if (sameMerchant || tokenSimilarity(d.title, e.title) >= 0.5) {
          matchedReason = 'fuzzy_window';
          matchedTitle = e.title;
        }
      }

      if (
        dayDiff <= 3 &&
        !matchedReason &&
        e.fundingSource !== d.fundingSource &&
        (dHasMirror || e.hasMirrorKeyword)
      ) {
        matchedReason = 'cross_account_mirror';
        matchedTitle = e.title;
      }
    }

    if (!matchedReason) {
      return { ...d, possibleDuplicate: false, duplicateReason: undefined, duplicateMatchTitle: undefined };
    }
    return {
      ...d,
      possibleDuplicate: true,
      duplicateReason: matchedReason,
      duplicateMatchTitle: matchedTitle,
      include: false,
    };
  });
}

export function summarizeImportDrafts(
  drafts: ExpenseImportDraft[],
  format: StatementFormat
): ImportSummary {
  let dateMin: string | null = null;
  let dateMax: string | null = null;
  let expenseCount = 0;
  let incomeCount = 0;
  let outflowCents = 0;
  let inflowCents = 0;
  let invalidDateCount = 0;
  let duplicateCount = 0;
  let internalCount = 0;
  let totalRedactions = 0;

  for (const d of drafts) {
    totalRedactions += d.redactions;
    if (d.dateInvalid || !d.date) {
      invalidDateCount++;
    } else {
      if (!dateMin || d.date < dateMin) dateMin = d.date;
      if (!dateMax || d.date > dateMax) dateMax = d.date;
    }
    if (d.possibleDuplicate) duplicateCount++;
    if (d.isInternalTransfer) internalCount++;
    if (d.direction === 'income') {
      incomeCount++;
      inflowCents += Math.round(d.amount * 100);
    } else {
      expenseCount++;
      outflowCents += Math.round(d.amount * 100);
    }
  }

  return {
    format,
    formatLabel: getFormatLabel(format),
    dateMin,
    dateMax,
    expenseCount,
    incomeCount,
    outflowTotal: outflowCents / 100,
    inflowTotal: inflowCents / 100,
    invalidDateCount,
    duplicateCount,
    internalCount,
    totalRedactions,
  };
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSanitizedExpensesCsv(
  expenses: Expense[],
  userNames: Record<UserId, string>
): string {
  const headers = [
    'fecha',
    'concepto',
    'importe',
    'categoria',
    'subcategoria',
    'comercio',
    'pagado_por',
    'origen',
    'ambito',
    'reembolso',
    'en_cascada_fijos',
    'reparto',
    'porcentaje_a',
    'costco',
    'meses_prorrateo',
    'liquidacion',
  ];

  const rows = expenses.map((e) => {
    const cleanTitle = sanitizeFinanceText(e.title).text;
    const cleanMerchant = sanitizeFinanceText(e.merchant ?? '').text;
    return [
      e.date,
      cleanTitle,
      e.amount.toFixed(2).replace('.', ','),
      e.category,
      e.subcategory ?? '',
      cleanMerchant,
      e.fundingSource === 'joint' ? 'Cuenta conjunta (ambos)' : (userNames[e.paidBy] ?? e.paidBy),
      e.fundingSource ?? 'personal',
      e.expenseScope ?? 'household',
      e.reimbursementMode ?? 'none',
      e.countsTowardWaterfall ? 'si' : 'no',
      e.splitType,
      e.splitPercentA,
      e.isCostco ? 'si' : 'no',
      e.prorateMonths ?? 1,
      e.isSettlement ? 'si' : 'no',
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  return `\uFEFF${[headers.join(';'), ...rows].join('\n')}`;
}

export function exportSanitizedExpensesJson(expenses: Expense[]): string {
  const sanitized = expenses.map((e) => ({
    id: e.id,
    date: e.date,
    title: sanitizeFinanceText(e.title).text,
    amount: e.amount,
    category: e.category,
    subcategory: e.subcategory ?? undefined,
    merchant: sanitizeFinanceText(e.merchant ?? '').text || undefined,
    paidBy: e.paidBy,
    fundingSource: e.fundingSource ?? 'personal',
    expenseScope: e.expenseScope ?? 'household',
    reimbursementMode: e.reimbursementMode ?? 'none',
    reimbursementStatus: e.reimbursementStatus ?? 'none',
    deductMonth: e.deductMonth ?? undefined,
    countsTowardWaterfall: Boolean(e.countsTowardWaterfall),
    splitType: e.splitType,
    splitPercentA: e.splitPercentA,
    isSettlement: Boolean(e.isSettlement),
    isCostco: Boolean(e.isCostco),
    prorateMonths: e.prorateMonths ?? 1,
    note: e.note ? sanitizeFinanceText(e.note).text : undefined,
  }));
  return JSON.stringify(
    { exportedAt: new Date().toISOString(), sanitized: true, expenses: sanitized },
    null,
    2
  );
}
