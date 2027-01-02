import { normalizeShoppingCategory } from '../data/shoppingCategories';
import type {
  BucketCategory,
  BucketItem,
  CareTask,
  CycleDailyLog,
  CycleFlowLevel,
  CyclePeriodRecord,
  CycleStage,
  CycleSymptomId,
  Expense,
  ExpenseCategory,
  ExpenseFundingSource,
  ExpenseScope,
  ExpenseSubcategory,
  FinanceLoan,
  FinancePreferences,
  FutureProject,
  FutureProjectCategory,
  FutureProjectHorizon,
  FutureProjectStatus,
  HouseholdContribution,
  HouseholdMember,
  ImportantDate,
  IntimateDesireLevel,
  IntimateTone,
  LoanType,
  Locale,
  MatchCategory,
  MatchIdea,
  MoodId,
  NexoState,
  NotificationPreferences,
  ProjectChecklistItem,
  ProjectLinkItem,
  ProjectNoteItem,
  ProjectVote,
  QuestionAnswer,
  QuestionCategory,
  RecurrenceFrequency,
  RecurringExpense,
  ReimbursementMode,
  ReimbursementStatus,
  ShoppingCategory,
  ShoppingItem,
  ShoppingUrgency,
  SplitType,
  UserFavorites,
  UserId,
} from '../types/nexo';
import { normalizeJointAccount } from '../utils/finance';
import {
  clearOpsForHousehold,
  enqueueOp,
  listOps,
  removeOp,
  type SyncOpName,
} from './offlineQueue';
import { supabase } from './supabaseClient';

// ---------------------------------------------------------------------------
// Tipos de filas PostgreSQL (espejo de supabase/migrations/001..005)
// ---------------------------------------------------------------------------
export interface HouseholdRow {
  id: string;
  name: string;
  invite_code: string;
  invite_code_created_at: string;
  default_split_percent_a: number;
  currency_code: string;
  currency_symbol: string;
  currency_position: 'before' | 'after';
  has_pets: boolean;
  has_kids: boolean;
  household_configured: boolean;
  custom_stores?: string[] | null;
  finance_prefs?: Partial<FinancePreferences> | null;
}

export interface HouseholdMemberRow {
  user_id: string;
  household_id: string;
  slot: UserId;
  is_admin: boolean;
  locale: Locale;
  dark_mode: boolean;
  notifications: Partial<NotificationPreferences> | null;
  last_question_prompt_date: string | null;
  gdpr_accepted_at: string | null;
}

export interface HouseholdProfileRow {
  household_id: string;
  slot: UserId;
  display_name: string;
  role_label: string;
  avatar_emoji: string;
  accent_color: string;
  email: string | null;
  onboarding_done: boolean;
  favorites: Partial<UserFavorites> | null;
}

export interface DependentRow {
  household_id: string;
  client_id: string;
  group_type: 'pet' | 'kid';
  name: string;
  emoji: string;
  kind: HouseholdMember['kind'] | null;
  note: string | null;
}

export interface CareTaskRow {
  household_id: string;
  client_id: string;
  title: string;
  emoji: string;
  target_type: 'pet' | 'kid';
  target_name: string;
  time_label: string | null;
  last_done_date: string | null;
  done_by: UserId | null;
  sort_order?: number | null;
  frequency?: 'daily' | 'interval' | null;
  interval_value?: number | null;
  interval_unit?: 'days' | 'weeks' | 'months' | 'years' | null;
  next_due_date?: string | null;
  note?: string | null;
}

export interface ShoppingItemRow {
  household_id: string;
  client_id: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  note: string;
  in_cart: boolean;
  added_by: UserId;
  updated_at: string;
  store?: string | null;
  urgency?: ShoppingUrgency | null;
  is_bulk_restock?: boolean | null;
  buy_count?: number | null;
  last_bought_at?: string | null;
  avg_interval_days?: number | string | null;
  buy_history?: string[] | null;
}

export interface ExpenseRow {
  household_id: string;
  client_id: string;
  title: string;
  amount: number | string;
  category: ExpenseCategory;
  paid_by: UserId;
  split_type: SplitType;
  split_percent_a: number;
  expense_date: string;
  is_settlement: boolean;
  note: string | null;
  created_at: string;
  merchant?: string | null;
  is_costco?: boolean | null;
  prorate_months?: number | null;
  funding_source?: ExpenseFundingSource | null;
  expense_scope?: ExpenseScope | null;
  is_private?: boolean | null;
  owner_auth_id?: string | null;
  subcategory?: ExpenseSubcategory | null;
  reimbursement_mode?: ReimbursementMode | null;
  reimbursement_status?: ReimbursementStatus | null;
  deduct_month?: string | null;
  counts_toward_waterfall?: boolean | null;
  import_batch_id?: string | null;
}

export interface RecurringExpenseRow {
  household_id: string;
  client_id: string;
  title: string;
  amount: number | string;
  category: ExpenseCategory;
  paid_by: UserId;
  split_type: SplitType;
  split_percent_a: number;
  frequency: RecurrenceFrequency;
  next_due_date: string;
  due_day?: number | null;
  active: boolean;
  is_costco: boolean;
  prorate_months: number;
  funding_source?: ExpenseFundingSource | null;
  note: string | null;
  last_confirmed_at: string | null;
}

export interface ContributionRow {
  household_id: string;
  client_id: string;
  user_slot: UserId;
  amount: number | string;
  contribution_date: string;
  note: string | null;
  created_at: string;
}

export interface MoodRow {
  household_id: string;
  slot: UserId;
  mood_id: MoodId;
  mood_ids?: string[] | null;
  note: string;
  updated_at: string;
}

export interface QuestionAnswerRow {
  household_id: string;
  slot: UserId;
  question_id: string;
  category: QuestionCategory;
  answer: string;
  selected_options?: string[] | null;
  updated_at: string;
}

export interface FinanceLoanRow {
  household_id: string;
  client_id: string;
  name: string;
  lender: string | null;
  loan_type: LoanType;
  scope: ExpenseScope;
  is_private: boolean;
  owner_slot: UserId;
  funding_source: ExpenseFundingSource;
  initial_amount: number | string;
  remaining_balance: number | string;
  annual_interest_rate: number | string;
  monthly_payment: number | string;
  payment_day: number;
  statement_day: number | null;
  credit_limit: number | string | null;
  start_date: string;
  total_installments: number | null;
  paid_installments: number;
  last_paid_date: string | null;
  active: boolean;
  note: string | null;
  created_at: string;
}

export interface CycleConfigRow {
  household_id: string;
  enabled: boolean;
  stage?: string | null;
  owner_slot: UserId;
  last_period_start: string;
  cycle_length: number;
  period_length: number;
  share_symptoms: boolean;
  share_notes: boolean;
  intimate_enabled?: boolean | null;
  intimate_tone?: IntimateTone | null;
  intimate_discreet?: boolean | null;
  share_intimate_signal?: boolean | null;
}

export interface CycleIntimateRow {
  household_id: string;
  log_date: string;
  desire_level: IntimateDesireLevel | null;
}

export interface CyclePeriodRow {
  household_id: string;
  client_id: string;
  start_date: string;
  length_days: number | null;
  end_date?: string | null;
  period_days?: number | null;
}

export interface CyclePeriodDayRow {
  household_id: string;
  log_date: string;
  is_period_day: boolean;
  flow_level?: CycleFlowLevel | null;
}

export interface CycleDaySymptomsRow {
  household_id: string;
  log_date: string;
  symptoms: CycleSymptomId[] | null;
}

export interface CycleDayNotesRow {
  household_id: string;
  log_date: string;
  note: string;
}

export interface ImportantDateRow {
  household_id: string;
  client_id: string;
  title: string;
  event_date: string;
  emoji: string;
  date_type: ImportantDate['type'];
  recurring_yearly: boolean;
  recurrence_unit?: 'none' | 'days' | 'weeks' | 'months' | 'years' | null;
  recurrence_interval?: number | null;
  note: string | null;
  location: string | null;
  place_name?: string | null;
  place_zone?: string | null;
  maps_url: string | null;
  extra_url: string | null;
  budget: string | null;
}

export interface BucketItemRow {
  household_id: string;
  client_id: string;
  title: string;
  category: BucketCategory;
  emoji: string;
  completed: boolean;
  completed_at: string | null;
  memory_note: string | null;
  location: string | null;
  maps_url: string | null;
  extra_url: string | null;
  budget: string | null;
  sort_order?: number | null;
  place_name?: string | null;
  place_zone?: string | null;
  place_category?: string | null;
  place_note?: string | null;
  created_by: UserId;
  created_at: string;
}

export interface MatchIdeaRow {
  household_id: string;
  client_id: string;
  title: string;
  description: string;
  category: MatchCategory;
  emoji: string;
  vote_a: 'like' | 'pass' | null;
  vote_b: 'like' | 'pass' | null;
  matched_at: string | null;
  saved_to_bucket: boolean;
}

export interface FutureProjectRow {
  household_id: string;
  client_id: string;
  title: string;
  category: FutureProjectCategory;
  emoji: string;
  status: FutureProjectStatus;
  horizon: FutureProjectHorizon;
  description: string | null;
  budget_min: number | string | null;
  budget_ideal: number | string | null;
  saved_amount: number | string | null;
  monthly_target: number | string | null;
  votes: Partial<Record<UserId, ProjectVote>> | null;
  pros: ProjectNoteItem[] | null;
  cons: ProjectNoteItem[] | null;
  checklist: ProjectChecklistItem[] | null;
  links: ProjectLinkItem[] | null;
  maps_url: string | null;
  place_name: string | null;
  target_date: string | null;
  created_by: UserId;
  created_at: string;
  updated_at: string;
}

export interface CloudBundle {
  household: HouseholdRow;
  member: HouseholdMemberRow;
  profiles: HouseholdProfileRow[];
  dependents: DependentRow[];
  careTasks: CareTaskRow[];
  shoppingItems: ShoppingItemRow[];
  expenses: ExpenseRow[];
  recurringExpenses: RecurringExpenseRow[];
  contributions: ContributionRow[];
  financeLoans?: FinanceLoanRow[];
  moods: MoodRow[];
  questionAnswers: QuestionAnswerRow[];
  cycleConfig: CycleConfigRow | null;
  cyclePeriods: CyclePeriodRow[];
  cyclePeriodDays: CyclePeriodDayRow[];
  cycleDaySymptoms: CycleDaySymptomsRow[];
  cycleDayNotes: CycleDayNotesRow[];
  cycleIntimateLogs?: CycleIntimateRow[];
  importantDates: ImportantDateRow[];
  bucketItems: BucketItemRow[];
  futureProjects: FutureProjectRow[];
  matchIdeas: MatchIdeaRow[];
}

export interface CloudSessionContext {
  userId: string;
  email: string | null;
  householdId: string;
  slot: UserId;
  isAdmin: boolean;
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  enabled: false,
  shoppingAlerts: true,
  careReminders: true,
  cycleAlerts: true,
  questionPrompts: true,
  planReminders: true,
  questionFrequencyDays: 3,
};

function defaultFavorites(): UserFavorites {
  return {
    clothingSize: '',
    shoeSize: '',
    deliveryOrder: '',
    allergiesAndPrefs: '',
    giftIdeas: [],
  };
}

function normalizeFavorites(raw: Partial<UserFavorites> | null | undefined): UserFavorites {
  const base = defaultFavorites();
  if (!raw) return base;
  return {
    clothingSize: typeof raw.clothingSize === 'string' ? raw.clothingSize : '',
    shoeSize: typeof raw.shoeSize === 'string' ? raw.shoeSize : '',
    deliveryOrder: typeof raw.deliveryOrder === 'string' ? raw.deliveryOrder : '',
    allergiesAndPrefs: typeof raw.allergiesAndPrefs === 'string' ? raw.allergiesAndPrefs : '',
    giftIdeas: Array.isArray(raw.giftIdeas)
      ? raw.giftIdeas.filter((g): g is string => typeof g === 'string')
      : [],
  };
}

function normalizeNotifications(
  raw: Partial<NotificationPreferences> | null | undefined
): NotificationPreferences {
  if (!raw) return { ...DEFAULT_NOTIFICATIONS };
  return {
    enabled: Boolean(raw.enabled),
    shoppingAlerts: typeof raw.shoppingAlerts === 'boolean' ? raw.shoppingAlerts : true,
    careReminders: typeof raw.careReminders === 'boolean' ? raw.careReminders : true,
    cycleAlerts: typeof raw.cycleAlerts === 'boolean' ? raw.cycleAlerts : true,
    questionPrompts: typeof raw.questionPrompts === 'boolean' ? raw.questionPrompts : true,
    planReminders: typeof raw.planReminders === 'boolean' ? raw.planReminders : true,
    questionFrequencyDays:
      typeof raw.questionFrequencyDays === 'number' && raw.questionFrequencyDays >= 1
        ? Math.round(raw.questionFrequencyDays)
        : 3,
  };
}

function formatTodayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Ensamblador puro de filas PostgreSQL -> `NexoState`.
 * Respeta automáticamente lo que RLS oculta: si `cycleDaySymptoms` o
 * `cycleDayNotes` llegan vacíos desde Supabase, el estado resultante no
 * contiene datos privados.
 */
export function assembleCloudState(bundle: CloudBundle, mySlot: UserId): NexoState {
  const { household, member } = bundle;
  const profileMap = new Map<UserId, HouseholdProfileRow>();
  for (const p of bundle.profiles) profileMap.set(p.slot, p);

  const buildUser = (slot: UserId) => {
    const row = profileMap.get(slot);
    const fallbackName = slot === 'A' ? 'Usuario A' : 'Mi pareja';
    const name = row?.display_name?.trim() || fallbackName;
    return {
      id: slot,
      name,
      roleLabel: row?.role_label || (slot === 'A' ? 'Él' : 'Ella'),
      initial: name.charAt(0).toUpperCase(),
      avatarEmoji: row?.avatar_emoji || (slot === 'A' ? '🧔🏻' : '👩🏻‍🦱'),
      accentColor: row?.accent_color || (slot === 'A' ? '#5E8B7E' : '#D96B4F'),
      email: row?.email ?? undefined,
      isAdmin: slot === 'A',
      onboardingDone: row?.onboarding_done ?? false,
      favorites: normalizeFavorites(row?.favorites),
    };
  };

  const pets: HouseholdMember[] = [];
  const kids: HouseholdMember[] = [];
  for (const dep of bundle.dependents) {
    const item: HouseholdMember = {
      id: dep.client_id,
      name: dep.name,
      emoji: dep.emoji,
      kind: dep.kind ?? undefined,
      note: dep.note ?? undefined,
    };
    if (dep.group_type === 'pet') pets.push(item);
    else kids.push(item);
  }

  const careTasks: CareTask[] = bundle.careTasks
    .map((t, idx) => ({
      id: t.client_id,
      title: t.title,
      emoji: t.emoji,
      targetType: t.target_type,
      targetName: t.target_name,
      timeLabel: t.time_label ?? undefined,
      lastDoneDate: t.last_done_date ?? undefined,
      doneBy: t.done_by ?? undefined,
      sortOrder: typeof t.sort_order === 'number' ? t.sort_order : idx,
      frequency: t.frequency === 'interval' ? ('interval' as const) : ('daily' as const),
      intervalValue: typeof t.interval_value === 'number' ? t.interval_value : 1,
      intervalUnit:
        t.interval_unit === 'days' ||
        t.interval_unit === 'weeks' ||
        t.interval_unit === 'months' ||
        t.interval_unit === 'years'
          ? t.interval_unit
          : 'months',
      nextDueDate: t.next_due_date ?? undefined,
      note: t.note ?? undefined,
    }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const shopping: ShoppingItem[] = bundle.shoppingItems.map((s) => ({
    id: s.client_id,
    name: s.name,
    emoji: s.emoji,
    category: normalizeShoppingCategory(s.category),
    note: s.note ?? '',
    inCart: s.in_cart,
    addedBy: s.added_by,
    updatedAt: s.updated_at,
    store: s.store ?? undefined,
    urgency: s.urgency === 'alta' ? 'alta' : 'normal',
    isBulkRestock: Boolean(s.is_bulk_restock),
    buyCount: typeof s.buy_count === 'number' ? s.buy_count : 0,
    lastBoughtAt: s.last_bought_at ?? undefined,
    avgIntervalDays: s.avg_interval_days != null ? Number(s.avg_interval_days) : undefined,
    buyHistory: Array.isArray(s.buy_history) ? s.buy_history : undefined,
  }));

  const expenses: Expense[] = bundle.expenses.map((e) => ({
    id: e.client_id,
    title: e.title,
    amount: Number(e.amount),
    category: e.category,
    paidBy: e.paid_by,
    splitType: e.split_type,
    splitPercentA: Number(e.split_percent_a),
    date: e.expense_date,
    createdAt: e.created_at,
    isSettlement: e.is_settlement,
    fundingSource: e.funding_source === 'joint' ? 'joint' : 'personal',
    expenseScope: e.expense_scope === 'personal' ? 'personal' : 'household',
    isPrivate: Boolean(e.is_private),
    ownerUserId: e.paid_by,
    subcategory: e.subcategory ?? undefined,
    reimbursementMode:
      e.reimbursement_mode === 'extra' ||
      e.reimbursement_mode === 'reimburse' ||
      e.reimbursement_mode === 'deduct_next_month'
        ? e.reimbursement_mode
        : 'none',
    reimbursementStatus:
      e.reimbursement_status === 'pending' || e.reimbursement_status === 'settled'
        ? e.reimbursement_status
        : 'none',
    deductMonth: e.deduct_month ?? undefined,
    countsTowardWaterfall:
      typeof e.counts_toward_waterfall === 'boolean' ? e.counts_toward_waterfall : undefined,
    importBatchId: e.import_batch_id ?? undefined,
    note: e.note ?? undefined,
    merchant: e.merchant ?? undefined,
    isCostco: Boolean(e.is_costco),
    prorateMonths: typeof e.prorate_months === 'number' ? e.prorate_months : 1,
  }));

  const recurringExpenses: RecurringExpense[] = bundle.recurringExpenses.map((r) => ({
    id: r.client_id,
    title: r.title,
    amount: Number(r.amount),
    category: r.category,
    paidBy: r.paid_by,
    splitType: r.split_type,
    splitPercentA: Number(r.split_percent_a),
    frequency: r.frequency,
    nextDueDate: r.next_due_date,
    dueDay: typeof r.due_day === 'number' ? r.due_day : undefined,
    active: Boolean(r.active),
    fundingSource: r.funding_source === 'joint' ? 'joint' : 'personal',
    isCostco: Boolean(r.is_costco),
    prorateMonths: typeof r.prorate_months === 'number' ? r.prorate_months : 1,
    note: r.note ?? undefined,
    lastConfirmedAt: r.last_confirmed_at ?? undefined,
  }));

  const contributions: HouseholdContribution[] = bundle.contributions.map((c) => ({
    id: c.client_id,
    userId: c.user_slot,
    amount: Number(c.amount),
    date: c.contribution_date,
    note: c.note ?? undefined,
    createdAt: c.created_at,
  }));

  const loans: FinanceLoan[] = (bundle.financeLoans ?? []).map((l) => ({
    id: l.client_id,
    name: l.name,
    lender: l.lender ?? undefined,
    loanType: l.loan_type,
    scope: l.scope === 'household' ? 'household' : 'personal',
    isPrivate: Boolean(l.is_private),
    ownerUserId: l.owner_slot,
    fundingSource: l.funding_source === 'joint' ? 'joint' : 'personal',
    initialAmount: Number(l.initial_amount),
    remainingBalance: Number(l.remaining_balance),
    annualInterestRate: Number(l.annual_interest_rate),
    monthlyPayment: Number(l.monthly_payment),
    paymentDay: Number(l.payment_day),
    statementDay: l.statement_day != null ? Number(l.statement_day) : undefined,
    creditLimit: l.credit_limit != null ? Number(l.credit_limit) : undefined,
    startDate: l.start_date,
    totalInstallments: l.total_installments != null ? Number(l.total_installments) : undefined,
    paidInstallments: Number(l.paid_installments ?? 0),
    lastPaidDate: l.last_paid_date ?? undefined,
    active: Boolean(l.active),
    note: l.note ?? undefined,
    createdAt: l.created_at,
  }));

  const moodNow = new Date().toISOString();
  const moodMap = new Map<UserId, MoodRow>();
  for (const m of bundle.moods) moodMap.set(m.slot, m);
  const buildMood = (slot: UserId) => {
    const row = moodMap.get(slot);
    const primary = row?.mood_id ?? ('energia' as MoodId);
    const rawIds = Array.isArray(row?.mood_ids)
      ? row.mood_ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
    const moodIds = rawIds.length > 0 ? Array.from(new Set(rawIds)) : [primary];
    return {
      moodId: moodIds[0],
      moodIds,
      note: row?.note ?? '',
      updatedAt: row?.updated_at ?? moodNow,
    };
  };

  const qaA: QuestionAnswer[] = [];
  const qaB: QuestionAnswer[] = [];
  for (const qa of bundle.questionAnswers) {
    const entry: QuestionAnswer = {
      questionId: qa.question_id,
      category: qa.category,
      answer: qa.answer,
      selectedOptions:
        Array.isArray(qa.selected_options) && qa.selected_options.length > 0
          ? qa.selected_options
          : undefined,
      updatedAt: qa.updated_at,
    };
    if (qa.slot === 'A') qaA.push(entry);
    else qaB.push(entry);
  }

  const dailyLogs: Record<string, CycleDailyLog> = {};
  const ensureLog = (dateISO: string): CycleDailyLog => {
    if (!dailyLogs[dateISO]) {
      dailyLogs[dateISO] = { date: dateISO, symptoms: [], note: '', isPeriodDay: false };
    }
    return dailyLogs[dateISO];
  };
  for (const pd of bundle.cyclePeriodDays) {
    const entry = ensureLog(pd.log_date);
    entry.isPeriodDay = Boolean(pd.is_period_day);
    if (
      pd.flow_level === 'spotting' ||
      pd.flow_level === 'light' ||
      pd.flow_level === 'medium' ||
      pd.flow_level === 'heavy'
    ) {
      entry.flowLevel = pd.flow_level;
    }
  }
  for (const sy of bundle.cycleDaySymptoms) {
    ensureLog(sy.log_date).symptoms = Array.isArray(sy.symptoms) ? sy.symptoms : [];
  }
  for (const nt of bundle.cycleDayNotes) {
    ensureLog(nt.log_date).note = nt.note ?? '';
  }
  for (const il of bundle.cycleIntimateLogs ?? []) {
    if (
      il.desire_level === 'rest' ||
      il.desire_level === 'cuddles' ||
      il.desire_level === 'open' ||
      il.desire_level === 'high'
    ) {
      ensureLog(il.log_date).desireLevel = il.desire_level;
    }
  }

  const periodHistory: CyclePeriodRecord[] = bundle.cyclePeriods
    .map((p) => ({
      id: p.client_id,
      startDate: p.start_date,
      lengthDays: p.length_days ?? undefined,
      endDate: p.end_date ?? undefined,
      periodDays: p.period_days ?? undefined,
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const importantDates: ImportantDate[] = bundle.importantDates.map((d) => ({
    id: d.client_id,
    title: d.title,
    date: d.event_date,
    emoji: d.emoji,
    type: d.date_type,
    recurringYearly: d.recurring_yearly,
    recurrenceUnit:
      d.recurrence_unit === 'days' ||
      d.recurrence_unit === 'weeks' ||
      d.recurrence_unit === 'months' ||
      d.recurrence_unit === 'years' ||
      d.recurrence_unit === 'none'
        ? d.recurrence_unit === 'none' && d.recurring_yearly
          ? 'years'
          : d.recurrence_unit
        : d.recurring_yearly
        ? 'years'
        : 'none',
    recurrenceInterval: typeof d.recurrence_interval === 'number' ? d.recurrence_interval : 1,
    note: d.note ?? undefined,
    location: d.location ?? undefined,
    placeName: d.place_name ?? undefined,
    placeZone: d.place_zone ?? undefined,
    mapsUrl: d.maps_url ?? undefined,
    extraUrl: d.extra_url ?? undefined,
    budget: d.budget ?? undefined,
  }));

  const bucketList: BucketItem[] = bundle.bucketItems.map((b) => ({
    id: b.client_id,
    title: b.title,
    category: b.category,
    emoji: b.emoji,
    completed: b.completed,
    completedAt: b.completed_at ?? undefined,
    memoryNote: b.memory_note ?? undefined,
    location: b.location ?? undefined,
    mapsUrl: b.maps_url ?? undefined,
    extraUrl: b.extra_url ?? undefined,
    budget: b.budget ?? undefined,
    sortOrder: typeof b.sort_order === 'number' ? b.sort_order : 0,
    placeName: b.place_name ?? undefined,
    placeZone: b.place_zone ?? undefined,
    placeCategory: b.place_category ?? undefined,
    placeNote: b.place_note ?? undefined,
    createdBy: b.created_by,
    createdAt: b.created_at,
  }));

  const matchIdeas: MatchIdea[] = bundle.matchIdeas.map((m) => {
    const votes: MatchIdea['votes'] = {};
    if (m.vote_a) votes.A = m.vote_a;
    if (m.vote_b) votes.B = m.vote_b;
    return {
      id: m.client_id,
      title: m.title,
      description: m.description,
      category: m.category,
      emoji: m.emoji,
      votes,
      matchedAt: m.matched_at ?? undefined,
      savedToBucket: m.saved_to_bucket,
    };
  });

  const futureProjects: FutureProject[] = (bundle.futureProjects ?? []).map((p) => ({
    id: p.client_id,
    title: p.title,
    category: p.category,
    emoji: p.emoji || '✈️',
    status: p.status,
    horizon: p.horizon,
    description: p.description ?? '',
    budgetMin: p.budget_min != null ? Number(p.budget_min) : undefined,
    budgetIdeal: p.budget_ideal != null ? Number(p.budget_ideal) : undefined,
    savedAmount: Number(p.saved_amount ?? 0),
    monthlyTarget: p.monthly_target != null ? Number(p.monthly_target) : undefined,
    votes: p.votes && typeof p.votes === 'object' ? p.votes : {},
    pros: Array.isArray(p.pros) ? p.pros : [],
    cons: Array.isArray(p.cons) ? p.cons : [],
    checklist: Array.isArray(p.checklist) ? p.checklist : [],
    links: Array.isArray(p.links) ? p.links : [],
    mapsUrl: p.maps_url ?? undefined,
    placeName: p.place_name ?? undefined,
    targetDate: p.target_date ?? undefined,
    createdBy: p.created_by,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }));

  const cc = bundle.cycleConfig;
  const lastQuestionPromptByUser: Partial<Record<UserId, string>> = {};
  if (member.last_question_prompt_date) {
    lastQuestionPromptByUser[mySlot] = member.last_question_prompt_date;
  }

  const rawFin = household.finance_prefs;
  const finance: FinancePreferences = {
    discreetMode: Boolean(rawFin?.discreetMode),
    prorateCostco: Boolean(rawFin?.prorateCostco),
    showFinanceTab: typeof rawFin?.showFinanceTab === 'boolean' ? rawFin.showFinanceTab : true,
    financeMode:
      rawFin?.financeMode === 'personal_only' ||
      rawFin?.financeMode === 'simple_personal' ||
      rawFin?.financeMode === 'joint_and_personal'
        ? rawFin.financeMode
        : 'joint_and_personal',
    setupCompleted: Boolean(rawFin?.setupCompleted),
    aiLookupConsent:
      rawFin?.aiLookupConsent === 'accepted' || rawFin?.aiLookupConsent === 'declined'
        ? rawFin.aiLookupConsent
        : 'unset',
    merchantRules: Array.isArray(rawFin?.merchantRules) ? rawFin.merchantRules : [],
    categoryBudgets: {
      supermercado: 450,
      alquiler: 1050,
      suministros: 155,
      ocio: 200,
      otros: 120,
      ...(rawFin?.categoryBudgets ?? {}),
    },
    jointAccount: normalizeJointAccount(rawFin?.jointAccount),
  };

  return {
    version: 8,
    activeUserId: mySlot,
    auth: {
      isAuthenticated: true,
      householdId: household.id,
      householdName: household.name,
      inviteCode: household.invite_code,
      inviteCodeCreatedAt: household.invite_code_created_at,
      adminUserId: 'A',
      accounts: [],
      lastQuestionPromptByUser,
      gdprAcceptedAt: member.gdpr_accepted_at ?? undefined,
    },
    household: {
      configured: household.household_configured,
      hasPets: household.has_pets,
      pets,
      hasKids: household.has_kids,
      kids,
    },
    careTasks,
    users: {
      A: buildUser('A'),
      B: buildUser('B'),
    },
    questionAnswers: {
      A: qaA,
      B: qaB,
    },
    moods: {
      A: buildMood('A'),
      B: buildMood('B'),
    },
    shopping,
    expenses,
    recurringExpenses,
    contributions,
    loans,
    importantDates,
    bucketList,
    futureProjects,
    matchIdeas,
    settings: {
      locale: member.locale || 'es-VE',
      darkMode: Boolean(member.dark_mode),
      defaultSplitPercentA: Number(household.default_split_percent_a ?? 50),
      customStores: Array.isArray(household.custom_stores) ? household.custom_stores : [],
      finance,
      currency: {
        code: household.currency_code || 'EUR',
        symbol: household.currency_symbol || '€',
        position: household.currency_position === 'before' ? 'before' : 'after',
      },
      notifications: normalizeNotifications(member.notifications),
      cycle: {
        enabled: cc?.enabled ?? true,
        stage: (
          cc?.stage === 'perimenopause' ||
          cc?.stage === 'menopause' ||
          cc?.stage === 'paused' ||
          cc?.stage === 'regular'
            ? cc.stage
            : 'regular'
        ) as CycleStage,
        ownerId: cc?.owner_slot ?? 'B',
        lastPeriodStart: cc?.last_period_start ?? formatTodayLocal(),
        cycleLength: Number(cc?.cycle_length ?? 28),
        periodLength: Number(cc?.period_length ?? 5),
        privacy: {
          shareSymptoms: cc?.share_symptoms ?? true,
          shareNotes: cc?.share_notes ?? true,
        },
        intimate: {
          enabled: Boolean(cc?.intimate_enabled),
          tone:
            cc?.intimate_tone === 'soft' ||
            cc?.intimate_tone === 'sensual' ||
            cc?.intimate_tone === 'bold'
              ? cc.intimate_tone
              : 'sensual',
          discreetMode: cc?.intimate_discreet ?? true,
          shareSignal: cc?.share_intimate_signal ?? true,
        },
        dailyLogs,
        periodHistory,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Operaciones de sesión, hogar y RPCs seguras
// ---------------------------------------------------------------------------
export async function checkGoogleProviderEnabled(): Promise<boolean> {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(data?.external?.google);
  } catch {
    return false;
  }
}

export async function getCloudSessionContext(): Promise<CloudSessionContext | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return null;

  const { data: member, error } = await supabase
    .from('household_members')
    .select('user_id, household_id, slot, is_admin')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !member) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    householdId: member.household_id as string,
    slot: member.slot as UserId,
    isAdmin: Boolean(member.is_admin),
  };
}

export async function createCloudHousehold(
  householdName: string,
  displayName: string,
  locale: Locale
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };
  const { error } = await supabase.rpc('create_household_with_admin', {
    p_household_name: householdName.trim() || 'Nuestro Hogar',
    p_display_name: displayName.trim() || 'Usuario A',
    p_locale: locale,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function joinCloudHousehold(
  inviteCode: string,
  displayName: string,
  locale: Locale
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };
  const { error } = await supabase.rpc('join_household_by_code', {
    p_invite_code: inviteCode.trim().toUpperCase(),
    p_display_name: displayName.trim() || 'Mi pareja',
    p_locale: locale,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function regenerateCloudInviteCode(): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('regenerate_invite_code');
  if (error || typeof data !== 'string') return null;
  return data;
}

export async function deleteCloudAccountAndData(householdId: string | null): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('delete_my_account_and_data');
  if (householdId) clearOpsForHousehold(householdId);
  await supabase.auth.signOut().catch(() => undefined);
}

// ---------------------------------------------------------------------------
// Descarga completa del hogar (respetando RLS)
// ---------------------------------------------------------------------------
export async function fetchCloudState(
  householdId: string,
  mySlot: UserId,
  userId: string
): Promise<NexoState> {
  if (!supabase) throw new Error('Supabase no configurado.');

  const [
    hhRes,
    memRes,
    profRes,
    depRes,
    careRes,
    shopRes,
    expRes,
    recRes,
    ctrRes,
    loanRes,
    moodRes,
    qaRes,
    ccRes,
    cpRes,
    cpdRes,
    cdsRes,
    cdnRes,
    cilRes,
    dateRes,
    bktRes,
    projRes,
    matchRes,
  ] = await Promise.all([
    supabase.from('households').select('*').eq('id', householdId).single(),
    supabase.from('household_members').select('*').eq('user_id', userId).single(),
    supabase.from('household_profiles').select('*').eq('household_id', householdId),
    supabase.from('household_dependents').select('*').eq('household_id', householdId),
    supabase.from('care_tasks').select('*').eq('household_id', householdId).order('sort_order', { ascending: true }),
    supabase.from('shopping_items').select('*').eq('household_id', householdId).order('updated_at', { ascending: false }),
    supabase.from('expenses').select('*').eq('household_id', householdId).order('expense_date', { ascending: false }),
    supabase.from('recurring_expenses').select('*').eq('household_id', householdId).order('next_due_date', { ascending: true }),
    supabase.from('household_contributions').select('*').eq('household_id', householdId).order('contribution_date', { ascending: false }),
    supabase.from('finance_loans').select('*').eq('household_id', householdId).order('created_at', { ascending: false }),
    supabase.from('moods').select('*').eq('household_id', householdId),
    supabase.from('question_answers').select('*').eq('household_id', householdId),
    supabase.from('cycle_configs').select('*').eq('household_id', householdId).maybeSingle(),
    supabase.from('cycle_periods').select('*').eq('household_id', householdId).order('start_date', { ascending: true }),
    supabase.from('cycle_period_days').select('*').eq('household_id', householdId),
    supabase.from('cycle_day_symptoms').select('*').eq('household_id', householdId),
    supabase.from('cycle_day_notes').select('*').eq('household_id', householdId),
    supabase.from('cycle_intimate_logs').select('*').eq('household_id', householdId),
    supabase.from('important_dates').select('*').eq('household_id', householdId).order('event_date', { ascending: true }),
    supabase.from('bucket_items').select('*').eq('household_id', householdId).order('sort_order', { ascending: true }),
    supabase.from('future_projects').select('*').eq('household_id', householdId).order('updated_at', { ascending: false }),
    supabase.from('match_ideas').select('*').eq('household_id', householdId).order('created_at', { ascending: false }),
  ]);

  if (hhRes.error || !hhRes.data) throw new Error(hhRes.error?.message || 'No se pudo cargar el hogar.');
  if (memRes.error || !memRes.data) throw new Error(memRes.error?.message || 'No se pudo cargar la membresía.');

  const bundle: CloudBundle = {
    household: hhRes.data as HouseholdRow,
    member: memRes.data as HouseholdMemberRow,
    profiles: (profRes.data ?? []) as HouseholdProfileRow[],
    dependents: (depRes.data ?? []) as DependentRow[],
    careTasks: (careRes.data ?? []) as CareTaskRow[],
    shoppingItems: (shopRes.data ?? []) as ShoppingItemRow[],
    expenses: (expRes.data ?? []) as ExpenseRow[],
    recurringExpenses: (recRes.data ?? []) as RecurringExpenseRow[],
    contributions: (ctrRes.data ?? []) as ContributionRow[],
    financeLoans: (loanRes.data ?? []) as FinanceLoanRow[],
    moods: (moodRes.data ?? []) as MoodRow[],
    questionAnswers: (qaRes.data ?? []) as QuestionAnswerRow[],
    cycleConfig: (ccRes.data ?? null) as CycleConfigRow | null,
    cyclePeriods: (cpRes.data ?? []) as CyclePeriodRow[],
    cyclePeriodDays: (cpdRes.data ?? []) as CyclePeriodDayRow[],
    cycleDaySymptoms: (cdsRes.data ?? []) as CycleDaySymptomsRow[],
    cycleDayNotes: (cdnRes.data ?? []) as CycleDayNotesRow[],
    cycleIntimateLogs: (cilRes.data ?? []) as CycleIntimateRow[],
    importantDates: (dateRes.data ?? []) as ImportantDateRow[],
    bucketItems: (bktRes.data ?? []) as BucketItemRow[],
    futureProjects: (projRes.data ?? []) as FutureProjectRow[],
    matchIdeas: (matchRes.data ?? []) as MatchIdeaRow[],
  };

  return assembleCloudState(bundle, mySlot);
}

// ---------------------------------------------------------------------------
// Escrituras granulares idempotentes + cola offline
// ---------------------------------------------------------------------------
function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return msg.includes('fetch') || msg.includes('network') || msg.includes('offline') || msg.includes('failed');
}

export async function executeSyncOp(
  householdId: string,
  op: SyncOpName,
  payload: Record<string, unknown>
): Promise<void> {
  if (!supabase) throw new Error('Supabase no configurado.');

  let err: { message: string } | null = null;

  switch (op) {
    case 'UPDATE_HOUSEHOLD_SETTINGS': {
      const { error } = await supabase.from('households').update(payload).eq('id', householdId);
      err = error;
      break;
    }
    case 'MERGE_FINANCE_PREFS': {
      const patch = payload.patch ?? payload;
      const { error } = await supabase.rpc('merge_household_finance_prefs', {
        p_household_id: householdId,
        p_patch: patch,
      });
      if (error && (error.code === 'PGRST202' || /merge_household_finance_prefs/i.test(error.message))) {
        const fallbackPrefs = payload.fallback ?? patch;
        const { error: fbErr } = await supabase
          .from('households')
          .update({ finance_prefs: fallbackPrefs })
          .eq('id', householdId);
        err = fbErr;
      } else {
        err = error;
      }
      break;
    }
    case 'UPDATE_HOUSEHOLD_FLAGS': {
      const { error } = await supabase.from('households').update(payload).eq('id', householdId);
      err = error;
      break;
    }
    case 'UPSERT_DEPENDENT': {
      const { error } = await supabase
        .from('household_dependents')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_DEPENDENT': {
      const { error } = await supabase
        .from('household_dependents')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_CARE_TASK': {
      const { error } = await supabase
        .from('care_tasks')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_CARE_TASK': {
      const { error } = await supabase
        .from('care_tasks')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPDATE_MEMBER_PREFS': {
      const { user_id, ...rest } = payload;
      const { error } = await supabase
        .from('household_members')
        .update(rest)
        .eq('user_id', String(user_id));
      err = error;
      break;
    }
    case 'UPDATE_PROFILE': {
      const { slot, ...rest } = payload;
      const { error } = await supabase
        .from('household_profiles')
        .update(rest)
        .eq('household_id', householdId)
        .eq('slot', String(slot));
      err = error;
      break;
    }
    case 'UPSERT_QUESTION_ANSWER': {
      const { error } = await supabase
        .from('question_answers')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,slot,question_id' });
      err = error;
      break;
    }
    case 'UPSERT_MOOD': {
      const { error } = await supabase
        .from('moods')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,slot' });
      err = error;
      break;
    }
    case 'UPSERT_SHOPPING_ITEM': {
      const { error } = await supabase
        .from('shopping_items')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_SHOPPING_ITEM': {
      const { error } = await supabase
        .from('shopping_items')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_EXPENSE': {
      const { error } = await supabase
        .from('expenses')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_EXPENSE': {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_RECURRING_EXPENSE': {
      const { error } = await supabase
        .from('recurring_expenses')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_RECURRING_EXPENSE': {
      const { error } = await supabase
        .from('recurring_expenses')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_CONTRIBUTION': {
      const { error } = await supabase
        .from('household_contributions')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_CONTRIBUTION': {
      const { error } = await supabase
        .from('household_contributions')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_LOAN': {
      const { error } = await supabase
        .from('finance_loans')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_LOAN': {
      const { error } = await supabase
        .from('finance_loans')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_IMPORTANT_DATE': {
      const { error } = await supabase
        .from('important_dates')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_IMPORTANT_DATE': {
      const { error } = await supabase
        .from('important_dates')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_BUCKET_ITEM': {
      const { error } = await supabase
        .from('bucket_items')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_BUCKET_ITEM': {
      const { error } = await supabase
        .from('bucket_items')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_FUTURE_PROJECT': {
      const { error } = await supabase
        .from('future_projects')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'DELETE_FUTURE_PROJECT': {
      const { error } = await supabase
        .from('future_projects')
        .delete()
        .eq('household_id', householdId)
        .eq('client_id', String(payload.client_id));
      err = error;
      break;
    }
    case 'UPSERT_MATCH_IDEA': {
      const { error } = await supabase
        .from('match_ideas')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,client_id' });
      err = error;
      break;
    }
    case 'UPDATE_CYCLE_CONFIG': {
      const { error } = await supabase
        .from('cycle_configs')
        .update(payload)
        .eq('household_id', householdId);
      err = error;
      break;
    }
    case 'UPSERT_CYCLE_PERIOD': {
      const { error } = await supabase
        .from('cycle_periods')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,start_date' });
      err = error;
      break;
    }
    case 'UPSERT_CYCLE_PERIOD_DAY': {
      const { error } = await supabase
        .from('cycle_period_days')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,log_date' });
      err = error;
      break;
    }
    case 'UPSERT_CYCLE_SYMPTOMS': {
      const { error } = await supabase
        .from('cycle_day_symptoms')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,log_date' });
      err = error;
      break;
    }
    case 'UPSERT_CYCLE_NOTE': {
      const { error } = await supabase
        .from('cycle_day_notes')
        .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,log_date' });
      err = error;
      break;
    }
    case 'UPSERT_CYCLE_INTIMATE': {
      if (payload.desire_level === null || payload.desire_level === undefined) {
        const { error } = await supabase
          .from('cycle_intimate_logs')
          .delete()
          .eq('household_id', householdId)
          .eq('log_date', String(payload.log_date));
        err = error;
      } else {
        const { error } = await supabase
          .from('cycle_intimate_logs')
          .upsert({ ...payload, household_id: householdId }, { onConflict: 'household_id,log_date' });
        err = error;
      }
      break;
    }
  }

  if (err) {
    throw new Error(err.message);
  }
}

export async function runOrQueueSyncOp(
  householdId: string,
  op: SyncOpName,
  payload: Record<string, unknown>
): Promise<'synced' | 'queued' | 'error'> {
  if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    enqueueOp(householdId, op, payload);
    return 'queued';
  }
  try {
    await executeSyncOp(householdId, op, payload);
    return 'synced';
  } catch (err) {
    if (isNetworkError(err)) {
      enqueueOp(householdId, op, payload);
      return 'queued';
    }
    console.warn('[Nexo Sync]', op, err);
    return 'error';
  }
}

export async function flushOfflineQueue(
  householdId: string
): Promise<{ flushed: number; remaining: number }> {
  const ops = listOps(householdId);
  let flushed = 0;
  for (const item of ops) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) break;
    try {
      await executeSyncOp(householdId, item.op, item.payload);
      removeOp(item.id);
      flushed++;
    } catch (err) {
      if (isNetworkError(err)) break;
      // Descartar error permanente (ej. política RLS rechazada) para no atascar la cola
      removeOp(item.id);
    }
  }
  return { flushed, remaining: listOps(householdId).length };
}

// ---------------------------------------------------------------------------
// Suscripción Realtime (postgres_changes)
// ---------------------------------------------------------------------------
const REALTIME_TABLES = [
  'household_profiles',
  'household_dependents',
  'care_tasks',
  'shopping_items',
  'expenses',
  'recurring_expenses',
  'household_contributions',
  'finance_loans',
  'moods',
  'question_answers',
  'cycle_configs',
  'cycle_periods',
  'cycle_period_days',
  'cycle_day_symptoms',
  'cycle_day_notes',
  'cycle_intimate_logs',
  'important_dates',
  'bucket_items',
  'future_projects',
  'match_ideas',
] as const;

export function subscribeHouseholdRealtime(
  householdId: string,
  onChange: () => void
): () => void {
  if (!supabase) return () => undefined;

  let timer: number | undefined;
  const schedule = () => {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      onChange();
    }, 180);
  };

  let channel = supabase.channel(`nexo-hh-${householdId}`);

  channel = channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'households', filter: `id=eq.${householdId}` },
    schedule
  );

  for (const table of REALTIME_TABLES) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter: `household_id=eq.${householdId}` },
      schedule
    );
  }

  channel.subscribe();

  return () => {
    if (timer !== undefined) window.clearTimeout(timer);
    supabase?.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// Migración idempotente de una sola vez: localStorage -> Supabase
// ---------------------------------------------------------------------------
export async function migrateLocalStateToCloud(
  householdId: string,
  localState: NexoState,
  mySlot: UserId
): Promise<{ ok: boolean; importedCount: number; error?: string }> {
  if (!supabase) return { ok: false, importedCount: 0, error: 'Supabase no está configurado.' };

  let count = 0;

  try {
    // 1. Ajustes del hogar (moneda, reparto, mascotas/bebés, comercios y finanzas)
    await supabase
      .from('households')
      .update({
        default_split_percent_a: localState.settings.defaultSplitPercentA,
        currency_code: localState.settings.currency.code,
        currency_symbol: localState.settings.currency.symbol,
        currency_position: localState.settings.currency.position,
        has_pets: localState.household.hasPets,
        has_kids: localState.household.hasKids,
        household_configured: localState.household.configured,
        custom_stores: localState.settings.customStores ?? [],
        finance_prefs: localState.settings.finance,
      })
      .eq('id', householdId);

    // 2. Perfiles (nombres y favoritos)
    for (const slot of ['A', 'B'] as UserId[]) {
      const u = localState.users[slot];
      await supabase
        .from('household_profiles')
        .update({
          display_name: u.name,
          favorites: u.favorites,
        })
        .eq('household_id', householdId)
        .eq('slot', slot);
    }

    // 3. Dependientes (mascotas / bebés)
    const depRows = [
      ...localState.household.pets.map((p) => ({
        household_id: householdId,
        client_id: p.id,
        group_type: 'pet',
        name: p.name,
        emoji: p.emoji,
        kind: p.kind ?? 'perro',
        note: p.note ?? null,
      })),
      ...localState.household.kids.map((k) => ({
        household_id: householdId,
        client_id: k.id,
        group_type: 'kid',
        name: k.name,
        emoji: k.emoji,
        kind: k.kind ?? 'bebe',
        note: k.note ?? null,
      })),
    ];
    if (depRows.length > 0) {
      const { error } = await supabase
        .from('household_dependents')
        .upsert(depRows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += depRows.length;
    }

    // 4. Recordatorios diarios de cuidados
    if (localState.careTasks.length > 0) {
      const rows = localState.careTasks.map((c) => ({
        household_id: householdId,
        client_id: c.id,
        title: c.title,
        emoji: c.emoji,
        target_type: c.targetType,
        target_name: c.targetName,
        time_label: c.timeLabel ?? null,
        last_done_date: c.lastDoneDate ?? null,
        done_by: c.doneBy ?? null,
        sort_order: typeof c.sortOrder === 'number' ? c.sortOrder : 0,
        frequency: c.frequency ?? 'daily',
        interval_value: typeof c.intervalValue === 'number' ? c.intervalValue : 1,
        interval_unit: c.intervalUnit ?? 'months',
        next_due_date: c.nextDueDate ?? null,
        note: c.note ?? null,
      }));
      const { error } = await supabase.from('care_tasks').upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 5. Compra (Bring!)
    if (localState.shopping.length > 0) {
      const rows = localState.shopping.map((s) => ({
        household_id: householdId,
        client_id: s.id,
        name: s.name,
        emoji: s.emoji,
        category: normalizeShoppingCategory(s.category),
        note: s.note,
        in_cart: s.inCart,
        added_by: s.addedBy,
        store: s.store ?? null,
        urgency: s.urgency ?? 'normal',
        is_bulk_restock: Boolean(s.isBulkRestock),
        buy_count: s.buyCount ?? 0,
        last_bought_at: s.lastBoughtAt ?? null,
        avg_interval_days: s.avgIntervalDays ?? null,
        buy_history: s.buyHistory ?? [],
      }));
      const { error } = await supabase
        .from('shopping_items')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 6. Finanzas
    if (localState.expenses.length > 0) {
      const rows = localState.expenses.map((e) => ({
        household_id: householdId,
        client_id: e.id,
        title: e.title,
        amount: e.amount,
        category: e.category,
        paid_by: e.paidBy,
        split_type: e.splitType,
        split_percent_a: e.splitPercentA,
        expense_date: e.date,
        is_settlement: Boolean(e.isSettlement),
        funding_source: e.fundingSource ?? 'personal',
        expense_scope: e.expenseScope ?? 'household',
        is_private: Boolean(e.isPrivate ?? e.expenseScope === 'personal'),
        subcategory: e.subcategory ?? null,
        reimbursement_mode: e.reimbursementMode ?? 'none',
        reimbursement_status: e.reimbursementStatus ?? 'none',
        deduct_month: e.deductMonth ?? null,
        counts_toward_waterfall:
          typeof e.countsTowardWaterfall === 'boolean' ? e.countsTowardWaterfall : null,
        import_batch_id: e.importBatchId ?? null,
        note: e.note ?? null,
        merchant: e.merchant ?? null,
        is_costco: Boolean(e.isCostco),
        prorate_months: Math.max(1, Math.min(12, Math.round(e.prorateMonths ?? 1))),
      }));
      const { error } = await supabase.from('expenses').upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 6b. Recurrentes y aportaciones
    if (localState.recurringExpenses.length > 0) {
      const rows = localState.recurringExpenses.map((r) => ({
        household_id: householdId,
        client_id: r.id,
        title: r.title,
        amount: r.amount,
        category: r.category,
        paid_by: r.paidBy,
        split_type: r.splitType,
        split_percent_a: r.splitPercentA,
        frequency: r.frequency,
        next_due_date: r.nextDueDate,
        due_day: typeof r.dueDay === 'number' && r.dueDay >= 1 && r.dueDay <= 31 ? Math.round(r.dueDay) : null,
        active: r.active,
        funding_source: r.fundingSource ?? 'personal',
        is_costco: Boolean(r.isCostco),
        prorate_months: Math.max(1, Math.min(12, Math.round(r.prorateMonths ?? 1))),
        note: r.note ?? null,
        last_confirmed_at: r.lastConfirmedAt ?? null,
      }));
      const { error } = await supabase
        .from('recurring_expenses')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    if (localState.contributions.length > 0) {
      const rows = localState.contributions.map((c) => ({
        household_id: householdId,
        client_id: c.id,
        user_slot: c.userId,
        amount: c.amount,
        contribution_date: c.date,
        note: c.note ?? null,
      }));
      const { error } = await supabase
        .from('household_contributions')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    if (localState.loans.length > 0) {
      const rows = localState.loans.map((l) => ({
        household_id: householdId,
        client_id: l.id,
        name: l.name,
        lender: l.lender ?? null,
        loan_type: l.loanType,
        scope: l.scope,
        is_private: Boolean(l.isPrivate),
        owner_slot: l.ownerUserId,
        funding_source: l.fundingSource,
        initial_amount: l.initialAmount,
        remaining_balance: l.remainingBalance,
        annual_interest_rate: l.annualInterestRate,
        monthly_payment: l.monthlyPayment,
        payment_day: l.paymentDay,
        statement_day: l.statementDay ?? null,
        credit_limit: l.creditLimit ?? null,
        start_date: l.startDate,
        total_installments: l.totalInstallments ?? null,
        paid_installments: l.paidInstallments,
        last_paid_date: l.lastPaidDate ?? null,
        active: Boolean(l.active),
        note: l.note ?? null,
      }));
      const { error } = await supabase
        .from('finance_loans')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 7. Fechas clave
    if (localState.importantDates.length > 0) {
      const rows = localState.importantDates.map((d) => ({
        household_id: householdId,
        client_id: d.id,
        title: d.title,
        event_date: d.date,
        emoji: d.emoji,
        date_type: d.type,
        recurring_yearly: d.recurringYearly,
        recurrence_unit: d.recurrenceUnit ?? (d.recurringYearly ? 'years' : 'none'),
        recurrence_interval: typeof d.recurrenceInterval === 'number' ? d.recurrenceInterval : 1,
        note: d.note ?? null,
        location: d.location ?? null,
        place_name: d.placeName ?? null,
        place_zone: d.placeZone ?? null,
        maps_url: d.mapsUrl ?? null,
        extra_url: d.extraUrl ?? null,
        budget: d.budget ?? null,
      }));
      const { error } = await supabase
        .from('important_dates')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 8. Bucket list
    if (localState.bucketList.length > 0) {
      const rows = localState.bucketList.map((b) => ({
        household_id: householdId,
        client_id: b.id,
        title: b.title,
        category: b.category,
        emoji: b.emoji,
        completed: b.completed,
        completed_at: b.completedAt ?? null,
        memory_note: b.memoryNote ?? null,
        location: b.location ?? b.placeName ?? null,
        maps_url: b.mapsUrl ?? null,
        extra_url: b.extraUrl ?? null,
        budget: b.budget ?? null,
        sort_order: b.sortOrder ?? 0,
        place_name: b.placeName ?? null,
        place_zone: b.placeZone ?? null,
        place_category: b.placeCategory ?? null,
        place_note: b.placeNote ?? null,
        created_by: b.createdBy,
      }));
      const { error } = await supabase
        .from('bucket_items')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 8b. Proyectos / Decisiones futuras
    if ((localState.futureProjects ?? []).length > 0) {
      const rows = localState.futureProjects.map((p) => ({
        household_id: householdId,
        client_id: p.id,
        title: p.title,
        category: p.category,
        emoji: p.emoji,
        status: p.status,
        horizon: p.horizon,
        description: p.description ?? '',
        budget_min: p.budgetMin ?? null,
        budget_ideal: p.budgetIdeal ?? null,
        saved_amount: p.savedAmount ?? 0,
        monthly_target: p.monthlyTarget ?? null,
        votes: p.votes ?? {},
        pros: p.pros ?? [],
        cons: p.cons ?? [],
        checklist: p.checklist ?? [],
        links: p.links ?? [],
        maps_url: p.mapsUrl ?? null,
        place_name: p.placeName ?? null,
        target_date: p.targetDate ?? null,
        created_by: p.createdBy,
      }));
      const { error } = await supabase
        .from('future_projects')
        .upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 9. Match de planes
    if (localState.matchIdeas.length > 0) {
      const rows = localState.matchIdeas.map((m) => ({
        household_id: householdId,
        client_id: m.id,
        title: m.title,
        description: m.description,
        category: m.category,
        emoji: m.emoji,
        vote_a: m.votes.A ?? null,
        vote_b: m.votes.B ?? null,
        matched_at: m.matchedAt ?? null,
        saved_to_bucket: Boolean(m.savedToBucket),
      }));
      const { error } = await supabase.from('match_ideas').upsert(rows, { onConflict: 'household_id,client_id' });
      if (error) throw error;
      count += rows.length;
    }

    // 10. Estados de ánimo y respuestas de trivia
    const moodRows = (['A', 'B'] as UserId[]).map((slot) => ({
      household_id: householdId,
      slot,
      mood_id: localState.moods[slot].moodId,
      mood_ids: localState.moods[slot].moodIds?.length
        ? localState.moods[slot].moodIds
        : [localState.moods[slot].moodId],
      note: localState.moods[slot].note,
    }));
    await supabase.from('moods').upsert(moodRows, { onConflict: 'household_id,slot' });

    const qaRows = (['A', 'B'] as UserId[]).flatMap((slot) =>
      (localState.questionAnswers[slot] ?? []).map((qa) => ({
        household_id: householdId,
        slot,
        question_id: qa.questionId,
        category: qa.category,
        answer: qa.answer,
        selected_options: qa.selectedOptions ?? [],
      }))
    );
    if (qaRows.length > 0) {
      await supabase
        .from('question_answers')
        .upsert(qaRows, { onConflict: 'household_id,slot,question_id' });
      count += qaRows.length;
    }

    // 11. Ciclo (respetando RLS: solo escribe síntomas/notas/privacidad si es propietaria o slot B aún vacío)
    const cyc = localState.settings.cycle;
    const { error: ccErr } = await supabase
      .from('cycle_configs')
      .update({
        enabled: cyc.enabled,
        stage: cyc.stage ?? 'regular',
        owner_slot: cyc.ownerId,
        last_period_start: cyc.lastPeriodStart,
        cycle_length: cyc.cycleLength,
        period_length: cyc.periodLength,
        intimate_enabled: Boolean(cyc.intimate?.enabled),
        intimate_tone: cyc.intimate?.tone ?? 'sensual',
        intimate_discreet: cyc.intimate?.discreetMode ?? true,
      })
      .eq('household_id', householdId);
    if (!ccErr) {
      // Intento seguro de privacidad (si RLS/trigger lo rechaza porque la pareja ya es dueña, continúa sin fallar)
      if (mySlot === cyc.ownerId) {
        await supabase
          .from('cycle_configs')
          .update({
            share_symptoms: cyc.privacy.shareSymptoms,
            share_notes: cyc.privacy.shareNotes,
            share_intimate_signal: cyc.intimate?.shareSignal ?? true,
          })
          .eq('household_id', householdId);
      }
    }

    if (cyc.periodHistory.length > 0) {
      const { error: cpErr } = await supabase
        .from('cycle_periods')
        .upsert(
          cyc.periodHistory.map((p) => ({
            household_id: householdId,
            client_id: p.id,
            start_date: p.startDate,
            length_days: p.lengthDays ?? null,
            end_date: p.endDate ?? null,
            period_days: p.periodDays ?? null,
          })),
          { onConflict: 'household_id,start_date' }
        );
      if (cpErr && /end_date|period_days/i.test(cpErr.message ?? '')) {
        await supabase
          .from('cycle_periods')
          .upsert(
            cyc.periodHistory.map((p) => ({
              household_id: householdId,
              client_id: p.id,
              start_date: p.startDate,
              length_days: p.lengthDays ?? null,
            })),
            { onConflict: 'household_id,start_date' }
          );
      }
    }

    const logEntries = Object.values(cyc.dailyLogs);
    const periodDayRows = logEntries
      .filter((l) => l.isPeriodDay)
      .map((l) => ({
        household_id: householdId,
        log_date: l.date,
        is_period_day: true,
        flow_level: l.flowLevel ?? null,
      }));
    if (periodDayRows.length > 0) {
      await supabase
        .from('cycle_period_days')
        .upsert(periodDayRows, { onConflict: 'household_id,log_date' });
    }

    // Síntomas y notas privadas solo si RLS permite escribirlos
    const symRows = logEntries
      .filter((l) => l.symptoms.length > 0)
      .map((l) => ({ household_id: householdId, log_date: l.date, symptoms: l.symptoms }));
    if (symRows.length > 0) {
      const { error } = await supabase
        .from('cycle_day_symptoms')
        .upsert(symRows, { onConflict: 'household_id,log_date' });
      if (!error) count += symRows.length;
    }

    const noteRows = logEntries
      .filter((l) => l.note.trim().length > 0)
      .map((l) => ({ household_id: householdId, log_date: l.date, note: l.note.trim() }));
    if (noteRows.length > 0) {
      const { error } = await supabase
        .from('cycle_day_notes')
        .upsert(noteRows, { onConflict: 'household_id,log_date' });
      if (!error) count += noteRows.length;
    }

    const intimateRows = logEntries
      .filter((l) => Boolean(l.desireLevel))
      .map((l) => ({
        household_id: householdId,
        log_date: l.date,
        desire_level: l.desireLevel ?? null,
      }));
    if (intimateRows.length > 0) {
      const { error } = await supabase
        .from('cycle_intimate_logs')
        .upsert(intimateRows, { onConflict: 'household_id,log_date' });
      if (!error) count += intimateRows.length;
    }

    return { ok: true, importedCount: count };
  } catch (err) {
    return {
      ok: false,
      importedCount: count,
      error: err instanceof Error ? err.message : 'Error al importar datos.',
    };
  }
}
