import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type {
  BankAccountProfile,
  ExpenseCategory,
  ExpenseFundingSource,
  MerchantRule,
  UserId,
} from '../../types/nexo';
import {
  addMonthsToYearMonth,
  EXPENSE_CATEGORY_META,
  formatMoney,
} from '../../utils/finance';
import {
  cleanMerchantQueryName,
  lookupUnknownMerchantOnline,
  type MerchantLookupResult,
} from '../../utils/merchantIntelligence';
import { getShortName } from '../../utils/names';
import { extractTextFromPdfLocal } from '../../utils/pdfStatementReader';
import {
  auditFinancialTextsForPii,
  sanitizeFinanceText,
} from '../../utils/privacySanitizer';
import {
  autoDetectColumnMapping,
  detectStatementFormatFromHeaders,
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
  const { locale, state, addExpensesBatch, updateFinancePrefs, pushToast } = useNexo();
  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fmt = (val: number) => formatMoney(val, currency);
  const fin = state.settings.finance;
  const aiConsent = fin.aiLookupConsent ?? 'unset';
  const merchantRules = useMemo(() => fin.merchantRules ?? [], [fin.merchantRules]);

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
  const [filterMode, setFilterMode] = useState<'all' | 'included' | 'household_check' | 'issues' | 'internal'>('all');
  const [pdfWarning, setPdfWarning] = useState<{ code: string; message: string } | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfPassword, setPdfPassword] = useState('');
  const [lastPdfFile, setLastPdfFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [discardRawImage, setDiscardRawImage] = useState(true);
  const [defaultPaidBy, setDefaultPaidBy] = useState<UserId>(state.activeUserId);
  const [defaultFundingSource, setDefaultFundingSource] = useState<ExpenseFundingSource>('joint');
  const [importAccountKind, setImportAccountKind] = useState<'personal' | 'credit_card' | 'joint'>('joint');
  const [historicalOnly, setHistoricalOnly] = useState(false);
  const [accountLabel, setAccountLabel] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const bankAccounts = useMemo(() => fin.bankAccounts ?? [], [fin.bankAccounts]);
  const selectedAccount = useMemo(
    () => (selectedAccountId ? bankAccounts.find((a) => a.id === selectedAccountId) ?? null : null),
    [bankAccounts, selectedAccountId]
  );
  const [guideOpen, setGuideOpen] = useState(() => {
    try {
      return !window.localStorage.getItem('nexo_import_guide_seen');
    } catch {
      return true;
    }
  });
  const [bankHelpOpen, setBankHelpOpen] = useState(false);

  const dismissGuide = () => {
    setGuideOpen(false);
    try {
      window.localStorage.setItem('nexo_import_guide_seen', '1');
    } catch {
      // Ignorar si localStorage no está disponible
    }
  };
  const [consentPromptDraft, setConsentPromptDraft] = useState<ExpenseImportDraft | null>(null);
  const [lookupBusyId, setLookupBusyId] = useState<string | null>(null);
  const [lookupResults, setLookupResults] = useState<Record<string, MerchantLookupResult>>({});

  const memberNames = useMemo(
    () => [state.users.A.name, state.users.B.name].filter((n): n is string => Boolean(n && n.trim())),
    [state.users.A.name, state.users.B.name]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => summarizeImportDrafts(drafts, format), [drafts, format]);
  const householdCheckCount = useMemo(
    () => drafts.filter((d) => d.fundingSource === 'personal' && d.likelyHousehold).length,
    [drafts]
  );

  const filteredDrafts = useMemo(() => {
    if (filterMode === 'included') return drafts.filter((d) => d.include);
    if (filterMode === 'household_check') {
      return drafts.filter((d) => d.fundingSource === 'personal' && d.likelyHousehold);
    }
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

  const piiAudit = useMemo(
    () =>
      auditFinancialTextsForPii(
        includedRows.flatMap((d) => [d.title, d.merchant]),
        memberNames
      ),
    [includedRows, memberNames]
  );

  const handleReSanitizeDrafts = () => {
    const sanitizeOpts = { strictPersonalNames: true, extraPrivateTerms: memberNames };
    setDrafts((prev) =>
      prev.map((d) => {
        const sTitle = sanitizeFinanceText(d.title, sanitizeOpts);
        const sMerchant = sanitizeFinanceText(d.merchant, sanitizeOpts);
        return {
          ...d,
          title: sTitle.text || 'Movimiento importado',
          merchant: sMerchant.text,
          redactions: d.redactions + sTitle.redactedCount + sMerchant.redactedCount,
        };
      })
    );
    pushToast(
      isEn ? 'Personal data scrubbed' : 'Datos personales ocultados',
      { emoji: '🛡️', tone: 'success' }
    );
  };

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
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (pdfInputRef.current) pdfInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
    onClose();
  };

  const applyDrafts = (next: ExpenseImportDraft[], detectedFormat: StatementFormat) => {
    const withDups = markPossibleDuplicates(next, state.expenses, {
      lastImportedDate: selectedAccount?.lastImportedDate,
    });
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
    try {
      const res = await extractTextFromPdfLocal(file, pwd);
      if (!res.ok) {
        if (res.code === 'password_required') {
          setLastPdfFile(file);
        } else {
          setLastPdfFile(null);
          setPdfPassword('');
        }
        setPdfWarning({ code: res.code, message: res.message });
        return;
      }
      const parsed = parseStatementLines(
        res.text,
        defaultPaidBy,
        undefined,
        defaultFundingSource,
        merchantRules,
        { memberNames, historicalOnly }
      );
      // Retención mínima: no guardar el texto crudo ni el archivo PDF en memoria tras extraer los borradores
      setRawText('');
      setLastPdfFile(null);
      setPdfPassword('');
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

    if (
      lower.endsWith('.xlsx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
      setMode('csv');
      setRawText('');
      try {
        const { extractXlsxTableLocal } = await import('../../utils/xlsxReader');
        const xlsxRes = await extractXlsxTableLocal(file);
        const formatDetected = detectStatementFormatFromHeaders(xlsxRes.headers);
        const table: ParsedCsvTable = {
          headers: xlsxRes.headers,
          rows: xlsxRes.rows,
          delimiter: '\t',
          format: formatDetected,
        };
        const detected = autoDetectColumnMapping(table.headers);
        setCsvTable(table);
        setMapping(detected);
        const mapped = mapCsvRowsToDrafts(
          table.rows,
          detected,
          defaultPaidBy,
          undefined,
          defaultFundingSource,
          merchantRules,
          { memberNames, historicalOnly }
        );
        applyDrafts(mapped, formatDetected);
        pushToast(
          isEn
            ? `Excel read locally (${mapped.length} rows)`
            : `Excel leído en local (${mapped.length} movs.)`,
          { emoji: '📊', tone: 'success' }
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '';
        pushToast(
          msg || (isEn ? 'Could not read Excel (.xlsx) file' : 'No se pudo leer el archivo Excel (.xlsx)'),
          { emoji: '⚠️' }
        );
      }
      return;
    }

    const text = await file.text();
    // No retener el texto crudo completo del extracto en RAM tras procesarlo
    setRawText('');
    if (lower.endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
      setMode('json');
      try {
        const parsed: unknown = JSON.parse(text);
        const sanitizeOpts = { strictPersonalNames: true, extraPrivateTerms: memberNames };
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
            const sTitle = sanitizeFinanceText(String(rec.title ?? 'Movimiento importado'), sanitizeOpts);
            const sMerchant = sanitizeFinanceText(
              typeof rec.merchant === 'string' ? rec.merchant : '',
              sanitizeOpts
            );
            return {
              id: `json-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              include: validDate !== null,
              date: validDate ?? '',
              rawDate: rawDate || undefined,
              dateInvalid: validDate === null,
              title: sTitle.text.slice(0, 90) || 'Movimiento importado',
              amount: Math.round(Math.abs(amt) * 100) / 100,
              direction: amt > 0 ? 'expense' : 'income',
              category,
              subcategory: 'otros',
              merchant: sMerchant.text.slice(0, 50),
              paidBy: rec.paidBy === 'B' ? 'B' : 'A',
              splitType:
                rec.splitType === 'proportional' || rec.splitType === '100_other' ? rec.splitType : '50_50',
              fundingSource: rec.fundingSource === 'personal' ? 'personal' : 'joint',
              expenseScope: rec.expenseScope === 'personal' ? 'personal' : 'household',
              reimbursementMode:
                rec.reimbursementMode === 'extra' ||
                rec.reimbursementMode === 'reimburse' ||
                rec.reimbursementMode === 'deduct_next_month'
                  ? rec.reimbursementMode
                  : 'none',
              classificationSource: 'rule',
              likelyHousehold: rec.expenseScope !== 'personal',
              countsTowardWaterfall: Boolean(rec.countsTowardWaterfall),
              isCostco: Boolean(rec.isCostco),
              prorateMonths: typeof rec.prorateMonths === 'number' ? rec.prorateMonths : 1,
              redactions: sTitle.redactedCount + sMerchant.redactedCount,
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
      const mapped = mapCsvRowsToDrafts(
        table.rows,
        detected,
        defaultPaidBy,
        undefined,
        defaultFundingSource,
        merchantRules,
        { memberNames, historicalOnly }
      );
      applyDrafts(mapped, table.format);
    }
  };

  const handleAnalyzeText = () => {
    setPdfWarning(null);
    const res = parseStatementLines(
      rawText,
      defaultPaidBy,
      undefined,
      defaultFundingSource,
      merchantRules,
      { memberNames, historicalOnly }
    );
    applyDrafts(res.drafts, res.format);
  };

  const handleRemap = (patch: Partial<ColumnMapping>) => {
    const nextMap = { ...mapping, ...patch };
    setMapping(nextMap);
    if (csvTable) {
      const mapped = mapCsvRowsToDrafts(
        csvTable.rows,
        nextMap,
        defaultPaidBy,
        undefined,
        defaultFundingSource,
        merchantRules,
        { memberNames, historicalOnly }
      );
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
    setDrafts((prev) =>
      prev.map((d) => ({
        ...d,
        fundingSource: source,
        expenseScope:
          source === 'joint'
            ? 'household'
            : historicalOnly
            ? 'personal'
            : d.likelyHousehold
            ? 'household'
            : 'personal',
        reimbursementMode:
          historicalOnly || source === 'joint'
            ? 'none'
            : d.likelyHousehold
            ? d.reimbursementMode === 'none'
              ? 'extra'
              : d.reimbursementMode
            : 'none',
      }))
    );
  };

  const handleSelectAccountKind = (kind: 'personal' | 'credit_card' | 'joint') => {
    setImportAccountKind(kind);
    const nextSource: ExpenseFundingSource = kind === 'joint' ? 'joint' : 'personal';
    handleApplyFundingAll(nextSource);
    if (kind === 'credit_card' && !accountLabel.trim()) {
      setAccountLabel(isEn ? 'Credit card' : 'Tarjeta crédito');
    }
  };

  const handleInvertDraftSigns = () => {
    setDrafts((prev) =>
      prev.map((d) => {
        const nextDirection: 'expense' | 'income' = d.direction === 'expense' ? 'income' : 'expense';
        return {
          ...d,
          direction: nextDirection,
          include:
            nextDirection === 'expense' &&
            !d.isInternalTransfer &&
            !d.possibleDuplicate &&
            !d.dateInvalid,
        };
      })
    );
    pushToast(
      isEn ? 'Signs inverted (+/-)' : 'Signos invertidos (+/-)',
      { emoji: '⇄', tone: 'neutral' }
    );
  };

  const handleToggleHistoricalOnly = (next: boolean) => {
    setHistoricalOnly(next);
    setDrafts((prev) =>
      prev.map((d) => {
        if (next) {
          return {
            ...d,
            expenseScope: d.fundingSource === 'personal' ? 'personal' : 'household',
            reimbursementMode: 'none',
          };
        }
        const nextScope =
          d.fundingSource === 'joint'
            ? 'household'
            : d.likelyHousehold
            ? 'household'
            : 'personal';
        return {
          ...d,
          expenseScope: nextScope,
          reimbursementMode:
            d.fundingSource === 'personal' && nextScope === 'household'
              ? d.reimbursementMode === 'none'
                ? 'extra'
                : d.reimbursementMode
              : 'none',
        };
      })
    );
  };

  const runMerchantLookup = async (draft: ExpenseImportDraft) => {
    setLookupBusyId(draft.id);
    try {
      const result = await lookupUnknownMerchantOnline(draft.merchant || draft.title);
      setLookupResults((prev) => ({ ...prev, [draft.id]: result }));
      if (result.found) {
        updateDraft(draft.id, {
          category: result.suggestedCategory,
          subcategory: result.suggestedSubcategory,
          expenseScope: draft.fundingSource === 'joint' ? 'household' : result.suggestedScope,
          classificationSource: 'heuristic',
        });
        pushToast(
          isEn
            ? `Identified: ${result.title}`
            : `Identificado: ${result.title}`,
          { emoji: '🤖', tone: 'success' }
        );
      } else {
        pushToast(
          isEn
            ? 'No match found — you can search Google safely'
            : 'Sin coincidencia exacta — puedes abrir búsqueda limpia en Google',
          { emoji: '🔎', tone: 'neutral' }
        );
      }
    } finally {
      setLookupBusyId(null);
    }
  };

  const handleIdentifyClick = (draft: ExpenseImportDraft) => {
    if (aiConsent === 'unset') {
      setConsentPromptDraft(draft);
      return;
    }
    if (aiConsent === 'declined') {
      const clean = cleanMerchantQueryName(draft.merchant || draft.title);
      const url = `https://www.google.com/search?q=${encodeURIComponent(`${clean} España`)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    void runMerchantLookup(draft);
  };

  const handleRememberRule = (draft: ExpenseImportDraft) => {
    const pattern = cleanMerchantQueryName(draft.merchant || draft.title).toLowerCase();
    if (!pattern || pattern.length < 3) return;
    const rule: MerchantRule = {
      pattern,
      label: draft.merchant || draft.title.slice(0, 28),
      category: draft.category,
      subcategory: draft.subcategory,
      scope: draft.expenseScope,
      reimbursementMode: draft.reimbursementMode,
      isCostco: draft.isCostco,
      countsTowardWaterfall: draft.countsTowardWaterfall,
    };
    const nextRules = [rule, ...merchantRules.filter((r) => r.pattern.toLowerCase() !== pattern)].slice(0, 60);
    updateFinancePrefs({ merchantRules: nextRules });
    updateDraft(draft.id, { classificationSource: 'rule' });
    pushToast(
      isEn ? `Remembered "${rule.label}"` : `Recordado siempre para «${rule.label}»`,
      { emoji: '🧠', tone: 'success' }
    );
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
    const trimmedAcct = accountLabel.trim();
    const acctTag = trimmedAcct ? `[${trimmedAcct}]` : '';
    const payload = includedRows.map((d) => {
      const isPersonalScope = d.expenseScope === 'personal';
      const reimbMode =
        historicalOnly || isPersonalScope || d.fundingSource !== 'personal'
          ? 'none'
          : d.reimbursementMode;
      const baseNote = discardRawImage ? '' : d.merchant.trim();
      const note = acctTag ? (baseNote ? `${acctTag} ${baseNote}` : acctTag) : baseNote || undefined;
      return {
        title: d.title.trim() || 'Movimiento importado',
        amount: d.amount,
        category: d.category,
        subcategory: d.subcategory,
        paidBy: d.paidBy,
        splitType: d.fundingSource === 'joint' || isPersonalScope ? ('50_50' as const) : d.splitType,
        splitPercentA: state.settings.defaultSplitPercentA,
        date: d.date,
        fundingSource: isPersonalScope ? ('personal' as const) : d.fundingSource,
        expenseScope: d.expenseScope,
        isPrivate: isPersonalScope,
        ownerUserId: state.activeUserId,
        reimbursementMode: reimbMode,
        reimbursementStatus: reimbMode === 'reimburse' ? ('pending' as const) : ('none' as const),
        deductMonth:
          reimbMode === 'deduct_next_month'
            ? addMonthsToYearMonth(d.date.slice(0, 7), 1)
            : undefined,
        countsTowardWaterfall: d.fundingSource === 'joint' ? d.countsTowardWaterfall : false,
        importBatchId: batchId,
        merchant: d.merchant.trim() || undefined,
        isCostco: d.isCostco,
        prorateMonths: d.isCostco ? Math.max(1, Math.min(12, d.prorateMonths)) : 1,
        note,
      };
    });

    addExpensesBatch(payload, batchId);

    // Recordar perfil de cuenta bancaria + última fecha importada (sanitizado)
    const maxDate = payload.reduce((acc, p) => (p.date > acc ? p.date : acc), '');
    const cleanLabel = sanitizeFinanceText(
      trimmedAcct ||
        (importAccountKind === 'joint'
          ? isEn ? 'Joint account' : 'Cuenta conjunta'
          : importAccountKind === 'credit_card'
          ? isEn ? 'Credit card' : 'Tarjeta crédito'
          : isEn ? 'Personal account' : 'Cuenta personal'),
      { strictPersonalNames: true, extraPrivateTerms: memberNames }
    ).text.slice(0, 40);
    if (cleanLabel) {
      const bankHint: BankAccountProfile['bankHint'] =
        format === 'bbva' ? 'bbva' : format === 'revolut' ? 'revolut' : 'other';
      const existingMatch = selectedAccount
        ? selectedAccount
        : bankAccounts.find(
            (a) => a.label.toLowerCase() === cleanLabel.toLowerCase() && a.kind === importAccountKind
          );
      const nowIso = new Date().toISOString();
      const updatedAccount: BankAccountProfile = existingMatch
        ? {
            ...existingMatch,
            label: cleanLabel,
            kind: importAccountKind,
            bankHint: bankHint !== 'other' ? bankHint : existingMatch.bankHint,
            lastImportedDate:
              !existingMatch.lastImportedDate || maxDate > existingMatch.lastImportedDate
                ? maxDate || existingMatch.lastImportedDate
                : existingMatch.lastImportedDate,
            lastImportedAt: nowIso,
            importedCount: (existingMatch.importedCount ?? 0) + payload.length,
          }
        : {
            id: `acct-${Date.now()}`,
            label: cleanLabel,
            kind: importAccountKind,
            bankHint,
            lastImportedDate: maxDate || undefined,
            lastImportedAt: nowIso,
            importedCount: payload.length,
          };
      const nextAccounts = existingMatch
        ? bankAccounts.map((a) => (a.id === existingMatch.id ? updatedAccount : a))
        : [...bankAccounts, updatedAccount];
      updateFinancePrefs({ bankAccounts: nextAccounts });
    }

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
        {/* Privacidad reforzada + estado visible de IA comercios */}
        <div className="rounded-2xl bg-sage-soft/75 dark:bg-sage/15 border border-sage/25 p-3 flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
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
          <button
            type="button"
            onClick={() => {
              const next = aiConsent === 'accepted' ? 'declined' : 'accepted';
              updateFinancePrefs({ aiLookupConsent: next });
            }}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 whitespace-nowrap ${
              aiConsent === 'accepted'
                ? 'bg-white dark:bg-night-surface border-sage/40 text-sage dark:text-sage-light'
                : 'bg-cream dark:bg-night-elevated border-line text-ink-soft'
            }`}
          >
            {aiConsent === 'accepted'
              ? isEn
                ? '🤖 AI: On'
                : '🤖 IA: Activa'
              : aiConsent === 'declined'
              ? isEn
                ? '🛡️ Local only'
                : '🛡️ Solo local'
              : isEn
              ? '🤖 AI: Ask'
              : '🤖 IA: Pedir'}
          </button>
        </div>

        {/* Consentimiento de primer uso para identificar comercios desconocidos */}
        {consentPromptDraft && (
          <div className="rounded-2xl bg-sky-soft/85 dark:bg-sky/15 border border-sky/35 p-3 space-y-2 text-[12px]">
            <p className="font-bold text-ink dark:text-night-ink flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky" />
              {isEn ? 'Allow merchant identification?' : '¿Permitir identificar comercios desconocidos?'}
            </p>
            <p className="text-ink-soft dark:text-night-muted leading-snug">
              {isEn
                ? 'Only the cleaned merchant name (never amounts, dates, IBANs or personal names) will be queried when you tap "Identify". You can change this anytime in Settings.'
                : 'Solo se consultará el nombre limpio del comercio (nunca importes, fechas, IBAN ni titulares) cuando pulses «Identificar». Puedes cambiarlo cuando quieras en Ajustes.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = consentPromptDraft;
                  updateFinancePrefs({ aiLookupConsent: 'accepted' });
                  setConsentPromptDraft(null);
                  void runMerchantLookup(target);
                }}
                className="h-8 px-3 rounded-full bg-sky text-white text-[11.5px] font-bold"
              >
                {isEn ? 'Accept & identify' : 'Aceptar e identificar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateFinancePrefs({ aiLookupConsent: 'declined' });
                  setConsentPromptDraft(null);
                }}
                className="h-8 px-3 rounded-full bg-white dark:bg-night-surface border border-line text-[11.5px] font-bold text-ink-soft"
              >
                {isEn ? 'Keep local only' : 'Seguir solo local'}
              </button>
            </div>
          </div>
        )}

        {/* Guía rápida paso a paso para la primera importación */}
        {!guideOpen ? (
          <button
            id="import-show-guide-btn"
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-terracotta dark:text-terracotta-light hover:underline"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {isEn
              ? 'Quick guide for your first import (CSV recommended)'
              : 'Guía rápida para tu primera importación (CSV recomendado)'}
          </button>
        ) : (
          drafts.length === 0 && (
            <div
              id="import-first-time-guide"
              className="rounded-2xl bg-amber-soft/55 dark:bg-amber/10 border border-amber/30 dark:border-amber/25 p-3.5 space-y-2.5 text-[11.5px]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-extrabold text-ink dark:text-night-ink flex items-center gap-1.5 text-[12.5px]">
                  <HelpCircle className="w-4 h-4 text-amber dark:text-amber-light shrink-0" />
                  {isEn
                    ? 'First-time guide · CSV beats PDF'
                    : 'Guía rápida (primera vez) · Mejor CSV que PDF'}
                </p>
                <button
                  id="import-hide-guide-btn"
                  type="button"
                  onClick={dismissGuide}
                  className="text-[10.5px] font-bold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink shrink-0 underline"
                >
                  {isEn ? 'Got it, hide' : 'Entendido, ocultar'}
                </button>
              </div>

              <p className="text-ink/85 dark:text-night-ink/90 leading-snug">
                {isEn
                  ? 'Excel (.xlsx) and CSV separate exact columns (Date, Description, Amount, Balance) with zero guesswork. Use PDF if your bank only offers PDF.'
                  : 'Excel (.xlsx) y CSV traen columnas exactas (Fecha, Concepto, Importe / Dinero saliente-entrante y Saldo). BBVA permite Excel (.xlsx) o PDF y Revolut CSV o PDF — todo leído 100 % en local.'}
              </p>

              <ol className="space-y-1.5 text-ink dark:text-night-ink leading-snug">
                <li className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-terracotta text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    {isEn ? (
                      <>
                        Choose <strong>Personal</strong> or <strong>Joint account</strong> below and add a short label (e.g. <em>BBVA</em>, <em>Revolut</em>).
                      </>
                    ) : (
                      <>
                        Elige abajo <strong>Cuenta personal</strong> o <strong>Cuenta conjunta</strong> y pon una etiqueta corta (ej. <em>BBVA</em>, <em>Revolut Personal</em>).
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-terracotta text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    {isEn ? (
                      <>
                        For past months just to see reports, check <strong>Historical / reports only</strong> (no debts or next-month deductions).
                      </>
                    ) : (
                      <>
                        Si subes meses pasados solo para ver informes, marca <strong>Modo histórico / solo informes</strong> (sin deudas ni descuentos del mes siguiente).
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-terracotta text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    {isEn ? (
                      <>
                        Upload <strong>one CSV per account</strong> (personal accounts first, joint last — <em>no need to separate who swiped on the joint account</em>). IBANs, income, and transfers between your own accounts are filtered automatically.
                      </>
                    ) : (
                      <>
                        Sube <strong>un CSV por cuenta</strong> (primero tus personales, al final la conjunta — <em>en la conjunta no hace falta separar quién usó la tarjeta</em>). Nexo oculta IBAN/tarjetas y excluye ingresos y traspasos entre vuestras cuentas automáticamente.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-terracotta text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    4
                  </span>
                  <span>
                    {isEn ? (
                      <>
                        Check the summary (<em>Expenses / Income skipped / Transfers</em>) and tap <strong>Import</strong>. You can always <strong>Undo</strong> or <strong>Reset Economy</strong>.
                      </>
                    ) : (
                      <>
                        Revisa el resumen (<em>Gastos / Ingresos omitidos / Traspasos</em>) y pulsa <strong>Importar</strong>. Siempre puedes <strong>Deshacer</strong> o <strong>Reiniciar economía</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>

              <div className="pt-1 border-t border-amber/20">
                <button
                  type="button"
                  onClick={() => setBankHelpOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A4D09] dark:text-[#F2C97D]"
                >
                  {bankHelpOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  {isEn
                    ? 'How do I download the CSV from my bank?'
                    : '¿Cómo descargar el CSV en tu banco?'}
                </button>
                {bankHelpOpen && (
                  <ul className="mt-1.5 space-y-1 text-[11px] text-ink/85 dark:text-night-ink/90 pl-1">
                    <li>
                      <strong>Revolut:</strong>{' '}
                      {isEn
                        ? 'Account → ... / Statement → date range → Excel / CSV.'
                        : 'Cuenta → ... / Extracto → elige fechas → formato Excel / CSV.'}
                    </li>
                    <li>
                      <strong>BBVA:</strong>{' '}
                      {isEn
                        ? 'Account → Movements → Download → Excel (.xlsx) or PDF (both read 100% locally).'
                        : 'Cuenta → Movimientos → Descargar → Excel (.xlsx) o PDF (ambos se leen 100 % en local).'}
                    </li>
                    <li>
                      <strong>{isEn ? 'Other banks' : 'Otros bancos'} (ING, CaixaBank, Santander, N26):</strong>{' '}
                      {isEn
                        ? 'Movements → Export → CSV.'
                        : 'Movimientos → Exportar → CSV.'}
                    </li>
                  </ul>
                )}
              </div>
            </div>
          )
        )}

        {/* Paso 1: Elegir cuenta de origen y modo antes de cargar */}
        <div
          id="import-account-step"
          className="rounded-2xl bg-cream/70 dark:bg-night-elevated/80 border border-line/80 dark:border-night-line p-3 space-y-2.5"
        >
          <p className="text-[11.5px] font-extrabold text-ink dark:text-night-ink">
            {isEn
              ? '1. Which account is this statement from?'
              : '1. ¿De qué cuenta es este extracto?'}
          </p>

          {bankAccounts.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {bankAccounts.map((acct) => {
                  const icon =
                    acct.kind === 'joint' ? '🤝' : acct.kind === 'credit_card' ? '💳' : '👤';
                  const active = selectedAccountId === acct.id;
                  return (
                    <button
                      key={acct.id}
                      type="button"
                      onClick={() => {
                        setSelectedAccountId(acct.id);
                        setAccountLabel(acct.label);
                        handleSelectAccountKind(acct.kind);
                      }}
                      className={`h-8 px-2.5 rounded-full text-[11px] font-bold border nexo-tactile flex items-center gap-1 ${
                        active
                          ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                          : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                      }`}
                    >
                      <span>{icon}</span>
                      <span>{acct.label}</span>
                      {acct.lastImportedDate && (
                        <span className="opacity-75 text-[10px]">
                          · {acct.lastImportedDate.slice(5)}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAccountId(null);
                    setAccountLabel('');
                  }}
                  className="h-8 px-2.5 rounded-full text-[11px] font-bold border border-dashed border-line dark:border-night-line text-ink-soft dark:text-night-muted hover:text-ink"
                >
                  + {isEn ? 'New account' : 'Nueva cuenta'}
                </button>
              </div>
              {selectedAccount?.lastImportedDate && (
                <p className="text-[11px] rounded-xl bg-sage-soft/65 dark:bg-sage/15 border border-sage/30 px-2.5 py-1.5 text-sage dark:text-sage-light font-semibold">
                  🛡️{' '}
                  {isEn
                    ? `Last saved up to ${selectedAccount.lastImportedDate} — duplicates and overlaps will be auto-skipped.`
                    : `Último extracto guardado hasta ${selectedAccount.lastImportedDate} — Nexo detectará y omitirá duplicados o solapamientos automáticamente.`}
                </p>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              id="import-source-personal-btn"
              type="button"
              onClick={() => handleSelectAccountKind('personal')}
              className={`rounded-2xl p-2.5 border text-left transition-all active:scale-[0.98] ${
                importAccountKind === 'personal'
                  ? 'bg-sky-soft dark:bg-sky/20 border-sky text-sky dark:text-sky-light'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <p className="text-[12px] font-bold">
                👤 {isEn ? 'Personal account' : 'Cuenta personal'}
              </p>
              <p className="text-[10.5px] opacity-85 mt-0.5 leading-tight">
                {isEn ? 'Private · only you see it' : 'Privada · solo la ves tú'}
              </p>
            </button>
            <button
              id="import-source-credit-card-btn"
              type="button"
              onClick={() => handleSelectAccountKind('credit_card')}
              className={`rounded-2xl p-2.5 border text-left transition-all active:scale-[0.98] ${
                importAccountKind === 'credit_card'
                  ? 'bg-amber-soft dark:bg-amber/20 border-amber text-[#7A4D09] dark:text-[#F2C97D]'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <p className="text-[12px] font-bold">
                💳 {isEn ? 'Credit card' : 'Tarjeta crédito'}
              </p>
              <p className="text-[10.5px] opacity-85 mt-0.5 leading-tight">
                {isEn ? 'Private · sign-invert ready' : 'Privada · lista para invertir signos'}
              </p>
            </button>
            <button
              id="import-source-joint-btn"
              type="button"
              onClick={() => handleSelectAccountKind('joint')}
              className={`rounded-2xl p-2.5 border text-left transition-all active:scale-[0.98] ${
                importAccountKind === 'joint'
                  ? 'bg-sage-soft dark:bg-sage/20 border-sage text-sage dark:text-sage-light'
                  : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft dark:text-night-muted'
              }`}
            >
              <p className="text-[12px] font-bold">
                🤝 {isEn ? 'Joint account' : 'Cuenta conjunta'}
              </p>
              <p className="text-[10.5px] opacity-85 mt-0.5 leading-tight">
                {isEn
                  ? 'Shared fund (both)'
                  : 'Fondo común (ambos)'}
              </p>
            </button>
          </div>

          {importAccountKind === 'credit_card' && (
            <p className="text-[11px] rounded-xl bg-amber-soft/75 dark:bg-amber/15 border border-amber/30 px-2.5 py-2 text-[#7A4D09] dark:text-[#F2C97D] leading-snug">
              {isEn
                ? 'Tip: Monthly card-settlement debits on your checking account (e.g. "Recibo tarjeta") are automatically marked as internal transfers to avoid double counting.'
                : 'Consejo: los cargos mensuales del recibo de tarjeta en tu cuenta corriente (ej. «Recibo tarjeta», «Liquidación tarjeta») se marcan como traspaso interno para no duplicar gastos.'}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center pt-0.5">
            <input
              id="import-account-label-input"
              type="text"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              placeholder={
                importAccountKind === 'credit_card'
                  ? isEn
                    ? 'Card label (e.g. Visa Oro, WiZink)'
                    : 'Etiqueta (ej. Tarjeta crédito, WiZink)'
                  : isEn
                    ? 'Account label (e.g. BBVA, Revolut)'
                    : 'Etiqueta de cuenta (ej. BBVA, Revolut Personal)'
              }
              className="h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink"
            />
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-night-surface border border-line/70 dark:border-night-line cursor-pointer">
              <input
                id="import-historical-only-checkbox"
                type="checkbox"
                checked={historicalOnly}
                onChange={(e) => handleToggleHistoricalOnly(e.target.checked)}
                className="w-4 h-4 accent-terracotta shrink-0"
              />
              <span className="text-[11px] font-bold text-ink dark:text-night-ink leading-tight">
                {isEn
                  ? 'Historical / reports only (no debts)'
                  : '📊 Modo histórico / solo informes'}
              </span>
            </label>
          </div>
        </div>

        {/* Paso 2: Botones de carga (CSV recomendado) */}
        <div className="space-y-2">
          <p className="text-[11.5px] font-extrabold text-ink dark:text-night-ink">
            {isEn ? '2. Upload the file for this account' : '2. Sube el archivo de esa cuenta'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              id="import-upload-csv-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-3 rounded-2xl border border-sage/45 bg-sage-soft/80 dark:bg-sage/20 text-sage dark:text-sage-light text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Excel / CSV / JSON' : 'Excel / CSV / JSON'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-sage text-white text-[9.5px] font-extrabold leading-none">
                {isEn ? 'Best' : 'Recomendado'}
              </span>
            </button>
            <button
              id="import-upload-pdf-btn"
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className="h-11 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold flex items-center justify-center gap-2 nexo-tactile"
            >
              <FileText className="w-4 h-4 text-terracotta" />
              {pdfLoading ? (isEn ? 'Reading PDF…' : 'Leyendo PDF…') : 'PDF local (Revolut/BBVA)'}
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="h-11 px-3 rounded-2xl border border-line dark:border-night-line bg-white dark:bg-night-elevated text-ink dark:text-night-ink text-[12.5px] font-bold flex items-center justify-center gap-2 nexo-tactile"
            >
              <ImageIcon className="w-4 h-4 text-sky" />
              {isEn ? 'Receipt photo' : 'Foto de factura'}
            </button>
          </div>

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
            accept=".xlsx,.csv,.tsv,.txt,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,application/json"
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

          {defaultFundingSource === 'joint' ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage-soft dark:bg-sage/20 border border-sage/30 text-[11px] font-bold text-sage dark:text-sage-light">
              <span>
                {isEn
                  ? '💳 Paid by: Joint account (both · not tied to one person)'
                  : '💳 Pagado por: Cuenta conjunta (ambos · sin asignar a una sola persona)'}
              </span>
            </div>
          ) : (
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
          )}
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
                  <p className="text-ink-soft">{isEn ? 'Expenses included' : 'Gastos incluidos'}</p>
                  <p className="font-extrabold text-ink dark:text-night-ink tabular-nums">
                    {summary.expenseCount} · {fmt(summary.outflowTotal)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Income skipped' : 'Ingresos omitidos'}</p>
                  <p className="font-extrabold text-sage dark:text-sage-light tabular-nums">
                    {summary.incomeCount} · {fmt(summary.inflowTotal)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 dark:bg-night-elevated p-2">
                  <p className="text-ink-soft">{isEn ? 'Duplicates / Transfers' : 'Duplicados / Traspasos'}</p>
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

              {format === 'revolut' && mode === 'pdf' && (
                <p className="text-[11.5px] rounded-xl bg-amber-soft/80 dark:bg-amber/15 border border-amber/30 px-2.5 py-2 text-[#7A4D09] dark:text-[#F2C97D] flex items-start gap-1.5 leading-snug">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    {isEn
                      ? 'Tip: For Revolut, CSV separates Money Out / Money In with 100% accuracy. With PDF, quickly verify no deposits were listed as expenses.'
                      : 'Consejo: en Revolut, el CSV separa Dinero saliente / entrante con 100 % de exactitud. Con PDF, revisa que no haya quedado ningún ingreso como gasto.'}
                  </span>
                </p>
              )}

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
                    ...(householdCheckCount > 0
                      ? ([['household_check', `¿De la casa? (${householdCheckCount})`]] as const)
                      : []),
                    ['issues', `Avisos (${summary.invalidDateCount + summary.duplicateCount})`],
                    ['internal', `Internos (${summary.internalCount})`],
                  ] as readonly [typeof filterMode, string][]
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
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                {(importAccountKind === 'credit_card' ||
                  (summary.incomeCount > summary.expenseCount && drafts.length >= 3)) && (
                  <button
                    id="import-invert-signs-btn"
                    type="button"
                    onClick={handleInvertDraftSigns}
                    className="px-2.5 py-1 rounded-full bg-amber-soft dark:bg-amber/20 border border-amber/40 text-[#7A4D09] dark:text-[#F2C97D] font-bold hover:opacity-90 nexo-tactile"
                  >
                    {isEn ? '⇄ Invert signs (+/-)' : '⇄ Invertir signos (+/-)'}
                  </button>
                )}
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
              {pageDrafts.map((d) => {
                const lookup = lookupResults[d.id];
                return (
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
                      onClick={() => {
                        const nextSrc = d.fundingSource === 'joint' ? 'personal' : 'joint';
                        updateDraft(d.id, {
                          fundingSource: nextSrc,
                          expenseScope: nextSrc === 'joint' ? 'household' : d.likelyHousehold ? 'household' : 'personal',
                          reimbursementMode: nextSrc === 'joint' ? 'none' : d.likelyHousehold ? 'extra' : 'none',
                        });
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        d.fundingSource === 'joint'
                          ? 'bg-terracotta-soft border-terracotta/40 text-terracotta'
                          : 'bg-sky-soft border-sky/40 text-sky'
                      }`}
                    >
                      {d.fundingSource === 'joint' ? '💳 Común' : '👤 Personal'}
                    </button>

                    {/* Clasificación rápida 1-toque en extractos personales: ¿Era de la casa? */}
                    {d.fundingSource === 'personal' && (
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateDraft(d.id, { expenseScope: 'personal', reimbursementMode: 'none' })}
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            d.expenseScope === 'personal'
                              ? 'bg-sky text-white border-sky'
                              : 'bg-cream border-line text-ink-soft'
                          }`}
                        >
                          🔒 Mío
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft(d.id, { expenseScope: 'household', reimbursementMode: 'extra' })}
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            d.expenseScope === 'household' && d.reimbursementMode === 'extra'
                              ? 'bg-sage text-white border-sage'
                              : 'bg-cream border-line text-ink-soft'
                          }`}
                        >
                          🏠 Extra
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft(d.id, { expenseScope: 'household', reimbursementMode: 'reimburse' })}
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            d.expenseScope === 'household' && d.reimbursementMode === 'reimburse'
                              ? 'bg-amber text-white border-amber'
                              : 'bg-cream border-line text-ink-soft'
                          }`}
                        >
                          ↩️ Reembolsar
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft(d.id, { expenseScope: 'household', reimbursementMode: 'deduct_next_month' })}
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            d.expenseScope === 'household' && d.reimbursementMode === 'deduct_next_month'
                              ? 'bg-terracotta text-white border-terracotta'
                              : 'bg-cream border-line text-ink-soft'
                          }`}
                        >
                          ⏭️ Próx. mes
                        </button>
                      </div>
                    )}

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

                    {d.classificationSource === 'unknown' && (
                      <button
                        type="button"
                        disabled={lookupBusyId === d.id}
                        onClick={() => handleIdentifyClick(d)}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border border-sky/40 bg-sky-soft/70 text-sky inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        {lookupBusyId === d.id ? '…' : isEn ? 'Identify' : 'Identificar'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRememberRule(d)}
                      title={isEn ? 'Remember for future imports' : 'Recordar siempre para este comercio'}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                        d.classificationSource === 'rule'
                          ? 'bg-sage-soft border-sage/40 text-sage'
                          : 'bg-cream border-line text-ink-soft hover:text-ink'
                      }`}
                    >
                      <BookmarkPlus className="w-2.5 h-2.5" />
                      {d.classificationSource === 'rule'
                        ? isEn
                          ? 'Saved'
                          : 'Guardado'
                        : isEn
                        ? 'Remember'
                        : 'Recordar'}
                    </button>

                    {d.isInternalTransfer && (
                      <span className="px-2 py-0.5 rounded-full bg-cream-deep text-[10px] font-bold text-ink-soft">
                        ⇄ Traspaso interno
                      </span>
                    )}
                    {d.possibleDuplicate && (
                      <span
                        title={d.duplicateMatchTitle}
                        className="px-2 py-0.5 rounded-full bg-amber-soft text-[10px] font-bold text-amber"
                      >
                        {d.duplicateReason === 'cross_account_mirror'
                          ? isEn ? '⇄ Account mirror' : '⇄ Espejo entre cuentas'
                          : d.duplicateReason === 'fuzzy_window'
                          ? isEn ? '≈ Duplicate (±2d)' : '≈ Duplicado (±2d)'
                          : isEn ? 'Exact duplicate' : 'Duplicado exacto'}
                      </span>
                    )}
                    {d.dateInvalid && d.rawDate && (
                      <span className="text-[10px] font-bold text-amber">
                        ({d.rawDate})
                      </span>
                    )}
                  </div>

                  {lookup && (
                    <div className="pl-6 text-[10.5px] text-ink-soft dark:text-night-muted flex items-center justify-between gap-2 flex-wrap">
                      <span className="truncate">
                        {lookup.found ? `🤖 ${lookup.title}${lookup.description ? ` — ${lookup.description}` : ''}` : isEn ? 'No exact match found.' : 'Sin coincidencia exacta.'}
                      </span>
                      <a
                        href={lookup.googleFallbackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky font-bold inline-flex items-center gap-0.5 shrink-0 hover:underline"
                      >
                        Google <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  )}
                </div>
                );
              })}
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

            {/* Verificación anti-fugas previa a guardar */}
            <div
              id="import-pii-audit-banner"
              className={`rounded-2xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-semibold ${
                piiAudit.clean
                  ? 'bg-sage-soft/65 dark:bg-sage/15 border-sage/35 text-sage dark:text-sage-light'
                  : 'bg-amber-soft/85 dark:bg-amber/20 border-amber/40 text-[#7A4D09] dark:text-[#F2C97D]'
              }`}
            >
              <span className="flex items-center gap-1.5 leading-snug">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {piiAudit.clean
                  ? isEn
                    ? `Leak check passed · 0 IBAN · 0 cards · 0 IDs · 0 phones · 0 emails (${summary.totalRedactions} masked)`
                    : `Verificado sin fugas · 0 IBAN · 0 tarjetas · 0 DNI · 0 teléfonos · 0 emails (${summary.totalRedactions} datos ocultados)`
                  : isEn
                    ? `Detected ${piiAudit.totalHits} possible personal data item(s) before saving.`
                    : `Detectados ${piiAudit.totalHits} posibles datos personales antes de guardar.`}
              </span>
              {!piiAudit.clean && (
                <button
                  type="button"
                  onClick={handleReSanitizeDrafts}
                  className="px-2.5 py-1 rounded-full bg-amber text-white text-[11px] font-bold nexo-tactile"
                >
                  {isEn ? 'Scrub now' : 'Limpiar ahora'}
                </button>
              )}
            </div>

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
