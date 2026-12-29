import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CreditCard,
  Info,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type {
  JointPriorityItem,
  JointPriorityKind,
  UserId,
} from '../../types/nexo';
import {
  calculateJointFundSummary,
  formatMonthLabel,
  formatShortDate,
  getVisibleExpenses,
} from '../../utils/finance';
import { getShortName } from '../../utils/names';
import { Modal } from '../ui/Modal';

const PRIORITY_EMOJIS = ['🏠', '📡', '⚡', '💧', '🛒', '📦', '✨', '🚗', '🐶', '👶', '💊', '🛡️'];

interface JointFundPanelProps {
  selectedMonth: string;
  fmt: (val: number) => string;
  onOpenAddJointExpense: () => void;
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysISO(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function makePriorityId(): string {
  return `jp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function JointFundPanel({
  selectedMonth,
  fmt,
  onOpenAddJointExpense,
}: JointFundPanelProps) {
  const {
    t,
    locale,
    state,
    updateFinancePrefs,
    updateExpense,
    addContribution,
    deleteContribution,
    pushToast,
  } = useNexo();

  const isEn = locale === 'en';
  const fin = state.settings.finance;
  const jointAccount = fin.jointAccount;
  const currency = state.settings.currency;
  const canEditMonthFlags = selectedMonth !== 'all';

  const visibleExpenses = useMemo(
    () => getVisibleExpenses(state.expenses, state.activeUserId),
    [state.activeUserId, state.expenses]
  );

  const summary = useMemo(
    () =>
      calculateJointFundSummary(
        visibleExpenses,
        state.contributions,
        jointAccount,
        selectedMonth,
        { prorateCostco: fin.prorateCostco }
      ),
    [fin.prorateCostco, jointAccount, selectedMonth, state.contributions, visibleExpenses]
  );

  const upcomingRecurring = useMemo(() => {
    const today = todayISO();
    const limit = addDaysISO(today, 14);
    return (state.recurringExpenses ?? [])
      .filter((r) => r.active && r.nextDueDate >= today && r.nextDueDate <= limit)
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  }, [state.recurringExpenses]);

  const monthContributions = useMemo(
    () =>
      state.contributions
        .filter((c) => selectedMonth === 'all' || c.date.slice(0, 7) === selectedMonth)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [selectedMonth, state.contributions]
  );

  // Formulario inline de transferencia manual
  const [ctrOpen, setCtrOpen] = useState(false);
  const [ctrUser, setCtrUser] = useState<UserId>(state.activeUserId);
  const [ctrAmount, setCtrAmount] = useState('');
  const [ctrNote, setCtrNote] = useState('');
  const [ctrDate, setCtrDate] = useState(() => todayISO());

  // Modal de configuración de cuenta conjunta y metas mensuales
  const [configOpen, setConfigOpen] = useState(false);
  const [fundNameDraft, setFundNameDraft] = useState(jointAccount.name);
  const [targetADraft, setTargetADraft] = useState(String(jointAccount.monthlyTargetByUser.A));
  const [targetBDraft, setTargetBDraft] = useState(String(jointAccount.monthlyTargetByUser.B));
  const [dayADraft, setDayADraft] = useState(String(jointAccount.monthlyTargetDayByUser?.A ?? 1));
  const [dayBDraft, setDayBDraft] = useState(String(jointAccount.monthlyTargetDayByUser?.B ?? 1));

  // Modal de prioridad (crear / editar / importe real del mes)
  const [prioOpen, setPrioOpen] = useState(false);
  const [editingPrio, setEditingPrio] = useState<JointPriorityItem | null>(null);
  const [prioLabel, setPrioLabel] = useState('');
  const [prioEmoji, setPrioEmoji] = useState('🏠');
  const [prioKind, setPrioKind] = useState<JointPriorityKind>('fixed');
  const [prioEstimated, setPrioEstimated] = useState('');
  const [prioActualMonth, setPrioActualMonth] = useState('');
  const [prioNote, setPrioNote] = useState('');

  const openConfig = () => {
    setFundNameDraft(jointAccount.name);
    setTargetADraft(String(jointAccount.monthlyTargetByUser.A));
    setTargetBDraft(String(jointAccount.monthlyTargetByUser.B));
    setDayADraft(String(jointAccount.monthlyTargetDayByUser?.A ?? 1));
    setDayBDraft(String(jointAccount.monthlyTargetDayByUser?.B ?? 1));
    setConfigOpen(true);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const tA = Number(targetADraft.trim().replace(',', '.'));
    const tB = Number(targetBDraft.trim().replace(',', '.'));
    const clampDay = (raw: string, fb: number) => {
      const n = Math.round(Number(raw));
      return Number.isFinite(n) && n >= 1 && n <= 31 ? n : fb;
    };
    updateFinancePrefs({
      jointAccount: {
        ...jointAccount,
        name: fundNameDraft.trim() || 'Fondo común Revolut',
        monthlyTargetByUser: {
          A: Number.isFinite(tA) && tA >= 0 ? Math.round(tA * 100) / 100 : jointAccount.monthlyTargetByUser.A,
          B: Number.isFinite(tB) && tB >= 0 ? Math.round(tB * 100) / 100 : jointAccount.monthlyTargetByUser.B,
        },
        monthlyTargetDayByUser: {
          A: clampDay(dayADraft, jointAccount.monthlyTargetDayByUser?.A ?? 1),
          B: clampDay(dayBDraft, jointAccount.monthlyTargetDayByUser?.B ?? 1),
        },
      },
    });
    setConfigOpen(false);
    pushToast(isEn ? 'Joint fund targets saved' : 'Metas del fondo común guardadas', {
      emoji: '💳',
      tone: 'success',
    });
  };

  const handleQuickContribution = (userId: UserId, amount: number) => {
    if (amount <= 0) return;
    addContribution({
      userId,
      amount: Math.round(amount * 100) / 100,
      date: todayISO(),
      note: isEn ? `Monthly transfer to ${jointAccount.name}` : `Transferencia mensual a ${jointAccount.name}`,
    });
  };

  const handleSaveContribution = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(ctrAmount.trim().replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    addContribution({
      userId: ctrUser,
      amount: Math.round(val * 100) / 100,
      date: ctrDate,
      note: ctrNote.trim() || (isEn ? `Transfer to ${jointAccount.name}` : `Aporte a ${jointAccount.name}`),
    });
    setCtrAmount('');
    setCtrNote('');
    setCtrOpen(false);
  };

  const openNewPriority = () => {
    setEditingPrio(null);
    setPrioLabel('');
    setPrioEmoji('📌');
    setPrioKind('fixed');
    setPrioEstimated('');
    setPrioActualMonth('');
    setPrioNote('');
    setPrioOpen(true);
  };

  const openEditPriority = (item: JointPriorityItem) => {
    setEditingPrio(item);
    setPrioLabel(item.label);
    setPrioEmoji(item.emoji);
    setPrioKind(item.kind);
    setPrioEstimated(item.estimatedAmount.toString().replace('.', ','));
    const existingActual =
      canEditMonthFlags && item.actualByMonth?.[selectedMonth] !== undefined
        ? String(item.actualByMonth[selectedMonth]).replace('.', ',')
        : '';
    setPrioActualMonth(existingActual);
    setPrioNote(item.note ?? '');
    setPrioOpen(true);
  };

  const handleSavePriority = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = prioLabel.trim();
    const est = Number(prioEstimated.trim().replace(',', '.'));
    if (!cleanLabel || !Number.isFinite(est) || est < 0) return;

    const cleanEst = Math.round(est * 100) / 100;
    const rawActual = prioActualMonth.trim().replace(',', '.');
    const hasActualValue = canEditMonthFlags && rawActual !== '' && Number.isFinite(Number(rawActual)) && Number(rawActual) >= 0;

    if (editingPrio) {
      const nextActualByMonth = { ...(editingPrio.actualByMonth ?? {}) };
      if (canEditMonthFlags) {
        if (hasActualValue) nextActualByMonth[selectedMonth] = Math.round(Number(rawActual) * 100) / 100;
        else delete nextActualByMonth[selectedMonth];
      }
      const nextPriorities = jointAccount.priorities.map((p) =>
        p.id === editingPrio.id
          ? {
              ...p,
              label: cleanLabel,
              emoji: prioEmoji,
              kind: prioKind,
              estimatedAmount: cleanEst,
              actualByMonth: Object.keys(nextActualByMonth).length > 0 ? nextActualByMonth : undefined,
              note: prioNote.trim() || undefined,
            }
          : p
      );
      updateFinancePrefs({ jointAccount: { ...jointAccount, priorities: nextPriorities } });
      pushToast(isEn ? 'Priority updated' : 'Prioridad actualizada', { emoji: '✨', tone: 'success' });
    } else {
      const newItem: JointPriorityItem = {
        id: makePriorityId(),
        label: cleanLabel,
        emoji: prioEmoji,
        kind: prioKind,
        estimatedAmount: cleanEst,
        actualByMonth:
          hasActualValue ? { [selectedMonth]: Math.round(Number(rawActual) * 100) / 100 } : undefined,
        note: prioNote.trim() || undefined,
      };
      updateFinancePrefs({
        jointAccount: { ...jointAccount, priorities: [...jointAccount.priorities, newItem] },
      });
      pushToast(isEn ? 'Priority added' : 'Prioridad añadida', { emoji: prioEmoji, tone: 'success' });
    }
    setPrioOpen(false);
  };

  const handleDeletePriority = (id: string) => {
    const nextPriorities = jointAccount.priorities.filter((p) => p.id !== id);
    updateFinancePrefs({ jointAccount: { ...jointAccount, priorities: nextPriorities } });
    setPrioOpen(false);
    pushToast(t.common.delete, { tone: 'neutral' });
  };

  const handleMovePriority = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= jointAccount.priorities.length) return;
    const copy = [...jointAccount.priorities];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateFinancePrefs({ jointAccount: { ...jointAccount, priorities: copy } });
  };

  const handleTogglePaid = (item: JointPriorityItem) => {
    if (!canEditMonthFlags) return;
    const current = new Set(item.paidMonths ?? []);
    if (current.has(selectedMonth)) current.delete(selectedMonth);
    else current.add(selectedMonth);
    const nextPriorities = jointAccount.priorities.map((p) =>
      p.id === item.id ? { ...p, paidMonths: Array.from(current) } : p
    );
    updateFinancePrefs({ jointAccount: { ...jointAccount, priorities: nextPriorities } });
  };

  const cushionRatio =
    summary.poolBase > 0
      ? Math.max(0, Math.min(100, Math.round((summary.remainingCushion / summary.poolBase) * 100)))
      : 0;
  const fixedSharePct =
    summary.poolBase > 0
      ? Math.min(100, Math.round((summary.committedFixedTotal / summary.poolBase) * 100))
      : 0;
  const varSharePct =
    summary.poolBase > 0
      ? Math.min(Math.max(0, 100 - fixedSharePct), Math.round((summary.jointVariableSpent / summary.poolBase) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* 1. Aportaciones mensuales al fondo común (Revolut) */}
      <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-extrabold text-ink dark:text-night-ink flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light flex items-center justify-center shrink-0">
                <CreditCard className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">{jointAccount.name}</span>
            </h3>
            <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5 leading-snug">
              {isEn
                ? 'Monthly transfers to the joint account · separate from personal balances.'
                : 'Aportes mensuales al fondo común · separado de cuentas personales y liquidación.'}
            </p>
          </div>
          <button
            id="joint-config-btn"
            type="button"
            onClick={openConfig}
            aria-label={isEn ? 'Configure joint fund' : 'Configurar metas del fondo común'}
            className="h-8 px-2.5 rounded-full nexo-glass-chip border text-[11px] font-bold text-ink-soft dark:text-night-muted hover:text-ink dark:hover:text-night-ink inline-flex items-center gap-1 shrink-0 nexo-tactile"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{isEn ? 'Targets' : 'Metas'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(['A', 'B'] as UserId[]).map((uid) => {
            const u = state.users[uid];
            const logged = summary.loggedContributions.byUser[uid];
            const baseTarget = summary.targetContributions.byUser[uid];
            const deducted = summary.deductedCreditsByUser[uid];
            const adjustedTarget = summary.adjustedTargetByUser[uid];
            const transferDay = jointAccount.monthlyTargetDayByUser?.[uid] ?? 1;
            const missing = summary.missingToTargetByUser[uid];
            const pct = adjustedTarget > 0 ? Math.min(100, Math.round((logged / adjustedTarget) * 100)) : logged > 0 || deducted > 0 ? 100 : 0;

            return (
              <div
                key={uid}
                className="rounded-[22px] bg-cream/80 dark:bg-night-elevated/85 border border-line/60 dark:border-white/8 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-1 text-[11.5px] font-bold text-ink-soft dark:text-night-muted">
                  <span className="truncate">
                    {u.avatarEmoji} {getShortName(u.name)}
                  </span>
                  <span className="tabular-nums text-[10.5px]">{pct}%</span>
                </div>
                <div>
                  <p className="text-[16px] font-extrabold text-ink dark:text-night-ink tabular-nums leading-tight">
                    {fmt(logged)}
                  </p>
                  <p className="text-[10.5px] text-ink-soft dark:text-night-muted tabular-nums">
                    {isEn ? 'Day' : 'Día'} {transferDay} ·{' '}
                    {deducted > 0 ? (
                      <>
                        {fmt(baseTarget)} − {fmt(deducted)} ={' '}
                        <strong className="text-sage dark:text-sage-light">{fmt(adjustedTarget)}</strong>
                      </>
                    ) : (
                      <>
                        {isEn ? 'Goal' : 'Meta'}: {fmt(baseTarget)}
                      </>
                    )}
                  </p>
                </div>
                <div className="h-1.5 w-full rounded-full bg-cream-deep dark:bg-night-surface overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: u.accentColor }}
                  />
                </div>
                {missing >= 0.01 ? (
                  <button
                    type="button"
                    onClick={() => handleQuickContribution(uid, missing)}
                    className="w-full h-7 rounded-full bg-white/90 dark:bg-night-surface border border-line/80 dark:border-white/10 text-[10.5px] font-bold text-sage dark:text-sage-light nexo-tactile"
                  >
                    + {isEn ? 'Log' : 'Aportar'} {fmt(missing)}
                  </button>
                ) : (
                  <p className="text-[10.5px] font-bold text-sage dark:text-sage-light text-center h-7 flex items-center justify-center gap-1">
                    <Check className="w-3 h-3" strokeWidth={2.8} />
                    {isEn ? 'Goal met' : 'Cubierto'}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <p className="text-[12px] text-ink-soft dark:text-night-muted tabular-nums">
            {summary.poolSource === 'target' ? (
              <>
                {isEn ? 'Planned pool' : 'Fondo estimado'}:{' '}
                <strong className="text-ink dark:text-night-ink">{fmt(summary.poolBase)}</strong>
              </>
            ) : (
              <>
                {isEn ? 'Pooled this month' : 'Aportado'}:{' '}
                <strong className="text-ink dark:text-night-ink">{fmt(summary.loggedContributions.total)}</strong>
                <span className="text-[11px]"> / {fmt(summary.targetContributions.total)}</span>
              </>
            )}
          </p>
          <button
            id="joint-add-transfer-btn"
            type="button"
            onClick={() => setCtrOpen((v) => !v)}
            className="h-8 px-3 rounded-full bg-sage-soft dark:bg-sage/20 text-sage dark:text-sage-light text-[11px] font-bold inline-flex items-center gap-1 shrink-0 nexo-tactile"
          >
            <Plus className="w-3.5 h-3.5" />
            {isEn ? 'Other transfer' : 'Otro aporte'}
          </button>
        </div>

        {ctrOpen && (
          <form
            onSubmit={handleSaveContribution}
            className="pt-3 border-t border-line/60 dark:border-white/10 space-y-2.5"
          >
            <div className="grid grid-cols-3 gap-2">
              <select
                value={ctrUser}
                onChange={(e) => setCtrUser(e.target.value as UserId)}
                className="h-10 px-2.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12px] font-semibold text-ink dark:text-night-ink"
              >
                <option value="A">{getShortName(state.users.A.name)}</option>
                <option value="B">{getShortName(state.users.B.name)}</option>
              </select>
              <input
                type="text"
                inputMode="decimal"
                required
                value={ctrAmount}
                onChange={(e) => setCtrAmount(e.target.value)}
                placeholder={`0,00 ${currency.symbol}`}
                className="h-10 px-3 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
              <input
                type="date"
                value={ctrDate}
                onChange={(e) => setCtrDate(e.target.value)}
                className="h-10 px-2 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[11px] text-ink dark:text-night-ink"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ctrNote}
                onChange={(e) => setCtrNote(e.target.value)}
                placeholder={isEn ? 'Note (e.g. Revolut transfer)...' : 'Nota (ej: Transferencia Revolut)...'}
                className="flex-1 h-10 px-3.5 rounded-2xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12px] text-ink dark:text-night-ink"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-full bg-sage text-white text-[12px] font-bold nexo-tactile"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        )}

        {monthContributions.length > 0 && (
          <ul className="space-y-1.5 pt-2.5 border-t border-line/55 dark:border-white/8">
            {monthContributions.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between gap-2 text-[11.5px] text-ink-soft dark:text-night-muted"
              >
                <span className="truncate">
                  <strong className="text-ink dark:text-night-ink">
                    {getShortName(state.users[c.userId].name)}
                  </strong>{' '}
                  · {formatShortDate(c.date)}
                  {c.note ? ` · ${c.note}` : ''}
                </span>
                <span className="flex items-center gap-1.5 shrink-0 tabular-nums font-bold text-ink dark:text-night-ink">
                  {fmt(c.amount)}
                  <button
                    type="button"
                    onClick={() => deleteContribution(c.id)}
                    aria-label={t.common.delete}
                    className="p-1 rounded-full text-ink-soft hover:text-rose nexo-tactile"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 1b. Pendiente de reembolsar (gastos personales marcados como reembolsables) */}
      {summary.pendingReimbursements.length > 0 && (
        <section className="rounded-[26px] nexo-glass-card border border-amber/35 p-4 space-y-2.5">
          <h3 className="text-[13.5px] font-extrabold text-amber dark:text-amber-light">
            ↩️ {isEn ? 'Pending reimbursements' : 'Pendiente de reembolsar'} ({summary.pendingReimbursements.length})
          </h3>
          <ul className="space-y-1.5">
            {summary.pendingReimbursements.map((exp) => (
              <li
                key={exp.id}
                className="flex items-center justify-between gap-2 text-[12px] bg-cream/70 dark:bg-night-elevated rounded-xl px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-ink dark:text-night-ink truncate">{exp.title}</p>
                  <p className="text-[10.5px] text-ink-soft">
                    {getShortName(state.users[exp.paidBy].name)} · {formatShortDate(exp.date)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-extrabold tabular-nums text-ink dark:text-night-ink">{fmt(exp.amount)}</span>
                  <button
                    type="button"
                    onClick={() => updateExpense(exp.id, { reimbursementStatus: 'settled' })}
                    className="h-7 px-2.5 rounded-full bg-sage text-white text-[10.5px] font-bold nexo-tactile"
                  >
                    {isEn ? 'Settled' : 'Marcar devuelto'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 1c. Próximos cargos (14 días) */}
      {upcomingRecurring.length > 0 && (
        <section className="rounded-[26px] nexo-glass-card border p-4 space-y-2">
          <h3 className="text-[13.5px] font-extrabold text-ink dark:text-night-ink">
            🗓️ {isEn ? 'Upcoming bills (14 days)' : 'Próximos cargos (14 días)'}
          </h3>
          <ul className="space-y-1.5">
            {upcomingRecurring.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 text-[12px]">
                <span className="min-w-0 truncate font-semibold text-ink dark:text-night-ink">
                  {r.title}
                  <span className="text-[10.5px] text-ink-soft ml-1.5">
                    {formatShortDate(r.nextDueDate)}
                    {typeof r.dueDay === 'number' ? ` · Día ${r.dueDay}` : ''}
                  </span>
                </span>
                <span className="font-extrabold tabular-nums text-amber dark:text-amber-light shrink-0">
                  {fmt(r.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 2. Cascada de prioridades / fijos del hogar */}
      <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-extrabold text-ink dark:text-night-ink">
              {isEn ? 'Priority waterfall' : 'Cascada de prioridades'}
            </h3>
            <p className="text-[11px] text-ink-soft dark:text-night-muted mt-0.5">
              {isEn
                ? 'Orderable household commitments (estimated or actual).'
                : 'Orden de pago y fijos del hogar (estimado o real del mes).'}
            </p>
          </div>
          <button
            id="joint-add-priority-btn"
            type="button"
            onClick={openNewPriority}
            className="h-8 px-3 rounded-full bg-terracotta-soft dark:bg-terracotta/22 text-terracotta dark:text-terracotta-light text-[11px] font-bold inline-flex items-center gap-1 shrink-0 nexo-tactile"
          >
            <Plus className="w-3.5 h-3.5" />
            {isEn ? 'Add' : 'Añadir'}
          </button>
        </div>

        {summary.priorities.length === 0 ? (
          <p className="text-[12.5px] text-ink-soft dark:text-night-muted text-center py-4">
            {isEn ? 'Add your fixed bills and variable envelopes here.' : 'Añade tus gastos fijos y reservas del mes.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {summary.priorities.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-[24px] border p-3.5 transition-colors ${
                  item.isPaid
                    ? 'bg-sage-soft/55 dark:bg-sage/14 border-sage/30'
                    : 'bg-cream/65 dark:bg-night-elevated/80 border-line/70 dark:border-white/8'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {/* Orden numérico */}
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                      item.kind === 'fixed'
                        ? 'bg-ink dark:bg-night-ink text-white dark:text-night'
                        : 'bg-cream-deep dark:bg-night-surface text-ink-soft dark:text-night-muted'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13.5px] font-bold text-ink dark:text-night-ink truncate">
                        <span className="mr-1.5">{item.emoji}</span>
                        {item.label}
                      </p>
                      <span className="text-[14px] font-extrabold text-ink dark:text-night-ink tabular-nums shrink-0">
                        {fmt(item.effectiveAmount)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.kind === 'fixed'
                            ? 'bg-amber-soft dark:bg-amber/20 text-amber dark:text-amber-light'
                            : 'bg-sky-soft dark:bg-sky/20 text-sky dark:text-sky-light'
                        }`}
                      >
                        {item.kind === 'fixed'
                          ? isEn
                            ? 'Fixed'
                            : 'Fijo'
                          : isEn
                          ? 'Variable plan'
                          : 'Variable / reserva'}
                      </span>

                      <span className="text-[10px] font-semibold text-ink-soft dark:text-night-muted">
                        {item.isActual
                          ? isEn
                            ? 'Actual'
                            : 'Real confirmado'
                          : isEn
                          ? 'Estimated'
                          : 'Estimado'}
                      </span>

                      {item.note && (
                        <span className="text-[10.5px] text-ink-soft dark:text-night-muted truncate">
                          · {item.note}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-line/50 dark:border-white/8">
                      <div className="flex items-center gap-1">
                        {item.kind === 'fixed' && canEditMonthFlags && (
                          <button
                            type="button"
                            onClick={() => handleTogglePaid(item)}
                            className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 nexo-tactile ${
                              item.isPaid
                                ? 'bg-sage text-white'
                                : 'bg-white/90 dark:bg-night-surface border border-line/80 dark:border-white/10 text-ink-soft dark:text-night-muted'
                            }`}
                          >
                            <Check className="w-3 h-3" strokeWidth={2.8} />
                            {item.isPaid
                              ? isEn
                                ? 'Paid'
                                : 'Pagado'
                              : isEn
                              ? 'Mark paid'
                              : 'Marcar pagado'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMovePriority(idx, -1)}
                          disabled={idx === 0}
                          aria-label={isEn ? 'Move up' : 'Subir prioridad'}
                          className="w-7 h-7 rounded-full nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted disabled:opacity-35 nexo-tactile"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePriority(idx, 1)}
                          disabled={idx === summary.priorities.length - 1}
                          aria-label={isEn ? 'Move down' : 'Bajar prioridad'}
                          className="w-7 h-7 rounded-full nexo-glass-chip border flex items-center justify-center text-ink-soft dark:text-night-muted disabled:opacity-35 nexo-tactile"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPriority(item)}
                          aria-label={`${t.common.edit} ${item.label}`}
                          className="h-7 px-2.5 rounded-full nexo-glass-chip border text-[10.5px] font-bold text-ink dark:text-night-ink inline-flex items-center gap-1 nexo-tactile"
                        >
                          <Pencil className="w-3 h-3" />
                          {isEn ? 'Edit' : 'Editar'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Desglose del colchón restante del mes */}
      <section className="rounded-[30px] nexo-glass-card border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14px] font-extrabold text-ink dark:text-night-ink">
            {isEn ? 'Monthly cushion breakdown' : 'Cálculo del colchón del mes'}
          </h3>
          <button
            type="button"
            onClick={onOpenAddJointExpense}
            className="h-8 px-3 rounded-full bg-ink dark:bg-night-ink text-cream dark:text-night text-[11px] font-bold nexo-tactile"
          >
            + {isEn ? 'Joint expense' : 'Gasto común'}
          </button>
        </div>

        {/* Barra apilada */}
        <div className="h-3 w-full rounded-full bg-cream-deep dark:bg-night-elevated overflow-hidden flex">
          <div
            className="h-full bg-amber transition-all duration-300"
            style={{ width: `${fixedSharePct}%` }}
            title={isEn ? 'Committed fixed' : 'Fijos comprometidos'}
          />
          <div
            className="h-full bg-terracotta transition-all duration-300"
            style={{ width: `${varSharePct}%` }}
            title={isEn ? 'Joint variable spend' : 'Variable fondo común'}
          />
          <div
            className="h-full bg-sage transition-all duration-300"
            style={{ width: `${cushionRatio}%` }}
            title={isEn ? 'Remaining cushion' : 'Colchón restante'}
          />
        </div>

        <div className="space-y-1.5 text-[12.5px] tabular-nums">
          <div className="flex items-center justify-between text-ink-soft dark:text-night-muted">
            <span>
              {summary.poolSource === 'target'
                ? isEn
                  ? 'Monthly target pool'
                  : 'Aportes estimados'
                : isEn
                ? 'Total contributions'
                : 'Aportes totales'}
            </span>
            <strong className="text-ink dark:text-night-ink">+{fmt(summary.poolBase)}</strong>
          </div>
          <div className="flex items-center justify-between text-ink-soft dark:text-night-muted">
            <span>
              <span className="inline-block w-2 h-2 rounded-full bg-amber mr-1.5" />
              {isEn ? 'Committed fixed (waterfall)' : 'Fijos comprometidos (cascada)'}
            </span>
            <strong className="text-ink dark:text-night-ink">−{fmt(summary.committedFixedTotal)}</strong>
          </div>
          <div className="flex items-center justify-between text-ink-soft dark:text-night-muted">
            <span>
              <span className="inline-block w-2 h-2 rounded-full bg-terracotta mr-1.5" />
              {isEn ? 'Variable spend (joint fund)' : 'Gasto variable (fondo común)'}
            </span>
            <strong className="text-ink dark:text-night-ink">−{fmt(summary.jointVariableSpent)}</strong>
          </div>
          <div className="pt-2 border-t border-line/65 dark:border-white/10 flex items-center justify-between text-[14px]">
            <span className="font-extrabold text-ink dark:text-night-ink">
              {isEn ? 'Remaining cushion' : 'Colchón restante'}
            </span>
            <strong
              className={`font-extrabold ${
                summary.remainingCushion < 0
                  ? 'text-rose dark:text-rose-light'
                  : summary.remainingCushion < 150
                  ? 'text-amber dark:text-amber-light'
                  : 'text-sage dark:text-sage-light'
              }`}
            >
              {fmt(summary.remainingCushion)}
            </strong>
          </div>
          {summary.plannedVariableTotal > 0 && (
            <p className="text-[11px] text-ink-soft dark:text-night-muted">
              {isEn
                ? `If variable reserves (${fmt(summary.plannedVariableTotal)}) are fully used, projected cushion: `
                : `Si se usa toda la reserva variable (${fmt(summary.plannedVariableTotal)}), colchón proyectado: `}
              <strong className="text-ink dark:text-night-ink">
                {fmt(summary.cushionAfterPlannedVariables)}
              </strong>
            </p>
          )}
        </div>

        {summary.jointFixedExpensesLogged > 0 && (
          <p className="text-[11px] text-ink-soft dark:text-night-muted bg-cream/75 dark:bg-night-elevated/70 rounded-2xl px-3 py-2 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky dark:text-sky-light" />
            <span>
              {isEn
                ? `Fixed receipts logged on the joint account (${fmt(summary.jointFixedExpensesLogged)}) are not double-subtracted alongside the waterfall above.`
                : `Los recibos fijos registrados en «Gastos» (${fmt(summary.jointFixedExpensesLogged)}) no se restan dos veces junto a la cascada de fijos.`}
            </span>
          </p>
        )}
      </section>

      {/* Modal: Configurar cuenta conjunta y metas mensuales */}
      <Modal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title={isEn ? 'Joint fund settings' : 'Configurar fondo común'}
        subtitle={
          isEn
            ? 'Monthly contribution goals per partner.'
            : 'Nombre del fondo y meta de aportación mensual por persona.'
        }
      >
        <form onSubmit={handleSaveConfig} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Fund name' : 'Nombre del fondo común'}
            </label>
            <input
              type="text"
              required
              value={fundNameDraft}
              onChange={(e) => setFundNameDraft(e.target.value)}
              placeholder="Ej: Fondo común Revolut"
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted">
                {state.users.A.avatarEmoji} {getShortName(state.users.A.name)} ({currency.symbol}/mes)
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={targetADraft}
                onChange={(e) => setTargetADraft(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
              <input
                type="number"
                min={1}
                max={31}
                value={dayADraft}
                onChange={(e) => setDayADraft(e.target.value)}
                aria-label={`${getShortName(state.users.A.name)} día habitual`}
                placeholder={isEn ? 'Day (1-31)' : 'Día habitual (1–31)'}
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted">
                {state.users.B.avatarEmoji} {getShortName(state.users.B.name)} ({currency.symbol}/mes)
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={targetBDraft}
                onChange={(e) => setTargetBDraft(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
              <input
                type="number"
                min={1}
                max={31}
                value={dayBDraft}
                onChange={(e) => setDayBDraft(e.target.value)}
                aria-label={`${getShortName(state.users.B.name)} día habitual`}
                placeholder={isEn ? 'Day (1-31)' : 'Día habitual (1–31)'}
                className="w-full h-9 px-3 rounded-xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[12px] tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-full bg-terracotta text-white font-bold text-[14px] nexo-tactile"
          >
            {t.common.save}
          </button>
        </form>
      </Modal>

      {/* Modal: Añadir / editar prioridad de la cascada */}
      <Modal
        open={prioOpen}
        onClose={() => setPrioOpen(false)}
        title={
          editingPrio
            ? isEn
              ? 'Edit priority'
              : 'Editar prioridad'
            : isEn
            ? 'New priority'
            : 'Nueva prioridad'
        }
        subtitle={
          canEditMonthFlags
            ? `${isEn ? 'Month' : 'Mes'}: ${formatMonthLabel(selectedMonth)}`
            : undefined
        }
      >
        <form onSubmit={handleSavePriority} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
              {isEn ? 'Label' : 'Etiqueta'}
            </label>
            <input
              type="text"
              required
              value={prioLabel}
              onChange={(e) => setPrioLabel(e.target.value)}
              placeholder={isEn ? 'e.g. Rent, Fiber, Groceries...' : 'Ej: Alquiler, TV e internet, extras...'}
              className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] text-ink dark:text-night-ink"
            />
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {PRIORITY_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setPrioEmoji(em)}
                className={`h-10 rounded-2xl text-[18px] border nexo-tactile ${
                  prioEmoji === em
                    ? 'bg-terracotta-soft dark:bg-terracotta/25 border-terracotta'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'fixed', label: isEn ? 'Fixed commitment' : 'Fijo comprometido' },
                { id: 'variable', label: isEn ? 'Variable reserve' : 'Reserva variable' },
              ] as { id: JointPriorityKind; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPrioKind(opt.id)}
                className={`h-10 rounded-full border text-[12px] font-bold nexo-tactile ${
                  prioKind === opt.id
                    ? 'bg-ink dark:bg-night-ink text-cream dark:text-night border-transparent'
                    : 'bg-white dark:bg-night-elevated border-line dark:border-night-line text-ink-soft dark:text-night-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                {isEn ? 'Estimated' : 'Estimado'} ({currency.symbol})
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={prioEstimated}
                onChange={(e) => setPrioEstimated(e.target.value)}
                placeholder="0,00"
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums"
              />
            </div>
            {canEditMonthFlags && (
              <div>
                <label className="block text-[12px] font-semibold text-ink-soft dark:text-night-muted mb-1">
                  {isEn ? 'Actual this mo.' : 'Real este mes'} ({currency.symbol})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={prioActualMonth}
                  onChange={(e) => setPrioActualMonth(e.target.value)}
                  placeholder={isEn ? 'Optional' : 'Opcional'}
                  className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[14px] font-bold text-ink dark:text-night-ink tabular-nums"
                />
              </div>
            )}
          </div>

          <input
            type="text"
            value={prioNote}
            onChange={(e) => setPrioNote(e.target.value)}
            placeholder={isEn ? 'Short note (optional)...' : 'Nota breve (opcional)...'}
            className="w-full h-10 px-3.5 rounded-2xl bg-white dark:bg-night-elevated border border-line dark:border-night-line text-[13px] text-ink dark:text-night-ink"
          />

          <div className="flex gap-2">
            {editingPrio && (
              <button
                type="button"
                onClick={() => handleDeletePriority(editingPrio.id)}
                className="h-12 px-4 rounded-full bg-rose-soft dark:bg-rose/20 text-rose dark:text-rose-light font-bold text-[13px] nexo-tactile"
              >
                {t.common.delete}
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-12 rounded-full bg-terracotta text-white font-bold text-[14px] nexo-tactile"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
