export interface PdfExtractResult {
  ok: true;
  text: string;
  pageCount: number;
}

export interface PdfExtractError {
  ok: false;
  code: 'password_required' | 'scanned_or_empty' | 'read_error';
  message: string;
}

export interface PositionedItem {
  str: string;
  x: number;
  y: number;
}

interface RevolutCols {
  outflowX: number;
  inflowX: number;
  balanceX: number;
}

const REV_DATE_START_RE =
  /^\d{1,2}\s+(?:ene|enero|feb|febrero|mar|marzo|abr|abril|may|mayo|jun|junio|jul|julio|ago|agosto|sept?|septiembre|set|oct|octubre|nov|noviembre|dic|diciembre)\.?\s+\d{4}$/i;

const MONEY_TOKEN_RE = /^[+\-−–]?\s*€?\s*\d{1,3}(?:[.,]\d{3})*[.,]\d{2}\s*€?$/;

const REVOLUT_SKIP_LINE_RE =
  /^(?:Revolut Bank UAB|Revolut Ltd|Página\s+\d+\s+de\s+\d+|©\s*\d{4}\s*Revolut|Extracto de cuenta|Resumen de saldo|Saldo inicial|Transacciones pendientes|Generado el|IBAN\b|BIC\b)/i;

const BBVA_SKIP_LINE_RE =
  /^(?:BANCO BILBAO VIZCAYA|ARGENTARIA|REGISTRO MERCANTIL|NIF\s+[A-Z]-?\d|Página\s+\d+\s+de\s+\d+|\d{1,3}\/\d{1,3}$)/i;

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function clusterLines(items: PositionedItem[], yTolerance = 3.5): PositionedItem[][] {
  if (items.length === 0) return [];
  // Comparador estrictamente transitivo por Y descendente
  const sorted = [...items].sort((a, b) => b.y - a.y);
  const clusters: { y: number; items: PositionedItem[] }[] = [];

  for (const item of sorted) {
    const last = clusters[clusters.length - 1];
    if (last && Math.abs(last.y - item.y) <= yTolerance) {
      last.items.push(item);
      // Actualizar baseline suavemente para evitar deriva
      last.y = (last.y * (last.items.length - 1) + item.y) / last.items.length;
    } else {
      clusters.push({ y: item.y, items: [item] });
    }
  }

  return clusters.map((c) => c.items.sort((a, b) => a.x - b.x));
}

function detectRevolutColumns(lines: PositionedItem[][]): RevolutCols | null {
  for (const line of lines) {
    const joined = norm(line.map((it) => it.str).join(' '));
    if (
      !joined.includes('dinero saliente') &&
      !joined.includes('money out') &&
      !joined.includes('dinero entrante') &&
      !joined.includes('money in')
    ) {
      continue;
    }
    let outflowX = -1;
    let inflowX = -1;
    let balanceX = -1;
    for (const it of line) {
      const n = norm(it.str);
      if (n.includes('saliente') || n.includes('money out')) outflowX = it.x;
      else if (n.includes('entrante') || n.includes('money in')) inflowX = it.x;
      else if (n.includes('saldo') || n.includes('balance')) balanceX = it.x;
    }
    if (outflowX > 0 && inflowX > outflowX) {
      return {
        outflowX,
        inflowX,
        balanceX: balanceX > inflowX ? balanceX : inflowX + 110,
      };
    }
  }
  return null;
}

/**
 * Reconstruye líneas de texto desde items posicionados (X, Y) de `pdfjs-dist`.
 * Usa detección exacta de columnas X en extractos de Revolut para asignar signo `-` (saliente)
 * o `+` (entrante) con 100% de fidelidad sin depender de heurísticas de texto.
 */
export function extractLinesFromPdfItems(pages: PositionedItem[][]): string {
  const outLines: string[] = [];
  let revCols: RevolutCols | null = null;
  let inRevolutDoc = false;

  for (const rawItems of pages) {
    const lines = clusterLines(rawItems, 3.5);
    const pageCols = detectRevolutColumns(lines);
    if (pageCols) {
      revCols = pageCols;
      inRevolutDoc = true;
    }

    // Detectar si esta página pertenece a Revolut aunque aún no haya tabla
    if (!inRevolutDoc) {
      const sample = norm(lines.slice(0, 12).map((l) => l.map((i) => i.str).join(' ')).join(' '));
      if (sample.includes('revolut') || sample.includes('dinero saliente')) {
        inRevolutDoc = true;
      }
    }

    for (const line of lines) {
      const plain = line.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
      if (!plain) continue;
      if (BBVA_SKIP_LINE_RE.test(plain)) continue;

      if (inRevolutDoc && revCols) {
        if (REVOLUT_SKIP_LINE_RE.test(plain)) continue;

        const firstStr = line[0]?.str ?? '';
        if (REV_DATE_START_RE.test(firstStr)) {
          // Línea de transacción Revolut: clasificar importes por coordenada X
          const midOutIn = (revCols.outflowX + revCols.inflowX) / 2;
          const midInBal = (revCols.inflowX + revCols.balanceX) / 2;

          const descParts: string[] = [];
          let signedTxAmount: string | null = null;
          let balanceAmount: string | null = null;
          let dateCount = 0;

          for (let i = 0; i < line.length; i++) {
            const it = line[i];
            if (i === 0) continue; // fecha transacción
            if (dateCount === 0 && REV_DATE_START_RE.test(it.str)) {
              dateCount++;
              continue; // fecha valor
            }

            if (MONEY_TOKEN_RE.test(it.str) && it.x >= revCols.outflowX - 45) {
              const unsigned = it.str.replace(/^[+\-−–]\s*/, '').replace(/\s+/g, ' ').trim();
              if (it.x >= midInBal) {
                balanceAmount = unsigned;
              } else if (it.x >= midOutIn) {
                signedTxAmount = `+${unsigned}`;
              } else {
                signedTxAmount = `-${unsigned}`;
              }
            } else {
              descParts.push(it.str);
            }
          }

          if (signedTxAmount) {
            const desc = descParts.join(' ').replace(/\s+/g, ' ').trim() || 'Movimiento Revolut';
            outLines.push(
              balanceAmount
                ? `${firstStr}\t${desc}\t${signedTxAmount}\t${balanceAmount}`
                : `${firstStr}\t${desc}\t${signedTxAmount}`
            );
            continue;
          }
        }
      }

      outLines.push(plain);
    }
  }

  return outLines.join('\n').trim();
}

/**
 * Extrae el texto de un PDF 100% en local en el navegador usando `pdfjs-dist`
 * (sin subir el archivo crudo a Supabase ni a ningún servidor externo).
 * Carga `pdfjs-dist` bajo demanda para no engordar el bundle principal.
 */
export async function extractTextFromPdfLocal(
  file: File,
  password?: string
): Promise<PdfExtractResult | PdfExtractError> {
  try {
    const [pdfjs, workerUrlMod] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);

    pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(arrayBuffer),
      password: password || undefined,
    });

    const doc = await loadingTask.promise;
    const pages: PositionedItem[][] = [];

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();

      const items: PositionedItem[] = [];
      for (const rawItem of content.items) {
        if ('str' in rawItem && typeof rawItem.str === 'string' && rawItem.str.trim()) {
          const transform = rawItem.transform as number[] | undefined;
          const x = transform?.[4] ?? 0;
          const y = transform?.[5] ?? 0;
          items.push({ str: rawItem.str.trim(), x, y });
        }
      }
      pages.push(items);
    }

    const fullText = extractLinesFromPdfItems(pages);
    if (fullText.replace(/\s+/g, '').length < 15) {
      return {
        ok: false,
        code: 'scanned_or_empty',
        message:
          'Este PDF parece escaneado (sin texto seleccionable). Descarga el extracto digital en PDF/Excel/CSV desde tu banco o pega las líneas manualmente.',
      };
    }

    return {
      ok: true,
      text: fullText,
      pageCount: doc.numPages,
    };
  } catch (err: unknown) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
    const message = err instanceof Error ? err.message : '';
    if (name === 'PasswordException' || /password|encrypted|contrase/i.test(message)) {
      return {
        ok: false,
        code: 'password_required',
        message:
          'Este PDF está protegido con contraseña. Desbloquéalo localmente con su clave o exporta el Excel/CSV desde tu banco.',
      };
    }
    return {
      ok: false,
      code: 'read_error',
      message: 'No se pudo leer el PDF en este navegador. Prueba con el archivo Excel (.xlsx), CSV o pegando el texto.',
    };
  }
}
