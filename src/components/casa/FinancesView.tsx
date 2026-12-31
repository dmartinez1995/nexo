import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Handshake,
  Lock,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Settings2,
  Trash2,
  Undo2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type {
  Expense,
  ExpenseCategory,
  ExpenseFundingSource,
  ExpenseScope,
  ExpenseSubcategory,
  ReimbursementMode,
  SplitType,
  UserId,
} from '../../types/nexo';
import { formatLocalISO } from '../../utils/dates';
import {
  addMonthsToYearMonth,
  calculateBalance,
  calculateJointFundSummary,
  calculateMonthlyAnalytics,
  EXPENSE_CATEGORY_META,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  formatSplitLabel,
  getCurrentYearMonth,
  getVisibleExpenses,
  isExpenseCostco,
  SUBCATEGORY_META,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import {
  exportSanitizedExpensesCsv,
  exportSanitizedExpensesJson,
} from '../../utils/statementParser';
import { FilterPillBar } from '../ui/FilterPillBar';
import { Modal } from '../ui/Modal';
import { PrivacyLockGate } from '../ui/PrivacyLockGate';
import { usePrivacyLock } from '../../hooks/usePrivacyLock';
import { SegmentedControl } from '../ui/SegmentedControl';
import { getVisibleLoans } from '../../utils/loans';
import { JointFundPanel } from './JointFundPanel';
import { RecurringExpensesPanel } from './RecurringExpensesPanel';

const FinanceImportModal = lazy(() =>
  import('./FinanceImportModal').then((m) => ({ default: m.FinanceImportModal }))
);
const FinanceReportsPanel = lazy(() =>
  import('./FinanceReportsPanel').then((m) => ({ default: m.FinanceReportsPanel }))
);
const FinanceSetupWizard = lazy(() =>
  import('./FinanceSetupWizard').then((m) => ({ default: m.FinanceSetupWizard }))
);
const LoansPanel = lazy(() =>
  import('./LoansPanel').then((m) => ({ default: m.LoansPanel }))
);
const SupermarketReceiptModal = lazy(() =>
  import('./SupermarketReceiptModal').then((m) => ({ default: m.SupermarketReceiptModal }))
);

type FinanceSubTab = 'fondo' | 'gastos' | 'bolsillo' | 'analisis';
type GastosInnerView = 'movimientos' | 'recurrentes' | 'prestamos';
type BolsilloInnerView = 'movimientos' | 'prestamos';
type FundingFilter = 'all' | ExpenseFundingSource;

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];
const ALL_SUBCATEGORIES = Object.keys(SUBCATEGORY_META) as ExpenseSubcategory[];

const todayISO = () => formatLocalISO(new Date());

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FinancesView() {
  const {
    t,
    locale,
    state,
    addExpense,
    updateExpense,
    deleteExpense,
    deleteExpenseBatch,
    resetEconomyData,
    updateFinancePrefs,
    pushToast,
  } = useNexo();
  const privacyLock = usePrivacyLock();

  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fin = state.settings.finance;
  const jointAccount = fin.jointAccount;
  const discreet = Boolean(fin.discreetMode);
  const fmt = (val: number) => (discreet ? '••••' : formatMoney(val, currency));

  const currentMonth = getCurrentYearMonth();
  const [subTab, setSubTab] = useState<FinanceSubTab>('fondo');
  const [gastosView, setGastosView] = useState<GastosInnerView>('movimientos');
  const [bolsilloView, setBolsilloView] = useState<BolsilloInnerView>('movimientos');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [fundingFilter, setFundingFilter] = useState<FundingFilter>('all');
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [undoMenuOpen, setUndoMenuOpen] = useState(false);
  const [revertConfirmOpen, setRevertConfirmOpen] = useState(false);
  const [resetEconomyOpen, setResetEconomyOpen] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptContext, setReceiptContext] = useState<{ date?: string; store?: string }>({});
  const [lastBatch, setLastBatch] = useState<{ batchId: string; count: number } | null>(() => {
    try {
      const raw = localStorage.getItem('nexo_last_import_batch');
      return raw ? (JSON.parse(raw) as { batchId: string; count: number }) : null;
    } catch {
      return null;
    }
  });
  const [lastAction, setLastAction] = useState<{ label: string; run: () => void } | null>(null);
  const [hasSnapshot, setHasSnapshot] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('nexo_finance_snapshot');
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { expiresAt?: number };
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem('nexo_finance_snapshot');
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });

  const saveSnapshot = () => {
    try {
      localStorage.setItem(
        'nexo_finance_snapshot',
        JSON.stringify({
          jointAccount: fin.jointAccount,
          savedAt: new Date().toISOString(),
          expiresAt: Date.now() + 30 * 60 * 1000,
        })
      );
      setHasSnapshot(true);
    } catch {
      // Ignorar cuota de almacenamiento
    }
  };

  const restoreSnapshot = () => {
    try {
      const raw = localStorage.getItem('nexo_finance_snapshot');
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        jointAccount?: typeof fin.jointAccount;
        expiresAt?: number;
      };
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem('nexo_finance_snapshot');
        setHasSnapshot(false);
        pushToast(
          isEn ? 'Temporary snapshot expired (30 min TTL)' : 'El snapshot temporal caducó (límite 30 min)',
          { emoji: '⏳' }
        );
        setUndoMenuOpen(false);
        return;
      }
      if (parsed.jointAccount) {
        updateFinancePrefs({ jointAccount: parsed.jointAccount });
        pushToast(
          isEn ? 'Previous local snapshot restored' : 'Snapshot local previo restaurado',
          { emoji: '⏪', tone: 'success' }
        );
      }
    } catch {
      pushToast(isEn ? 'Could not restore snapshot' : 'No se pudo restaurar el snapshot', { emoji: '⚠️' });
    }
    setUndoMenuOpen(false);
  };

  const handleDeleteExpense = (exp: Expense) => {
    deleteExpense(exp.id);
    const restoreFn = () => {
      addExpense({
        title: exp.title,
        amount: exp.amount,
        category: exp.category,
        paidBy: exp.paidBy,
        splitType: exp.splitType,
        splitPercentA: exp.splitPercentA,
        date: exp.date,
        isSettlement: exp.isSettlement,
        fundingSource: exp.fundingSource,
        countsTowardWaterfall: exp.countsTowardWaterfall,
        importBatchId: exp.importBatchId,
        note: exp.note,
        merchant: exp.merchant,
        isCostco: exp.isCostco,
        prorateMonths: exp.prorateMonths,
      });
    };
    setLastAction({
      label: isEn ? `Restore "${exp.title}"` : `Restaurar "${exp.title}"`,
      run: restoreFn,
    });
    pushToast(isEn ? `Deleted "${exp.title}"` : `Eliminado "${exp.title}"`, {
      emoji: '🗑️',
      tone: 'neutral',
      actionLabel: isEn ? 'Undo' : 'Deshacer',
      onAction: () => {
        restoreFn();
        setLastAction(null);
      },
    });
  };

  const [setupOpen, setSetupOpen] = useState(() => !state.settings.finance.setupCompleted);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [merchant, setMerchant] = useState('');
  const [fundingSource, setFundingSource] = useState<ExpenseFundingSource>('joint');
  const [expenseScope, setExpenseScope] = useState<ExpenseScope>('household');
  const [subcategory, setSubcategory] = useState<ExpenseSubcategory>('supermercado');
  const [reimbursementMode, setReimbursementMode] = useState<ReimbursementMode>('none');
  const [deductMonth, setDeductMonth] = useState<string>(() => addMonthsToYearMonth(currentMonth, 1));
  const [isCostco, setIsCostco] = useState(false);
  const [prorateMonths, setProrateMonths] = useState(1);
  const [category, setCategory] = useState<ExpenseCategory>('supermercado');
  const [paidBy, setPaidBy] = useState<UserId>(state.activeUserId);
  const [splitType, setSplitType] = useState<SplitType>('50_50');
  const [date, setDate] = useState(() => todayISO());
  const [formError, setFormError] = useState('');

  const financeMode = fin.financeMode ?? 'joint_and_personal';
  const showJoint = financeMode === 'joint_and_personal';
  const showSettlement = financeMode !== 'simple_personal';

  // Filtrado de privacidad estricto: nunca muestra gastos personales privados del otro usuario
  const visibleExpenses = useMemo(
    () => getVisibleExpenses(state.expenses, state.activeUserId),
    [state.activeUserId, state.expenses]
  );

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    for (const exp of visibleExpenses) {
      if (exp.date.length >= 7) set.add(exp.date.slice(0, 7));
    }
    for (const c of state.contributions) {
      if (c.date.length >= 7) set.add(c.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [currentMonth, state.contributions, visibleExpenses]);

  // Saldo personal estricto: ignora fondo común, gastos privados, aportes extra y descuentos del mes siguiente
  const balance = useMemo(() => calculateBalance(visibleExpenses), [visibleExpenses]);

  const analytics = useMemo(
    () =>
      calculateMonthlyAnalytics(
        visibleExpenses.filter((e) => e.expenseScope !== 'personal' && !e.isPrivate),
        selectedMonth,
        { prorateCostco: Boolean(fin.prorateCostco) }
      ),
    [fin.prorateCostco, selectedMonth, visibleExpenses]
  );

  const jointSummary = useMemo(
    () =>
      calculateJointFundSummary(
        visibleExpenses,
        state.contributions,
        jointAccount,
        selectedMonth,
        { prorateCostco: Boolean(fin.prorateCostco) }
      ),
    [fin.prorateCostco, jointAccount, selectedMonth, state.contributions, visibleExpenses]
  );

  const filteredExpenses = useMemo(() => {
    return visibleExpenses
      .filter((exp) => {
        if (exp.expenseScope === 'personal' || exp.isPrivate) return false;
        if (selectedMonth !== 'all' && exp.date.slice(0, 7) !== selectedMonth) return false;
        if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
        const src: ExpenseFundingSource = exp.fundingSource === 'joint' ? 'joint' : 'personal';
        if (fundingFilter !== 'all' && src !== fundingFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [fundingFilter, selectedCategory, selectedMonth, visibleExpenses]);

  const personalPocketExpenses = useMemo(() => {
    return visibleExpenses
      .filter((exp) => {
        if (exp.expenseScope !== 'personal' && !exp.isPrivate) return false;
        if (selectedMonth !== 'all' && exp.date.slice(0, 7) !== selectedMonth) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [selectedMonth, visibleExpenses]);

  const personalPocketTotal = useMemo(
    () => personalPocketExpenses.reduce((acc, e) => acc + e.amount, 0),
    [personalPocketExpenses]
  );

  const effectiveSubTab: FinanceSubTab = useMemo(() => {
    if (financeMode === 'simple_personal' && (subTab === 'fondo' || subTab === 'gastos')) return 'bolsillo';
    if (financeMode === 'personal_only' && subTab === 'fondo') return 'gastos';
    return subTab;
  }, [financeMode, subTab]);

  const activeRecurringCount = useMemo(
    () => (state.recurringExpenses ?? []).filter((r) => r.active).length,
    [state.recurringExpenses]
  );

  const { activeHouseholdLoansCount, activePersonalLoansCount } = useMemo(() => {
    const visible = getVisibleLoans(state.loans, state.activeUserId).filter(
      (l) => l.active && l.remainingBalance > 0.01
    );
    return {
      activeHouseholdLoansCount: visible.filter((l) => l.scope === 'household').length,
      activePersonalLoansCount: visible.filter((l) => l.scope === 'personal').length,
    };
  }, [state.activeUserId, state.loans]);

  const pctA = state.settings.defaultSplitPercentA;

  const openAddModal = (
    defaultSource: ExpenseFundingSource = showJoint ? 'joint' : 'personal',
    defaultScope: ExpenseScope = financeMode === 'simple_personal' ? 'personal' : 'household'
  ) => {
    const tDate = todayISO();
    setEditingExpense(null);
    setTitle('');
    setAmountInput('');
    setMerchant('');
    setExpenseScope(defaultScope);
    setFundingSource(defaultScope === 'personal' ? 'personal' : defaultSource);
    setSubcategory(defaultScope === 'personal' ? 'compras' : 'supermercado');
    setReimbursementMode(defaultScope === 'household' && defaultSource === 'personal' ? 'reimburse' : 'none');
    setDeductMonth(addMonthsToYearMonth(tDate.slice(0, 7), 1));
    setIsCostco(false);
    setProrateMonths(1);
    setCategory(defaultScope === 'personal' ? 'otros' : 'supermercado');
    setPaidBy(state.activeUserId);
    setSplitType('50_50');
    setDate(tDate);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (exp: Expense) => {
    if (exp.isSettlement) return;
    const sc: ExpenseScope = exp.expenseScope === 'personal' || exp.isPrivate ? 'personal' : 'household';
    setEditingExpense(exp);
    setTitle(exp.title);
    setAmountInput(exp.amount.toFixed(2).replace('.', ','));
    setMerchant(exp.merchant ?? '');
    setExpenseScope(sc);
    setFundingSource(sc === 'personal' ? 'personal' : exp.fundingSource === 'joint' ? 'joint' : 'personal');
    setSubcategory(exp.subcategory ?? 'otros');
    setReimbursementMode(exp.reimbursementMode ?? 'none');
    setDeductMonth(exp.deductMonth ?? addMonthsToYearMonth(exp.date.slice(0, 7), 1));
    setIsCostco(isExpenseCostco(exp));
    setProrateMonths(exp.prorateMonths ?? 1);
    setCategory(exp.category);
    setPaidBy(exp.paidBy);
    setSplitType(exp.splitType);
    setDate(exp.date);
    setFormError('');
    setModalOpen(true);
  };

  const handleTitleOrMerchantChange = (nextTitle: string, nextMerchant: string) => {
    setTitle(nextTitle);
    setMerchant(nextMerchant);
    if (!editingExpense && /\bcostco\b|\bkirkland\b/i.test(`${nextTitle} ${nextMerchant}`)) {
      setIsCostco(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amountInput.trim().replace(',', '.'));
    if (!title.trim()) {
      setFormError(t.casa.conceptPlaceholder);
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError(`> 0 ${currency.symbol}`);
      return;
    }
    const cleanAmount = Math.round(parsedAmount * 100) / 100;
    const effectiveFunding: ExpenseFundingSource = expenseScope === 'personal' ? 'personal' : fundingSource;
    const effectiveSplitType: SplitType = effectiveFunding === 'joint' || expenseScope === 'personal' ? '50_50' : splitType;
    const splitPercentA =
      effectiveSplitType === '50_50'
        ? 50
        : effectiveSplitType === 'proportional'
        ? editingExpense
          ? editingExpense.splitPercentA
          : pctA
        : paidBy === 'A'
        ? 0
        : 100;

    const effReimbMode: ReimbursementMode =
      expenseScope === 'household' && effectiveFunding === 'personal' ? reimbursementMode : 'none';

    const payload = {
      title: title.trim(),
      amount: cleanAmount,
      category,
      subcategory,
      paidBy,
      splitType: effectiveSplitType,
      splitPercentA,
      date,
      fundingSource: effectiveFunding,
      expenseScope,
      isPrivate: expenseScope === 'personal',
      ownerUserId: editingExpense?.ownerUserId ?? state.activeUserId,
      reimbursementMode: effReimbMode,
      reimbursementStatus:
        effReimbMode === 'reimburse'
          ? (editingExpense?.reimbursementStatus === 'settled' ? 'settled' as const : 'pending' as const)
          : 'none' as const,
      deductMonth: effReimbMode === 'deduct_next_month' ? deductMonth : undefined,
      merchant: merchant.trim() || undefined,
      isCostco,
      prorateMonths: isCostco ? prorateMonths : 1,
    };

    if (editingExpense) {
      updateExpense(editingExpense.id, payload);
    } else {
      addExpense(payload);
      if (category === 'supermercado') {
        const ctxDate = date;
        const ctxStore = merchant.trim() || title.trim();
        pushToast(
          isEn
            ? 'Supermarket expense logged! Add ticket items?'
            : 'Compra de súper guardada. ¿Añadir productos a Mercado?',
          {
            emoji: '🧾',
            tone: 'accent',
            actionLabel: isEn ? 'Add receipt' : 'Añadir ticket',
            onAction: () => {
              setReceiptContext({ date: ctxDate, store: ctxStore });
              setReceiptModalOpen(true);
            },
          }
        );
      }
    }
    setModalOpen(false);
  };

  const handleSettle = () => {
    if (!balance.debtorId || !balance.creditorId || balance.amount < 0.01) return;
    addExpense({
      title: `${t.casa.settlementWord}: ${state.users[balance.debtorId].name} → ${state.users[balance.creditorId].name}`,
      amount: balance.amount,
      category: 'otros',
      paidBy: balance.debtorId,
      splitType: '100_other',
      splitPercentA: balance.debtorId === 'A' ? 0 : 100,
      fundingSource: 'personal',
      date: todayISO(),
      isSettlement: true,
    });
    setSettleConfirmOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportSanitizedExpensesCsv(filteredExpenses, {
      A: state.users.A.name,
      B: state.users.B.name,
    });
    const suffix = selectedMonth === 'all' ? 'todos' : selectedMonth;
    triggerDownload(csv, `nexo-gastos-${suffix}.csv`, 'text/csv;charset=utf-8');
    setExportOpen(false);
    pushToast(isEn ? 'Sanitized CSV exported' : 'CSV sanitizado descargado', {
      emoji: '📄',
      tone: 'success',
    });
  };

  const handleExportJson = () => {
    const json = exportSanitizedExpensesJson(filteredExpenses);
    const suffix = selectedMonth === 'all' ? 'todos' : selectedMonth;
    triggerDownload(json, `nexo-gastos-${suffix}.json`, 'application/json;charset=utf-8');
    setExportOpen(false);
    pushToast(isEn ? 'Sanitized JSON exported' : 'JSON sanitizado descargado', {
      emoji: '🗂️',
      tone: 'success',
    });
  };

  const hasCostcoThisView =
    analytics.costcoCashflowTotal > 0 || analytics.costcoProratedTotal > 0;
  const monthShortLabel = formatMonthLabel(
    selectedMonth === 'all' ? currentMonth : selectedMonth
  ).split(' ')[0];

  return (
    <div className="space-y-4">
      {/* Barra compacta superior: Modo discreto, Importar, Exportar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            id="finance-discreet-btn"
            type="button"
            onClick={() => updateFinancePrefs({ discreetMode: !discreet })}
            className={`h-9 px-3 rounded-full text-[12px] font-bold flex items-center gap-1.5 border nexo-tactile ${
              discreet
                ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                : 'nexo-glass-chip text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
            }`}
            aria-pressed={discreet}
          >
            {discreet ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">
              {isEn ? (discreet ? 'Hidden' : 'Discreet') : discreet ? 'Ocultos' : 'Discreto'}
            </span>
          </button>

          <button
            id="finance-setup-btn"
            type="button"
            onClick={() => setSetupOpen(true)}
            aria-label={isEn ? 'Configure finance mode' : 'Configurar finanzas'}
            className="h-9 px-3 rounded-full nexo-glass-chip border text-[12px] font-bold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink flex items-center gap-1.5 nexo-tactile"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Setup' : 'Configurar'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 relative">
          <button
            id="finance-undo-btn"
            type="button"
            onClick={() => setUndoMenuOpen((v) => !v)}
            aria-expanded={undoMenuOpen}
            className="h-9 px-3 rounded-full nexo-glass-chip border text-[12px] font-bold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink flex items-center gap-1.5 nexo-tactile"
          >
            <Undo2 className="w-3.5 h-3.5 text-amber dark:text-amber-light" />
            <span className="hidden sm:inline">{isEn ? 'Undo' : 'Deshacer'}</span>
          </button>

          {undoMenuOpen && (
            <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl nexo-glass-modal border p-1.5 shadow-xl space-y-1">
              <button
                type="button"
                disabled={!lastAction}
                onClick={() => {
                  lastAction?.run();
                  setLastAction(null);
                  setUndoMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-[12px] font-semibold text-ink dark:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated disabled:opacity-40"
              >
                {lastAction ? `↩️ ${lastAction.label}` : isEn ? 'Undo last action' : 'Deshacer última acción'}
              </button>
              <button
                type="button"
                disabled={!lastBatch}
                onClick={() => {
                  setUndoMenuOpen(false);
                  setRevertConfirmOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-[12px] font-semibold text-rose dark:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/15 disabled:opacity-40"
              >
                {lastBatch
                  ? isEn
                    ? `Revert last import (${lastBatch.count})`
                    : `Revertir última importación (${lastBatch.count})`
                  : isEn
                  ? 'No import batch to revert'
                  : 'Sin importación reciente'}
              </button>
              <button
                type="button"
                disabled={!hasSnapshot}
                onClick={restoreSnapshot}
                className="w-full text-left px-3 py-2 rounded-xl text-[12px] font-semibold text-ink dark:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated disabled:opacity-40"
              >
                {isEn ? 'Restore previous snapshot' : 'Restaurar snapshot local previo'}
              </button>
              <div className="my-1 border-t border-line/70 dark:border-night-line" />
              <button
                id="finance-reset-open-btn"
                type="button"
                onClick={() => {
                  setUndoMenuOpen(false);
                  setResetStep(1);
                  setResetEconomyOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-[12px] font-bold text-rose dark:text-rose-light hover:bg-rose-soft/70 dark:hover:bg-rose/15 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                {isEn ? 'Reset economy data…' : 'Reiniciar economía…'}
              </button>
            </div>
          )}

          <button
            id="finance-import-btn"
            type="button"
            onClick={() => {
              saveSnapshot();
              setImportOpen(true);
            }}
            className="h-9 px-3.5 rounded-full nexo-glass-chip border text-[12px] font-bold text-ink dark:text-night-ink flex items-center gap-1.5 nexo-tactile"
          >
            <Upload className="w-3.5 h-3.5 text-terracotta dark:text-terracotta-light" />
            <span>{isEn ? 'Import' : 'Importar'}</span>
          </button>

          <button
            id="finance-export-btn"
            type="button"
            onClick={() => setExportOpen(true)}
            aria-label={isEn ? 'Export expenses' : 'Exportar gastos'}
            className="h-9 px-3.5 rounded-full nexo-glass-chip border text-[12px] font-bold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink flex items-center gap-1.5 nexo-tactile"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Export' : 'Exportar'}</span>
          </button>
        </div>
      </div>

      {/* HERO 1: Fondo común Revolut — Colchón restante del mes (solo en modo conjunta + personal) */}
      {showJoint && (
      <section
        id="joint-cushion-card"
        className="rounded-[30px] nexo-glass-card border p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-sage dark:text-sage-light flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {jointAccount.name} · {monthShortLabel}
              </span>
            </p>
            <p className="text-[11.5px] font-semibold text-ink-soft dark:text-night-muted mt-1">
              {isEn ? 'Remaining monthly cushion' : 'Colchón restante del mes'}
            </p>
            <p
              id="joint-cushion-amount"
              className={`text-[32px] font-extrabold tracking-tight leading-none mt-1 tabular-nums ${
                jointSummary.remainingCushion < 0
                  ? 'text-rose dark:text-rose-light'
                  : jointSummary.remainingCushion < 150
                  ? 'text-amber dark:text-amber-light'
                  : 'text-ink dark:text-night-ink'
              }`}
            >
              {fmt(jointSummary.remainingCushion)}
            </p>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-cream/90 dark:bg-night-elevated border border-line/70 dark:border-white/10 text-[10.5px] font-bold text-ink-soft dark:text-night-muted shrink-0">
            {jointSummary.poolSource === 'target'
              ? isEn
                ? 'Estimated'
                : 'Estimado'
              : isEn
              ? 'Live pool'
              : 'Con aportes'}
          </span>
        </div>

        {/* 3 mini-métricas claras del fondo común */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[20px] bg-cream/75 dark:bg-night-elevated/80 px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? 'Pooled' : 'Aportes'}
            </p>
            <p className="text-[13.5px] font-extrabold text-sage dark:text-sage-light tabular-nums mt-0.5 truncate">
              {fmt(jointSummary.poolBase)}
            </p>
          </div>
          <div className="rounded-[20px] bg-cream/75 dark:bg-night-elevated/80 px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? 'Fixed' : 'Fijos'}
            </p>
            <p className="text-[13.5px] font-extrabold text-amber dark:text-amber-light tabular-nums mt-0.5 truncate">
              {fmt(jointSummary.committedFixedTotal)}
            </p>
          </div>
          <div className="rounded-[20px] bg-cream/75 dark:bg-night-elevated/80 px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {isEn ? 'Variable' : 'Variable'}
            </p>
            <p className="text-[13.5px] font-extrabold text-terracotta dark:text-terracotta-light tabular-nums mt-0.5 truncate">
              {fmt(jointSummary.jointVariableSpent)}
            </p>
          </div>
        </div>

        {hasCostcoThisView && (
          <div className="pt-2 border-t border-line/55 dark:border-white/8 flex items-center justify-between gap-2 text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber dark:text-amber-light">
              <Package className="w-3.5 h-3.5" />
              Costco ({isEn ? 'included' : 'incluido'}):{' '}
              <strong className="tabular-nums">
                {fmt(fin.prorateCostco ? analytics.costcoProratedTotal : analytics.costcoCashflowTotal)}
              </strong>
              {fin.prorateCostco && analytics.costcoCashflowTotal !== analytics.costcoProratedTotal && (
                <span className="text-[10px] font-medium opacity-80">
                  · {isEn ? 'prorated' : 'prorrateado'}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setSubTab('analisis')}
              className="font-bold text-terracotta dark:text-terracotta-light hover:underline shrink-0"
            >
              {isEn ? 'Breakdown' : 'Ver desglose'}
            </button>
          </div>
        )}

        <button
          id="finance-add-btn"
          type="button"
          onClick={() => openAddModal('joint')}
          className="w-full h-11 rounded-full bg-terracotta text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm hover:brightness-95 nexo-tactile"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {t.casa.addExpenseBtn}
        </button>
      </section>
      )}

      {!showJoint && (
        <button
          id="finance-add-btn"
          type="button"
          onClick={() => openAddModal('personal', financeMode === 'simple_personal' ? 'personal' : 'household')}
          className="w-full h-11 rounded-full bg-terracotta text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm hover:brightness-95 nexo-tactile"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {financeMode === 'simple_personal'
            ? isEn
              ? 'Add personal expense'
              : 'Añadir gasto personal'
            : t.casa.addExpenseBtn}
        </button>
      )}

      {/* HERO 2 (separado): Cuentas personales · Saldo de liquidación entre ambos */}
      {showSettlement && (
      <section
        id="personal-settlement-card"
        className="rounded-[26px] nexo-glass-card border px-4 py-3.5 flex items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-ink-soft dark:text-night-muted flex items-center gap-1">
            <UserRound className="w-3 h-3 shrink-0" />
            <span>
              {isEn ? 'Personal accounts · Settlement' : 'Cuentas personales · Liquidación'}
            </span>
          </p>
          {balance.debtorId && balance.creditorId ? (
            <div className="flex items-baseline gap-2 flex-wrap mt-0.5">
              <p
                id="finance-balance-amount"
                className="text-[19px] font-extrabold text-ink dark:text-night-ink tabular-nums leading-tight"
              >
                {fmt(balance.amount)}
              </p>
              <p className="text-[12px] text-ink-soft dark:text-night-muted">
                <strong className="text-ink dark:text-night-ink">
                  {getShortName(state.users[balance.debtorId].name)}
                </strong>{' '}
                {t.casa.owesWord}{' '}
                <strong className="text-ink dark:text-night-ink">
                  {getShortName(state.users[balance.creditorId].name)}
                </strong>
              </p>
            </div>
          ) : (
            <p
              id="finance-balance-amount"
              className="text-[16px] font-extrabold text-sage dark:text-sage-light flex items-center gap-1.5 mt-0.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {t.casa.settledTitle}
            </p>
          )}
          <p className="text-[10px] text-ink-soft/85 dark:text-night-muted/85 mt-0.5">
            {isEn
              ? 'Separate from joint fund contributions & private expenses.'
              : 'Aparte del fondo común y gastos privados.'}
          </p>
        </div>

        {balance.amount >= 0.01 && (
          <button
            id="finance-settle-btn"
            type="button"
            onClick={() => setSettleConfirmOpen(true)}
            className="h-9 px-3.5 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light font-bold text-[12px] flex items-center gap-1.5 nexo-tactile shrink-0"
          >
            <Handshake className="w-3.5 h-3.5" />
            {t.casa.settleBtn}
          </button>
        )}
      </section>
      )}

      {/* Selector de mes + Sub-pestañas internas adaptadas al modo */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <select
            aria-label="Mes"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 px-3.5 rounded-full nexo-glass-chip border text-[12.5px] font-semibold text-ink dark:text-night-ink"
          >
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
            <option value="all">{t.casa.allMonths}</option>
          </select>

          <span className="text-[11.5px] font-medium text-ink-soft dark:text-night-muted tabular-nums">
            {(effectiveSubTab === 'bolsillo' ? personalPocketExpenses : filteredExpenses).length}{' '}
            {(effectiveSubTab === 'bolsillo' ? personalPocketExpenses : filteredExpenses).length === 1
              ? t.casa.movementOne
              : t.casa.movementMany}
          </span>
        </div>

        <SegmentedControl<FinanceSubTab>
          ariaLabel={isEn ? 'Finance sections' : 'Secciones de cuentas'}
          compact
          value={effectiveSubTab}
          onChange={setSubTab}
          options={
            financeMode === 'simple_personal'
              ? [
                  { id: 'bolsillo', label: isEn ? '🔒 My pocket' : '🔒 Mi bolsillo' },
                  { id: 'analisis', label: isEn ? 'Reports' : 'Informes' },
                ]
              : financeMode === 'personal_only'
              ? [
                  { id: 'gastos', label: isEn ? 'Household' : 'Casa' },
                  { id: 'bolsillo', label: isEn ? '🔒 My pocket' : '🔒 Mi bolsillo' },
                  { id: 'analisis', label: isEn ? 'Reports' : 'Informes' },
                ]
              : [
                  { id: 'fondo', label: isEn ? 'Joint' : 'Fondo' },
                  { id: 'gastos', label: isEn ? 'Household' : 'Casa' },
                  { id: 'bolsillo', label: isEn ? '🔒 Pocket' : '🔒 Bolsillo' },
                  { id: 'analisis', label: isEn ? 'Reports' : 'Informes' },
                ]
          }
        />
      </div>

      {effectiveSubTab === 'fondo' ? (
        <JointFundPanel
          selectedMonth={selectedMonth}
          fmt={fmt}
          onOpenAddJointExpense={() => openAddModal('joint', 'household')}
        />
      ) : effectiveSubTab === 'analisis' ? (
        <Suspense
          fallback={
            <div className="h-44 rounded-[28px] bg-cream-deep/60 dark:bg-night-elevated/60 animate-pulse" />
          }
        >
          <FinanceReportsPanel
            selectedMonth={selectedMonth}
            fmt={fmt}
            defaultScope={financeMode === 'simple_personal' ? 'personal' : 'household'}
          />
        </Suspense>
      ) : effectiveSubTab === 'bolsillo' ? (
        privacyLock.isLockedPrivateZone ? (
          <PrivacyLockGate
            mode="inline"
            locked
            config={privacyLock.config}
            title={isEn ? 'Unlock My pocket' : 'Desbloquea Mi bolsillo'}
            onUnlocked={privacyLock.unlock}
          />
        ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'movimientos' as const, label: isEn ? 'Expenses' : 'Movimientos' },
                {
                  id: 'prestamos' as const,
                  label:
                    activePersonalLoansCount > 0
                      ? isEn
                        ? `🏦 My loans (${activePersonalLoansCount})`
                        : `🏦 Mis préstamos (${activePersonalLoansCount})`
                      : isEn
                        ? '🏦 My loans'
                        : '🏦 Mis préstamos',
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBolsilloView(opt.id)}
                className={`h-8 px-3.5 rounded-full text-[12px] font-bold border nexo-tactile ${
                  bolsilloView === opt.id
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {bolsilloView === 'prestamos' ? (
            <Suspense
              fallback={
                <div className="rounded-3xl nexo-glass-card p-6 text-center text-[12px] text-ink-soft dark:text-night-muted">
                  {isEn ? 'Loading loans…' : 'Cargando préstamos…'}
                </div>
              }
            >
              <LoansPanel fmt={fmt} lockScope="personal" />
            </Suspense>
          ) : (
            <>
              <section className="rounded-[26px] nexo-glass-card border border-sky/25 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-sky dark:text-sky-light flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    {isEn ? 'Private wallet — only visible to you' : 'Mi bolsillo — solo visible para ti'}
                  </p>
                  <p className="text-[24px] font-extrabold text-ink dark:text-night-ink tabular-nums mt-0.5">
                    {fmt(personalPocketTotal)}
                  </p>
                  <p className="text-[11px] text-ink-soft dark:text-night-muted">
                    {isEn
                      ? 'Protected by Supabase RLS. Never included in partner settlement.'
                      : 'Protegido por RLS en Supabase. No entra en la liquidación de pareja.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal('personal', 'personal')}
                  className="h-9 px-3.5 rounded-full bg-ink dark:bg-night-ink text-cream dark:text-night text-[12px] font-bold shrink-0 nexo-tactile"
                >
                  + {isEn ? 'Add' : 'Añadir'}
                </button>
              </section>

              <section className="rounded-[28px] nexo-glass-card border divide-y divide-line/60 dark:divide-night-line overflow-hidden">
                {personalPocketExpenses.length === 0 ? (
                  <div className="p-6 text-center space-y-1">
                    <p className="text-[24px]">🔒</p>
                    <p className="text-[13px] font-bold text-ink dark:text-night-ink">
                      {isEn ? 'No private expenses this period' : 'Sin gastos privados en este periodo'}
                    </p>
                  </div>
                ) : (
                  personalPocketExpenses.map((exp) => {
                    const subMeta = exp.subcategory ? SUBCATEGORY_META[exp.subcategory] : null;
                    return (
                      <div key={exp.id} className="px-4 py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                            {subMeta ? `${subMeta.emoji} ` : ''}{exp.title}
                          </p>
                          <p className="text-[11px] text-ink-soft dark:text-night-muted">
                            {formatShortDate(exp.date)}
                            {subMeta ? ` · ${subMeta.label}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[14px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                            {fmt(exp.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditModal(exp)}
                            aria-label={t.common.edit}
                            className="p-1.5 rounded-full text-ink-soft hover:text-ink"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp)}
                            aria-label={t.common.delete}
                            className="p-1.5 rounded-full text-ink-soft hover:text-rose"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            </>
          )}
        </div>
        )
      ) : (
        <div className="space-y-3">
          {/* Sub-selector compacto: Movimientos vs Recurrentes vs Préstamos + Ticket → Mercado */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'movimientos' as const, label: isEn ? 'Ledger' : 'Movimientos' },
                  {
                    id: 'recurrentes' as const,
                    label: isEn
                      ? `Recurring (${activeRecurringCount})`
                      : `Recurrentes (${activeRecurringCount})`,
                  },
                  {
                    id: 'prestamos' as const,
                    label:
                      activeHouseholdLoansCount + activePersonalLoansCount > 0
                        ? isEn
                          ? `🏦 Loans (${activeHouseholdLoansCount + activePersonalLoansCount})`
                          : `🏦 Préstamos (${activeHouseholdLoansCount + activePersonalLoansCount})`
                        : isEn
                          ? '🏦 Loans'
                          : '🏦 Préstamos',
                  },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGastosView(opt.id)}
                  className={`h-8 px-3.5 rounded-full text-[12px] font-bold border nexo-tactile ${
                    gastosView === opt.id
                      ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                      : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              id="finance-ticket-to-market-btn"
              type="button"
              onClick={() => {
                setReceiptContext({ date: todayISO(), store: '' });
                setReceiptModalOpen(true);
              }}
              className="h-8 px-3 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light border border-sage/30 text-[11.5px] font-bold flex items-center gap-1.5 nexo-tactile"
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>{isEn ? 'Receipt → Market' : 'Ticket → Mercado'}</span>
            </button>
          </div>

          {gastosView === 'recurrentes' ? (
            <RecurringExpensesPanel fmt={fmt} />
          ) : gastosView === 'prestamos' ? (
            privacyLock.isLockedPrivateZone ? (
              <PrivacyLockGate
                mode="inline"
                locked
                config={privacyLock.config}
                title={isEn ? 'Unlock Loans & Cards' : 'Desbloquea Préstamos y tarjetas'}
                onUnlocked={privacyLock.unlock}
              />
            ) : (
              <Suspense
                fallback={
                  <div className="rounded-3xl nexo-glass-card p-6 text-center text-[12px] text-ink-soft dark:text-night-muted">
                    {isEn ? 'Loading loans…' : 'Cargando préstamos…'}
                  </div>
                }
              >
                <LoansPanel fmt={fmt} defaultScope="household" />
              </Suspense>
            )
          ) : (
            <>
              {/* Filtro de origen: Todos | Fondo común | Personales */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all' as const, label: t.common.all },
                    { id: 'joint' as const, label: isEn ? '💳 Joint fund' : '💳 Fondo común' },
                    { id: 'personal' as const, label: isEn ? '👤 Personal' : '👤 Personales' },
                  ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFundingFilter(f.id)}
                    className={`shrink-0 h-8 px-3 rounded-full text-[11.5px] font-bold border nexo-tactile ${
                      fundingFilter === f.id
                        ? 'bg-sage text-white border-sage'
                        : 'nexo-glass-chip text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <FilterPillBar<ExpenseCategory | 'all'>
                ariaLabel={t.casa.tabFinanzas}
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={[
                  { id: 'all', label: t.common.all },
                  ...ALL_CATEGORIES.map((cat) => ({
                    id: cat,
                    label: t.expenseCategories[cat],
                    emoji: EXPENSE_CATEGORY_META[cat].emoji,
                  })),
                ]}
              />

              <section className="space-y-2.5">
                {filteredExpenses.length === 0 ? (
                  <div className="rounded-[28px] nexo-glass-card border border-dashed p-7 text-center">
                    <p className="text-[28px] leading-none mb-2">🧾</p>
                    <p className="text-[13.5px] font-semibold text-ink dark:text-night-ink">
                      {t.casa.noExpensesTitle}
                    </p>
                    <p className="text-[12px] text-ink-soft dark:text-night-muted mt-1">
                      {t.casa.noExpensesSub}
                    </p>
                  </div>
                ) : (
                  filteredExpenses.map((exp) => {
                    const meta = EXPENSE_CATEGORY_META[exp.category];
                    const payer = state.users[exp.paidBy];
                    const costco = isExpenseCostco(exp);
                    const prorate = costco ? exp.prorateMonths ?? 1 : 1;
                    const isJoint = exp.fundingSource === 'joint';

                    if (exp.isSettlement) {
                      return (
                        <div
                          key={exp.id}
                          className="rounded-[24px] bg-sage-soft/80 dark:bg-sage/18 backdrop-blur-md border border-sage/25 px-3.5 py-3 flex items-center gap-3"
                        >
                          <span className="w-10 h-10 rounded-2xl bg-sage text-white flex items-center justify-center shrink-0">
                            <Handshake className="w-5 h-5" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-ink dark:text-night-ink truncate">
                              {exp.title}
                            </p>
                            <p className="text-[11px] text-sage dark:text-sage-light font-medium">
                              {t.casa.settlementWord} · {formatShortDate(exp.date)}
                            </p>
                          </div>
                          <div className="text-right shrink-0 flex items-center gap-2">
                            <span className="text-[14px] font-bold text-sage dark:text-sage-light tabular-nums">
                              {fmt(exp.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp)}
                              aria-label={t.common.delete}
                              className="p-1.5 rounded-full text-ink-soft hover:text-rose hover:bg-white/60 dark:hover:bg-black/20 nexo-tactile"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={exp.id}
                        className="rounded-[24px] nexo-glass-card border px-3.5 py-3 flex items-center gap-3"
                      >
                        <span
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center text-[18px] shrink-0 ${meta.colorClass}`}
                        >
                          {meta.emoji}
                        </span>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                              {exp.title}
                            </p>
                            {isJoint && (
                              <span className="px-2 py-0.5 rounded-full bg-sage-soft/90 dark:bg-sage/22 text-sage dark:text-sage-light text-[9.5px] font-bold shrink-0">
                                💳 {isEn ? 'Joint' : 'Común'}
                              </span>
                            )}
                            {costco && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-soft dark:bg-amber/20 text-amber dark:text-amber-light text-[9.5px] font-bold shrink-0">
                                📦 Costco{prorate > 1 ? ` · ${prorate}m` : ''}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-ink-soft dark:text-night-muted mt-0.5 flex-wrap">
                            {exp.merchant && (
                              <>
                                <span className="font-semibold text-ink/80 dark:text-night-ink/80">
                                  {exp.merchant}
                                </span>
                                <span>·</span>
                              </>
                            )}
                            {isJoint ? (
                              <span className="font-semibold text-sage dark:text-sage-light">
                                💳 {jointAccount.name} ({isEn ? 'both' : 'ambos'})
                              </span>
                            ) : (
                              <>
                                <span
                                  className="inline-flex items-center gap-1 font-semibold"
                                  style={{ color: payer.accentColor }}
                                >
                                  {t.casa.paidByPrefix} {getShortName(payer.name)}
                                </span>
                                <span>·</span>
                                <span>
                                  {exp.splitType === '100_other'
                                    ? `100% ${getShortName(state.users[exp.paidBy === 'A' ? 'B' : 'A'].name)}`
                                    : formatSplitLabel(exp.splitType, exp.splitPercentA, exp.paidBy)}
                                </span>
                              </>
                            )}
                            <span>·</span>
                            <span>{formatShortDate(exp.date)}</span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end shrink-0 gap-1">
                          <span className="text-[14.5px] font-extrabold text-ink dark:text-night-ink tabular-nums">
                            {fmt(exp.amount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(exp)}
                              aria-label={`${t.common.edit} ${exp.title}`}
                              className="p-1.5 rounded-full text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated nexo-tactile"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp)}
                              aria-label={`${t.common.delete} ${exp.title}`}
                              className="p-1.5 rounded-full text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/20 nexo-tactile"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* Modal: Añadir / editar gasto */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExpense ? t.casa.editExpenseTitle : t.casa.newExpenseTitle}
        subtitle={
          fundingSource === 'joint'
            ? `${isEn ? 'Charged to' : 'Descuenta de'} ${jointAccount.name}`
            : t.casa.expenseSub
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-[12.5px] font-medium text-rose dark:text-rose-light bg-rose-soft dark:bg-rose/20 px-3.5 py-2 rounded-2xl">
              {formError}
            </p>
          )}

          {/* Ámbito del gasto: Casa / Pareja vs Personal privado */}
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {isEn ? 'Who is this expense for?' : '¿Para quién fue este gasto?'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="expense-scope-household"
                type="button"
                onClick={() => setExpenseScope('household')}
                className={`h-10 px-3 rounded-full border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                  expenseScope === 'household'
                    ? 'bg-terracotta text-white border-terracotta shadow-xs'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                }`}
              >
                <span>🏠 {isEn ? 'Household' : 'De la casa'}</span>
              </button>
              <button
                id="expense-scope-personal"
                type="button"
                onClick={() => {
                  setExpenseScope('personal');
                  setFundingSource('personal');
                  setReimbursementMode('none');
                }}
                className={`h-10 px-3 rounded-full border text-[12px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                  expenseScope === 'personal'
                    ? 'bg-sky text-white border-sky shadow-xs'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isEn ? 'Private (mine)' : 'Personal (privado)'}</span>
              </button>
            </div>
            {expenseScope === 'personal' && (
              <p className="text-[11px] text-sky dark:text-sky-light mt-1.5 px-1">
                {isEn
                  ? 'Only you can see this expense (enforced by Supabase RLS).'
                  : 'Solo tú puedes ver este gasto (protegido por RLS en Supabase).'}
              </p>
            )}
          </div>

          {/* Origen del pago: Fondo común vs Cuenta personal (solo si es de la casa) */}
          {expenseScope === 'household' && (
            <div className="space-y-2.5">
              {showJoint && (
                <div>
                  <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                    {isEn ? 'Paid from' : '¿De dónde salió el dinero?'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="expense-source-joint"
                      type="button"
                      onClick={() => {
                        setFundingSource('joint');
                        setReimbursementMode('none');
                      }}
                      className={`h-11 px-3 rounded-full border text-[12.5px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                        fundingSource === 'joint'
                          ? 'bg-sage text-white border-sage shadow-xs'
                          : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Joint fund' : 'Fondo común'}</span>
                    </button>
                    <button
                      id="expense-source-personal"
                      type="button"
                      onClick={() => {
                        setFundingSource('personal');
                        if (reimbursementMode === 'none') setReimbursementMode('reimburse');
                      }}
                      className={`h-11 px-3 rounded-full border text-[12.5px] font-bold flex items-center justify-center gap-1.5 nexo-tactile ${
                        fundingSource === 'personal'
                          ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent shadow-xs'
                          : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                      }`}
                    >
                      <UserRound className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Personal' : 'Cuenta personal'}</span>
                    </button>
                  </div>
                  {fundingSource === 'joint' && (
                    <p className="text-[11px] text-sage dark:text-sage-light mt-1.5 px-1 leading-snug">
                      {isEn
                        ? 'Attributed to the joint fund (both) — deducts from the monthly cushion and creates zero personal debt.'
                        : 'Se imputa al fondo común (ambos): descuenta del colchón del mes y no afecta saldos individuales.'}
                    </p>
                  )}
                </div>
              )}

              {/* Tratamiento cuando se pagó desde cuenta personal para la casa */}
              {fundingSource === 'personal' && (
                <div className="rounded-2xl bg-cream/80 dark:bg-night-elevated/70 border border-line/80 dark:border-white/10 p-3 space-y-2">
                  <p className="text-[11px] font-bold text-ink dark:text-night-ink">
                    {isEn ? 'How should this advance be handled?' : '¿Cómo tratamos este gasto pagado por ti?'}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        ['extra', isEn ? '🎁 Extra contribution (no payback)' : '🎁 Aporte extra (no se cobra)'],
                        ['reimburse', isEn ? '↩️ Reimburse from joint / partner' : '↩️ Reembolsar desde conjunta / pareja'],
                        ['deduct_next_month', isEn ? '⏭️ Deduct from next month transfer' : '⏭️ Descontar de mi aporte del mes siguiente'],
                      ] as [ReimbursementMode, string][]
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setReimbursementMode(m)}
                        className={`h-9 px-3 rounded-xl border text-left text-[12px] font-bold transition-colors ${
                          reimbursementMode === m
                            ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta text-terracotta dark:text-terracotta-light'
                            : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {reimbursementMode === 'deduct_next_month' && (
                    <label className="block pt-1">
                      <span className="text-[10.5px] font-semibold text-ink-soft">
                        {isEn ? 'Month to deduct from:' : 'Mes en que se descuenta:'}
                      </span>
                      <input
                        type="month"
                        value={deductMonth}
                        onChange={(e) => setDeductMonth(e.target.value)}
                        className="mt-0.5 w-full h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] tabular-nums"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Subcategoría detallada */}
          <div>
            <label className="block text-[11.5px] font-semibold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Detailed subcategory' : 'Subcategoría (para informes)'}
            </label>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value as ExpenseSubcategory)}
              className="w-full h-10 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            >
              {ALL_SUBCATEGORIES.map((sc) => (
                <option key={sc} value={sc}>
                  {SUBCATEGORY_META[sc].emoji} {SUBCATEGORY_META[sc].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.conceptLabel}
            </label>
            <input
              id="expense-title-input"
              type="text"
              value={title}
              onChange={(e) => handleTitleOrMerchantChange(e.target.value, merchant)}
              placeholder={t.casa.conceptPlaceholder}
              className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                {t.casa.amountLabel} ({currency.symbol})
              </label>
              <input
                id="expense-amount-input"
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0,00"
                className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[15px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                {t.casa.dateLabel}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
              />
            </div>
          </div>

          {/* Comercio y seguimiento Costco */}
          <div className="rounded-[22px] bg-cream/80 dark:bg-night-elevated/75 border border-line/75 dark:border-white/10 p-3 space-y-2.5">
            <input
              type="text"
              value={merchant}
              onChange={(e) => handleTitleOrMerchantChange(title, e.target.value)}
              placeholder={isEn ? 'Store / merchant (optional)' : 'Comercio / tienda (opcional, ej: Mercadona, Costco)'}
              className="w-full h-10 px-3.5 rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
            />
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-ink dark:text-night-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCostco}
                  onChange={(e) => setIsCostco(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
                <span>📦 {isEn ? 'Costco / bulk purchase' : 'Compra Costco / formato grande'}</span>
              </label>

              {isCostco && (
                <select
                  aria-label={isEn ? 'Prorate over months' : 'Prorratear en meses'}
                  value={prorateMonths}
                  onChange={(e) => setProrateMonths(Number(e.target.value))}
                  className="h-8 px-3 rounded-full bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12px] font-semibold text-ink dark:text-night-ink"
                >
                  {[1, 2, 3, 4, 6].map((m) => (
                    <option key={m} value={m}>
                      {m === 1
                        ? isEn
                          ? 'No prorating (1m)'
                          : 'Sin prorrateo (1m)'
                        : isEn
                        ? `Split over ${m} mo`
                        : `Prorratear ${m} meses`}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.categoryLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const meta = EXPENSE_CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-2xl border text-[11px] font-semibold nexo-tactile ${
                      category === cat
                        ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta dark:border-terracotta-light text-terracotta dark:text-terracotta-light'
                        : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink hover:border-terracotta/40'
                    }`}
                  >
                    <span className="text-[16px] leading-none">{meta.emoji}</span>
                    <span className="truncate max-w-full">{t.expenseCategories[cat]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {fundingSource === 'personal' && (
            <>
              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                  {t.casa.whoPaidLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['A', 'B'] as UserId[]).map((uid) => {
                    const u = state.users[uid];
                    const active = paidBy === uid;
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => setPaidBy(uid)}
                        className={`h-11 rounded-full border flex items-center justify-center gap-2 text-[13.5px] font-bold nexo-tactile px-2 ${
                          active
                            ? 'text-white border-transparent shadow-xs'
                            : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink hover:border-terracotta/40'
                        }`}
                        style={active ? { backgroundColor: u.accentColor } : undefined}
                      >
                        <span className="shrink-0">{u.avatarEmoji}</span>
                        <span className="truncate">{getShortName(u.name)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
                  {t.casa.splitLabel}
                </label>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: '50_50', label: t.casa.splitEqual, sub: t.casa.splitEqualSub },
                      {
                        id: 'proportional',
                        label: `${editingExpense && editingExpense.splitType === 'proportional' ? editingExpense.splitPercentA : pctA}% / ${100 - (editingExpense && editingExpense.splitType === 'proportional' ? editingExpense.splitPercentA : pctA)}%`,
                        sub: `${getShortName(state.users.A.name)} / ${getShortName(state.users.B.name)} · ${t.casa.splitPropSub}`,
                      },
                      {
                        id: '100_other',
                        label: `100% ${getShortName(state.users[paidBy === 'A' ? 'B' : 'A'].name)}`,
                        sub: t.casa.splitOtherSub,
                      },
                    ] as { id: SplitType; label: string; sub: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSplitType(opt.id)}
                      className={`w-full text-left px-4 py-2.5 rounded-2xl border nexo-tactile ${
                        splitType === opt.id
                          ? 'bg-terracotta-soft dark:bg-terracotta/20 border-terracotta dark:border-terracotta-light text-ink dark:text-night-ink'
                          : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink dark:text-night-ink hover:border-terracotta/40'
                      }`}
                    >
                      <p className="text-[13px] font-bold leading-tight">{opt.label}</p>
                      <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5">{opt.sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button
            id="expense-submit-btn"
            type="submit"
            className="w-full h-12 rounded-full bg-terracotta hover:bg-[#9E3A22] text-white font-bold text-[14px] shadow-sm nexo-tactile"
          >
            {editingExpense ? t.casa.saveChangesBtn : t.casa.saveExpenseBtn}
          </button>
        </form>
      </Modal>

      {/* Modal: Liquidar cuentas personales */}
      <Modal
        open={settleConfirmOpen}
        onClose={() => setSettleConfirmOpen(false)}
        title={t.casa.settleTitle}
        subtitle={`${t.casa.settleSub} ${fmt(0)}.`}
      >
        {balance.debtorId && balance.creditorId && (
          <div className="space-y-4">
            <div className="rounded-[24px] bg-sage-soft dark:bg-sage/20 p-4 flex items-center justify-center gap-3">
              <div className="text-center min-w-0">
                <span className="text-[26px]">{state.users[balance.debtorId].avatarEmoji}</span>
                <p className="text-[12px] font-bold text-ink dark:text-night-ink mt-0.5 truncate max-w-[90px]">
                  {getShortName(state.users[balance.debtorId].name)}
                </p>
              </div>
              <div className="flex flex-col items-center shrink-0">
                <span className="text-[16px] font-extrabold text-sage dark:text-sage-light tabular-nums">
                  {fmt(balance.amount)}
                </span>
                <ArrowRight className="w-4 h-4 text-sage dark:text-sage-light mt-0.5" />
              </div>
              <div className="text-center min-w-0">
                <span className="text-[26px]">{state.users[balance.creditorId].avatarEmoji}</span>
                <p className="text-[12px] font-bold text-ink dark:text-night-ink mt-0.5 truncate max-w-[90px]">
                  {getShortName(state.users[balance.creditorId].name)}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setSettleConfirmOpen(false)}
                className="flex-1 h-11 rounded-full bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink font-semibold text-[13.5px] nexo-tactile"
              >
                {t.common.cancel}
              </button>
              <button
                id="finance-confirm-settle-btn"
                type="button"
                onClick={handleSettle}
                className="flex-1 h-11 rounded-full bg-sage hover:bg-[#2F6355] text-white font-bold text-[13.5px] shadow-sm nexo-tactile"
              >
                {t.casa.confirmSettleBtn}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Importar facturas / extractos sanitizados */}
      {importOpen && (
        <Suspense fallback={null}>
          <FinanceImportModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onImported={(batchId, count) => {
              const info = { batchId, count };
              setLastBatch(info);
              try {
                localStorage.setItem('nexo_last_import_batch', JSON.stringify(info));
              } catch {
                // Ignorar cuota
              }
              setLastAction({
                label: isEn ? `Revert import (${count})` : `Revertir importación (${count})`,
                run: () => {
                  const removed = deleteExpenseBatch(batchId);
                  setLastBatch(null);
                  localStorage.removeItem('nexo_last_import_batch');
                  pushToast(
                    isEn ? `Reverted ${removed} imported items` : `Revertidos ${removed} movimientos del lote`,
                    { emoji: '↩️', tone: 'neutral' }
                  );
                },
              });
            }}
          />
        </Suspense>
      )}

      {/* Confirmación ligera: revertir última importación completa */}
      <Modal
        open={revertConfirmOpen}
        onClose={() => setRevertConfirmOpen(false)}
        title={isEn ? 'Revert last import batch' : 'Revertir última importación'}
        subtitle={
          lastBatch
            ? isEn
              ? `Removes only the ${lastBatch.count} movements from this batch. Manual expenses stay untouched.`
              : `Solo se eliminarán los ${lastBatch.count} movimientos creados en este lote. Tus gastos manuales no se tocan.`
            : undefined
        }
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setRevertConfirmOpen(false)}
            className="h-10 px-4 rounded-xl border border-line dark:border-night-line text-[12.5px] font-bold text-ink-soft"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (lastBatch) {
                const removed = deleteExpenseBatch(lastBatch.batchId);
                setLastBatch(null);
                setLastAction(null);
                localStorage.removeItem('nexo_last_import_batch');
                pushToast(
                  isEn
                    ? `Reverted ${removed} movements`
                    : `Se revirtieron ${removed} movimientos`,
                  { emoji: '↩️', tone: 'success' }
                );
              }
              setRevertConfirmOpen(false);
            }}
            className="h-10 px-4 rounded-xl bg-rose text-white text-[12.5px] font-bold"
          >
            {isEn ? 'Revert batch' : 'Revertir lote'}
          </button>
        </div>
      </Modal>

      {/* Modal: Exportación sanitizada */}
      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={isEn ? 'Sanitized export' : 'Exportación sanitizada'}
        subtitle={
          isEn
            ? `Exports ${filteredExpenses.length} visible movements with IBAN, account numbers and personal labels stripped.`
            : `Exporta ${filteredExpenses.length} movimientos visibles limpiando posibles IBAN, cuentas o titulares.`
        }
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredExpenses.length === 0}
            className="w-full p-3.5 rounded-[22px] bg-white dark:bg-night-elevated border border-line dark:border-night-line flex items-center gap-3 text-left hover:border-terracotta/50 disabled:opacity-50 nexo-tactile"
          >
            <span className="w-10 h-10 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold text-ink dark:text-night-ink">
                {isEn ? 'Download sanitized CSV' : 'Descargar CSV sanitizado'}
              </p>
              <p className="text-[11.5px] text-ink-soft dark:text-night-muted">
                {isEn ? 'Excel / Sheets compatible (;)' : 'Compatible con Excel y Google Sheets (;)'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredExpenses.length === 0}
            className="w-full p-3.5 rounded-[22px] bg-white dark:bg-night-elevated border border-line dark:border-night-line flex items-center gap-3 text-left hover:border-terracotta/50 disabled:opacity-50 nexo-tactile"
          >
            <span className="w-10 h-10 rounded-2xl bg-terracotta-soft dark:bg-terracotta/20 text-terracotta dark:text-terracotta-light flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold text-ink dark:text-night-ink">
                {isEn ? 'Download sanitized JSON' : 'Descargar JSON sanitizado'}
              </p>
              <p className="text-[11.5px] text-ink-soft dark:text-night-muted">
                {isEn ? 'Clean backup ready to re-import' : 'Copia limpia lista para volver a importar'}
              </p>
            </div>
          </button>
        </div>
      </Modal>

      {/* Asistente guiado de configuración de Finanzas */}
      {setupOpen && (
        <Suspense fallback={null}>
          <FinanceSetupWizard open={setupOpen} onClose={() => setSetupOpen(false)} />
        </Suspense>
      )}

      {/* Modal: Reiniciar economía (volver a un punto o borrar todo solo en Economía) */}
      <Modal
        open={resetEconomyOpen}
        onClose={() => {
          setResetEconomyOpen(false);
          setResetStep(1);
        }}
        title={isEn ? 'Reset Economy data' : 'Reiniciar datos de Economía'}
        subtitle={
          isEn
            ? 'Choose where to roll back. Market, Plans, Cycle, and your account are never touched.'
            : 'Elige a qué punto quieres volver. Mercado, Planes, Ciclo y tu cuenta no se tocan.'
        }
      >
        {resetStep === 1 ? (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!lastBatch}
              onClick={() => {
                setResetEconomyOpen(false);
                setRevertConfirmOpen(true);
              }}
              className="w-full p-3.5 rounded-[22px] bg-white dark:bg-night-elevated border border-line dark:border-night-line text-left hover:border-amber/50 disabled:opacity-45 nexo-tactile"
            >
              <p className="text-[13px] font-bold text-ink dark:text-night-ink">
                {lastBatch
                  ? isEn
                    ? `1. Revert last import (${lastBatch.count} items)`
                    : `1. Revertir última importación (${lastBatch.count} mov.)`
                  : isEn
                  ? '1. No recent import batch'
                  : '1. Sin importación reciente'}
              </p>
              <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5">
                {isEn
                  ? 'Deletes only rows created in the last CSV/PDF import.'
                  : 'Borra solo los movimientos creados en el último CSV/PDF.'}
              </p>
            </button>

            <button
              type="button"
              disabled={!hasSnapshot}
              onClick={() => {
                restoreSnapshot();
                setResetEconomyOpen(false);
              }}
              className="w-full p-3.5 rounded-[22px] bg-white dark:bg-night-elevated border border-line dark:border-night-line text-left hover:border-amber/50 disabled:opacity-45 nexo-tactile"
            >
              <p className="text-[13px] font-bold text-ink dark:text-night-ink">
                {isEn ? '2. Restore previous snapshot' : '2. Restaurar punto anterior (snapshot)'}
              </p>
              <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5">
                {isEn
                  ? 'Restores joint fund targets & priorities from before your last import.'
                  : 'Recupera las cuotas y prioridades del fondo previas a tu última importación.'}
              </p>
            </button>

            <button
              id="finance-reset-all-step1-btn"
              type="button"
              onClick={() => setResetStep(2)}
              className="w-full p-3.5 rounded-[22px] bg-rose-soft/60 dark:bg-rose/15 border border-rose/35 text-left hover:bg-rose-soft dark:hover:bg-rose/25 nexo-tactile"
            >
              <p className="text-[13px] font-bold text-rose dark:text-rose-light flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 shrink-0" />
                {isEn ? '3. Erase all Economy data…' : '3. Borrar toda la Economía…'}
              </p>
              <p className="text-[11px] text-rose/85 dark:text-rose-light/85 mt-0.5">
                {isEn
                  ? `Removes ${state.expenses.length} expenses, ${(state.recurringExpenses ?? []).length} recurring, and ${(state.contributions ?? []).length} contributions.`
                  : `Elimina ${state.expenses.length} gastos, ${(state.recurringExpenses ?? []).length} recurrentes y ${(state.contributions ?? []).length} aportes.`}
              </p>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-rose-soft/75 dark:bg-rose/15 border border-rose/40 p-3.5 text-[12.5px] text-ink dark:text-night-ink space-y-1">
              <p className="font-extrabold text-rose dark:text-rose-light">
                {isEn ? 'Final confirmation' : 'Confirmación final'}
              </p>
              <p>
                {isEn
                  ? 'This will delete all expenses, recurring bills, and contributions in this household (local & cloud sync).'
                  : 'Se borrarán todos los gastos, recurrentes y aportes de este hogar (local y nube).'}
              </p>
              <p className="text-[11.5px] text-ink-soft dark:text-night-muted font-semibold">
                {isEn
                  ? 'Market list, Plans, Cycle, moods and your account stay intact.'
                  : 'Mercado, Planes, Ciclo, ánimos y tu cuenta siguen intactos.'}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetStep(1)}
                className="h-10 px-4 rounded-full border border-line dark:border-night-line text-[12.5px] font-bold text-ink-soft dark:text-night-muted"
              >
                {isEn ? 'Back' : 'Volver'}
              </button>
              <button
                id="finance-reset-all-confirm-btn"
                type="button"
                onClick={() => {
                  resetEconomyData();
                  setLastBatch(null);
                  setLastAction(null);
                  setResetStep(1);
                  setResetEconomyOpen(false);
                }}
                className="h-10 px-4 rounded-full bg-rose text-white text-[12.5px] font-bold nexo-tactile"
              >
                {isEn ? 'Yes, erase Economy' : 'Sí, borrar Economía'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal local: Ticket de supermercado → Historial de Mercado */}
      {receiptModalOpen && (
        <Suspense fallback={null}>
          <SupermarketReceiptModal
            key={`open-${receiptContext.date ?? ''}-${receiptContext.store ?? ''}`}
            open={receiptModalOpen}
            onClose={() => setReceiptModalOpen(false)}
            initialDate={receiptContext.date}
            initialStore={receiptContext.store}
          />
        </Suspense>
      )}
    </div>
  );
}
