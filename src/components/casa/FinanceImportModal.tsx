import { useMemo, useRef, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Image as ImageIcon,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { ExpenseCategory, UserId } from '../../types/nexo';
import { EXPENSE_CATEGORY_META, formatMoney } from '../../utils/finance';
import { getShortName } from '../../utils/names';
import {
  autoDetectColumnMapping,
  mapCsvRowsToDrafts,
  parseCsvRaw,
  parseStatementLines,
  type ColumnMapping,
  type ExpenseImportDraft,
  type ParsedCsvTable,
} from '../../utils/statementParser';
import { Modal } from '../ui/Modal';

interface FinanceImportModalProps {
  open: boolean;
  onClose: () => void;
}

type ImportMode = 'text' | 'csv' | 'json';

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function FinanceImportModal({ open, onClose }: FinanceImportModalProps) {
  const { locale, state, addExpensesBatch, pushToast } = useNexo();
  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fmt = (val: number) => formatMoney(val, currency);

  const [mode, setMode] = useState<ImportMode>('text');
  const [rawText, setRawText] = useState('');
  const [csvTable, setCsvTable] = useState<ParsedCsvTable | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: -1,
    title: -1,
    amount: -1,
    category: -1,
    merchant: -1,
    paidBy: -1,
  });
  const [drafts, setDrafts] = useState<ExpenseImportDraft[]>([]);
  const [totalRedactions, setTotalRedactions] = useState(0);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [discardRawImage, setDiscardRawImage] = useState(true);
  const [defaultPaidBy, setDefaultPaidBy] = useState<UserId>(state.activeUserId);
  const [defaultFundingSource, setDefaultFundingSource] = useState<'joint' | 'personal'>('joint');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const includedCount = useMemo(() => drafts.filter((d) => d.include).length, [drafts]);
  const includedSum = useMemo(
    () => drafts.filter((d) => d.include).reduce((acc, d) => acc + d.amount, 0),
    [drafts]
  );

  const handleClose = () => {
    if (receiptPreviewUrl) URL.revokeObjectURL(receiptPreviewUrl);
    setReceiptPreviewUrl(null);
    setRawText('');
    setCsvTable(null);
    setDrafts([]);
    setTotalRedactions(0);
    onClose();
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

  const handleDataFilePick = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    if (file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
      setMode('json');
      try {
        const parsed: unknown = JSON.parse(text);
        const list = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { expenses?: unknown[] }).expenses)
          ? (parsed as { expenses: Record<string, unknown>[] }).expenses
          : [];
        const fallbackDate = todayISO();
        const nextDrafts: ExpenseImportDraft[] = list
          .map((item, idx): ExpenseImportDraft | null => {
            if (!item || typeof item !== 'object') return null;
            const rec = item as Record<string, unknown>;
            const amt = Number(rec.amount);
            if (!Number.isFinite(amt) || amt <= 0) return null;
            const catRaw = String(rec.category ?? 'otros');
            const category: ExpenseCategory =
              catRaw === 'supermercado' || catRaw === 'alquiler' || catRaw === 'suministros' || catRaw === 'ocio'
                ? catRaw
                : 'otros';
            return {
              id: `json-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              include: true,
              date: typeof rec.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.date) ? rec.date : fallbackDate,
              title: String(rec.title ?? 'Movimiento importado').slice(0, 80),
              amount: Math.round(amt * 100) / 100,
              category,
              merchant: typeof rec.merchant === 'string' ? rec.merchant : '',
              paidBy: rec.paidBy === 'B' ? 'B' : 'A',
              splitType:
                rec.splitType === 'proportional' || rec.splitType === '100_other' ? rec.splitType : '50_50',
              isCostco: Boolean(rec.isCostco),
              prorateMonths: typeof rec.prorateMonths === 'number' ? rec.prorateMonths : 1,
              redactions: 0,
            };
          })
          .filter((x): x is ExpenseImportDraft => x !== null);
        setDrafts(nextDrafts);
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
      const mapped = mapCsvRowsToDrafts(table.rows, detected, defaultPaidBy, todayISO());
      setDrafts(mapped);
      setTotalRedactions(mapped.reduce((acc, d) => acc + d.redactions, 0));
    }
  };

  const handleAnalyzeText = () => {
    const res = parseStatementLines(rawText, defaultPaidBy, todayISO());
    setDrafts(res.drafts);
    setTotalRedactions(res.totalRedactions);
  };

  const handleRemap = (patch: Partial<ColumnMapping>) => {
    const nextMap = { ...mapping, ...patch };
    setMapping(nextMap);
    if (csvTable) {
      const mapped = mapCsvRowsToDrafts(csvTable.rows, nextMap, defaultPaidBy, todayISO());
      setDrafts(mapped);
      setTotalRedactions(mapped.reduce((acc, d) => acc + d.redactions, 0));
    }
  };

  const handleConfirmImport = () => {
    const selected = drafts.filter((d) => d.include && d.amount > 0 && d.title.trim());
    if (selected.length === 0) return;

    const pctA = state.settings.defaultSplitPercentA;
    addExpensesBatch(
      selected.map((d) => ({
        title: d.title.trim(),
        amount: Math.round(d.amount * 100) / 100,
        category: d.category,
        merchant: d.merchant.trim() || undefined,
        paidBy: d.paidBy,
        splitType: d.splitType,
        splitPercentA:
          d.splitType === '50_50' ? 50 : d.splitType === 'proportional' ? pctA : d.paidBy === 'A' ? 0 : 100,
        date: d.date,
        fundingSource: defaultFundingSource,
        isCostco: d.isCostco,
        prorateMonths: d.isCostco ? Math.max(1, Math.min(12, d.prorateMonths)) : 1,
      }))
    );

    if (discardRawImage && receiptPreviewUrl) {
      URL.revokeObjectURL(receiptPreviewUrl);
      setReceiptPreviewUrl(null);
    }
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEn ? 'Import receipts & statements' : 'Importar factura o estado de cuenta'}
      subtitle={
        isEn
          ? 'Local privacy filter · zero bank credentials required'
          : 'Limpieza local de privacidad · sin contraseñas bancarias'
      }
    >
      <div className="space-y-4">
        {/* Garantía explícita de privacidad */}
        <div className="rounded-[22px] bg-sage-soft/75 dark:bg-sage/18 border border-sage/25 p-3 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-sage dark:text-sage-light shrink-0 mt-0.5" />
          <div className="text-[11.5px] leading-snug text-ink dark:text-night-ink space-y-1">
            <p className="font-bold">
              {isEn
                ? 'Private & sanitized on your device'
                : 'Privado y sanitizado en tu dispositivo'}
            </p>
            <p className="text-ink-soft dark:text-night-muted">
              {isEn
                ? 'Automatically masks IBANs, account/card numbers, DNI/NIE, and holder labels before saving. No open banking or bank login ever requested.'
                : 'Oculta automáticamente IBAN, cuentas/tarjetas, DNI/NIE y nombres junto a «Titular:» antes de guardar. Nunca pedimos banca abierta ni claves.'}
            </p>
          </div>
        </div>

        {/* Destino: Fondo común (Revolut) vs Cuenta personal */}
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              {
                id: 'joint' as const,
                label: isEn ? '💳 Joint fund' : `💳 Fondo común`,
              },
              {
                id: 'personal' as const,
                label: isEn ? '👤 Personal' : '👤 Personal',
              },
            ]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDefaultFundingSource(opt.id)}
              className={`h-9 rounded-full border text-[12px] font-bold nexo-tactile ${
                defaultFundingSource === opt.id
                  ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                  : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Botones de carga: Imagen / CSV / JSON */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="h-11 px-3 rounded-2xl nexo-glass-chip border text-[12px] font-bold text-ink dark:text-night-ink flex items-center justify-center gap-1.5 nexo-tactile"
          >
            <ImageIcon className="w-4 h-4 text-terracotta dark:text-terracotta-light" />
            {isEn ? 'Receipt photo' : 'Foto de factura'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-3 rounded-2xl nexo-glass-chip border text-[12px] font-bold text-ink dark:text-night-ink flex items-center justify-center gap-1.5 nexo-tactile"
          >
            <FileSpreadsheet className="w-4 h-4 text-sage dark:text-sage-light" />
            {isEn ? 'CSV / JSON file' : 'Archivo CSV / JSON'}
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImagePick(e.target.files?.[0])}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,.json"
            className="hidden"
            onChange={(e) => void handleDataFilePick(e.target.files?.[0])}
          />
        </div>

        {/* Previsualización de factura con descarte automático de imagen cruda */}
        {receiptPreviewUrl && (
          <div className="rounded-2xl bg-cream/85 dark:bg-night-elevated border border-line dark:border-night-line p-2.5 space-y-2">
            <div className="relative rounded-xl overflow-hidden max-h-44 bg-black/5">
              <img
                src={receiptPreviewUrl}
                alt={isEn ? 'Receipt preview' : 'Vista previa de factura'}
                className="w-full h-44 object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(receiptPreviewUrl);
                  setReceiptPreviewUrl(null);
                }}
                aria-label="Quitar imagen"
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-ink dark:text-night-ink cursor-pointer">
              <span>
                {isEn
                  ? 'Do not store raw image after extracting draft'
                  : 'No almacenar la imagen original tras extraer el borrador'}
              </span>
              <input
                type="checkbox"
                checked={discardRawImage}
                onChange={(e) => setDiscardRawImage(e.target.checked)}
                className="w-4 h-4 accent-sage"
              />
            </label>
          </div>
        )}

        {/* Entrada de texto / pegado de estado de cuenta */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11.5px] font-bold text-ink-soft dark:text-night-muted">
              {mode === 'csv' && csvTable
                ? isEn
                  ? 'CSV column mapping'
                  : 'Mapeo de columnas CSV'
                : isEn
                ? 'Paste statement lines or receipt totals'
                : 'Pega líneas del extracto o factura'}
            </label>
            <select
              value={defaultPaidBy}
              onChange={(e) => setDefaultPaidBy(e.target.value as UserId)}
              aria-label="Pagado por defecto"
              className="h-7 px-2 rounded-lg bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[11px] font-semibold text-ink dark:text-night-ink"
            >
              <option value="A">{getShortName(state.users.A.name)}</option>
              <option value="B">{getShortName(state.users.B.name)}</option>
            </select>
          </div>

          {mode === 'csv' && csvTable ? (
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-cream/85 dark:bg-night-elevated p-2.5 border border-line/70 dark:border-night-line">
              {(
                [
                  { key: 'date', label: isEn ? 'Date' : 'Fecha' },
                  { key: 'title', label: isEn ? 'Concept' : 'Concepto' },
                  { key: 'amount', label: isEn ? 'Amount' : 'Importe' },
                  { key: 'category', label: isEn ? 'Category' : 'Categoría' },
                  { key: 'merchant', label: isEn ? 'Merchant' : 'Comercio' },
                  { key: 'paidBy', label: isEn ? 'Paid by' : 'Pagado' },
                ] as { key: keyof ColumnMapping; label: string }[]
              ).map(({ key, label }) => (
                <label key={key} className="space-y-0.5 text-[10.5px] font-semibold text-ink-soft dark:text-night-muted">
                  <span>{label}</span>
                  <select
                    value={mapping[key]}
                    onChange={(e) => handleRemap({ [key]: Number(e.target.value) })}
                    className="w-full h-8 px-1.5 rounded-lg bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11px] text-ink dark:text-night-ink"
                  >
                    <option value={-1}>—</option>
                    {csvTable.headers.map((h, i) => (
                      <option key={`${h}-${i}`} value={i}>
                        {h || `Col ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ) : (
            <>
              <textarea
                id="finance-import-textarea"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  isEn
                    ? '2026-12-10 Mercadona Titular: Juan ES91 2100 0418 4502 0005 1332 -84,50 €\n2026-12-12 Costco reposición 165,00 €'
                    : '2026-12-10 Mercadona Titular: Carlos ES91 2100 0418 4502 0005 1332 -84,50 €\n2026-12-12 Costco reposición 165,00 €'
                }
                className="w-full p-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink font-mono resize-none"
              />
              <button
                id="finance-parse-btn"
                type="button"
                onClick={handleAnalyzeText}
                disabled={!rawText.trim()}
                className="w-full h-10 rounded-xl bg-ink dark:bg-night-ink text-white dark:text-night text-[12.5px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-45 nexo-tactile"
              >
                <Upload className="w-3.5 h-3.5" />
                {isEn ? 'Extract & sanitize preview' : 'Extraer y sanitizar vista previa'}
              </button>
            </>
          )}
        </div>

        {/* Resumen de sanitización */}
        {totalRedactions > 0 && (
          <p
            id="finance-redaction-banner"
            className="text-[11.5px] font-bold text-sage dark:text-sage-light bg-sage-soft/80 dark:bg-sage/20 px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {isEn
              ? `${totalRedactions} sensitive item(s) automatically masked (IBAN / holder / account)`
              : `${totalRedactions} dato(s) sensible(s) ocultado(s) automáticamente (IBAN / titular / cuenta)`}
          </p>
        )}

        {/* Vista previa editable con descarte de filas privadas */}
        {drafts.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px] font-bold text-ink dark:text-night-ink">
              <span>
                {isEn ? 'Editable preview' : 'Vista previa editable'} ({includedCount}/{drafts.length})
              </span>
              <span className="text-terracotta dark:text-terracotta-light tabular-nums">
                {fmt(includedSum)}
              </span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar pr-0.5">
              {drafts.map((row) => (
                <div
                  key={row.id}
                  className={`rounded-2xl border p-2.5 space-y-2 transition-opacity ${
                    row.include
                      ? 'bg-white dark:bg-night-surface border-line dark:border-night-line'
                      : 'bg-cream/50 dark:bg-night-elevated/40 border-dashed border-line dark:border-night-line opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((prev) =>
                          prev.map((d) => (d.id === row.id ? { ...d, include: !d.include } : d))
                        )
                      }
                      aria-label={row.include ? 'Descartar fila privada' : 'Incluir fila'}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                        row.include
                          ? 'bg-sage border-sage text-white'
                          : 'border-line dark:border-night-line text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </button>
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((d) => (d.id === row.id ? { ...d, title: e.target.value } : d))
                        )
                      }
                      className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-cream/70 dark:bg-night-elevated text-[12px] font-semibold text-ink dark:text-night-ink"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.amount.toFixed(2).replace('.', ',')}
                      onChange={(e) => {
                        const val = Number(e.target.value.replace(',', '.'));
                        if (Number.isFinite(val) && val >= 0) {
                          setDrafts((prev) =>
                            prev.map((d) => (d.id === row.id ? { ...d, amount: val } : d))
                          );
                        }
                      }}
                      className="w-20 h-8 px-2 rounded-lg bg-cream/70 dark:bg-night-elevated text-[12px] font-bold text-right text-ink dark:text-night-ink tabular-nums"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pl-8">
                    <select
                      value={row.category}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((d) =>
                            d.id === row.id ? { ...d, category: e.target.value as ExpenseCategory } : d
                          )
                        )
                      }
                      className="h-7 px-1.5 rounded-lg bg-cream/70 dark:bg-night-elevated text-[10.5px] font-semibold text-ink dark:text-night-ink"
                    >
                      {(Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {EXPENSE_CATEGORY_META[c].emoji} {EXPENSE_CATEGORY_META[c].label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={row.date}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((d) => (d.id === row.id ? { ...d, date: e.target.value } : d))
                        )
                      }
                      className="h-7 px-1.5 rounded-lg bg-cream/70 dark:bg-night-elevated text-[10.5px] text-ink dark:text-night-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((prev) =>
                          prev.map((d) =>
                            d.id === row.id
                              ? { ...d, isCostco: !d.isCostco, prorateMonths: !d.isCostco ? 2 : 1 }
                              : d
                          )
                        )
                      }
                      className={`h-7 px-2 rounded-lg text-[10px] font-bold border ${
                        row.isCostco
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                      }`}
                    >
                      📦 Costco
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              id="finance-confirm-import-btn"
              type="button"
              disabled={includedCount === 0}
              onClick={handleConfirmImport}
              className="w-full h-12 rounded-2xl bg-terracotta text-white font-bold text-[14px] disabled:opacity-45 nexo-tactile"
            >
              {isEn
                ? `Save ${includedCount} selected`
                : `Guardar ${includedCount} movimiento(s)`}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
