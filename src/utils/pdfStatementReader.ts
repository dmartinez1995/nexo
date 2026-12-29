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

interface PositionedItem {
  str: string;
  x: number;
  y: number;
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
    const pageTexts: string[] = [];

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

      // Agrupar elementos por coordenada Y (tolerancia de 3 pt) de arriba a abajo
      items.sort((a, b) => {
        if (Math.abs(b.y - a.y) > 3) return b.y - a.y;
        return a.x - b.x;
      });

      const lines: string[] = [];
      let currentY: number | null = null;
      let currentLine: PositionedItem[] = [];

      const flush = () => {
        if (currentLine.length === 0) return;
        currentLine.sort((a, b) => a.x - b.x);
        lines.push(currentLine.map((it) => it.str).join(' '));
        currentLine = [];
      };

      for (const item of items) {
        if (currentY === null || Math.abs(item.y - currentY) <= 3) {
          currentY = currentY ?? item.y;
          currentLine.push(item);
        } else {
          flush();
          currentY = item.y;
          currentLine.push(item);
        }
      }
      flush();

      pageTexts.push(lines.join('\n'));
    }

    const fullText = pageTexts.join('\n').trim();
    if (fullText.replace(/\s+/g, '').length < 15) {
      return {
        ok: false,
        code: 'scanned_or_empty',
        message:
          'Este PDF parece escaneado (sin texto seleccionable). Descarga el extracto digital en PDF/CSV desde tu banco o pega las líneas manualmente.',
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
    if (
      name === 'PasswordException' ||
      /password|encrypted|contrase/i.test(message)
    ) {
      return {
        ok: false,
        code: 'password_required',
        message:
          'Este PDF está protegido con contraseña. Desbloquéalo localmente con su clave o exporta el CSV desde tu banco.',
      };
    }
    return {
      ok: false,
      code: 'read_error',
      message: 'No se pudo leer el PDF en este navegador. Prueba con el archivo CSV o pegando el texto del extracto.',
    };
  }
}
