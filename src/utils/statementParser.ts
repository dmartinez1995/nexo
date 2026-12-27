import { isCostcoStore } from '../data/stores';
import type { Expense, ExpenseCategory, SplitType, UserId } from '../types/nexo';
import { sanitizeFinanceText } from './privacySanitizer';

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
  delimiter: string;
}

export interface ColumnMapping {
  date: number;
  title: number;
  amount: number;
  category: number;
  merchant: number;
  paidBy: number;
}

export interface ExpenseImportDraft {
  id: string;
  include: boolean;
  date: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  merchant: string;
  paidBy: UserId;
  splitType: SplitType;
  isCostco: boolean;
  prorateMonths: number;
  redactions: number;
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

export function parseCsvRaw(rawText: string): ParsedCsvTable {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { headers: [], rows: [], delimiter: ',' };
  const delimiter = detectDelimiter(cleaned);
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [], delimiter };

  const headers = splitCsvLine(lines[0], delimiter);
  const rows = lines.slice(1).map((line) => splitCsvLine(line, delimiter));
  return { headers, rows, delimiter };
}

function normHeader(h: string): string {
  return h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    date: -1,
    title: -1,
    amount: -1,
    category: -1,
    merchant: -1,
    paidBy: -1,
  };

  headers.forEach((h, idx) => {
    const n = normHeader(h);
    if (mapping.date === -1 && /(fecha|date|f\.?\s*valor|operaci)/.test(n)) mapping.date = idx;
    else if (
      mapping.title === -1 &&
      /(concepto|descrip|detalle|movimiento|title|concept)/.test(n)
    )
      mapping.title = idx;
    else if (mapping.amount === -1 && /(importe|monto|amount|total|cargo|eur|€)/.test(n))
      mapping.amount = idx;
    else if (mapping.category === -1 && /(categor|tipo|grupo)/.test(n)) mapping.category = idx;
    else if (mapping.merchant === -1 && /(comercio|tienda|merchant|establec)/.test(n))
      mapping.merchant = idx;
    else if (mapping.paidBy === -1 && /(pagado|usuario|quien|payer)/.test(n)) mapping.paidBy = idx;
  });

  if (mapping.title === -1 && headers.length >= 2) mapping.title = mapping.date === 0 ? 1 : 0;
  if (mapping.amount === -1 && headers.length >= 2) mapping.amount = headers.length - 1;
  return mapping;
}

export function parseLocalizedAmount(raw: string): number | null {
  if (!raw) return null;
  let clean = raw.replace(/[€$£\sA-Za-z]/g, '').trim();
  if (!clean) return null;
  const negative = clean.startsWith('-') || (clean.startsWith('(') && clean.endsWith(')'));
  clean = clean.replace(/^[+-]/, '').replace(/[()]/g, '');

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

export function parseFlexibleDate(raw: string, fallbackISO: string): string {
  const clean = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const d = dmy[1].padStart(2, '0');
    const m = dmy[2].padStart(2, '0');
    const y = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${y}-${m}-${d}`;
  }
  return fallbackISO;
}

export function guessExpenseCategory(text: string): ExpenseCategory {
  const n = normHeader(text);
  if (
    /(mercadona|carrefour|lidl|aldi|dia|alcampo|supercor|ahorramas|costco|fruteria|super|compra|panaderia|carniceria|hipercor)/.test(
      n
    )
  )
    return 'supermercado';
  if (/(alquiler|renta|hipoteca|comunidad|vivienda)/.test(n)) return 'alquiler';
  if (/(luz|iberdrola|endesa|naturgy|gas|agua|fibra|internet|digi|movistar|orange|vodafone|electric)/.test(n))
    return 'suministros';
  if (/(cine|restaurante|bar|cafe|netflix|spotify|disney|hbo|ocio|teatro|uber eats|glovo|cena|viaje|hotel)/.test(
    n
  ))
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

export function mapCsvRowsToDrafts(
  rows: string[][],
  mapping: ColumnMapping,
  defaultPaidBy: UserId,
  fallbackDateISO: string
): ExpenseImportDraft[] {
  return rows
    .map((row, idx): ExpenseImportDraft | null => {
      const rawTitle = (mapping.title >= 0 ? row[mapping.title] : '') ?? '';
      const rawMerchant = (mapping.merchant >= 0 ? row[mapping.merchant] : '') ?? '';
      const rawAmt = (mapping.amount >= 0 ? row[mapping.amount] : '') ?? '';
      const parsedAmt = parseLocalizedAmount(rawAmt);
      if (parsedAmt === null || Math.abs(parsedAmt) < 0.01) return null;

      const sTitle = sanitizeFinanceText(rawTitle || rawMerchant || 'Movimiento importado');
      const sMerchant = sanitizeFinanceText(rawMerchant);
      const fullText = `${sTitle.text} ${sMerchant.text}`;
      const isCostco = isCostcoStore(fullText);
      const paidRaw = normHeader((mapping.paidBy >= 0 ? row[mapping.paidBy] : '') ?? '');
      const paidBy: UserId = paidRaw === 'b' ? 'B' : paidRaw === 'a' ? 'A' : defaultPaidBy;

      return {
        id: `imp-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        include: true,
        date:
          mapping.date >= 0 && row[mapping.date]
            ? parseFlexibleDate(row[mapping.date], fallbackDateISO)
            : fallbackDateISO,
        title: sTitle.text.slice(0, 80),
        amount: Math.abs(parsedAmt),
        category: normalizeCategoryInput(
          mapping.category >= 0 ? row[mapping.category] : undefined,
          fullText
        ),
        merchant: sMerchant.text.slice(0, 50),
        paidBy,
        splitType: '50_50',
        isCostco,
        prorateMonths: isCostco ? 2 : 1,
        redactions: sTitle.redactedCount + sMerchant.redactedCount,
      };
    })
    .filter((d): d is ExpenseImportDraft => d !== null);
}

/**
 * Extrae borradores de líneas pegadas de una factura o estado de cuenta
 * (sin enviar datos a ningún servidor ni API bancaria).
 */
export function parseStatementLines(
  rawText: string,
  defaultPaidBy: UserId,
  fallbackDateISO: string
): { drafts: ExpenseImportDraft[]; totalRedactions: number } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let totalRedactions = 0;
  const drafts: ExpenseImportDraft[] = [];

  lines.forEach((line, idx) => {
    const sanitized = sanitizeFinanceText(line);
    totalRedactions += sanitized.redactedCount;
    const text = sanitized.text;

    const dateMatch = text.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/);
    const dateISO = dateMatch ? parseFlexibleDate(dateMatch[1], fallbackDateISO) : fallbackDateISO;

    const amountMatches = Array.from(text.matchAll(/-?\d{1,3}(?:[.,]\d{3})*[.,]\d{2}\s*€?|\b\d+\s*€/g));
    if (amountMatches.length === 0) return;

    const lastAmt = amountMatches[amountMatches.length - 1][0];
    const parsedAmt = parseLocalizedAmount(lastAmt);
    if (parsedAmt === null || Math.abs(parsedAmt) < 0.01) return;

    let concept = text
      .replace(dateMatch?.[0] ?? '', '')
      .replace(lastAmt, '')
      .replace(/[|;\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '')
      .trim();

    if (!concept) concept = 'Gasto importado';
    const isCostco = isCostcoStore(concept);

    drafts.push({
      id: `line-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      include: true,
      date: dateISO,
      title: concept.slice(0, 80),
      amount: Math.abs(parsedAmt),
      category: guessExpenseCategory(concept),
      merchant: isCostco ? 'Costco' : '',
      paidBy: defaultPaidBy,
      splitType: '50_50',
      isCostco,
      prorateMonths: isCostco ? 2 : 1,
      redactions: sanitized.redactedCount,
    });
  });

  return { drafts, totalRedactions };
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
    'comercio',
    'pagado_por',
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
      cleanMerchant,
      userNames[e.paidBy] ?? e.paidBy,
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
    merchant: sanitizeFinanceText(e.merchant ?? '').text || undefined,
    paidBy: e.paidBy,
    splitType: e.splitType,
    splitPercentA: e.splitPercentA,
    isSettlement: Boolean(e.isSettlement),
    isCostco: Boolean(e.isCostco),
    prorateMonths: e.prorateMonths ?? 1,
    note: e.note ? sanitizeFinanceText(e.note).text : undefined,
  }));
  return JSON.stringify({ exportedAt: new Date().toISOString(), sanitized: true, expenses: sanitized }, null, 2);
}
