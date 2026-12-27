import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Handshake,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { Expense, ExpenseCategory, SplitType, UserId } from '../../types/nexo';
import {
  calculateBalance,
  calculateMonthlyTotal,
  EXPENSE_CATEGORY_META,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  formatSplitLabel,
  getCurrentYearMonth,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { FilterPillBar } from '../ui/FilterPillBar';
import { Modal } from '../ui/Modal';

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[];

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function FinancesView() {
  const { t, state, addExpense, updateExpense, deleteExpense } = useNexo();

  const currency = state.settings.currency;
  const fmt = (val: number) => formatMoney(val, currency);

  const currentMonth = getCurrentYearMonth();
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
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
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [currentMonth, state.expenses]);

  const balance = useMemo(() => calculateBalance(state.expenses), [state.expenses]);
  const monthlyTotal = useMemo(
    () => calculateMonthlyTotal(state.expenses, selectedMonth),
    [selectedMonth, state.expenses]
  );

  const filteredExpenses = useMemo(() => {
    return state.expenses
      .filter((exp) => {
        if (selectedMonth !== 'all' && exp.date.slice(0, 7) !== selectedMonth) return false;
        if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [selectedCategory, selectedMonth, state.expenses]);

  const pctA = state.settings.defaultSplitPercentA;

  const openAddModal = () => {
    setEditingExpense(null);
    setTitle('');
    setAmountInput('');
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
    setCategory(exp.category);
    setPaidBy(exp.paidBy);
    setSplitType(exp.splitType);
    setDate(exp.date);
    setFormError('');
    setModalOpen(true);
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
    const splitPercentA =
      splitType === '50_50'
        ? 50
        : splitType === 'proportional'
        ? editingExpense
          ? editingExpense.splitPercentA
          : pctA
        : paidBy === 'A'
        ? 0
        : 100;

    if (editingExpense) {
      updateExpense(editingExpense.id, {
        title: title.trim(),
        amount: cleanAmount,
        category,
        paidBy,
        splitType,
        splitPercentA,
        date,
      });
    } else {
      addExpense({
        title: title.trim(),
        amount: cleanAmount,
        category,
        paidBy,
        splitType,
        splitPercentA,
        date,
      });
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
      date: todayISO(),
      isSettlement: true,
    });
    setSettleConfirmOpen(false);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line/85 dark:border-night-line p-5 shadow-[0_2px_10px_rgba(29,27,24,0.035)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {t.casa.balanceTitle}
            </p>
            {balance.debtorId && balance.creditorId ? (
              <>
                <p
                  id="finance-balance-amount"
                  className="text-[28px] font-extrabold tracking-tight text-ink dark:text-night-ink leading-tight mt-0.5 tabular-nums"
                >
                  {fmt(balance.amount)}
                </p>
                <p className="text-[13px] font-medium text-ink-soft dark:text-night-muted mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-ink dark:text-night-ink">
                    {getShortName(state.users[balance.debtorId].name)}
                  </span>
                  <span>{t.casa.owesWord}</span>
                  <span className="font-bold text-ink dark:text-night-ink">
                    {getShortName(state.users[balance.creditorId].name)}
                  </span>
                </p>
              </>
            ) : (
              <>
                <p
                  id="finance-balance-amount"
                  className="text-[24px] font-extrabold tracking-tight text-sage dark:text-sage-light leading-tight mt-0.5 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  {t.casa.settledTitle}
                </p>
                <p className="text-[12.5px] text-ink-soft dark:text-night-muted mt-1 tabular-nums">
                  {t.casa.settledSub} {fmt(0)}.
                </p>
              </>
            )}
          </div>

          <div className="text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft dark:text-night-muted">
              {t.casa.monthTotal}
            </p>
            <p className="text-[17px] font-bold text-terracotta dark:text-terracotta-light mt-0.5 tabular-nums">
              {fmt(monthlyTotal)}
            </p>
            <p className="text-[10.5px] text-ink-soft dark:text-night-muted mt-0.5">
              {formatMonthLabel(selectedMonth === 'all' ? currentMonth : selectedMonth).split(' ')[0]}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-line/70 dark:border-night-line flex items-center gap-2.5">
          <button
            id="finance-add-btn"
            type="button"
            onClick={openAddModal}
            className="flex-1 h-11 rounded-2xl bg-terracotta text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm hover:brightness-95 active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            {t.casa.addExpenseBtn}
          </button>

          {balance.amount >= 0.01 && (
            <button
              id="finance-settle-btn"
              type="button"
              onClick={() => setSettleConfirmOpen(true)}
              className="h-11 px-4 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light font-bold text-[13px] flex items-center justify-center gap-1.5 hover:bg-sage/15 active:scale-[0.98] transition-all shrink-0"
            >
              <Handshake className="w-4 h-4" />
              {t.casa.settleBtn}
            </button>
          )}
        </div>
      </section>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <select
            aria-label="Mes"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 px-3 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[12.5px] font-semibold text-ink dark:text-night-ink"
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
      </div>

      <section className="space-y-2.5">
        {filteredExpenses.length === 0 ? (
          <div className="rounded-3xl bg-white/70 dark:bg-night-surface/60 border border-dashed border-line dark:border-night-line p-7 text-center">
            <p className="text-[28px] leading-none mb-2">🧾</p>
            <p className="text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]">
              {t.casa.noExpensesTitle}
            </p>
            <p className="text-[12px] text-ink-soft dark:text-[#9C9288] mt-1">
              {t.casa.noExpensesSub}
            </p>
          </div>
        ) : (
          filteredExpenses.map((exp) => {
            const meta = EXPENSE_CATEGORY_META[exp.category];
            const payer = state.users[exp.paidBy];

            if (exp.isSettlement) {
              return (
                <div
                  key={exp.id}
                  className="rounded-2xl bg-sage-soft/80 dark:bg-sage/15 border border-sage/25 px-3.5 py-3 flex items-center gap-3"
                >
                  <span className="w-10 h-10 rounded-xl bg-sage text-white flex items-center justify-center shrink-0">
                    <Handshake className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-ink dark:text-[#F4EFEA] truncate">
                      {exp.title}
                    </p>
                    <p className="text-[11px] text-sage dark:text-[#9FD0C1] font-medium">
                      {t.casa.settlementWord} · {formatShortDate(exp.date)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-2">
                    <span className="text-[14px] font-bold text-sage dark:text-[#9FD0C1] tabular-nums">
                      {fmt(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteExpense(exp.id)}
                      aria-label={t.common.delete}
                      className="p-1.5 rounded-lg text-ink-soft hover:text-rose hover:bg-white/60 dark:hover:bg-black/20"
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
                className="rounded-2xl bg-white dark:bg-night-surface border border-line dark:border-night-line px-3.5 py-3 flex items-center gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-[18px] shrink-0 ${meta.colorClass}`}
                >
                  {meta.emoji}
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                    {exp.title}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-soft dark:text-night-muted mt-0.5 flex-wrap">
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
                      className="p-1 rounded-lg text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink hover:bg-cream-deep dark:hover:bg-night-elevated transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExpense(exp.id)}
                      aria-label={`${t.common.delete} ${exp.title}`}
                      className="p-1 rounded-lg text-ink-soft dark:text-night-muted hover:text-rose dark:hover:text-rose-light hover:bg-rose-soft/60 dark:hover:bg-rose/20 transition-colors"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExpense ? t.casa.editExpenseTitle : t.casa.newExpenseTitle}
        subtitle={t.casa.expenseSub}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-[12.5px] font-medium text-rose dark:text-rose-light bg-rose-soft dark:bg-rose/20 px-3 py-2 rounded-xl">
              {formError}
            </p>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1.5">
              {t.casa.conceptLabel}
            </label>
            <input
              id="expense-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.casa.conceptPlaceholder}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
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
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[15px] font-bold text-ink dark:text-night-ink tabular-nums"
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
                    className={`flex flex-col items-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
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
                    className={`h-11 rounded-2xl border flex items-center justify-center gap-2 text-[13.5px] font-bold transition-colors px-2 ${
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
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl border transition-colors ${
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

          <button
            id="expense-submit-btn"
            type="submit"
            className="w-full h-12 rounded-2xl bg-terracotta hover:bg-[#9E3A22] text-white font-bold text-[14px] shadow-sm active:scale-[0.99] transition-all"
          >
            {editingExpense ? t.casa.saveChangesBtn : t.casa.saveExpenseBtn}
          </button>
        </form>
      </Modal>

      <Modal
        open={settleConfirmOpen}
        onClose={() => setSettleConfirmOpen(false)}
        title={t.casa.settleTitle}
        subtitle={`${t.casa.settleSub} ${fmt(0)}.`}
      >
        {balance.debtorId && balance.creditorId && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-sage-soft dark:bg-sage/20 p-4 flex items-center justify-center gap-3">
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
                className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-night-ink font-semibold text-[13.5px]"
              >
                {t.common.cancel}
              </button>
              <button
                id="finance-confirm-settle-btn"
                type="button"
                onClick={handleSettle}
                className="flex-1 h-11 rounded-2xl bg-sage hover:bg-[#2F6355] text-white font-bold text-[13.5px] shadow-sm transition-colors"
              >
                {t.casa.confirmSettleBtn}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
