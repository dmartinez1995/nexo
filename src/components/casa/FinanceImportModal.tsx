import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ExpenseCategory, ExpenseFundingSource, UserId } from '../../types/nexo';
import { EXPENSE_CATEGORY_META, formatMoney } from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { extractTextFromPdfLocal } from '../../utils/pdfStatementReader';
import {
  autoDetectColumnMapping,
  getFormatLabel,
  mapCsvRowsToDrafts,
  markPossibleDuplicates,
  parseCsvRaw,
  parseFlexibleDateStrict,
  parseStatementLines,
  summarizeImportDrafts,
  type ColumnMapping,
  type ExpenseImportDraft,
  type ParsedCsvTable,
  type StatementFormat,
} from '../../utils/statementParser';
import { Modal } from '../ui/Modal';

interface FinanceImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported?: (batchId: string, count: number) => void;
}

type ImportMode = 'text' | 'csv' | 'pdf' | 'json';

const PAGE_SIZE = 25;

export function FinanceImportModal({ open, onClose, onImported }: FinanceImportModalProps) {
  const { locale, state, addExpensesBatch, pushToast } = useNexo();
  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fmt = (val: number) => formatMoney(val, currency);

  const [mode, setMode] = useState<ImportMode>('text');
  const [format, setFormat] = useState<StatementFormat>('generic');
  const [rawText, setRawText] = useState('');
  const [csvTable, setCsvTable] = useState<ParsedCsvTable | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: -1,
    title: -1,
    amount: -1,
    outflow: -1,
    inflow: -1,
    category: -1,
    merchant: -1,
    paidBy: -1,
    type: -1,
  });
  const [drafts, setDrafts] = useState<ExpenseImportDraft[]>([]);
  const [page, setPage] = useState(0);
  const [filterMode, setFilterMode] = useState<'all' | 'included' | 'issues' | 'internal'>('all');
  const [pdfWarning, setPdfWarning] = useState<{ code: string; message: string } | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfPassword, setPdfPassword] = useState('');
  const [lastPdfFile, setLastPdfFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [discardRawImage, setDiscardRawImage] = useState(true);
  const [defaultPaidBy, setDefaultPaidBy] = useState<UserId>(state.activeUserId);
  const [defaultFundingSource, setDefaultFundingSource] = useState<ExpenseFundingSource>('joint');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => summarizeImportDrafts(drafts, format), [drafts, format]);

  const filteredDrafts = useMemo(() => {
    if (filterMode === 'included') return drafts.filter((d) => d.include);
    if (filterMode === 'issues') return drafts.filter((d) => d.dateInvalid || d.possibleDuplicate);
    if (filterMode === 'internal') return drafts.filter((d) => d.isInternalTransfer);
    return drafts;
  }, [drafts, filterMode]);

  const totalPages = Math.max(1, Math.ceil(filteredDrafts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageDrafts = useMemo(
    () => filteredDrafts.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredDrafts, safePage]
  );

  const includedRows = useMemo(() => drafts.filter((d) => d.include && !d.dateInvalid), [drafts]);
  const includedSum = useMemo(
    () => includedRows.reduce((acc, d) => acc + d.amount, 0),
    [includedRows]
  );
  const includedInvalidCount = useMemo(
    () => drafts.filter((d) => d.include && d.dateInvalid).length,
    [drafts]
  );

  const handleClose = () => {
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptPreviewUrl(null);
    setRawText('');
    setCsvTable(null);
    setDrafts([]);
    setPage(0);
    setFilterMode('all');
    setPdfWarning(null);
    setLastPdfFile(null);
    setPdfPassword('');
    onClose();
  };

  const applyDrafts = (next: ExpenseImportDraft[], detectedFormat: StatementFormat) => {
    const withDups = markPossibleDuplicates(next, state.expenses);
    setFormat(detectedFormat);
    setDrafts(withDups);
    setPage(0);
  };

  const handleImagePick = (file: File | undefined) => {
    if (!file) return;
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptPreviewUrl(URL.createObjectURL(file));
    pushToast(
      isEn
        ? 'Preview ready — review or add lines below (no image uploaded).'
        : 'Vista previa lista en este dispositivo (no se sube a ningún servidor).',
      { emoji: '🛡️', tone: 'neutral' }
    );
  };

  const processPdfFile = async (file: File, pwd?: string) => {
    setPdfLoading(true);
    setPdfWarning(null);
    setMode('pdf');
    setLastPdfFile(file);
    try {
      const res = await extractTextFromPdfLocal(file, pwd);
      if (!res.ok) {
        setPdfWarning({ code: res.code, message: res.message });
        return;
      }
      setRawText(res.text);
      const parsed = parseStatementLines(res.text, defaultPaidBy, undefined, defaultFundingSource);
      applyDrafts(parsed.drafts, parsed.format);
      pushToast(
        isEn
          ? `PDF read locally (${res.pageCount} pages, ${parsed.drafts.length} rows)`
          : `PDF leído en local (${res.pageCount} págs., ${parsed.drafts.length} movs.)`,
        { emoji: '📄', tone: 'success' }
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDataFilePick = async (file: File | undefined) => {
    if (!file) return;
    setPdfWarning(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
      await processPdfFile(file);
      return;
    }

    const text = await file.text();
    setRawText(text);
    if (lower.endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
      setMode('json');
      try {
        const parsed: unknown = JSON.parse(text);
        const list = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { expenses?: unknown[] }).expenses)
          ? (parsed as { expenses: Record<string, unknown>[] }).expenses
          : [];
        const nextDrafts: ExpenseImportDraft[] = list
          .map((item, idx): ExpenseImportDraft | null => {
            if (!item || typeof item !== 'object') return null;
            const rec = item as Record<string, unknown>;
            const amt = Number(rec.amount);
            if (!Number.isFinite(amt) || amt === 0) return null;
            const rawDate = typeof rec.date === 'string' ? rec.date : '';
            const validDate = parseFlexibleDateStrict(rawDate);
            const catRaw = String(rec.category ?? 'otros');
            const category: ExpenseCategory =
              catRaw === 'supermercado' || catRaw === 'alquiler' || catRaw === 'suministros' || catRaw === 'ocio'
                ? catRaw
                : 'otros';
            return {
              id: `json-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              include: validDate !== null,
              date: validDate ?? '',
              rawDate: rawDate || undefined,
              dateInvalid: validDate === null,
              title: String(rec.title ?? 'Movimiento importado').slice(0, 90),
              amount: Math.round(Math.abs(amt) * 100) / 100,
              direction: amt > 0 ? 'expense' : 'income',
              category,
              merchant: typeof rec.merchant === 'string' ? rec.merchant : '',
              paidBy: rec.paidBy === 'B' ? 'B' : 'A',
              splitType:
                rec.splitType === 'proportional' || rec.splitType === '100_other' ? rec.splitType : '50_50',
              fundingSource: rec.fundingSource === 'personal' ? 'personal' : 'joint',
              countsTowardWaterfall: Boolean(rec.countsTowardWaterfall),
              isCostco: Boolean(rec.isCostco),
              prorateMonths: typeof rec.prorateMonths === 'number' ? rec.prorateMonths : 1,
              redactions: 0,
            };
          })
          .filter((x): x is ExpenseImportDraft => x !== null);
        applyDrafts(nextDrafts, 'iso');
        setCsvTable(null);
      } catch {
        pushToast(isEn ? 'Invalid JSON file' : 'Archivo JSON no válido', { emoji: '⚠️' });
      }
    } else {
      setMode('csv');
      const table = parseCsvRaw(text);
      const detected = autoDetectColumnMapping(table.headers);
      setCsvTable(table);
      setMapping(detected);
      const mapped = mapCsvRowsToDrafts(table.rows, detected, defaultPaidBy, undefined, defaultFundingSource);
      applyDrafts(mapped, table.format);
    }
  };

  const handleAnalyzeText = () => {
    setPdfWarning(null);
    const res = parseStatementLines(rawText, defaultPaidBy, undefined, defaultFundingSource);
    applyDrafts(res.drafts, res.format);
  };

  const handleRemap = (patch: Partial<ColumnMapping>) => {
    const nextMap = { ...mapping, ...patch };
    setMapping(nextMap);
    if (csvTable) {
      const mapped = mapCsvRowsToDrafts(csvTable.rows, nextMap, defaultPaidBy, undefined, defaultFundingSource);
      applyDrafts(mapped, csvTable.format);
    }
  };

  const updateDraft = (id: string, patch: Partial<ExpenseImportDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleApplyFundingAll = (source: ExpenseFundingSource) => {
    setDefaultFundingSource(source);
    setDrafts((prev) => prev.map((d) => ({ ...d, fundingSource: source })));
  };

  const handleConfirmImport = () => {
    if (includedInvalidCount > 0) {
      pushToast(
        isEn
          ? 'Fix or exclude rows with missing/invalid date first.'
          : 'Corrige o excluye las filas con fecha inválida antes de importar.',
        { emoji: '⚠️', tone: 'neutral' }
      );
      return;
    }
    if (includedRows.length === 0) return;

    const batchId = `imp-${Date.now()}`;
    const payload = includedRows.map((d) => ({
      title: d.title.trim() || 'Movimiento importado',
      amount: d.amount,
      category: d.category,
      paidBy: d.paidBy,
      splitType: d.fundingSource === 'joint' ? ('50_50' as const) : d.splitType,
      splitPercentA: state.settings.defaultSplitPercentA,
      date: d.date,
      fundingSource: d.fundingSource,
      countsTowardWaterfall: d.fundingSource === 'joint' ? d.countsTowardWaterfall : false,
      importBatchId: batchId,
      merchant: d.merchant.trim() || undefined,
      isCostco: d.isCostco,
      prorateMonths: d.isCostco ? Math.max(1, Math.min(12, d.prorateMonths)) : 1,
      note: discardRawImage ? undefined : d.merchant || undefined,
    }));

    addExpensesBatch(payload, batchId);
    onImported?.(batchId, payload.length);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEn ? 'Import bills & statements' : 'Importar facturas y extractos'}
      subtitle={
        isEn
          ? '100% local in your browser (CSV, PDF, JSON or photo).'
          : '100% local en tu navegador (CSV, PDF, JSON o captura).'
      }
    >
      <div className="space-y-4">
        {/* Privacidad reforzada */}
        <div className="rounded-2xl bg-sage-soft/75 dark:bg-sage/15 border border-sage/25 p-3 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-sage dark:text-sage-light shrink-0 mt-0.5" />
          <div className="text-[11.5px] leading-snug text-ink dark:text-night-ink space-y-1">
            <p className="font-bold text-sage dark:text-sage-light">
              {isEn ? 'Zero uploads, automatic masking' : 'Sin subidas a servidores · Ocultación automática'}
            </p>
            <p className="text-ink-soft dark:text-night-muted">
              {isEn
                ? 'IBANs, card numbers, DNI and holder labels are masked before preview. Raw PDFs/images never leave your device.'
                : 'Se ocultan IBANs, tarjetas (416598******2301), DNI y titulares antes de la vista previa. Los PDFs e imágenes nunca salen de tu dispositivo.'}
            </p>
          </div>
        </div>

        {/* Botones de carga */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="h-11 px-3 rounded-2xl border border-terracotta/30 bg-terracotta-soft/60 dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light text-[12.5px] font-bold flex items-center justify-center gap-2 nexo-tactile"
          >
            <FileText className="w-4 h-4" />
            {pdfLoading ? (isEn ? 'Reading PDF…' : 'Leyendo PDF…') : 'PDF local (Revolut/BBVA)'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold flex items-center justify-center gap-2 nexo-tactile"
          >
            <FileSpreadsheet className="w-4 h-4 text-sage" />
            {isEn ? 'Upload CSV / JSON' : 'Subir CSV / JSON'}
          </button>
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="h-11 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold flex items-center justify-center gap-2 nexo-tactile"
          >
            <ImageIcon className="w-4 h-4 text-sky" />
            {isEn ? 'Receipt photo' : 'Foto de factura'}
          </button>

          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              void handleDataFilePick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,.json,text/csv,application/json"
            className="hidden"
            onChange={(e) => {
              void handleDataFilePick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleImagePick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {/* Aviso si el PDF está protegido o escaneado */}
        {pdfWarning && (
          <div className="rounded-2xl bg-amber-soft dark:bg-amber/20 border border-amber/35 p-3 space-y-2">
            <div className="flex items-start gap-2 text-[12px] text-amber dark:text-amber-light font-semibold">
              {pdfWarning.code === 'password_required' ? (
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{pdfWarning.message}</span>
            </div>
            {pdfWarning.code === 'password_required' && lastPdfFile && (
              <div className="flex gap-2">
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder={isEn ? 'PDF password (stays local)' : 'Contraseña del PDF (solo local)'}
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line text-[12px]"
                />
                <button
                  type="button"
                  onClick={() => void processPdfFile(lastPdfFile, pdfPassword)}
                  className="px-3 h-9 rounded-xl bg-amber text-white text-[12px] font-bold"
                >
                  {isEn ? 'Unlock' : 'Abrir'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Vista previa de imagen local */}
        {receiptPreviewUrl && (
          <div className="rounded-2xl border border-line dark:border-night-line bg-cream/60 dark:bg-night-elevated/60 p-2.5 space-y-2">
            <img
              src={receiptPreviewUrl}
              alt="Vista previa de factura"
              className="w-full max-h-48 object-contain rounded-xl bg-black/5"
            />
            <label className="flex items-center gap-2 text-[11.5px] text-ink-soft dark:text-night-muted cursor-pointer">
              <input
                type="checkbox"
                checked={discardRawImage}
                onChange={(e) => setDiscardRawImage(e.target.checked)}
                className="accent-sage"
              />
              {isEn
                ? 'Discard raw image after saving draft (recommended)'
                : 'Descartar imagen cruda tras extraer el borrador (recomendado)'}
            </label>
          </div>
        )}

        {/* Pegado rápido de texto */}
        {drafts.length === 0 && (
          <div className="space-y-2">
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                isEn
                  ? 'Or paste lines from Revolut, BBVA or an invoice…'
                  : 'O pega aquí líneas de Revolut, BBVA o de una factura…'
              }
              className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-night-ink"
            />
            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={handleAnalyzeText}
              className="h-10 px-4 rounded-xl bg-terracotta text-white text-[12.5px] font-bold disabled:opacity-45 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              {isEn ? 'Analyze lines' : 'Analizar líneas'}
            </button>
          </div>
        )}

        {/* Controles por defecto + mapeo CSV */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-cream/75 dark:bg-night-elevated/70 border border-line/70 dark:border-night-line">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-ink-soft">
              {isEn ? 'Source:' : 'Origen:'}
            </span>
            {(['joint', 'personal'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => handleApplyFundingAll(src)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  defaultFundingSource === src
                    ? src === 'joint'
                      ? 'bg-terracotta-soft border-terracotta text-terracotta'
                      : 'bg-sky-soft border-sky text-sky'
                    : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                }`}
              >
                {src === 'joint' ? '💳 Fondo común' : '👤 Personal'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-ink-soft">
              {isEn ? 'Paid by:' : 'Pagó:'}
            </span>
            {(['A', 'B'] as UserId[]).map((uid) => (
              <button
                key={uid}
                type="button"
                onClick={() => {
                  setDefaultPaidBy(uid);
                  setDrafts((prev) => prev.map((d) => ({ ...d, paidBy: uid })));
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  defaultPaidBy === uid
                    ? 'bg-ink text-white dark:bg-night-ink dark:text-ink border-transparent'
                    : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                }`}
              >
                {getShortName(state.users[uid].name)}
              </button>
            ))}
          </div>
        </div>

        {csvTable && csvTable.headers.length > 0 && mode === 'csv' && (
          <details className="rounded-2xl bg-cream/60 dark:bg-night-elevated/60 border border-line/70 dark:border-night-line px-3 py-2 text-[11.5px]">
            <summary className="font-bold text-ink dark:text-night-ink cursor-pointer">
              {isEn ? 'Adjust CSV column mapping' : 'Ajustar columnas del CSV'} ({getFormatLabel(csvTable.format)})
            </summary>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
              {(
                [
                  ['date', 'Fecha'],
                  ['title', 'Concepto'],
                  ['amount', 'Importe único'],
                  ['outflow', 'Saliente (Revolut)'],
                  ['inflow', 'Entrante (Revolut)'],
                  ['category', 'Categoría'],
                ] as [keyof ColumnMapping, string][]
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-[10.5px] font-semibold text-ink-soft">{label}</span>
                  <select
                    value={mapping[key]}
                    onChange={(e) => handleRemap({ [key]: Number(e.target.value) })}
                    className="mt-0.5 w-full h-8 px-2 rounded-lg bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11px]"
                  >
                    <option value={-1}>—</option>
                    {csvTable.headers.map((h, i) => (
                      <option key={`${key}-${i}`} value={i}>
                        {h || `Col ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </details>
        )}

        {/* Resumen pre-confirmación */}
        {drafts.length > 0 && (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-extrabold text-ink dark:text-night-ink">
                  {isEn ? 'Detected:' : 'Formato:'}{' '}
                  <span className="text-terracotta dark:text-terracotta-light">
                    {summary.formatLabel}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-ink-soft tabular-nums">
                  {summary.dateMin && summary.dateMax
                    ? `${summary.dateMin} → ${summary.dateMax}`
                    : isEn
                    ? 'No valid dates yet'
                    : 'Sin fechas válidas'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Expenses' : 'Gastos'}</p>
                  <p className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                    {summary.expenseCount} · {fmt(summary.outflowTotal)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Income' : 'Ingresos'}</p>
                  <p className="font-extrabold text-sage dark:text-sage-light tabular-nums">
                    {summary.incomeCount} · {fmt(summary.inflowTotal)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Duplicates / Internal' : 'Duplicados / Internos'}</p>
                  <p className="font-extrabold text-amber dark:text-amber-light tabular-nums">
                    {summary.duplicateCount} / {summary.internalCount}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Masked items' : 'Datos ocultados'}</p>
                  <p className="font-extrabold text-sage dark:text-sage-light tabular-nums">
                    {summary.totalRedactions}
                  </p>
                </div>
              </div>

              {summary.invalidDateCount > 0 && (
                <p className="text-[11.5px] font-bold text-amber dark:text-amber-light flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {summary.invalidDateCount}{' '}
                  {isEn
                    ? 'row(s) missing valid date — highlighted in yellow (never defaulted to today).'
                    : 'fila(s) sin fecha válida — marcadas en amarillo (nunca se usa la fecha de hoy).'}
                </p>
              )}
            </div>

            {/* Filtros de tabla */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', `Todos (${drafts.length})`],
                    ['included', `Incluidos (${includedRows.length})`],
                    ['issues', `Avisos (${summary.invalidDateCount + summary.duplicateCount})`],
                    ['internal', `Internos (${summary.internalCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setFilterMode(key);
                      setPage(0);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      filterMode === key
                        ? 'bg-ink text-white dark:bg-night-ink dark:text-ink border-transparent'
                        : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setDrafts((prev) => prev.map((d) => ({ ...d, include: d.direction === 'expense' && !d.dateInvalid })))}
                  className="text-terracotta hover:underline"
                >
                  {isEn ? 'Select expenses' : 'Marcar gastos'}
                </button>
                <button
                  type="button"
                  onClick={() => setDrafts((prev) => prev.map((d) => ({ ...d, include: false })))}
                  className="text-ink-soft hover:underline"
                >
                  {isEn ? 'Clear' : 'Desmarcar'}
                </button>
              </div>
            </div>

            {/* Lista paginada ligera (25 filas por página) */}
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
              {pageDrafts.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-2xl border p-2.5 space-y-2 text-[12px] ${
                    d.dateInvalid
                      ? 'bg-amber-soft/70 dark:bg-amber/15 border-amber/50'
                      : d.include
                      ? 'bg-white dark:bg-night-surface border-line dark:border-night-line'
                      : 'bg-cream/55 dark:bg-night-elevated/45 border-line/60 dark:border-night-line opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={d.include}
                      onChange={(e) => updateDraft(d.id, { include: e.target.checked })}
                      className="w-4 h-4 accent-terracotta shrink-0"
                    />
                    <input
                      type="text"
                      value={d.title}
                      onChange={(e) => updateDraft(d.id, { title: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent font-bold text-ink dark:text-night-ink focus:outline-none truncate"
                    />
                    <span
                      className={`font-extrabold tabular-nums shrink-0 ${
                        d.direction === 'income' ? 'text-sage dark:text-sage-light' : 'text-ink dark:text-night-ink'
                      }`}
                    >
                      {d.direction === 'income' ? '+' : '-'}
                      {fmt(d.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeDraft(d.id)}
                      aria-label="Eliminar fila"
                      className="p-1 rounded-lg text-ink-soft hover:text-rose"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pl-6">
                    <input
                      type="date"
                      value={d.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateDraft(d.id, { date: val, dateInvalid: !val });
                      }}
                      className={`h-7 px-2 rounded-lg border text-[11px] tabular-nums ${
                        d.dateInvalid
                          ? 'border-amber bg-amber-soft/90 text-amber font-bold'
                          : 'border-line dark:border-night-line bg-cream dark:bg-night-elevated'
                      }`}
                    />
                    <select
                      value={d.category}
                      onChange={(e) => updateDraft(d.id, { category: e.target.value as ExpenseCategory })}
                      className="h-7 px-1.5 rounded-lg border border-line dark:border-night-line bg-cream dark:bg-night-elevated text-[11px]"
                    >
                      {(Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {EXPENSE_CATEGORY_META[cat].emoji} {EXPENSE_CATEGORY_META[cat].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(d.id, {
                          fundingSource: d.fundingSource === 'joint' ? 'personal' : 'joint',
                        })
                      }
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        d.fundingSource === 'joint'
                          ? 'bg-terracotta-soft border-terracotta/40 text-terracotta'
                          : 'bg-sky-soft border-sky/40 text-sky'
                      }`}
                    >
                      {d.fundingSource === 'joint' ? '💳 Común' : '👤 Personal'}
                    </button>
                    {d.fundingSource === 'joint' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(d.id, { countsTowardWaterfall: !d.countsTowardWaterfall })
                        }
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                          d.countsTowardWaterfall
                            ? 'bg-amber-soft border-amber/40 text-amber'
                            : 'bg-cream border-line text-ink-soft'
                        }`}
                      >
                        {d.countsTowardWaterfall ? '🏠 Fijo cascada' : 'Variable'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateDraft(d.id, { isCostco: !d.isCostco })}
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        d.isCostco
                          ? 'bg-sage-soft border-sage/40 text-sage'
                          : 'bg-cream border-line text-ink-soft'
                      }`}
                    >
                      📦 Costco
                    </button>
                    {d.isInternalTransfer && (
                      <span className="px-2 py-0.5 rounded-full bg-cream-deep text-[10px] font-bold text-ink-soft">
                        ⇄ Traspaso interno
                      </span>
                    )}
                    {d.possibleDuplicate && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-soft text-[10px] font-bold text-amber">
                        Posible duplicado
                      </span>
                    )}
                    {d.dateInvalid && d.rawDate && (
                      <span className="text-[10px] font-bold text-amber">
                        ({d.rawDate})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-soft pt-1">
                <span>
                  {isEn ? 'Page' : 'Página'} {safePage + 1} / {totalPages} ({filteredDrafts.length})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="p-1.5 rounded-lg border border-line dark:border-night-line disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="p-1.5 rounded-lg border border-line dark:border-night-line disabled:opacity-40"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Botón final */}
            <div className="pt-2 border-t border-line dark:border-night-line flex items-center justify-between gap-2">
              <div className="text-[12px] font-bold text-ink dark:text-night-ink tabular-nums">
                {includedRows.length} {isEn ? 'selected' : 'seleccionados'} · {fmt(includedSum)}
              </div>
              <button
                type="button"
                disabled={includedRows.length === 0}
                onClick={handleConfirmImport}
                className="h-11 px-4 rounded-2xl bg-terracotta text-white text-[13px] font-bold disabled:opacity-45 flex items-center gap-1.5 nexo-tactile"
              >
                <Check className="w-4 h-4" />
                {isEn ? 'Import selected' : 'Importar seleccionados'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
