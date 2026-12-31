export interface XlsxReadResult {
  headers: string[];
  rows: string[][];
  sheetRowCount: number;
  headerRowIndex: number;
}

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;

const HEADER_KEYWORDS = [
  'fecha',
  'concepto',
  'movimiento',
  'importe',
  'saldo',
  'disponible',
  'descripcion',
  'descripción',
  'dinero saliente',
  'dinero entrante',
  'amount',
  'date',
  'description',
];

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8').decode(bytes);
}

function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&');
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Este navegador no soporta lectura directa de archivos Excel (.xlsx).');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  void writer.write(copy);
  void writer.close();

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Descomprime entradas específicas de un ZIP (.xlsx) 100% en memoria en el navegador,
 * sin dependencias externas ni subir el archivo a ningún servidor.
 */
async function readZipEntries(
  buffer: ArrayBuffer,
  predicate: (name: string) => boolean
): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Buscar End of Central Directory (hasta 65KB desde el final)
  const minOffset = Math.max(0, bytes.length - 65558);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('El archivo no es un Excel (.xlsx) válido.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const result = new Map<string, Uint8Array>();

  let pos = cdOffset;
  for (let i = 0; i < totalEntries && pos + 46 <= bytes.length; i++) {
    if (view.getUint32(pos, true) !== CD_SIG) break;
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const name = decodeUtf8(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (!predicate(name)) continue;
    if (localHeaderOffset + 30 > bytes.length) continue;
    if (view.getUint32(localHeaderOffset, true) !== LFH_SIG) continue;

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const slice = bytes.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) {
      result.set(name, slice);
    } else if (method === 8) {
      result.set(name, await inflateRawBytes(slice));
    }
  }

  return result;
}

function colLettersToIndex(cellRef: string): number {
  let idx = 0;
  for (let i = 0; i < cellRef.length; i++) {
    const code = cellRef.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      idx = idx * 26 + (code - 64);
    } else if (code >= 97 && code <= 122) {
      idx = idx * 26 + (code - 96);
    } else {
      break;
    }
  }
  return Math.max(0, idx - 1);
}

function parseSharedStringsXml(xml: string): string[] {
  const strings: string[] = [];
  const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
  let m: RegExpExecArray | null;
  while ((m = siRe.exec(xml)) !== null) {
    const inner = m[1];
    let text = '';
    tRe.lastIndex = 0;
    let tm: RegExpExecArray | null;
    while ((tm = tRe.exec(inner)) !== null) {
      text += unescapeXml(tm[1]);
    }
    strings.push(text);
  }
  return strings;
}

function parseSheetRowsXml(xml: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = [];
  const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  const refAttrRe = /\br="([A-Z]+\d+)"/i;
  const typeAttrRe = /\bt="([^"]+)"/i;
  const valRe = /<v\b[^>]*>([\s\S]*?)<\/v>/;
  const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;

  let rm: RegExpExecArray | null;
  while ((rm = rowRe.exec(xml)) !== null) {
    const rowBody = rm[1];
    const rowMap = new Map<number, string>();
    let maxCol = -1;
    let fallbackCol = 0;

    cellRe.lastIndex = 0;
    let cm: RegExpExecArray | null;
    while ((cm = cellRe.exec(rowBody)) !== null) {
      const attrs = cm[1] ?? '';
      const body = cm[2] ?? '';
      const refMatch = attrs.match(refAttrRe);
      const colIdx = refMatch ? colLettersToIndex(refMatch[1]) : fallbackCol;
      fallbackCol = colIdx + 1;
      if (colIdx > maxCol) maxCol = colIdx;

      const typeMatch = attrs.match(typeAttrRe);
      const cellType = typeMatch ? typeMatch[1] : '';
      let value = '';

      if (cellType === 's') {
        const vm = body.match(valRe);
        if (vm) {
          const sIdx = parseInt(vm[1].trim(), 10);
          value = sharedStrings[sIdx] ?? '';
        }
      } else if (cellType === 'inlineStr') {
        tRe.lastIndex = 0;
        let tm: RegExpExecArray | null;
        while ((tm = tRe.exec(body)) !== null) {
          value += unescapeXml(tm[1]);
        }
      } else if (cellType === 'b') {
        const vm = body.match(valRe);
        value = vm && vm[1].trim() === '1' ? 'true' : 'false';
      } else {
        const vm = body.match(valRe);
        if (vm) {
          value = unescapeXml(vm[1].trim());
        }
      }

      rowMap.set(colIdx, value.trim());
    }

    if (maxCol < 0) continue;
    const arr: string[] = new Array<string>(maxCol + 1).fill('');
    for (const [k, v] of rowMap.entries()) {
      arr[k] = v;
    }
    rows.push(arr);
  }

  return rows;
}

function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 30000 || serial > 80000) return null;
  const epoch = Date.UTC(1899, 11, 30);
  const dt = new Date(epoch + Math.round(serial) * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normCell(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function detectHeaderRow(allRows: string[][]): number {
  const limit = Math.min(allRows.length, 20);
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < limit; i++) {
    const row = allRows[i];
    const nonEmpty = row.filter((c) => c.trim().length > 0);
    if (nonEmpty.length < 3) continue;
    let score = 0;
    for (const cell of nonEmpty) {
      const norm = normCell(cell);
      if (HEADER_KEYWORDS.some((kw) => norm === kw || norm.includes(kw))) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestIdx;
}

/**
 * Lee un extracto bancario Excel (.xlsx) 100% en local en memoria (sin librerías externas
 * ni subida a servidores). Detecta automáticamente la fila de cabeceras (p. ej. fila 5 en BBVA)
 * y recorta columnas vacías a la izquierda.
 */
export async function extractXlsxTableLocal(
  source: File | ArrayBuffer
): Promise<XlsxReadResult> {
  const buffer = source instanceof ArrayBuffer ? source : await source.arrayBuffer();
  const entries = await readZipEntries(
    buffer,
    (name) =>
      name === 'xl/sharedStrings.xml' ||
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(name)
  );

  const sheetKey = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort()[0];

  if (!sheetKey) {
    throw new Error('No se encontró ninguna hoja de datos en el archivo Excel (.xlsx).');
  }

  const sharedBytes = entries.get('xl/sharedStrings.xml');
  const sharedStrings = sharedBytes ? parseSharedStringsXml(decodeUtf8(sharedBytes)) : [];
  const sheetXml = decodeUtf8(entries.get(sheetKey)!);
  const rawRows = parseSheetRowsXml(sheetXml, sharedStrings);

  if (rawRows.length === 0) {
    return { headers: [], rows: [], sheetRowCount: 0, headerRowIndex: 0 };
  }

  const headerIdx = detectHeaderRow(rawRows);
  const headerRaw = rawRows[headerIdx] ?? [];

  // Recortar columnas vacías iniciales (ej. columna A vacía en BBVA .xlsx)
  let startCol = 0;
  while (startCol < headerRaw.length && !headerRaw[startCol].trim()) {
    startCol++;
  }
  let endCol = headerRaw.length - 1;
  while (endCol >= startCol && !headerRaw[endCol].trim()) {
    endCol--;
  }

  const headers = headerRaw.slice(startCol, endCol + 1).map((h) => h.trim());
  const dateColIndices = headers
    .map((h, i) => (normCell(h).includes('fecha') || normCell(h).includes('date') ? i : -1))
    .filter((i) => i >= 0);

  const rows: string[][] = [];
  for (let r = headerIdx + 1; r < rawRows.length; r++) {
    const src = rawRows[r];
    const sliced: string[] = [];
    let hasValue = false;
    for (let c = startCol; c <= endCol; c++) {
      let val = (src[c] ?? '').trim();
      const relCol = c - startCol;
      if (val && dateColIndices.includes(relCol) && /^\d{5}(?:\.\d+)?$/.test(val)) {
        const converted = excelSerialToIso(Number(val));
        if (converted) val = converted;
      }
      if (val) hasValue = true;
      sliced.push(val);
    }
    if (hasValue) rows.push(sliced);
  }

  return {
    headers,
    rows,
    sheetRowCount: rawRows.length,
    headerRowIndex: headerIdx,
  };
}
