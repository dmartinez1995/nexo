import { useMemo, useState } from 'react';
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
  Package,
  Pencil,
  Plus,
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
  SplitType,
  UserId,
} from '../../types/nexo';
import {
  calculateBalance,
  calculateJointFundSummary,
  calculateMonthlyAnalytics,
  EXPENSE_CATEGORY_META,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  formatSplitLabel,
  getCurrentYearMonth,
  isExpenseCostco,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import {
  exportSanitizedExpensesCsv,
  exportSanitizedExpensesJson,
} from '../../utils/statementParser';
import { FilterPillBar } from '../ui/FilterPillBar';
import { Modal } from '../ui/Modal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { FinanceAnalyticsPanel } from './FinanceAnalyticsPanel';
import { FinanceImportModal } from './FinanceImportModal';
import { JointFundPanel } from './JointFundPanel';
import { RecurringExpensesPanel } from './RecurringExpensesPanel';

type FinanceSubTab = 'fondo' | 'gastos' | 'analisis';
type GastosInnerView = 'movimientos' | 'recurrentes';
type FundingFilter = 'all' | ExpenseFundingSource;

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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
    updateFinancePrefs,
    pushToast,
  } = useNexo();

  const isEn = locale === 'en';
  const currency = state.settings.currency;
  const fin = state.settings.finance;
  const jointAccount = fin.jointAccount;
  const discreet = Boolean(fin.discreetMode);
  const fmt = (val: number) => (discreet ? '••••' : formatMoney(val, currency));

  const currentMonth = getCurrentYearMonth();
  const [subTab, setSubTab] = useState<FinanceSubTab>('fondo');
  const [gastosView, setGastosView] = useState<GastosInnerView>('movimientos');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [fundingFilter, setFundingFilter] = useState<FundingFilter>('all');
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [undoMenuOpen, setUndoMenuOpen] = useState(false);
  const [revertConfirmOpen, setRevertConfirmOpen] = useState(false);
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
      return Boolean(localStorage.getItem('nexo_finance_snapshot'));
    } catch {
      return false;
    }
  });

  const saveSnapshot = () => {
    try {
      localStorage.setItem(
        'nexo_finance_snapshot',
        JSON.stringify({ jointAccount: fin.jointAccount, savedAt: new Date().toISOString() })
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
      const parsed = JSON.parse(raw) as { jointAccount?: typeof fin.jointAccount };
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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [merchant, setMerchant] = useState('');
  const [fundingSource, setFundingSource] = useState<ExpenseFundingSource>('joint');
  const [isCostco, setIsCostco] = useState(false);
  const [prorateMonths, setProrateMonths] = useState(1);
  const [category, setCategory] = useState<ExpenseCategory>('supermercado');
  const [paidBy, setPaidBy] = useState<UserId>(state.activeUserId);
  const [splitType, setSplitType] = useState<SplitType>('50_50');
  const [date, setDate] = useState(() => todayISO());
  const [formError, setFormError] = useState('');

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    for (const exp of state.expenses) {
      if (exp.date.length >= 7) set.add(exp.date.slice(0, 7));
    }
    for (const c of state.contributions) {
      if (c.date.length >= 7) set.add(c.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [currentMonth, state.contributions, state.expenses]);

  // Saldo personal estricto: ignora los gastos pagados desde el fondo común Revolut
  const balance = useMemo(() => calculateBalance(state.expenses), [state.expenses]);

  const analytics = useMemo(
    () =>
      calculateMonthlyAnalytics(state.expenses, selectedMonth, {
        prorateCostco: Boolean(fin.prorateCostco),
      }),
    [fin.prorateCostco, selectedMonth, state.expenses]
  );

  const jointSummary = useMemo(
    () =>
      calculateJointFundSummary(
        state.expenses,
        state.contributions,
        jointAccount,
        selectedMonth,
        { prorateCostco: Boolean(fin.prorateCostco) }
      ),
    [fin.prorateCostco, jointAccount, selectedMonth, state.contributions, state.expenses]
  );

  const filteredExpenses = useMemo(() => {
    return state.expenses
      .filter((exp) => {
        if (selectedMonth !== 'all' && exp.date.slice(0, 7) !== selectedMonth) return false;
        if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
        const src: ExpenseFundingSource = exp.fundingSource === 'joint' ? 'joint' : 'personal';
        if (fundingFilter !== 'all' && src !== fundingFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [fundingFilter, selectedCategory, selectedMonth, state.expenses]);

  const activeRecurringCount = useMemo(
    () => (state.recurringExpenses ?? []).filter((r) => r.active).length,
    [state.recurringExpenses]
  );

  const pctA = state.settings.defaultSplitPercentA;

  const openAddModal = (defaultSource: ExpenseFundingSource = 'joint') => {
    setEditingExpense(null);
    setTitle('');
    setAmountInput('');
    setMerchant('');
    setFundingSource(defaultSource);
    setIsCostco(false);
    setProrateMonths(1);
    setCategory('supermercado');
    setPaidBy(state.activeUserId);
    setSplitType('50_50');
    setDate(todayISO());
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (exp: Expense) => {
    if (exp.isSettlement) return;
    setEditingExpense(exp);
    setTitle(exp.title);
    setAmountInput(exp.amount.toFixed(2).replace('.', ','));
    setMerchant(exp.merchant ?? '');
    setFundingSource(exp.fundingSource === 'joint' ? 'joint' : 'personal');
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
    const effectiveSplitType: SplitType = fundingSource === 'joint' ? '50_50' : splitType;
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

    const payload = {
      title: title.trim(),
      amount: cleanAmount,
      category,
      paidBy,
      splitType: effectiveSplitType,
      splitPercentA,
      date,
      fundingSource,
      merchant: merchant.trim() || undefined,
      isCostco,
      prorateMonths: isCostco ? prorateMonths : 1,
    };

    if (editingExpense) {
      updateExpense(editingExpense.id, payload);
    } else {
      addExpense(payload);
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
        <button
          id="finance-discreet-btn"
          type="button"
          onClick={() => updateFinancePrefs({ discreetMode: !discreet })}
          className={`h-9 px-3.5 rounded-full text-[12px] font-bold flex items-center gap-1.5 border nexo-tactile ${
            discreet
              ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
              : 'nexo-glass-chip text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink'
          }`}
          aria-pressed={discreet}
        >
          {discreet ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{isEn ? (discreet ? 'Amounts hidden' : 'Discreet') : discreet ? 'Importes ocultos' : 'Modo discreto'}</span>
        </button>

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

      {/* HERO 1: Fondo común Revolut — Colchón restante del mes */}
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

      {/* HERO 2 (separado): Cuentas personales · Saldo de liquidación entre ambos */}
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
              className="text-[15px] font-extrabold text-sage dark:text-sage-light flex items-center gap-1.5 mt-0.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {t.casa.settledTitle}
            </p>
          )}
          <p className="text-[10px] text-ink-soft/85 dark:text-night-muted/85 mt-0.5">
            {isEn
              ? 'Separate from joint fund contributions.'
              : 'Aparte del fondo común en Revolut.'}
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

      {/* Selector de mes + Sub-pestañas internas */}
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
            {filteredExpenses.length}{' '}
            {filteredExpenses.length === 1 ? t.casa.movementOne : t.casa.movementMany}
          </span>
        </div>

        <SegmentedControl<FinanceSubTab>
          ariaLabel={isEn ? 'Finance sections' : 'Secciones de cuentas'}
          compact
          value={subTab}
          onChange={setSubTab}
          options={[
            { id: 'fondo', label: isEn ? 'Joint fund' : 'Fondo común' },
            { id: 'gastos', label: isEn ? 'Expenses' : 'Gastos' },
            { id: 'analisis', label: isEn ? 'Analysis' : 'Análisis' },
          ]}
        />
      </div>

      {subTab === 'fondo' ? (
        <JointFundPanel
          selectedMonth={selectedMonth}
          fmt={fmt}
          onOpenAddJointExpense={() => openAddModal('joint')}
        />
      ) : subTab === 'analisis' ? (
        <FinanceAnalyticsPanel selectedMonth={selectedMonth} fmt={fmt} />
      ) : (
        <div className="space-y-3">
          {/* Sub-selector compacto: Movimientos vs Recurrentes */}
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'movimientos' as const, label: isEn ? 'Ledger' : 'Movimientos' },
                {
                  id: 'recurrentes' as const,
                  label: isEn
                    ? `Recurring (${activeRecurringCount})`
                    : `Recurrentes (${activeRecurringCount})`,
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

          {gastosView === 'recurrentes' ? (
            <RecurringExpensesPanel fmt={fmt} />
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
                                {jointAccount.name}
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

          {/* Origen del pago: Fondo común vs Cuenta personal */}
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {isEn ? 'Paid from' : '¿De dónde salió el dinero?'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="expense-source-joint"
                type="button"
                onClick={() => setFundingSource('joint')}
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
                onClick={() => setFundingSource('personal')}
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
                  ? 'Deducts from the monthly cushion and creates zero personal debt between you.'
                  : 'Descuenta del colchón del mes y no genera deuda personal entre ustedes.'}
              </p>
            )}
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
    </div>
  );
}
