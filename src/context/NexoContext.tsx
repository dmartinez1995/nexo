import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getT } from '../i18n/translations';
import { countOpsForHousehold, type SyncOpName } from '../services/offlineQueue';
import {
  clearCloudCache,
  hasRawLocalSnapshot,
  isHouseholdMigrated,
  loadCloudCache,
  markHouseholdMigrated,
  readRawLocalSnapshot,
  saveCloudCache,
  storage,
} from '../services/storage';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  checkGoogleProviderEnabled,
  createCloudHousehold,
  deleteCloudAccountAndData,
  fetchCloudState,
  flushOfflineQueue,
  getCloudSessionContext,
  joinCloudHousehold,
  migrateLocalStateToCloud,
  regenerateCloudInviteCode,
  runOrQueueSyncOp,
  subscribeHouseholdRealtime,
} from '../services/supabaseSync';
import { generateInviteCode, hashPassword, normalizeEmail, validatePassword } from '../utils/auth';
import { addIntervalLocal, diffDaysLocal, formatLocalISO, parseLocalDate, resolveDateRecurrence } from '../utils/dates';
import { calculateAvgIntervalDays } from '../utils/shoppingSuggestions';
import { advanceDueDate } from '../utils/finance';
import { computeLoanSummary } from '../utils/loans';
import { sanitizeFinanceText } from '../utils/privacySanitizer';
import { lockSessionNow } from '../utils/privacyLock';
import {
  addDaysISO,
  evaluatePeriodEndCheckIn,
  getEffectivePeriodLength,
  isPeriodTrackingActive,
} from '../utils/cycle';
import {
  cancelPeriodEndReminderNative,
  schedulePeriodEndReminderNative,
  sendLocalNotification,
} from '../services/notifications';
import { createInitialState } from '../data/mockData';
import {
  NexoContext,
  type AuthResult,
  type HouseholdSetupInput,
  type MigrationResult,
  type NexoContextValue,
} from './useNexo';
import type {
  AccountRecord,
  AppSettings,
  AuthState,
  BucketCategory,
  BucketItem,
  CareTask,
  CloudBackendMode,
  CloudSyncStatus,
  CurrencyConfig,
  CycleConfig,
  CycleFlowLevel,
  CyclePrivacy,
  CycleSymptomId,
  Expense,
  FinanceLoan,
  FinancePreferences,
  FutureProject,
  HouseholdContribution,
  HouseholdProfile,
  ImportantDate,
  IntimateConfig,
  IntimateDesireLevel,
  Locale,
  MatchCategory,
  MatchIdea,
  MoodId,
  NexoState,
  NotificationPreferences,
  ProjectVote,
  QuestionCategory,
  RecurringExpense,
  ShoppingCategory,
  ShoppingItem,
  ShoppingUrgency,
  ToastMessage,
  UserFavorites,
  UserId,
} from '../types/nexo';

const OAUTH_INTENT_KEY = 'nexo_pending_oauth_intent';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface CloudSessionRef {
  userId: string;
  email: string | null;
  householdId: string;
  slot: UserId;
  isAdmin: boolean;
}

type Action =
  | { type: 'SET_ACTIVE_USER'; userId: UserId }
  | { type: 'SET_AUTH'; patch: Partial<AuthState> }
  | { type: 'UPSERT_ACCOUNT'; account: AccountRecord; userName: string; onboardingDone?: boolean }
  | { type: 'SET_ONBOARDING_DONE'; userId: UserId }
  | {
      type: 'SAVE_QA';
      userId: UserId;
      questionId: string;
      category: QuestionCategory;
      answer: string;
      selectedOptions?: string[];
    }
  | { type: 'MARK_QA_PROMPT_SEEN'; userId: UserId; dateISO: string }
  | { type: 'SET_MOOD'; userId: UserId; moodIds: MoodId[]; note: string }
  | { type: 'ADD_CUSTOM_STORE'; name: string }
  | { type: 'REMOVE_CUSTOM_STORE'; name: string }
  | { type: 'TOGGLE_SHOPPING_ITEM'; id: string; userId: UserId }
  | { type: 'ADD_SHOPPING_ITEM'; item: ShoppingItem }
  | { type: 'UPDATE_SHOPPING_ITEM'; id: string; patch: Partial<Omit<ShoppingItem, 'id'>> }
  | { type: 'DELETE_SHOPPING_ITEM'; id: string }
  | { type: 'UPDATE_FINANCE_PREFS'; patch: Partial<FinancePreferences> }
  | { type: 'ADD_EXPENSE'; expense: Expense }
  | { type: 'ADD_EXPENSES_BATCH'; expenses: Expense[] }
  | { type: 'UPDATE_EXPENSE'; id: string; patch: Partial<Omit<Expense, 'id'>> }
  | { type: 'DELETE_EXPENSE'; id: string }
  | { type: 'ADD_RECURRING_EXPENSE'; item: RecurringExpense }
  | { type: 'UPDATE_RECURRING_EXPENSE'; id: string; patch: Partial<Omit<RecurringExpense, 'id'>> }
  | { type: 'DELETE_RECURRING_EXPENSE'; id: string }
  | { type: 'ADD_CONTRIBUTION'; item: HouseholdContribution }
  | { type: 'DELETE_CONTRIBUTION'; id: string }
  | { type: 'ADD_LOAN'; item: FinanceLoan }
  | { type: 'UPDATE_LOAN'; id: string; patch: Partial<Omit<FinanceLoan, 'id' | 'createdAt'>> }
  | { type: 'DELETE_LOAN'; id: string }
  | { type: 'ADD_DATE'; item: ImportantDate }
  | { type: 'UPDATE_DATE'; id: string; patch: Partial<Omit<ImportantDate, 'id'>> }
  | { type: 'DELETE_DATE'; id: string }
  | { type: 'ADD_BUCKET'; item: BucketItem }
  | { type: 'UPDATE_BUCKET'; id: string; patch: Partial<Omit<BucketItem, 'id'>> }
  | { type: 'DELETE_BUCKET'; id: string }
  | { type: 'REORDER_BUCKET'; orderedIds: string[] }
  | { type: 'ADD_FUTURE_PROJECT'; item: FutureProject }
  | {
      type: 'UPDATE_FUTURE_PROJECT';
      id: string;
      patch: Partial<Omit<FutureProject, 'id' | 'createdAt'>>;
    }
  | { type: 'DELETE_FUTURE_PROJECT'; id: string }
  | { type: 'VOTE_MATCH'; id: string; userId: UserId; vote: 'like' | 'pass' }
  | { type: 'RESET_MATCH_VOTE'; id: string; userId: UserId }
  | { type: 'MARK_MATCH_SAVED'; id: string }
  | { type: 'ADD_MATCH_IDEA'; item: MatchIdea }
  | { type: 'UPDATE_USER_NAME'; userId: UserId; name: string }
  | { type: 'UPDATE_USER_FAVORITES'; userId: UserId; patch: Partial<UserFavorites> }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<Omit<AppSettings, 'cycle'>> }
  | { type: 'UPDATE_CYCLE'; patch: Partial<CycleConfig> }
  | { type: 'TOGGLE_CYCLE_SYMPTOM'; dateISO: string; symptomId: CycleSymptomId }
  | { type: 'SAVE_CYCLE_NOTE'; dateISO: string; note: string }
  | { type: 'TOGGLE_CYCLE_PERIOD_DAY'; dateISO: string }
  | { type: 'SET_CYCLE_FLOW_LEVEL'; dateISO: string; flowLevel: CycleFlowLevel | undefined }
  | { type: 'UPDATE_CYCLE_PRIVACY'; patch: Partial<CyclePrivacy> }
  | { type: 'UPDATE_INTIMATE_CONFIG'; patch: Partial<IntimateConfig> }
  | {
      type: 'SET_CYCLE_DESIRE_LEVEL';
      dateISO: string;
      desireLevel: IntimateDesireLevel | undefined;
    }
  | { type: 'START_PERIOD_TODAY'; dateISO: string; recordId: string }
  | {
      type: 'END_CURRENT_PERIOD';
      startDateISO: string;
      endDateISO: string;
      todayISO: string;
      recordId: string;
      periodDays: number;
      nextPeriodLength: number;
    }
  | { type: 'UPDATE_HOUSEHOLD'; patch: Partial<HouseholdProfile> }
  | { type: 'TOGGLE_CARE_TASK'; id: string; dateISO: string; userId: UserId }
  | { type: 'ADD_CARE_TASK'; task: CareTask }
  | { type: 'UPDATE_CARE_TASK'; id: string; patch: Partial<Omit<CareTask, 'id'>> }
  | { type: 'REORDER_CARE_TASKS'; orderedIds: string[] }
  | { type: 'DELETE_CARE_TASK'; id: string }
  | { type: 'REPLACE_STATE'; state: NexoState };

function nexoReducer(state: NexoState, action: Action): NexoState {
  switch (action.type) {
    case 'SET_ACTIVE_USER':
      return { ...state, activeUserId: action.userId };

    case 'SET_AUTH':
      return { ...state, auth: { ...state.auth, ...action.patch } };

    case 'UPSERT_ACCOUNT': {
      const { account, userName, onboardingDone } = action;
      const existingIdx = state.auth.accounts.findIndex(
        (a) => a.userId === account.userId || a.identifier === account.identifier
      );
      const nextAccounts =
        existingIdx >= 0
          ? state.auth.accounts.map((a, idx) => (idx === existingIdx ? account : a))
          : [...state.auth.accounts, account];
      const cleanName = userName.trim() || state.users[account.userId].name;
      return {
        ...state,
        activeUserId: account.userId,
        auth: {
          ...state.auth,
          isAuthenticated: true,
          adminUserId: account.isAdmin ? account.userId : state.auth.adminUserId,
          accounts: nextAccounts,
          gdprAcceptedAt: state.auth.gdprAcceptedAt ?? new Date().toISOString(),
        },
        users: {
          ...state.users,
          [account.userId]: {
            ...state.users[account.userId],
            name: cleanName,
            initial: cleanName.charAt(0).toUpperCase(),
            email: account.email ?? state.users[account.userId].email,
            isAdmin: account.isAdmin,
            onboardingDone: onboardingDone ?? false,
          },
        },
      };
    }

    case 'SET_ONBOARDING_DONE':
      return {
        ...state,
        users: {
          ...state.users,
          [action.userId]: {
            ...state.users[action.userId],
            onboardingDone: true,
          },
        },
      };

    case 'SAVE_QA': {
      const current = state.questionAnswers[action.userId] ?? [];
      const entry = {
        questionId: action.questionId,
        category: action.category,
        answer: action.answer.trim(),
        selectedOptions: action.selectedOptions,
        updatedAt: new Date().toISOString(),
      };
      const exists = current.some((q) => q.questionId === action.questionId);
      const nextList = exists
        ? current.map((q) => (q.questionId === action.questionId ? entry : q))
        : [entry, ...current];
      return {
        ...state,
        questionAnswers: {
          ...state.questionAnswers,
          [action.userId]: nextList,
        },
      };
    }

    case 'MARK_QA_PROMPT_SEEN':
      return {
        ...state,
        auth: {
          ...state.auth,
          lastQuestionPromptByUser: {
            ...state.auth.lastQuestionPromptByUser,
            [action.userId]: action.dateISO,
          },
        },
      };

    case 'SET_MOOD': {
      const cleanIds = Array.from(new Set(action.moodIds.filter((id) => id.trim().length > 0)));
      const nextIds = cleanIds.length > 0 ? cleanIds : ['energia'];
      return {
        ...state,
        moods: {
          ...state.moods,
          [action.userId]: {
            moodId: nextIds[0],
            moodIds: nextIds,
            note: action.note,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }

    case 'ADD_CUSTOM_STORE': {
      const clean = action.name.trim();
      if (!clean) return state;
      const existing = state.settings.customStores ?? [];
      if (existing.some((s) => s.toLowerCase() === clean.toLowerCase())) return state;
      return {
        ...state,
        settings: { ...state.settings, customStores: [...existing, clean] },
      };
    }

    case 'REMOVE_CUSTOM_STORE':
      return {
        ...state,
        settings: {
          ...state.settings,
          customStores: (state.settings.customStores ?? []).filter((s) => s !== action.name),
        },
      };

    case 'TOGGLE_SHOPPING_ITEM': {
      const nowIso = new Date().toISOString();
      return {
        ...state,
        shopping: state.shopping.map((item) => {
          if (item.id !== action.id) return item;
          const nextInCart = !item.inCart;
          // Al tachar como comprado (inCart: true -> false), actualizar historial determinista
          if (!nextInCart) {
            const nextHistory = [...(item.buyHistory ?? []), nowIso].slice(-10);
            const nextCount = (item.buyCount ?? 0) + 1;
            const nextAvg = calculateAvgIntervalDays(nextHistory) ?? item.avgIntervalDays;
            return {
              ...item,
              inCart: false,
              updatedAt: nowIso,
              buyCount: nextCount,
              lastBoughtAt: nowIso,
              buyHistory: nextHistory,
              avgIntervalDays: nextAvg,
            };
          }
          return {
            ...item,
            inCart: true,
            addedBy: action.userId,
            updatedAt: nowIso,
          };
        }),
      };
    }

    case 'ADD_SHOPPING_ITEM':
      return {
        ...state,
        shopping: state.shopping.some((i) => i.id === action.item.id)
          ? state.shopping.map((i) => (i.id === action.item.id ? action.item : i))
          : [action.item, ...state.shopping],
      };

    case 'UPDATE_SHOPPING_ITEM':
      return {
        ...state,
        shopping: state.shopping.map((item) =>
          item.id === action.id
            ? { ...item, ...action.patch, updatedAt: new Date().toISOString() }
            : item
        ),
      };

    case 'DELETE_SHOPPING_ITEM':
      return { ...state, shopping: state.shopping.filter((item) => item.id !== action.id) };

    case 'UPDATE_FINANCE_PREFS':
      return {
        ...state,
        settings: {
          ...state.settings,
          finance: {
            ...state.settings.finance,
            ...action.patch,
            categoryBudgets: action.patch.categoryBudgets
              ? { ...state.settings.finance.categoryBudgets, ...action.patch.categoryBudgets }
              : state.settings.finance.categoryBudgets,
            jointAccount: action.patch.jointAccount
              ? { ...state.settings.finance.jointAccount, ...action.patch.jointAccount }
              : state.settings.finance.jointAccount,
          },
        },
      };

    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.expense, ...state.expenses] };

    case 'ADD_EXPENSES_BATCH':
      return { ...state, expenses: [...action.expenses, ...state.expenses] };

    case 'UPDATE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.map((exp) =>
          exp.id === action.id ? { ...exp, ...action.patch } : exp
        ),
      };

    case 'DELETE_EXPENSE':
      return { ...state, expenses: state.expenses.filter((exp) => exp.id !== action.id) };

    case 'ADD_RECURRING_EXPENSE':
      return { ...state, recurringExpenses: [...state.recurringExpenses, action.item] };

    case 'UPDATE_RECURRING_EXPENSE':
      return {
        ...state,
        recurringExpenses: state.recurringExpenses.map((r) =>
          r.id === action.id ? { ...r, ...action.patch } : r
        ),
      };

    case 'DELETE_RECURRING_EXPENSE':
      return {
        ...state,
        recurringExpenses: state.recurringExpenses.filter((r) => r.id !== action.id),
      };

    case 'ADD_CONTRIBUTION':
      return { ...state, contributions: [action.item, ...state.contributions] };

    case 'DELETE_CONTRIBUTION':
      return {
        ...state,
        contributions: state.contributions.filter((c) => c.id !== action.id),
      };

    case 'ADD_LOAN':
      return { ...state, loans: [action.item, ...state.loans] };

    case 'UPDATE_LOAN':
      return {
        ...state,
        loans: state.loans.map((l) => (l.id === action.id ? { ...l, ...action.patch } : l)),
      };

    case 'DELETE_LOAN':
      return {
        ...state,
        loans: state.loans.filter((l) => l.id !== action.id),
      };

    case 'ADD_DATE':
      return { ...state, importantDates: [...state.importantDates, action.item] };

    case 'UPDATE_DATE':
      return {
        ...state,
        importantDates: state.importantDates.map((d) =>
          d.id === action.id ? { ...d, ...action.patch } : d
        ),
      };

    case 'DELETE_DATE':
      return { ...state, importantDates: state.importantDates.filter((d) => d.id !== action.id) };

    case 'ADD_BUCKET':
      return {
        ...state,
        bucketList: state.bucketList.some((b) => b.id === action.item.id)
          ? state.bucketList.map((b) => (b.id === action.item.id ? action.item : b))
          : [action.item, ...state.bucketList],
      };

    case 'UPDATE_BUCKET':
      return {
        ...state,
        bucketList: state.bucketList.map((b) =>
          b.id === action.id ? { ...b, ...action.patch } : b
        ),
      };

    case 'DELETE_BUCKET':
      return { ...state, bucketList: state.bucketList.filter((b) => b.id !== action.id) };

    case 'REORDER_BUCKET': {
      const orderMap = new Map(action.orderedIds.map((id, idx) => [id, idx]));
      return {
        ...state,
        bucketList: state.bucketList.map((b) =>
          orderMap.has(b.id) ? { ...b, sortOrder: orderMap.get(b.id)! } : b
        ),
      };
    }

    case 'ADD_FUTURE_PROJECT':
      return {
        ...state,
        futureProjects: [action.item, ...(state.futureProjects ?? [])],
      };

    case 'UPDATE_FUTURE_PROJECT':
      return {
        ...state,
        futureProjects: (state.futureProjects ?? []).map((p) =>
          p.id === action.id
            ? { ...p, ...action.patch, updatedAt: new Date().toISOString() }
            : p
        ),
      };

    case 'DELETE_FUTURE_PROJECT':
      return {
        ...state,
        futureProjects: (state.futureProjects ?? []).filter((p) => p.id !== action.id),
      };

    case 'VOTE_MATCH':
      return {
        ...state,
        matchIdeas: state.matchIdeas.map((idea) => {
          if (idea.id !== action.id) return idea;
          const nextVotes = { ...idea.votes, [action.userId]: action.vote };
          const isMatch = nextVotes.A === 'like' && nextVotes.B === 'like';
          return {
            ...idea,
            votes: nextVotes,
            matchedAt: isMatch ? idea.matchedAt ?? new Date().toISOString() : undefined,
          };
        }),
      };

    case 'RESET_MATCH_VOTE':
      return {
        ...state,
        matchIdeas: state.matchIdeas.map((idea) => {
          if (idea.id !== action.id) return idea;
          const nextVotes = { ...idea.votes };
          delete nextVotes[action.userId];
          return { ...idea, votes: nextVotes, matchedAt: undefined };
        }),
      };

    case 'MARK_MATCH_SAVED':
      return {
        ...state,
        matchIdeas: state.matchIdeas.map((idea) =>
          idea.id === action.id ? { ...idea, savedToBucket: true } : idea
        ),
      };

    case 'ADD_MATCH_IDEA':
      return { ...state, matchIdeas: [action.item, ...state.matchIdeas] };

    case 'UPDATE_USER_NAME': {
      const clean = action.name.trim();
      if (!clean) return state;
      return {
        ...state,
        users: {
          ...state.users,
          [action.userId]: {
            ...state.users[action.userId],
            name: clean,
            initial: clean.charAt(0).toUpperCase(),
          },
        },
      };
    }

    case 'UPDATE_USER_FAVORITES':
      return {
        ...state,
        users: {
          ...state.users,
          [action.userId]: {
            ...state.users[action.userId],
            favorites: {
              ...state.users[action.userId].favorites,
              ...action.patch,
            },
          },
        },
      };

    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case 'UPDATE_CYCLE':
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: { ...state.settings.cycle, ...action.patch },
        },
      };

    case 'TOGGLE_CYCLE_SYMPTOM': {
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      const has = existing.symptoms.includes(action.symptomId);
      const nextSymptoms = has
        ? existing.symptoms.filter((s) => s !== action.symptomId)
        : [...existing.symptoms, action.symptomId];
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: { ...existing, symptoms: nextSymptoms },
            },
          },
        },
      };
    }

    case 'SAVE_CYCLE_NOTE': {
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: { ...existing, note: action.note.trim() },
            },
          },
        },
      };
    }

    case 'TOGGLE_CYCLE_PERIOD_DAY': {
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: { ...existing, isPeriodDay: !existing.isPeriodDay },
            },
          },
        },
      };
    }

    case 'SET_CYCLE_FLOW_LEVEL': {
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: {
                ...existing,
                isPeriodDay: true,
                flowLevel: action.flowLevel,
              },
            },
          },
        },
      };
    }

    case 'UPDATE_CYCLE_PRIVACY':
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            privacy: { ...state.settings.cycle.privacy, ...action.patch },
          },
        },
      };

    case 'UPDATE_INTIMATE_CONFIG': {
      const current = state.settings.cycle.intimate ?? {
        enabled: false,
        tone: 'sensual' as const,
        discreetMode: true,
        shareSignal: true,
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            intimate: { ...current, ...action.patch },
          },
        },
      };
    }

    case 'SET_CYCLE_DESIRE_LEVEL': {
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: {
                ...existing,
                desireLevel: action.desireLevel,
              },
            },
          },
        },
      };
    }

    case 'START_PERIOD_TODAY': {
      const history = state.settings.cycle.periodHistory ?? [];
      const alreadyLogged = history.some((h) => h.startDate === action.dateISO);
      const nextHistory = alreadyLogged
        ? history.map((h) =>
            h.startDate === action.dateISO
              ? { ...h, endDate: undefined, periodDays: undefined }
              : h
          )
        : [...history, { id: action.recordId, startDate: action.dateISO }].sort((a, b) =>
            a.startDate.localeCompare(b.startDate)
          );
      const existing = state.settings.cycle.dailyLogs[action.dateISO] ?? {
        date: action.dateISO,
        symptoms: [],
        note: '',
      };
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            lastPeriodStart: action.dateISO,
            periodHistory: nextHistory,
            dailyLogs: {
              ...state.settings.cycle.dailyLogs,
              [action.dateISO]: { ...existing, isPeriodDay: true },
            },
          },
        },
      };
    }

    case 'END_CURRENT_PERIOD': {
      const history = state.settings.cycle.periodHistory ?? [];
      const hasMatch = history.some((h) => h.startDate === action.startDateISO);
      const nextHistory = hasMatch
        ? history.map((h) =>
            h.startDate === action.startDateISO
              ? { ...h, endDate: action.endDateISO, periodDays: action.periodDays }
              : h
          )
        : [
            ...history,
            {
              id: action.recordId,
              startDate: action.startDateISO,
              endDate: action.endDateISO,
              periodDays: action.periodDays,
            },
          ].sort((a, b) => a.startDate.localeCompare(b.startDate));

      const nextLogs = { ...state.settings.cycle.dailyLogs };
      // Asegurar que los días entre inicio y fin queden marcados como sangrado
      const spanDays = Math.min(14, Math.max(0, action.periodDays - 1));
      for (let i = 0; i <= spanDays; i++) {
        const dISO = addDaysISO(action.startDateISO, i);
        if (dISO > action.endDateISO) break;
        const prev = nextLogs[dISO] ?? { date: dISO, symptoms: [], note: '' };
        nextLogs[dISO] = { ...prev, isPeriodDay: true };
      }
      // Si el último día de sangrado fue antes de hoy, hoy ya está limpia
      if (action.endDateISO < action.todayISO) {
        const prevToday = nextLogs[action.todayISO] ?? {
          date: action.todayISO,
          symptoms: [],
          note: '',
        };
        nextLogs[action.todayISO] = { ...prevToday, isPeriodDay: false, flowLevel: undefined };
      }

      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            periodLength: action.nextPeriodLength,
            periodHistory: nextHistory,
            dailyLogs: nextLogs,
          },
        },
      };
    }

    case 'UPDATE_HOUSEHOLD':
      return {
        ...state,
        household: { ...state.household, ...action.patch },
      };

    case 'TOGGLE_CARE_TASK':
      return {
        ...state,
        careTasks: state.careTasks.map((task) => {
          if (task.id !== action.id) return task;
          const isDoneToday = task.lastDoneDate === action.dateISO;
          return {
            ...task,
            lastDoneDate: isDoneToday ? undefined : action.dateISO,
            doneBy: isDoneToday ? undefined : action.userId,
          };
        }),
      };

    case 'ADD_CARE_TASK':
      return {
        ...state,
        careTasks: [...state.careTasks, action.task],
      };

    case 'UPDATE_CARE_TASK':
      return {
        ...state,
        careTasks: state.careTasks.map((task) =>
          task.id === action.id ? { ...task, ...action.patch } : task
        ),
      };

    case 'REORDER_CARE_TASKS': {
      const orderMap = new Map(action.orderedIds.map((id, idx) => [id, idx]));
      return {
        ...state,
        careTasks: state.careTasks
          .map((task, idx) => ({
            ...task,
            sortOrder: orderMap.has(task.id) ? orderMap.get(task.id)! : task.sortOrder ?? idx,
          }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      };
    }

    case 'DELETE_CARE_TASK':
      return {
        ...state,
        careTasks: state.careTasks.filter((task) => task.id !== action.id),
      };

    case 'REPLACE_STATE':
      return action.state;

    default:
      return state;
  }
}

export function NexoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(nexoReducer, undefined, () => storage.load());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendMode, setBackendMode] = useState<CloudBackendMode>('local');
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [needsHouseholdSetup, setNeedsHouseholdSetup] = useState(false);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [hasLocalMigratableData, setHasLocalMigratableData] = useState(() => hasRawLocalSnapshot());
  const [isHouseholdMigratedFlag, setIsHouseholdMigratedFlag] = useState(false);
  const [isGoogleAuthEnabled, setIsGoogleAuthEnabled] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void checkGoogleProviderEnabled().then((enabled) => {
      if (active) setIsGoogleAuthEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  const stateRef = useRef<NexoState>(state);
  const cloudRef = useRef<CloudSessionRef | null>(null);
  const unsubRealtimeRef = useRef<(() => void) | null>(null);
  const demoActiveRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const locale = state.settings.locale;
  const t = useMemo(() => getT(locale), [locale]);

  // Persistir en localStorage con debounce (250ms) para no bloquear el hilo principal en cada toque
  const latestPersistRef = useRef<{ backendMode: typeof backendMode; state: NexoState }>({
    backendMode,
    state,
  });
  const persistTimerRef = useRef<number | null>(null);
  const persistDirtyRef = useRef(false);

  const flushPersist = useCallback(() => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (!persistDirtyRef.current) return;
    persistDirtyRef.current = false;
    const latest = latestPersistRef.current;
    const cloud = cloudRef.current;
    if (latest.backendMode === 'supabase' && cloud) {
      saveCloudCache(cloud.householdId, latest.state);
    } else {
      storage.save(latest.state);
    }
  }, []);

  useEffect(() => {
    latestPersistRef.current = { backendMode, state };
    persistDirtyRef.current = true;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      flushPersist();
    }, 250);
  }, [backendMode, flushPersist, state]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPersist();
    };
    window.addEventListener('pagehide', flushPersist);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPersist);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPersist();
    };
  }, [flushPersist]);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = state.settings.darkMode;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    const color = isDark ? '#141210' : '#FAF8F5';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', color);
    });
  }, [state.settings.darkMode]);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'es';
  }, [locale]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      text: string,
      opts?: {
        emoji?: string;
        tone?: ToastMessage['tone'];
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      const id = createId('toast');
      const next: ToastMessage = {
        id,
        text,
        emoji: opts?.emoji,
        tone: opts?.tone ?? 'neutral',
        actionLabel: opts?.actionLabel,
        onAction: opts?.onAction,
      };
      setToasts((prev) => [...prev.slice(-2), next]);
      const ms = opts?.onAction ? 5500 : 2800;
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, ms);
    },
    []
  );

  // Enviar operación a Supabase si estamos conectados (o encolar offline)
  const syncOp = useCallback((op: SyncOpName, payload: Record<string, unknown>) => {
    const cloud = cloudRef.current;
    if (!cloud) return;
    setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
    void runOrQueueSyncOp(cloud.householdId, op, payload).then((outcome) => {
      setPendingSyncCount(countOpsForHousehold(cloud.householdId));
      if (outcome === 'synced') setSyncStatus('synced');
      else if (outcome === 'queued') setSyncStatus('offline');
      else {
        setSyncStatus('error');
        pushToast(
          locale === 'en'
            ? 'Could not save to cloud. Check connection or tap Sync.'
            : 'No se pudo guardar en la nube. Revisa tu conexión o pulsa Sincronizar.',
          { emoji: '⚠️', tone: 'neutral' }
        );
      }
    });
  }, [locale, pushToast]);

  const detachRealtime = useCallback(() => {
    if (unsubRealtimeRef.current) {
      unsubRealtimeRef.current();
      unsubRealtimeRef.current = null;
    }
  }, []);

  const refreshCloudState = useCallback(async (cloud: CloudSessionRef) => {
    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    try {
      await flushOfflineQueue(cloud.householdId);
      setPendingSyncCount(countOpsForHousehold(cloud.householdId));
      const fresh = await fetchCloudState(cloud.householdId, cloud.slot, cloud.userId);
      dispatch({ type: 'REPLACE_STATE', state: fresh });
      saveCloudCache(cloud.householdId, fresh);
      setSyncStatus('synced');
    } catch {
      setSyncStatus(navigator.onLine ? 'error' : 'offline');
    }
  }, []);

  const activateCloudSession = useCallback(
    async (ctx: CloudSessionRef) => {
      detachRealtime();
      demoActiveRef.current = false;
      cloudRef.current = ctx;
      setBackendMode('supabase');
      setNeedsHouseholdSetup(false);
      setCloudUserEmail(ctx.email);
      setHasLocalMigratableData(hasRawLocalSnapshot());
      setIsHouseholdMigratedFlag(isHouseholdMigrated(ctx.householdId));
      setPendingSyncCount(countOpsForHousehold(ctx.householdId));

      const cached = loadCloudCache(ctx.householdId);
      if (cached) {
        dispatch({ type: 'REPLACE_STATE', state: cached });
      }

      await refreshCloudState(ctx);
      unsubRealtimeRef.current = subscribeHouseholdRealtime(ctx.householdId, () => {
        if (cloudRef.current) void refreshCloudState(cloudRef.current);
      });
    },
    [detachRealtime, refreshCloudState]
  );

  const applyHouseholdSetup = useCallback(
    (setup: HouseholdSetupInput | undefined, userId: UserId) => {
      if (!setup || (setup.hasPets === undefined && setup.hasKids === undefined)) return;
      const hasPets = Boolean(setup.hasPets);
      const hasKids = Boolean(setup.hasKids);
      const cur = stateRef.current;

      const nextPets = [...cur.household.pets];
      const nextKids = [...cur.household.kids];
      const nextTasks = [...cur.careTasks];

      const syncDepsAndTasks = () => {
        dispatch({
          type: 'UPDATE_HOUSEHOLD',
          patch: { configured: true, hasPets, hasKids, pets: nextPets, kids: nextKids },
        });
        syncOp('UPDATE_HOUSEHOLD_FLAGS', {
          household_configured: true,
          has_pets: hasPets,
          has_kids: hasKids,
        });
      };

      if (hasPets) {
        const petLabel = setup.petName?.trim() || 'Mascota';
        const petId = createId('pet');
        nextPets.push({ id: petId, name: petLabel, emoji: '🐶', kind: 'perro' });
        syncOp('UPSERT_DEPENDENT', {
          client_id: petId,
          group_type: 'pet',
          name: petLabel,
          emoji: '🐶',
          kind: 'perro',
          note: null,
        });
        const task1: CareTask = {
          id: createId('care'),
          title: `Comida mañana (${petLabel})`,
          emoji: '🥣',
          targetType: 'pet',
          targetName: petLabel,
          timeLabel: '08:30',
        };
        const task2: CareTask = {
          id: createId('care'),
          title: `Paseo + bolsas de caca (${petLabel})`,
          emoji: '🐾',
          targetType: 'pet',
          targetName: petLabel,
          timeLabel: '18:30',
        };
        for (const task of [task1, task2]) {
          nextTasks.push(task);
          dispatch({ type: 'ADD_CARE_TASK', task });
          syncOp('UPSERT_CARE_TASK', {
            client_id: task.id,
            title: task.title,
            emoji: task.emoji,
            target_type: task.targetType,
            target_name: task.targetName,
            time_label: task.timeLabel ?? null,
            last_done_date: null,
            done_by: null,
          });
        }
        const petAns = setup.petName?.trim() ? `Sí, perro (${petLabel})` : 'Sí, perro';
        dispatch({
          type: 'SAVE_QA',
          userId,
          questionId: 'sc-household-pets',
          category: 'rutina',
          answer: petAns,
          selectedOptions: ['Sí, perro'],
        });
        syncOp('UPSERT_QUESTION_ANSWER', {
          slot: userId,
          question_id: 'sc-household-pets',
          category: 'rutina',
          answer: petAns,
          selected_options: ['Sí, perro'],
        });
      }

      if (hasKids) {
        const kidLabel = setup.kidName?.trim() || 'Hijo/a';
        if (setup.kidName?.trim()) {
          const kidId = createId('kid');
          nextKids.push({ id: kidId, name: kidLabel, emoji: '👶', kind: 'bebe' });
          syncOp('UPSERT_DEPENDENT', {
            client_id: kidId,
            group_type: 'kid',
            name: kidLabel,
            emoji: '👶',
            kind: 'bebe',
            note: null,
          });
        }
        const kidTask: CareTask = {
          id: createId('care'),
          title: setup.kidName?.trim()
            ? `Cuidado diario (${kidLabel})`
            : 'Revisar básicos infantiles',
          emoji: '🍼',
          targetType: 'kid',
          targetName: kidLabel,
        };
        dispatch({ type: 'ADD_CARE_TASK', task: kidTask });
        syncOp('UPSERT_CARE_TASK', {
          client_id: kidTask.id,
          title: kidTask.title,
          emoji: kidTask.emoji,
          target_type: kidTask.targetType,
          target_name: kidTask.targetName,
          time_label: null,
          last_done_date: null,
          done_by: null,
        });
        const kidAns = setup.kidName?.trim() ? `Sí (${kidLabel})` : 'Sí, niños';
        dispatch({
          type: 'SAVE_QA',
          userId,
          questionId: 'sc-household-kids',
          category: 'rutina',
          answer: kidAns,
          selectedOptions: ['Sí, niños'],
        });
        syncOp('UPSERT_QUESTION_ANSWER', {
          slot: userId,
          question_id: 'sc-household-kids',
          category: 'rutina',
          answer: kidAns,
          selected_options: ['Sí, niños'],
        });
      }

      syncDepsAndTasks();

      // Sembrar básicos de mascota/infantil sin duplicar
      const existingNames = new Set(cur.shopping.map((i) => i.name.toLowerCase()));
      const extraTemplates = [
        ...(hasPets
          ? [
              { name: setup.petName?.trim() ? `Comida (${setup.petName.trim()})` : 'Comida mascota', emoji: 'svg:perrarina', category: 'mascotas' as ShoppingCategory, note: 'Saco' },
              { name: 'Bolsas de caca', emoji: 'svg:bolsas-caca', category: 'mascotas' as ShoppingCategory, note: 'Pack rollos' },
              { name: 'Premios mascota', emoji: '🦴', category: 'mascotas' as ShoppingCategory, note: '' },
            ]
          : []),
        ...(hasKids
          ? [
              { name: 'Pañales', emoji: 'svg:panales', category: 'bebes' as ShoppingCategory, note: 'Revisar talla' },
              { name: 'Toallitas húmedas', emoji: 'svg:toallitas', category: 'bebes' as ShoppingCategory, note: 'Pack ahorro' },
              { name: 'Leche / Fórmula', emoji: 'svg:formula-bebe', category: 'bebes' as ShoppingCategory, note: '' },
            ]
          : []),
      ];
      for (const tpl of extraTemplates) {
        if (existingNames.has(tpl.name.toLowerCase())) continue;
        const item: ShoppingItem = {
          id: createId('shop'),
          name: tpl.name,
          emoji: tpl.emoji,
          category: tpl.category,
          note: tpl.note,
          inCart: false,
          addedBy: userId,
          updatedAt: new Date().toISOString(),
        };
        dispatch({ type: 'ADD_SHOPPING_ITEM', item });
        syncOp('UPSERT_SHOPPING_ITEM', {
          client_id: item.id,
          name: item.name,
          emoji: item.emoji,
          category: item.category,
          note: item.note,
          in_cart: false,
          added_by: item.addedBy,
        });
      }
    },
    [syncOp]
  );

  const loadCloudForUser = useCallback(
    async (userId: string, email: string | null) => {
      setCloudUserEmail(email);
      let ctx = await getCloudSessionContext();
      let pendingSetup: HouseholdSetupInput | undefined;
      if (!ctx) {
        // Revisar si venimos de un flujo Google OAuth o confirmación de correo con intención guardada
        const rawIntent = window.sessionStorage.getItem(OAUTH_INTENT_KEY);
        if (rawIntent) {
          window.sessionStorage.removeItem(OAUTH_INTENT_KEY);
          try {
            const intent = JSON.parse(rawIntent) as {
              mode?: 'login' | 'admin' | 'join';
              name?: string;
              householdName?: string;
              inviteCode?: string;
            } & HouseholdSetupInput;
            const fallbackName = intent.name?.trim() || email?.split('@')[0] || 'Usuario';
            if (intent.mode === 'join' && intent.inviteCode) {
              const res = await joinCloudHousehold(intent.inviteCode, fallbackName, stateRef.current.settings.locale);
              if (res.ok) ctx = await getCloudSessionContext();
            } else if (intent.mode === 'admin') {
              const res = await createCloudHousehold(
                intent.householdName || 'Nuestro Hogar',
                fallbackName,
                stateRef.current.settings.locale
              );
              if (res.ok) {
                ctx = await getCloudSessionContext();
                pendingSetup = {
                  hasPets: intent.hasPets,
                  petName: intent.petName,
                  hasKids: intent.hasKids,
                  kidName: intent.kidName,
                };
              }
            }
          } catch {
            // Continuar hacia configuración manual del hogar
          }
        }
      }

      if (ctx) {
        await activateCloudSession({ ...ctx, userId, email });
        if (pendingSetup) applyHouseholdSetup(pendingSetup, ctx.slot);
      } else {
        detachRealtime();
        cloudRef.current = null;
        setBackendMode('local');
        setSyncStatus('local');
        setNeedsHouseholdSetup(true);
      }
    },
    [activateCloudSession, applyHouseholdSetup, detachRealtime]
  );

  // Inicializar listener de Auth de Supabase si está configurado
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.user) {
        void loadCloudForUser(data.session.user.id, data.session.user.email ?? null);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')) {
        if (cloudRef.current?.userId === session.user.id && event === 'TOKEN_REFRESHED') return;
        void loadCloudForUser(session.user.id, session.user.email ?? null);
      } else if (event === 'SIGNED_OUT') {
        detachRealtime();
        cloudRef.current = null;
        setBackendMode('local');
        setSyncStatus('local');
        setNeedsHouseholdSetup(false);
        setCloudUserEmail(null);
        setPendingSyncCount(0);
        if (!demoActiveRef.current) {
          const local = storage.load();
          dispatch({ type: 'REPLACE_STATE', state: { ...local, auth: { ...local.auth, isAuthenticated: false } } });
        }
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
      detachRealtime();
    };
  }, [detachRealtime, loadCloudForUser]);

  // Detectar reconexión / pérdida de cobertura y vaciar cola offline
  useEffect(() => {
    const onOnline = () => {
      if (cloudRef.current) void refreshCloudState(cloudRef.current);
    };
    const onOffline = () => {
      if (cloudRef.current) setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshCloudState]);

  const syncNow = useCallback(async () => {
    if (!cloudRef.current) return;
    await refreshCloudState(cloudRef.current);
  }, [refreshCloudState]);

  const setActiveUser = useCallback(
    (userId: UserId) => {
      if (cloudRef.current && userId !== cloudRef.current.slot) return;
      dispatch({ type: 'SET_ACTIVE_USER', userId });
      const user = stateRef.current.users[userId];
      const role = userId === 'A' ? t.roleA : t.roleB;
      pushToast(`${t.viewRolePrefix}: ${user.name} (${role})`, {
        emoji: user.avatarEmoji,
        tone: 'accent',
      });
    },
    [pushToast, t.roleA, t.roleB, t.viewRolePrefix]
  );

  const toggleActiveUser = useCallback(() => {
    if (cloudRef.current) return;
    setActiveUser(stateRef.current.activeUserId === 'A' ? 'B' : 'A');
  }, [setActiveUser]);

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      dispatch({ type: 'UPDATE_SETTINGS', patch: { locale: nextLocale } });
      if (cloudRef.current) {
        syncOp('UPDATE_MEMBER_PREFS', { user_id: cloudRef.current.userId, locale: nextLocale });
      }
    },
    [syncOp]
  );

  // -------------------------------------------------------------------------
  // Auth (Supabase real cuando está configurado, fallback local si no)
  // -------------------------------------------------------------------------
  const loginWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<AuthResult> => {
      const norm = normalizeEmail(identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(password)) return { ok: false, error: t.auth.errShortPass };

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: norm.clean,
          password,
        });
        if (error || !data.user) {
          return { ok: false, error: error?.message || t.auth.errWrongCreds };
        }
        await loadCloudForUser(data.user.id, data.user.email ?? null);
        return { ok: true };
      }

      const hash = await hashPassword(password);
      const match = stateRef.current.auth.accounts.find(
        (acc) => acc.identifier === norm.clean && acc.passwordHash === hash
      );
      if (!match) return { ok: false, error: t.auth.errWrongCreds };

      dispatch({ type: 'SET_ACTIVE_USER', userId: match.userId });
      dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
      pushToast(`¡${stateRef.current.users[match.userId].name}!`, {
        emoji: stateRef.current.users[match.userId].avatarEmoji,
        tone: 'success',
      });
      return { ok: true };
    },
    [loadCloudForUser, pushToast, t.auth]
  );

  const registerAdmin = useCallback(
    async (
      input: {
        name: string;
        householdName?: string;
        identifier: string;
        password: string;
      } & HouseholdSetupInput
    ): Promise<AuthResult> => {
      if (!input.name.trim()) return { ok: false, error: t.auth.errNameRequired };
      const norm = normalizeEmail(input.identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(input.password)) return { ok: false, error: t.auth.errShortPass };

      const setup: HouseholdSetupInput = {
        hasPets: input.hasPets,
        petName: input.petName,
        hasKids: input.hasKids,
        kidName: input.kidName,
      };

      if (isSupabaseConfigured && supabase) {
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { data, error } = await supabase.auth.signUp({
          email: norm.clean,
          password: input.password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) return { ok: false, error: error.message };
        if (!data.session) {
          window.sessionStorage.setItem(
            OAUTH_INTENT_KEY,
            JSON.stringify({
              mode: 'admin',
              name: input.name.trim(),
              householdName: input.householdName?.trim() || 'Nuestro Hogar',
              ...setup,
            })
          );
          return { ok: true, needsEmailConfirmation: true };
        }
        const created = await createCloudHousehold(
          input.householdName || 'Nuestro Hogar',
          input.name,
          stateRef.current.settings.locale
        );
        if (!created.ok) return { ok: false, error: created.error };
        await loadCloudForUser(data.user!.id, data.user!.email ?? null);
        applyHouseholdSetup(setup, 'A');
        pushToast(t.auth.adminBadge, { emoji: '🔑', tone: 'success' });
        return { ok: true };
      }

      const passwordHash = await hashPassword(input.password);
      const inviteCode = generateInviteCode();
      const account: AccountRecord = {
        userId: 'A',
        provider: 'email',
        identifier: norm.clean,
        email: norm.clean,
        passwordHash,
        isAdmin: true,
        createdAt: new Date().toISOString(),
      };

      dispatch({
        type: 'SET_AUTH',
        patch: {
          householdName: input.householdName?.trim() || stateRef.current.auth.householdName,
          inviteCode,
          inviteCodeCreatedAt: new Date().toISOString(),
        },
      });
      dispatch({
        type: 'UPSERT_ACCOUNT',
        account,
        userName: input.name,
        onboardingDone: false,
      });
      applyHouseholdSetup(setup, 'A');
      pushToast(`${t.auth.adminBadge}: ${inviteCode}`, { emoji: '🔑', tone: 'success' });
      return { ok: true };
    },
    [applyHouseholdSetup, loadCloudForUser, pushToast, t.auth]
  );

  const joinWithInviteCode = useCallback(
    async (input: {
      name: string;
      inviteCode: string;
      identifier: string;
      password: string;
    }): Promise<AuthResult> => {
      if (!input.name.trim()) return { ok: false, error: t.auth.errNameRequired };
      const cleanCode = input.inviteCode.trim().toUpperCase();
      if (!cleanCode) return { ok: false, error: t.auth.errBadCode };
      const norm = normalizeEmail(input.identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(input.password)) return { ok: false, error: t.auth.errShortPass };

      if (isSupabaseConfigured && supabase) {
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { data, error } = await supabase.auth.signUp({
          email: norm.clean,
          password: input.password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) return { ok: false, error: error.message };
        if (!data.session) {
          window.sessionStorage.setItem(
            OAUTH_INTENT_KEY,
            JSON.stringify({
              mode: 'join',
              name: input.name.trim(),
              inviteCode: cleanCode,
            })
          );
          return { ok: true, needsEmailConfirmation: true };
        }
        const joined = await joinCloudHousehold(cleanCode, input.name, stateRef.current.settings.locale);
        if (!joined.ok) return { ok: false, error: joined.error || t.auth.errBadCode };
        await loadCloudForUser(data.user!.id, data.user!.email ?? null);
        pushToast(input.name, { emoji: '💛', tone: 'success' });
        return { ok: true };
      }

      if (cleanCode !== stateRef.current.auth.inviteCode.toUpperCase()) {
        return { ok: false, error: t.auth.errBadCode };
      }

      const passwordHash = await hashPassword(input.password);
      const account: AccountRecord = {
        userId: 'B',
        provider: 'email',
        identifier: norm.clean,
        email: norm.clean,
        passwordHash,
        isAdmin: false,
        createdAt: new Date().toISOString(),
      };
      dispatch({
        type: 'UPSERT_ACCOUNT',
        account,
        userName: input.name,
        onboardingDone: false,
      });
      pushToast(input.name, { emoji: '💛', tone: 'success' });
      return { ok: true };
    },
    [loadCloudForUser, pushToast, t.auth]
  );

  const loginWithGoogle = useCallback(
    async (
      mode: 'login' | 'admin' | 'join',
      opts?: { name?: string; householdName?: string; inviteCode?: string } & HouseholdSetupInput
    ): Promise<AuthResult> => {
      const disabledMsg =
        locale === 'en'
          ? 'Google sign-in is not enabled in Supabase yet. Use email & password for now.'
          : 'El acceso con Google aún no está activado en Supabase. Usa tu correo y contraseña por ahora.';

      if (isSupabaseConfigured && supabase) {
        if (!isGoogleAuthEnabled) {
          return { ok: false, error: disabledMsg };
        }
        if (mode === 'join' && !opts?.inviteCode?.trim()) {
          return { ok: false, error: t.auth.errBadCode };
        }
        window.sessionStorage.setItem(
          OAUTH_INTENT_KEY,
          JSON.stringify({
            mode,
            name: opts?.name,
            householdName: opts?.householdName,
            inviteCode: opts?.inviteCode?.trim().toUpperCase(),
            hasPets: opts?.hasPets,
            petName: opts?.petName,
            hasKids: opts?.hasKids,
            kidName: opts?.kidName,
          })
        );
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        });
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('not enabled') || msg.includes('unsupported provider')) {
            return { ok: false, error: disabledMsg };
          }
          return { ok: false, error: error.message };
        }
        return { ok: true };
      }

      // Respaldo demo local
      if (mode === 'join') {
        const cleanCode = (opts?.inviteCode ?? '').trim().toUpperCase();
        if (!cleanCode || cleanCode !== stateRef.current.auth.inviteCode.toUpperCase()) {
          return { ok: false, error: t.auth.errBadCode };
        }
        const account: AccountRecord = {
          userId: 'B',
          provider: 'google',
          identifier: 'google-partner@nexo.beta',
          email: 'google-partner@nexo.beta',
          passwordHash: 'oauth_google',
          isAdmin: false,
          createdAt: new Date().toISOString(),
        };
        dispatch({
          type: 'UPSERT_ACCOUNT',
          account,
          userName: opts?.name?.trim() || stateRef.current.users.B.name,
          onboardingDone: false,
        });
        pushToast('Google (beta)', { emoji: '💛', tone: 'success' });
        return { ok: true };
      }

      if (mode === 'admin') {
        const code = generateInviteCode();
        dispatch({
          type: 'SET_AUTH',
          patch: { inviteCode: code, inviteCodeCreatedAt: new Date().toISOString() },
        });
        const account: AccountRecord = {
          userId: 'A',
          provider: 'google',
          identifier: 'google-admin@nexo.beta',
          email: 'google-admin@nexo.beta',
          passwordHash: 'oauth_google',
          isAdmin: true,
          createdAt: new Date().toISOString(),
        };
        dispatch({
          type: 'UPSERT_ACCOUNT',
          account,
          userName: opts?.name?.trim() || stateRef.current.users.A.name,
          onboardingDone: false,
        });
        applyHouseholdSetup(opts, 'A');
        pushToast(`Google Admin · ${code}`, { emoji: '🔑', tone: 'success' });
        return { ok: true };
      }

      dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
      pushToast('Google (beta)', { emoji: '✨', tone: 'success' });
      return { ok: true };
    },
    [applyHouseholdSetup, isGoogleAuthEnabled, locale, pushToast, t.auth.errBadCode]
  );

  const completeCloudHouseholdSetup = useCallback(
    async (
      input: {
        mode: 'admin' | 'join';
        name: string;
        householdName?: string;
        inviteCode?: string;
      } & HouseholdSetupInput
    ): Promise<AuthResult> => {
      if (!input.name.trim()) return { ok: false, error: t.auth.errNameRequired };
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase no disponible.' };

      const res =
        input.mode === 'admin'
          ? await createCloudHousehold(
              input.householdName || 'Nuestro Hogar',
              input.name,
              stateRef.current.settings.locale
            )
          : await joinCloudHousehold(
              input.inviteCode || '',
              input.name,
              stateRef.current.settings.locale
            );

      if (!res.ok) {
        return {
          ok: false,
          error:
            res.error === 'INVALID_INVITE_CODE'
              ? t.auth.errBadCode
              : res.error === 'HOUSEHOLD_FULL'
              ? 'Este hogar ya tiene dos miembros.'
              : res.error || t.auth.errBadCode,
        };
      }

      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await loadCloudForUser(data.user.id, data.user.email ?? null);
        if (input.mode === 'admin') {
          applyHouseholdSetup(
            {
              hasPets: input.hasPets,
              petName: input.petName,
              hasKids: input.hasKids,
              kidName: input.kidName,
            },
            'A'
          );
        }
      }
      return { ok: true };
    },
    [applyHouseholdSetup, loadCloudForUser, t.auth.errBadCode, t.auth.errNameRequired]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      const norm = normalizeEmail(email);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };

      if (isSupabaseConfigured && supabase) {
        const redirectTo = `${window.location.origin}${window.location.pathname}`;
        const { error } = await supabase.auth.resetPasswordForEmail(norm.clean, { redirectTo });
        if (error) return { ok: false, error: error.message };
      }
      pushToast(`Enlace preparado para ${norm.clean}`, { emoji: '📬', tone: 'success' });
      return { ok: true };
    },
    [pushToast, t.auth.errInvalidId]
  );

  const enterDemo = useCallback(() => {
    demoActiveRef.current = true;
    detachRealtime();
    cloudRef.current = null;
    setBackendMode('local');
    setSyncStatus('local');
    setNeedsHouseholdSetup(false);
    dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
    pushToast('Nexo Beta', { emoji: '✨', tone: 'accent' });
  }, [detachRealtime, pushToast]);

  const clearLocalBrowserCache = useCallback(() => {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith('nexo_cloud_cache_')) keysToDelete.push(k);
      }
      for (const k of keysToDelete) window.localStorage.removeItem(k);
      window.localStorage.removeItem('nexo_finance_snapshot');
      window.localStorage.removeItem('nexo_last_import_batch');
      window.localStorage.removeItem('nexo_ai_config_v1');
      window.localStorage.removeItem('nexo_ai_usage_v1');
    } catch {
      // Ignorar si localStorage no está disponible
    }
    pushToast(
      locale === 'en' ? 'Temporary cache cleared' : 'Caché temporal borrada',
      { emoji: '🧹', tone: 'success' }
    );
  }, [locale, pushToast]);

  const logout = useCallback(async () => {
    const cloud = cloudRef.current;
    demoActiveRef.current = false;
    detachRealtime();
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    if (cloud) {
      clearCloudCache(cloud.householdId);
    }
    lockSessionNow();
    try {
      window.localStorage.removeItem('nexo_finance_snapshot');
      window.localStorage.removeItem('nexo_last_import_batch');
    } catch {
      // Ignorar si localStorage no está disponible
    }
    cloudRef.current = null;
    setBackendMode('local');
    setSyncStatus('local');
    setNeedsHouseholdSetup(false);
    setCloudUserEmail(null);
    const blank = createInitialState();
    dispatch({
      type: 'REPLACE_STATE',
      state: { ...blank, auth: { ...blank.auth, isAuthenticated: false } },
    });
    pushToast(locale === 'en' ? 'Signed out' : 'Sesión cerrada', { emoji: '👋', tone: 'neutral' });
  }, [detachRealtime, locale, pushToast]);

  const deleteAccountAndData = useCallback(async () => {
    const cloud = cloudRef.current;
    detachRealtime();
    if (cloud && isSupabaseConfigured) {
      await deleteCloudAccountAndData(cloud.householdId);
      clearCloudCache(cloud.householdId);
    }
    cloudRef.current = null;
    demoActiveRef.current = false;
    setBackendMode('local');
    setSyncStatus('local');
    setNeedsHouseholdSetup(false);
    setCloudUserEmail(null);
    const fresh = storage.reset();
    dispatch({ type: 'REPLACE_STATE', state: fresh });
    pushToast('Cuenta y datos eliminados', { emoji: '🗑️', tone: 'neutral' });
  }, [detachRealtime, pushToast]);

  const migrateLocalDataToCloud = useCallback(async (): Promise<MigrationResult> => {
    const cloud = cloudRef.current;
    if (!cloud) return { ok: false, importedCount: 0, error: 'Inicia sesión en Supabase primero.' };
    const localSnapshot = readRawLocalSnapshot();
    if (!localSnapshot) return { ok: false, importedCount: 0, error: 'No hay datos locales para importar.' };

    setSyncStatus('syncing');
    const res = await migrateLocalStateToCloud(cloud.householdId, localSnapshot, cloud.slot);
    if (res.ok) {
      markHouseholdMigrated(cloud.householdId);
      setIsHouseholdMigratedFlag(true);
      await refreshCloudState(cloud);
      pushToast(`Importados ${res.importedCount} registros`, { emoji: '☁️', tone: 'success' });
    } else {
      setSyncStatus('error');
      pushToast(res.error || 'Error', { emoji: '⚠️', tone: 'neutral' });
    }
    return res;
  }, [pushToast, refreshCloudState]);

  const regenerateInviteCode = useCallback(async (): Promise<string | null> => {
    if (cloudRef.current && isSupabaseConfigured) {
      const code = await regenerateCloudInviteCode();
      if (code) {
        dispatch({
          type: 'SET_AUTH',
          patch: { inviteCode: code, inviteCodeCreatedAt: new Date().toISOString() },
        });
        pushToast(code, { emoji: '🔄', tone: 'success' });
      }
      return code;
    }
    const nextCode = generateInviteCode();
    dispatch({
      type: 'SET_AUTH',
      patch: { inviteCode: nextCode, inviteCodeCreatedAt: new Date().toISOString() },
    });
    pushToast(nextCode, { emoji: '🔄', tone: 'success' });
    return nextCode;
  }, [pushToast]);

  // -------------------------------------------------------------------------
  // Mutaciones con actualización optimista + sincronización Supabase
  // -------------------------------------------------------------------------
  const updateCurrency = useCallback(
    (currency: CurrencyConfig) => {
      dispatch({ type: 'UPDATE_SETTINGS', patch: { currency } });
      syncOp('UPDATE_HOUSEHOLD_SETTINGS', {
        currency_code: currency.code,
        currency_symbol: currency.symbol,
        currency_position: currency.position,
      });
      pushToast(`${currency.code} (${currency.symbol})`, { emoji: '💱', tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const updateNotificationPrefs = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      const merged = { ...stateRef.current.settings.notifications, ...patch };
      dispatch({ type: 'UPDATE_SETTINGS', patch: { notifications: merged } });
      if (cloudRef.current) {
        syncOp('UPDATE_MEMBER_PREFS', {
          user_id: cloudRef.current.userId,
          notifications: merged,
        });
      }
    },
    [syncOp]
  );

  const setOnboardingDone = useCallback(
    (userId: UserId) => {
      dispatch({ type: 'SET_ONBOARDING_DONE', userId });
      syncOp('UPDATE_PROFILE', { slot: userId, onboarding_done: true });
    },
    [syncOp]
  );

  const saveQuestionAnswer = useCallback(
    (
      userId: UserId,
      questionId: string,
      category: QuestionCategory,
      answer: string,
      selectedOptions?: string[]
    ) => {
      if (!answer.trim()) return;
      const todayISO = formatLocalISO(new Date());
      dispatch({ type: 'SAVE_QA', userId, questionId, category, answer, selectedOptions });
      dispatch({ type: 'MARK_QA_PROMPT_SEEN', userId, dateISO: todayISO });
      syncOp('UPSERT_QUESTION_ANSWER', {
        slot: userId,
        question_id: questionId,
        category,
        answer: answer.trim(),
        selected_options: selectedOptions ?? [],
      });
      if (cloudRef.current && userId === cloudRef.current.slot) {
        syncOp('UPDATE_MEMBER_PREFS', {
          user_id: cloudRef.current.userId,
          last_question_prompt_date: todayISO,
        });
      }
      const lower = answer.toLowerCase();
      if (questionId === 'sc-household-pets') {
        const hasPets = !lower.startsWith('no') && !lower.startsWith('not');
        dispatch({ type: 'UPDATE_HOUSEHOLD', patch: { hasPets, configured: true } });
        syncOp('UPDATE_HOUSEHOLD_FLAGS', { has_pets: hasPets, household_configured: true });
      } else if (questionId === 'sc-household-kids') {
        const hasKids = !lower.startsWith('no') && !lower.startsWith('not');
        dispatch({ type: 'UPDATE_HOUSEHOLD', patch: { hasKids, configured: true } });
        syncOp('UPDATE_HOUSEHOLD_FLAGS', { has_kids: hasKids, household_configured: true });
      }
      pushToast(
        stateRef.current.settings.locale === 'en' ? 'Answer saved' : 'Respuesta guardada',
        { emoji: '💡', tone: 'success' }
      );
    },
    [pushToast, syncOp]
  );

  const markQuestionPromptSeen = useCallback(
    (userId: UserId) => {
      const todayISO = formatLocalISO(new Date());
      dispatch({ type: 'MARK_QA_PROMPT_SEEN', userId, dateISO: todayISO });
      if (cloudRef.current && userId === cloudRef.current.slot) {
        syncOp('UPDATE_MEMBER_PREFS', {
          user_id: cloudRef.current.userId,
          last_question_prompt_date: todayISO,
        });
      }
    },
    [syncOp]
  );

  const setMood = useCallback(
    (userId: UserId, moodIds: MoodId[], note: string) => {
      const cleanIds = Array.from(new Set(moodIds.filter((id) => id.trim().length > 0)));
      const nextIds = cleanIds.length > 0 ? cleanIds : ['energia'];
      const clean = note.trim();
      dispatch({ type: 'SET_MOOD', userId, moodIds: nextIds, note: clean });
      syncOp('UPSERT_MOOD', {
        slot: userId,
        mood_id: nextIds[0],
        mood_ids: nextIds,
        note: clean,
      });
      pushToast(
        stateRef.current.settings.locale === 'en' ? 'Mood updated' : 'Estado actualizado',
        { emoji: '✨', tone: 'success' }
      );
    },
    [pushToast, syncOp]
  );

  const addCustomStore = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const existing = stateRef.current.settings.customStores ?? [];
      if (existing.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
      const next = [...existing, clean];
      dispatch({ type: 'ADD_CUSTOM_STORE', name: clean });
      syncOp('UPDATE_HOUSEHOLD_SETTINGS', { custom_stores: next });
      pushToast(`${clean}`, { emoji: '🏪', tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const removeCustomStore = useCallback(
    (name: string) => {
      const next = (stateRef.current.settings.customStores ?? []).filter((s) => s !== name);
      dispatch({ type: 'REMOVE_CUSTOM_STORE', name });
      syncOp('UPDATE_HOUSEHOLD_SETTINGS', { custom_stores: next });
    },
    [syncOp]
  );

  const serializeShoppingItem = (item: ShoppingItem) => ({
    client_id: item.id,
    name: item.name,
    emoji: item.emoji,
    category: item.category,
    note: item.note,
    in_cart: item.inCart,
    added_by: item.addedBy,
    store: item.store ?? null,
    urgency: item.urgency ?? 'normal',
    is_bulk_restock: Boolean(item.isBulkRestock),
    buy_count: item.buyCount ?? 0,
    last_bought_at: item.lastBoughtAt ?? null,
    avg_interval_days: item.avgIntervalDays ?? null,
    buy_history: item.buyHistory ?? [],
  });

  const toggleShoppingItem = useCallback(
    (id: string) => {
      const cur = stateRef.current;
      const target = cur.shopping.find((item) => item.id === id);
      if (!target) return;
      const nextInCart = !target.inCart;
      const nowIso = new Date().toISOString();
      const updatedItem: ShoppingItem = nextInCart
        ? { ...target, inCart: true, addedBy: cur.activeUserId, updatedAt: nowIso }
        : {
            ...target,
            inCart: false,
            updatedAt: nowIso,
            buyCount: (target.buyCount ?? 0) + 1,
            lastBoughtAt: nowIso,
            buyHistory: [...(target.buyHistory ?? []), nowIso].slice(-10),
            avgIntervalDays:
              calculateAvgIntervalDays([...(target.buyHistory ?? []), nowIso].slice(-10)) ??
              target.avgIntervalDays,
          };
      dispatch({ type: 'TOGGLE_SHOPPING_ITEM', id, userId: cur.activeUserId });
      syncOp('UPSERT_SHOPPING_ITEM', serializeShoppingItem(updatedItem));
      const actor = cur.users[cur.activeUserId].name;
      if (nextInCart) pushToast(`${actor}: ${target.name}`, { emoji: target.emoji, tone: 'accent' });
      else pushToast(`${target.name}`, { emoji: '✓', tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const addShoppingItem = useCallback(
    (input: {
      id?: string;
      name: string;
      emoji: string;
      category: ShoppingCategory;
      note?: string;
      inCart?: boolean;
      store?: string;
      urgency?: ShoppingUrgency;
      isBulkRestock?: boolean;
      buyCount?: number;
      lastBoughtAt?: string;
      buyHistory?: string[];
      avgIntervalDays?: number;
    }) => {
      const cur = stateRef.current;
      const item: ShoppingItem = {
        id: input.id?.trim() || createId('shop'),
        name: input.name.trim(),
        emoji: input.emoji || '🛒',
        category: input.category,
        note: (input.note ?? '').trim(),
        inCart: input.inCart ?? true,
        addedBy: cur.activeUserId,
        updatedAt: new Date().toISOString(),
        store: input.store?.trim() || undefined,
        urgency: input.urgency ?? 'normal',
        isBulkRestock: Boolean(input.isBulkRestock),
        buyCount: input.buyCount ?? 0,
        lastBoughtAt: input.lastBoughtAt,
        buyHistory: input.buyHistory ?? [],
        avgIntervalDays: input.avgIntervalDays,
      };
      dispatch({ type: 'ADD_SHOPPING_ITEM', item });
      syncOp('UPSERT_SHOPPING_ITEM', serializeShoppingItem(item));
      pushToast(`${cur.users[cur.activeUserId].name}: ${item.name}`, {
        emoji: item.emoji,
        tone: 'accent',
      });
    },
    [pushToast, syncOp]
  );

  const updateShoppingItem = useCallback(
    (id: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => {
      const target = stateRef.current.shopping.find((i) => i.id === id);
      dispatch({ type: 'UPDATE_SHOPPING_ITEM', id, patch });
      if (target) {
        syncOp('UPSERT_SHOPPING_ITEM', serializeShoppingItem({ ...target, ...patch }));
      }
    },
    [syncOp]
  );

  const deleteShoppingItem = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_SHOPPING_ITEM', id });
      syncOp('DELETE_SHOPPING_ITEM', { client_id: id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, syncOp, t.common.delete]
  );

  const updateFinancePrefs = useCallback(
    (patch: Partial<FinancePreferences>) => {
      const cur = stateRef.current.settings.finance;
      const next: FinancePreferences = {
        ...cur,
        ...patch,
        categoryBudgets: patch.categoryBudgets
          ? { ...cur.categoryBudgets, ...patch.categoryBudgets }
          : cur.categoryBudgets,
        jointAccount: patch.jointAccount
          ? { ...cur.jointAccount, ...patch.jointAccount }
          : cur.jointAccount,
      };
      dispatch({ type: 'UPDATE_FINANCE_PREFS', patch });
      syncOp('MERGE_FINANCE_PREFS', { patch, fallback: next });
    },
    [syncOp]
  );

  const serializeExpense = (expense: Expense) => ({
    client_id: expense.id,
    title: expense.title,
    amount: expense.amount,
    category: expense.category,
    paid_by: expense.paidBy,
    split_type: expense.splitType,
    split_percent_a: expense.splitPercentA,
    expense_date: expense.date,
    is_settlement: Boolean(expense.isSettlement),
    funding_source: expense.fundingSource ?? 'personal',
    expense_scope: expense.expenseScope ?? 'household',
    is_private: Boolean(expense.isPrivate ?? expense.expenseScope === 'personal'),
    subcategory: expense.subcategory ?? null,
    reimbursement_mode: expense.reimbursementMode ?? 'none',
    reimbursement_status: expense.reimbursementStatus ?? 'none',
    deduct_month: expense.deductMonth ?? null,
    counts_toward_waterfall:
      typeof expense.countsTowardWaterfall === 'boolean' ? expense.countsTowardWaterfall : null,
    import_batch_id: expense.importBatchId ?? null,
    note: expense.note ?? null,
    merchant: expense.merchant ?? null,
    is_costco: Boolean(expense.isCostco),
    prorate_months: Math.max(1, Math.min(12, Math.round(expense.prorateMonths ?? 1))),
  });

  const cleanFinText = useCallback((value: string | undefined): string | undefined => {
    if (!value) return value;
    const extraPrivateTerms = [
      stateRef.current.users.A.name,
      stateRef.current.users.B.name,
    ].filter((n): n is string => Boolean(n && n.trim()));
    return sanitizeFinanceText(value, {
      strictPersonalNames: true,
      extraPrivateTerms,
    }).text;
  }, []);

  const normalizeExpenseInput = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>): Omit<Expense, 'id' | 'createdAt'> => {
      const isPersonalScope = input.expenseScope === 'personal';
      const reimbursementMode = isPersonalScope ? 'none' : (input.reimbursementMode ?? 'none');
      const reimbursementStatus =
        reimbursementMode === 'reimburse'
          ? (input.reimbursementStatus === 'settled' ? 'settled' : 'pending')
          : 'none';
      return {
        ...input,
        title: cleanFinText(input.title) || 'Movimiento',
        merchant: cleanFinText(input.merchant),
        note: cleanFinText(input.note),
        fundingSource: isPersonalScope ? 'personal' : (input.fundingSource ?? 'personal'),
        expenseScope: isPersonalScope ? 'personal' : 'household',
        isPrivate: isPersonalScope ? true : Boolean(input.isPrivate),
        ownerUserId: input.ownerUserId ?? input.paidBy,
        reimbursementMode,
        reimbursementStatus,
        deductMonth: reimbursementMode === 'deduct_next_month' ? input.deductMonth : undefined,
      };
    },
    [cleanFinText]
  );

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>) => {
      const normalized = normalizeExpenseInput(input);
      const expense: Expense = {
        ...normalized,
        id: createId('exp'),
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_EXPENSE', expense });
      syncOp('UPSERT_EXPENSE', serializeExpense(expense));
      pushToast(normalized.isSettlement ? t.casa.settledTitle : `${normalized.title}`, {
        emoji: normalized.isSettlement
          ? '🤝'
          : normalized.isPrivate
          ? '🔒'
          : normalized.isCostco
          ? '📦'
          : normalized.fundingSource === 'joint'
          ? '💳'
          : '💶',
        tone: 'success',
      });
    },
    [normalizeExpenseInput, pushToast, syncOp, t.casa.settledTitle]
  );

  const addExpensesBatch = useCallback(
    (items: Omit<Expense, 'id' | 'createdAt'>[], providedBatchId?: string): string => {
      const batchId = providedBatchId || createId('batch');
      if (items.length === 0) return batchId;
      const nowIso = new Date().toISOString();
      const created: Expense[] = items.map((rawInput, idx) => {
        const input = normalizeExpenseInput(rawInput);
        return {
          ...input,
          importBatchId: input.importBatchId ?? batchId,
          id: `${createId('exp')}-${idx}`,
          createdAt: nowIso,
        };
      });
      dispatch({ type: 'ADD_EXPENSES_BATCH', expenses: created });
      for (const exp of created) {
        syncOp('UPSERT_EXPENSE', serializeExpense(exp));
      }
      pushToast(
        locale === 'en'
          ? `Imported ${created.length} expenses`
          : `${created.length} movimientos importados`,
        { emoji: '🧾', tone: 'success' }
      );
      return batchId;
    },
    [locale, normalizeExpenseInput, pushToast, syncOp]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<Expense, 'id'>>) => {
      const target = stateRef.current.expenses.find((e) => e.id === id);
      const nextPatch: Partial<Omit<Expense, 'id'>> = {
        ...patch,
        ...(patch.title !== undefined ? { title: cleanFinText(patch.title) || 'Movimiento' } : {}),
        ...(patch.merchant !== undefined ? { merchant: cleanFinText(patch.merchant) } : {}),
        ...(patch.note !== undefined ? { note: cleanFinText(patch.note) } : {}),
      };
      if (patch.expenseScope === 'personal') {
        nextPatch.isPrivate = true;
        nextPatch.fundingSource = 'personal';
        nextPatch.reimbursementMode = 'none';
        nextPatch.reimbursementStatus = 'none';
        nextPatch.deductMonth = undefined;
      } else if (patch.expenseScope === 'household') {
        nextPatch.isPrivate = false;
      }
      if (patch.reimbursementMode && patch.reimbursementMode !== 'reimburse') {
        nextPatch.reimbursementStatus = 'none';
      } else if (patch.reimbursementMode === 'reimburse' && !patch.reimbursementStatus) {
        nextPatch.reimbursementStatus = 'pending';
      }
      dispatch({ type: 'UPDATE_EXPENSE', id, patch: nextPatch });
      if (target) {
        syncOp('UPSERT_EXPENSE', serializeExpense({ ...target, ...nextPatch }));
      }
      pushToast(t.common.save, { tone: 'success' });
    },
    [cleanFinText, pushToast, syncOp, t.common.save]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_EXPENSE', id });
      syncOp('DELETE_EXPENSE', { client_id: id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, syncOp, t.common.delete]
  );

  const deleteExpenseBatch = useCallback(
    (batchId: string): number => {
      const targets = stateRef.current.expenses.filter((e) => e.importBatchId === batchId);
      for (const exp of targets) {
        dispatch({ type: 'DELETE_EXPENSE', id: exp.id });
        syncOp('DELETE_EXPENSE', { client_id: exp.id });
      }
      return targets.length;
    },
    [syncOp]
  );

  const resetEconomyData = useCallback(() => {
    const snap = stateRef.current;
    for (const exp of snap.expenses) {
      dispatch({ type: 'DELETE_EXPENSE', id: exp.id });
      syncOp('DELETE_EXPENSE', { client_id: exp.id });
    }
    for (const rec of snap.recurringExpenses ?? []) {
      dispatch({ type: 'DELETE_RECURRING_EXPENSE', id: rec.id });
      syncOp('DELETE_RECURRING_EXPENSE', { client_id: rec.id });
    }
    for (const ctr of snap.contributions ?? []) {
      dispatch({ type: 'DELETE_CONTRIBUTION', id: ctr.id });
      syncOp('DELETE_CONTRIBUTION', { client_id: ctr.id });
    }
    try {
      localStorage.removeItem('nexo_last_import_batch');
    } catch {
      // Ignorar cuota
    }
    pushToast(
      locale === 'en' ? 'Economy data reset' : 'Datos de Economía reiniciados',
      { emoji: '🧹', tone: 'neutral' }
    );
  }, [locale, pushToast, syncOp]);

  const serializeRecurring = (r: RecurringExpense) => ({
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
  });

  const addRecurringExpense = useCallback(
    (input: Omit<RecurringExpense, 'id'>) => {
      const item: RecurringExpense = {
        ...input,
        title: cleanFinText(input.title) || 'Gasto recurrente',
        note: cleanFinText(input.note),
        id: createId('rec'),
      };
      dispatch({ type: 'ADD_RECURRING_EXPENSE', item });
      syncOp('UPSERT_RECURRING_EXPENSE', serializeRecurring(item));
      pushToast(item.title, { emoji: '🔁', tone: 'success' });
    },
    [cleanFinText, pushToast, syncOp]
  );

  const updateRecurringExpense = useCallback(
    (id: string, patch: Partial<Omit<RecurringExpense, 'id'>>) => {
      const target = stateRef.current.recurringExpenses.find((r) => r.id === id);
      const nextPatch: Partial<Omit<RecurringExpense, 'id'>> = {
        ...patch,
        ...(patch.title !== undefined ? { title: cleanFinText(patch.title) || 'Gasto recurrente' } : {}),
        ...(patch.note !== undefined ? { note: cleanFinText(patch.note) } : {}),
      };
      dispatch({ type: 'UPDATE_RECURRING_EXPENSE', id, patch: nextPatch });
      if (target) {
        syncOp('UPSERT_RECURRING_EXPENSE', serializeRecurring({ ...target, ...nextPatch }));
      }
    },
    [cleanFinText, syncOp]
  );

  const deleteRecurringExpense = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_RECURRING_EXPENSE', id });
      syncOp('DELETE_RECURRING_EXPENSE', { client_id: id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, syncOp, t.common.delete]
  );

  const confirmRecurringExpense = useCallback(
    (id: string) => {
      const target = stateRef.current.recurringExpenses.find((r) => r.id === id);
      if (!target) return;
      const todayISO = formatLocalISO(new Date());
      const nowIso = new Date().toISOString();
      const expense: Expense = {
        id: createId('exp'),
        title: target.title,
        amount: target.amount,
        category: target.category,
        paidBy: target.paidBy,
        splitType: target.splitType,
        splitPercentA: target.splitPercentA,
        date: todayISO,
        createdAt: nowIso,
        fundingSource: target.fundingSource ?? 'personal',
        note: target.note,
        merchant: target.isCostco ? 'Costco' : undefined,
        isCostco: Boolean(target.isCostco),
        prorateMonths: target.prorateMonths ?? 1,
      };
      const nextDueDate = advanceDueDate(target.nextDueDate, target.frequency);
      const updatedRec: RecurringExpense = {
        ...target,
        nextDueDate,
        lastConfirmedAt: nowIso,
      };
      dispatch({ type: 'ADD_EXPENSE', expense });
      dispatch({
        type: 'UPDATE_RECURRING_EXPENSE',
        id,
        patch: { nextDueDate, lastConfirmedAt: nowIso },
      });
      syncOp('UPSERT_EXPENSE', serializeExpense(expense));
      syncOp('UPSERT_RECURRING_EXPENSE', serializeRecurring(updatedRec));
      pushToast(
        locale === 'en' ? `Logged: ${target.title}` : `Registrado: ${target.title}`,
        { emoji: '✅', tone: 'success' }
      );
    },
    [locale, pushToast, syncOp]
  );

  const addContribution = useCallback(
    (input: Omit<HouseholdContribution, 'id' | 'createdAt'>) => {
      const item: HouseholdContribution = {
        ...input,
        note: cleanFinText(input.note),
        id: createId('ctr'),
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_CONTRIBUTION', item });
      syncOp('UPSERT_CONTRIBUTION', {
        client_id: item.id,
        user_slot: item.userId,
        amount: item.amount,
        contribution_date: item.date,
        note: item.note ?? null,
      });
      pushToast(
        locale === 'en' ? 'Contribution logged' : 'Aporte registrado',
        { emoji: '💰', tone: 'success' }
      );
    },
    [cleanFinText, locale, pushToast, syncOp]
  );

  const deleteContribution = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_CONTRIBUTION', id });
      syncOp('DELETE_CONTRIBUTION', { client_id: id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, syncOp, t.common.delete]
  );

  const serializeLoan = (loan: FinanceLoan) => ({
    client_id: loan.id,
    name: loan.name,
    lender: loan.lender ?? null,
    loan_type: loan.loanType,
    scope: loan.scope,
    is_private: Boolean(loan.isPrivate),
    owner_slot: loan.ownerUserId,
    funding_source: loan.fundingSource,
    initial_amount: loan.initialAmount,
    remaining_balance: loan.remainingBalance,
    annual_interest_rate: loan.annualInterestRate,
    monthly_payment: loan.monthlyPayment,
    payment_day: Math.min(31, Math.max(1, Math.round(loan.paymentDay))),
    statement_day:
      loan.statementDay != null ? Math.min(31, Math.max(1, Math.round(loan.statementDay))) : null,
    credit_limit: loan.creditLimit != null && loan.creditLimit > 0 ? loan.creditLimit : null,
    start_date: loan.startDate,
    total_installments:
      loan.totalInstallments != null && loan.totalInstallments > 0
        ? Math.round(loan.totalInstallments)
        : null,
    paid_installments: Math.max(0, Math.round(loan.paidInstallments)),
    last_paid_date: loan.lastPaidDate ?? null,
    active: Boolean(loan.active),
    note: loan.note ?? null,
  });

  const addLoan = useCallback(
    (input: Omit<FinanceLoan, 'id' | 'createdAt'>) => {
      const ownerUserId = input.ownerUserId ?? stateRef.current.activeUserId;
      const isPrivate = input.scope === 'personal' ? true : Boolean(input.isPrivate);
      const item: FinanceLoan = {
        ...input,
        name: cleanFinText(input.name) || 'Préstamo',
        lender: cleanFinText(input.lender),
        note: cleanFinText(input.note),
        id: createId('loan'),
        ownerUserId,
        isPrivate,
        fundingSource: input.scope === 'household' ? (input.fundingSource ?? 'joint') : 'personal',
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_LOAN', item });
      syncOp('UPSERT_LOAN', serializeLoan(item));
      pushToast(
        locale === 'en' ? `Added: ${item.name}` : `Añadido: ${item.name}`,
        { emoji: '🏦', tone: 'success' }
      );
    },
    [cleanFinText, locale, pushToast, syncOp]
  );

  const updateLoan = useCallback(
    (id: string, patch: Partial<Omit<FinanceLoan, 'id' | 'createdAt'>>) => {
      const target = stateRef.current.loans.find((l) => l.id === id);
      if (!target) return;
      const nextScope = patch.scope ?? target.scope;
      const nextPatch: Partial<Omit<FinanceLoan, 'id' | 'createdAt'>> = {
        ...patch,
        ...(patch.name !== undefined ? { name: cleanFinText(patch.name) || 'Préstamo' } : {}),
        ...(patch.lender !== undefined ? { lender: cleanFinText(patch.lender) } : {}),
        ...(patch.note !== undefined ? { note: cleanFinText(patch.note) } : {}),
        isPrivate:
          nextScope === 'personal'
            ? true
            : typeof patch.isPrivate === 'boolean'
              ? patch.isPrivate
              : target.scope === 'personal' && nextScope === 'household'
                ? false
                : target.isPrivate,
      };
      const updated: FinanceLoan = { ...target, ...nextPatch };
      dispatch({ type: 'UPDATE_LOAN', id, patch: nextPatch });
      syncOp('UPSERT_LOAN', serializeLoan(updated));
    },
    [cleanFinText, syncOp]
  );

  const deleteLoan = useCallback(
    (id: string) => {
      const snapshot = stateRef.current.loans.find((l) => l.id === id);
      dispatch({ type: 'DELETE_LOAN', id });
      syncOp('DELETE_LOAN', { client_id: id });
      pushToast(
        snapshot
          ? locale === 'en'
            ? `Deleted: ${snapshot.name}`
            : `Eliminado: ${snapshot.name}`
          : t.common.delete,
        {
          tone: 'neutral',
          actionLabel: snapshot ? (locale === 'en' ? 'Undo' : 'Deshacer') : undefined,
          onAction: snapshot
            ? () => {
                dispatch({ type: 'ADD_LOAN', item: snapshot });
                syncOp('UPSERT_LOAN', serializeLoan(snapshot));
              }
            : undefined,
        }
      );
    },
    [locale, pushToast, syncOp, t.common.delete]
  );

  const recordLoanPayment = useCallback(
    (id: string, extraPrincipal = 0) => {
      const target = stateRef.current.loans.find((l) => l.id === id);
      if (!target || target.remainingBalance <= 0.01) return;

      const todayISO = formatLocalISO(new Date());
      const nowIso = new Date().toISOString();
      const summary = computeLoanSummary(target);
      const safeExtra = Math.max(0, Number.isFinite(extraPrincipal) ? extraPrincipal : 0);
      const interest = summary.nextMonthInterest;
      const regularPrincipal = summary.nextMonthPrincipal;
      const principalApplied = Math.min(
        target.remainingBalance,
        Math.round((regularPrincipal + safeExtra) * 100) / 100
      );
      const totalCharged = Math.round((interest + principalApplied) * 100) / 100;
      if (totalCharged <= 0) return;

      const nextBalance = Math.max(
        0,
        Math.round((target.remainingBalance - principalApplied) * 100) / 100
      );
      const isHousehold = target.scope === 'household';
      const expenseId = createId('exp');
      const noteParts = [
        target.lender ? `${target.lender}` : undefined,
        `Capital: ${principalApplied.toFixed(2)}`,
        interest > 0 ? `Intereses: ${interest.toFixed(2)}` : undefined,
        safeExtra > 0 ? `Extra: ${safeExtra.toFixed(2)}` : undefined,
      ].filter(Boolean);

      const expense: Expense = {
        id: expenseId,
        title:
          safeExtra > 0
            ? locale === 'en'
              ? `Payment + extra: ${target.name}`
              : `Cuota + extra: ${target.name}`
            : locale === 'en'
              ? `Installment: ${target.name}`
              : `Cuota: ${target.name}`,
        amount: totalCharged,
        category: 'otros',
        subcategory: 'deudas',
        paidBy: target.ownerUserId,
        splitType: '50_50',
        splitPercentA: isHousehold
          ? stateRef.current.settings.defaultSplitPercentA
          : target.ownerUserId === 'A'
            ? 100
            : 0,
        date: todayISO,
        createdAt: nowIso,
        fundingSource: target.fundingSource,
        expenseScope: isHousehold ? 'household' : 'personal',
        isPrivate: target.isPrivate,
        ownerUserId: target.ownerUserId,
        countsTowardWaterfall: isHousehold && target.fundingSource === 'joint',
        merchant: target.lender || target.name,
        note: noteParts.join(' · '),
      };

      const loanPatch: Partial<Omit<FinanceLoan, 'id' | 'createdAt'>> = {
        remainingBalance: nextBalance,
        paidInstallments: target.paidInstallments + 1,
        lastPaidDate: todayISO,
        active: nextBalance > 0.01,
      };
      const updatedLoan: FinanceLoan = { ...target, ...loanPatch };

      dispatch({ type: 'ADD_EXPENSE', expense });
      dispatch({ type: 'UPDATE_LOAN', id, patch: loanPatch });
      syncOp('UPSERT_EXPENSE', serializeExpense(expense));
      syncOp('UPSERT_LOAN', serializeLoan(updatedLoan));

      pushToast(
        nextBalance <= 0.01
          ? locale === 'en'
            ? `Paid off: ${target.name}!`
            : `¡Saldado: ${target.name}!`
          : locale === 'en'
            ? `Payment logged: ${target.name}`
            : `Cuota registrada: ${target.name}`,
        {
          emoji: nextBalance <= 0.01 ? '🎉' : '✅',
          tone: 'success',
          actionLabel: locale === 'en' ? 'Undo' : 'Deshacer',
          onAction: () => {
            dispatch({ type: 'DELETE_EXPENSE', id: expenseId });
            dispatch({
              type: 'UPDATE_LOAN',
              id,
              patch: {
                remainingBalance: target.remainingBalance,
                paidInstallments: target.paidInstallments,
                lastPaidDate: target.lastPaidDate,
                active: target.active,
              },
            });
            syncOp('DELETE_EXPENSE', { client_id: expenseId });
            syncOp('UPSERT_LOAN', serializeLoan(target));
          },
        }
      );
    },
    [locale, pushToast, syncOp]
  );

  const serializeImportantDate = (item: ImportantDate) => {
    const rec = resolveDateRecurrence(item);
    return {
      client_id: item.id,
      title: item.title,
      event_date: item.date,
      emoji: item.emoji,
      date_type: item.type,
      recurring_yearly: rec.unit === 'years' && rec.interval === 1,
      recurrence_unit: rec.unit,
      recurrence_interval: rec.interval,
      note: item.note ?? null,
      location: item.location ?? null,
      place_name: item.placeName ?? null,
      place_zone: item.placeZone ?? null,
      maps_url: item.mapsUrl ?? null,
      extra_url: item.extraUrl ?? null,
      budget: item.budget ?? null,
    };
  };

  const addImportantDate = useCallback(
    (input: Omit<ImportantDate, 'id'>) => {
      const rec = resolveDateRecurrence(input);
      const item: ImportantDate = {
        ...input,
        id: createId('date'),
        recurringYearly: rec.unit === 'years' && rec.interval === 1,
        recurrenceUnit: rec.unit,
        recurrenceInterval: rec.interval,
      };
      dispatch({ type: 'ADD_DATE', item });
      syncOp('UPSERT_IMPORTANT_DATE', serializeImportantDate(item));
      pushToast(input.title, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const upsertImportantDate = useCallback(
    (item: ImportantDate) => {
      const rec = resolveDateRecurrence(item);
      const normalized: ImportantDate = {
        ...item,
        recurringYearly: rec.unit === 'years' && rec.interval === 1,
        recurrenceUnit: rec.unit,
        recurrenceInterval: rec.interval,
      };
      const exists = stateRef.current.importantDates.some((d) => d.id === normalized.id);
      if (exists) {
        dispatch({ type: 'UPDATE_DATE', id: normalized.id, patch: normalized });
      } else {
        dispatch({ type: 'ADD_DATE', item: normalized });
      }
      syncOp('UPSERT_IMPORTANT_DATE', serializeImportantDate(normalized));
    },
    [syncOp]
  );

  const updateImportantDate = useCallback(
    (id: string, patch: Partial<Omit<ImportantDate, 'id'>>) => {
      const target = stateRef.current.importantDates.find((d) => d.id === id);
      const mergedBase = target ? { ...target, ...patch } : null;
      const nextPatch = mergedBase
        ? (() => {
            const rec = resolveDateRecurrence(mergedBase);
            return {
              ...patch,
              recurringYearly: rec.unit === 'years' && rec.interval === 1,
              recurrenceUnit: rec.unit,
              recurrenceInterval: rec.interval,
            };
          })()
        : patch;
      dispatch({ type: 'UPDATE_DATE', id, patch: nextPatch });
      if (target) {
        syncOp('UPSERT_IMPORTANT_DATE', serializeImportantDate({ ...target, ...nextPatch }));
      }
      pushToast(t.common.save, { tone: 'success' });
    },
    [pushToast, syncOp, t.common.save]
  );

  const deleteImportantDate = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_DATE', id });
      syncOp('DELETE_IMPORTANT_DATE', { client_id: id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, syncOp, t.common.delete]
  );

  const serializeBucketItem = (item: BucketItem) => ({
    client_id: item.id,
    title: item.title,
    category: item.category,
    emoji: item.emoji,
    completed: item.completed,
    completed_at: item.completedAt ?? null,
    memory_note: item.memoryNote ?? null,
    location: item.location ?? item.placeName ?? null,
    maps_url: item.mapsUrl ?? null,
    extra_url: item.extraUrl ?? null,
    budget: item.budget ?? null,
    sort_order: item.sortOrder ?? 0,
    place_name: item.placeName ?? null,
    place_zone: item.placeZone ?? null,
    place_category: item.placeCategory ?? null,
    place_note: item.placeNote ?? null,
    created_by: item.createdBy,
  });

  const addBucketItem = useCallback(
    (input: {
      title: string;
      category: BucketCategory;
      emoji: string;
      location?: string;
      mapsUrl?: string;
      extraUrl?: string;
      budget?: string;
      placeName?: string;
      placeZone?: string;
      placeCategory?: string;
      placeNote?: string;
    }) => {
      const minOrder = stateRef.current.bucketList.reduce(
        (acc, b) => Math.min(acc, b.sortOrder ?? 0),
        0
      );
      const item: BucketItem = {
        id: createId('bkt'),
        title: input.title.trim(),
        category: input.category,
        emoji: input.emoji,
        completed: false,
        location: input.location || input.placeName,
        mapsUrl: input.mapsUrl,
        extraUrl: input.extraUrl,
        budget: input.budget,
        sortOrder: minOrder - 1,
        placeName: input.placeName,
        placeZone: input.placeZone,
        placeCategory: input.placeCategory,
        placeNote: input.placeNote,
        createdBy: stateRef.current.activeUserId,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_BUCKET', item });
      syncOp('UPSERT_BUCKET_ITEM', serializeBucketItem(item));
      pushToast(input.title, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const updateBucketItem = useCallback(
    (id: string, patch: Partial<Omit<BucketItem, 'id'>>) => {
      const target = stateRef.current.bucketList.find((b) => b.id === id);
      dispatch({ type: 'UPDATE_BUCKET', id, patch });
      if (target) {
        syncOp('UPSERT_BUCKET_ITEM', serializeBucketItem({ ...target, ...patch }));
      }
    },
    [syncOp]
  );

  const restoreBucketItem = useCallback(
    (item: BucketItem) => {
      dispatch({ type: 'ADD_BUCKET', item });
      syncOp('UPSERT_BUCKET_ITEM', serializeBucketItem(item));
      pushToast(
        locale === 'en' ? 'Plan restored' : 'Plan restaurado',
        { emoji: '↩️', tone: 'success' }
      );
    },
    [locale, pushToast, syncOp]
  );

  const deleteBucketItem = useCallback(
    (id: string) => {
      const snapshot = stateRef.current.bucketList.find((b) => b.id === id);
      dispatch({ type: 'DELETE_BUCKET', id });
      syncOp('DELETE_BUCKET_ITEM', { client_id: id });
      pushToast(t.common.delete, {
        tone: 'neutral',
        actionLabel: snapshot ? (locale === 'en' ? 'Undo' : 'Deshacer') : undefined,
        onAction: snapshot ? () => restoreBucketItem(snapshot) : undefined,
      });
    },
    [locale, pushToast, restoreBucketItem, syncOp, t.common.delete]
  );

  const duplicateBucketItem = useCallback(
    (id: string): BucketItem | null => {
      const target = stateRef.current.bucketList.find((b) => b.id === id);
      if (!target) return null;
      const copy: BucketItem = {
        ...target,
        id: createId('bkt'),
        title: `${target.title} (copia)`,
        completed: false,
        completedAt: undefined,
        memoryNote: undefined,
        sortOrder: (target.sortOrder ?? 0) - 0.5,
        createdBy: stateRef.current.activeUserId,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_BUCKET', item: copy });
      syncOp('UPSERT_BUCKET_ITEM', serializeBucketItem(copy));
      pushToast(
        locale === 'en' ? 'Plan duplicated' : 'Plan duplicado',
        {
          emoji: '📄',
          tone: 'success',
          actionLabel: locale === 'en' ? 'Undo' : 'Deshacer',
          onAction: () => {
            dispatch({ type: 'DELETE_BUCKET', id: copy.id });
            syncOp('DELETE_BUCKET_ITEM', { client_id: copy.id });
          },
        }
      );
      return copy;
    },
    [locale, pushToast, syncOp]
  );

  const reorderBucketItems = useCallback(
    (orderedIds: string[]) => {
      dispatch({ type: 'REORDER_BUCKET', orderedIds });
      const curList = stateRef.current.bucketList;
      orderedIds.forEach((id, idx) => {
        const target = curList.find((b) => b.id === id);
        if (target && (target.sortOrder ?? 0) !== idx) {
          syncOp('UPSERT_BUCKET_ITEM', serializeBucketItem({ ...target, sortOrder: idx }));
        }
      });
    },
    [syncOp]
  );

  const serializeFutureProject = (p: FutureProject) => ({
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
    updated_at: p.updatedAt,
  });

  const addFutureProject = useCallback(
    (
      input: Omit<FutureProject, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
    ): FutureProject => {
      const nowIso = new Date().toISOString();
      const item: FutureProject = {
        ...input,
        id: createId('proj'),
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        savedAmount: Math.max(0, Number(input.savedAmount) || 0),
        votes: input.votes ?? {},
        pros: input.pros ?? [],
        cons: input.cons ?? [],
        checklist: input.checklist ?? [],
        links: input.links ?? [],
        createdBy: stateRef.current.activeUserId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      dispatch({ type: 'ADD_FUTURE_PROJECT', item });
      syncOp('UPSERT_FUTURE_PROJECT', serializeFutureProject(item));
      pushToast(item.title, { emoji: item.emoji || '✨', tone: 'success' });
      return item;
    },
    [pushToast, syncOp]
  );

  const updateFutureProject = useCallback(
    (id: string, patch: Partial<Omit<FutureProject, 'id' | 'createdAt'>>) => {
      const target = (stateRef.current.futureProjects ?? []).find((p) => p.id === id);
      if (!target) return;
      const merged: FutureProject = {
        ...target,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      dispatch({ type: 'UPDATE_FUTURE_PROJECT', id, patch });
      syncOp('UPSERT_FUTURE_PROJECT', serializeFutureProject(merged));
    },
    [syncOp]
  );

  const deleteFutureProject = useCallback(
    (id: string) => {
      const target = (stateRef.current.futureProjects ?? []).find((p) => p.id === id);
      dispatch({ type: 'DELETE_FUTURE_PROJECT', id });
      syncOp('DELETE_FUTURE_PROJECT', { client_id: id });
      if (target) {
        pushToast(
          locale === 'en' ? `Deleted "${target.title}"` : `Eliminado "${target.title}"`,
          {
            emoji: '🗑️',
            tone: 'neutral',
            actionLabel: locale === 'en' ? 'Undo' : 'Deshacer',
            onAction: () => {
              dispatch({ type: 'ADD_FUTURE_PROJECT', item: target });
              syncOp('UPSERT_FUTURE_PROJECT', serializeFutureProject(target));
            },
          }
        );
      }
    },
    [locale, pushToast, syncOp]
  );

  const voteFutureProject = useCallback(
    (id: string, vote: ProjectVote | null): { matched: boolean } => {
      const cur = stateRef.current;
      const target = (cur.futureProjects ?? []).find((p) => p.id === id);
      if (!target) return { matched: false };
      const nextVotes: Partial<Record<UserId, ProjectVote>> = { ...(target.votes ?? {}) };
      if (vote === null) {
        delete nextVotes[cur.activeUserId];
      } else {
        nextVotes[cur.activeUserId] = vote;
      }
      const otherId: UserId = cur.activeUserId === 'A' ? 'B' : 'A';
      const matched = vote === 'yes' && nextVotes[otherId] === 'yes';
      const merged: FutureProject = {
        ...target,
        votes: nextVotes,
        updatedAt: new Date().toISOString(),
      };
      dispatch({ type: 'UPDATE_FUTURE_PROJECT', id, patch: { votes: nextVotes } });
      syncOp('UPSERT_FUTURE_PROJECT', serializeFutureProject(merged));
      if (matched) {
        pushToast(
          locale === 'en'
            ? `Match! Both want "${target.title}"`
            : `¡Match! Ambos quieren «${target.title}»`,
          { emoji: '✨', tone: 'success' }
        );
      }
      return { matched };
    },
    [locale, pushToast, syncOp]
  );

  const voteMatchIdea = useCallback(
    (id: string, vote: 'like' | 'pass'): { matched: boolean; idea?: MatchIdea } => {
      const cur = stateRef.current;
      const target = cur.matchIdeas.find((i) => i.id === id);
      if (!target) return { matched: false };
      dispatch({ type: 'VOTE_MATCH', id, userId: cur.activeUserId, vote });
      const nextVotes = { ...target.votes, [cur.activeUserId]: vote };
      const otherId: UserId = cur.activeUserId === 'A' ? 'B' : 'A';
      const matched = vote === 'like' && target.votes[otherId] === 'like';
      syncOp('UPSERT_MATCH_IDEA', {
        client_id: target.id,
        title: target.title,
        description: target.description,
        category: target.category,
        emoji: target.emoji,
        vote_a: nextVotes.A ?? null,
        vote_b: nextVotes.B ?? null,
        matched_at: matched ? target.matchedAt ?? new Date().toISOString() : null,
        saved_to_bucket: Boolean(target.savedToBucket),
      });
      return { matched, idea: target };
    },
    [syncOp]
  );

  const resetMatchVote = useCallback(
    (id: string) => {
      const cur = stateRef.current;
      const target = cur.matchIdeas.find((i) => i.id === id);
      dispatch({ type: 'RESET_MATCH_VOTE', id, userId: cur.activeUserId });
      if (target) {
        const nextVotes = { ...target.votes };
        delete nextVotes[cur.activeUserId];
        syncOp('UPSERT_MATCH_IDEA', {
          client_id: target.id,
          title: target.title,
          description: target.description,
          category: target.category,
          emoji: target.emoji,
          vote_a: nextVotes.A ?? null,
          vote_b: nextVotes.B ?? null,
          matched_at: null,
          saved_to_bucket: Boolean(target.savedToBucket),
        });
      }
    },
    [syncOp]
  );

  const saveMatchToBucket = useCallback(
    (idea: MatchIdea) => {
      if (idea.savedToBucket) return;
      const bucketCategory: BucketCategory =
        idea.category === 'cenas'
          ? 'restaurantes'
          : idea.category === 'finde'
          ? 'escapadas'
          : 'en_casa';
      const bktItem: BucketItem = {
        id: createId('bkt'),
        title: idea.title,
        category: bucketCategory,
        emoji: idea.emoji,
        completed: false,
        createdBy: stateRef.current.activeUserId,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_BUCKET', item: bktItem });
      dispatch({ type: 'MARK_MATCH_SAVED', id: idea.id });
      syncOp('UPSERT_BUCKET_ITEM', {
        client_id: bktItem.id,
        title: bktItem.title,
        category: bktItem.category,
        emoji: bktItem.emoji,
        completed: false,
        created_by: bktItem.createdBy,
      });
      syncOp('UPSERT_MATCH_IDEA', {
        client_id: idea.id,
        title: idea.title,
        description: idea.description,
        category: idea.category,
        emoji: idea.emoji,
        vote_a: idea.votes.A ?? null,
        vote_b: idea.votes.B ?? null,
        matched_at: idea.matchedAt ?? null,
        saved_to_bucket: true,
      });
      pushToast(idea.title, { emoji: '💛', tone: 'success' });
    },
    [pushToast, syncOp]
  );

  const addMatchIdea = useCallback(
    (input: { title: string; description: string; category: MatchCategory; emoji: string }) => {
      const cur = stateRef.current;
      const item: MatchIdea = {
        id: createId('m'),
        title: input.title.trim(),
        description: input.description.trim() || 'Una idea para disfrutar juntos.',
        category: input.category,
        emoji: input.emoji,
        votes: { [cur.activeUserId]: 'like' },
      };
      dispatch({ type: 'ADD_MATCH_IDEA', item });
      syncOp('UPSERT_MATCH_IDEA', {
        client_id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        emoji: item.emoji,
        vote_a: item.votes.A ?? null,
        vote_b: item.votes.B ?? null,
        matched_at: null,
        saved_to_bucket: false,
      });
      pushToast(item.title, { emoji: item.emoji, tone: 'accent' });
    },
    [pushToast, syncOp]
  );

  const updateUserName = useCallback(
    (userId: UserId, name: string) => {
      const clean = name.trim();
      if (!clean) return;
      dispatch({ type: 'UPDATE_USER_NAME', userId, name: clean });
      syncOp('UPDATE_PROFILE', { slot: userId, display_name: clean });
    },
    [syncOp]
  );

  const updateUserFavorites = useCallback(
    (userId: UserId, patch: Partial<UserFavorites>) => {
      const merged = { ...stateRef.current.users[userId].favorites, ...patch };
      dispatch({ type: 'UPDATE_USER_FAVORITES', userId, patch });
      syncOp('UPDATE_PROFILE', { slot: userId, favorites: merged });
      pushToast(t.common.save, { emoji: '💛', tone: 'success' });
    },
    [pushToast, syncOp, t.common.save]
  );

  const updateSettings = useCallback(
    (patch: Partial<Omit<AppSettings, 'cycle'>>) => {
      dispatch({ type: 'UPDATE_SETTINGS', patch });
      if (cloudRef.current) {
        if (typeof patch.darkMode === 'boolean' || patch.locale) {
          syncOp('UPDATE_MEMBER_PREFS', {
            user_id: cloudRef.current.userId,
            ...(typeof patch.darkMode === 'boolean' ? { dark_mode: patch.darkMode } : {}),
            ...(patch.locale ? { locale: patch.locale } : {}),
          });
        }
        if (typeof patch.defaultSplitPercentA === 'number') {
          syncOp('UPDATE_HOUSEHOLD_SETTINGS', {
            default_split_percent_a: patch.defaultSplitPercentA,
          });
        }
      }
    },
    [syncOp]
  );

  const updateCycle = useCallback(
    (patch: Partial<CycleConfig>) => {
      dispatch({ type: 'UPDATE_CYCLE', patch });
      const dbPatch: Record<string, unknown> = {};
      if (typeof patch.enabled === 'boolean') dbPatch.enabled = patch.enabled;
      if (patch.stage !== undefined) dbPatch.stage = patch.stage;
      if (patch.ownerId) dbPatch.owner_slot = patch.ownerId;
      if (patch.lastPeriodStart) dbPatch.last_period_start = patch.lastPeriodStart;
      if (typeof patch.cycleLength === 'number') dbPatch.cycle_length = patch.cycleLength;
      if (typeof patch.periodLength === 'number') dbPatch.period_length = patch.periodLength;
      if (Object.keys(dbPatch).length > 0) syncOp('UPDATE_CYCLE_CONFIG', dbPatch);
      pushToast(t.inicio.cycleTitle, { emoji: '🌙', tone: 'success' });
    },
    [pushToast, syncOp, t.inicio.cycleTitle]
  );

  const toggleCycleSymptom = useCallback(
    (dateISO: string, symptomId: CycleSymptomId) => {
      const existing = stateRef.current.settings.cycle.dailyLogs[dateISO] ?? {
        date: dateISO,
        symptoms: [],
        note: '',
      };
      const has = existing.symptoms.includes(symptomId);
      const nextSymptoms = has
        ? existing.symptoms.filter((s) => s !== symptomId)
        : [...existing.symptoms, symptomId];
      dispatch({ type: 'TOGGLE_CYCLE_SYMPTOM', dateISO, symptomId });
      syncOp('UPSERT_CYCLE_SYMPTOMS', { log_date: dateISO, symptoms: nextSymptoms });
    },
    [syncOp]
  );

  const saveCycleDailyNote = useCallback(
    (dateISO: string, note: string) => {
      dispatch({ type: 'SAVE_CYCLE_NOTE', dateISO, note });
      syncOp('UPSERT_CYCLE_NOTE', { log_date: dateISO, note: note.trim() });
      pushToast(t.common.save, { emoji: '📝', tone: 'success' });
    },
    [pushToast, syncOp, t.common.save]
  );

  const toggleCyclePeriodDay = useCallback(
    (dateISO: string) => {
      const cycle = stateRef.current.settings.cycle;
      const existing = cycle.dailyLogs[dateISO];
      const nextVal = !existing?.isPeriodDay;
      dispatch({ type: 'TOGGLE_CYCLE_PERIOD_DAY', dateISO });
      syncOp('UPSERT_CYCLE_PERIOD_DAY', {
        log_date: dateISO,
        is_period_day: nextVal,
        flow_level: nextVal ? (existing?.flowLevel ?? null) : null,
      });

      const nextLogs = {
        ...cycle.dailyLogs,
        [dateISO]: {
          ...(existing ?? { date: dateISO, symptoms: [], note: '' }),
          isPeriodDay: nextVal,
          flowLevel: nextVal ? existing?.flowLevel : undefined,
        },
      };
      const autoPeriodLen = getEffectivePeriodLength({
        ...cycle,
        dailyLogs: nextLogs,
      });
      if (autoPeriodLen !== cycle.periodLength) {
        dispatch({ type: 'UPDATE_CYCLE', patch: { periodLength: autoPeriodLen } });
        syncOp('UPDATE_CYCLE_CONFIG', { period_length: autoPeriodLen });
      }
    },
    [syncOp]
  );

  const setCycleFlowLevel = useCallback(
    (dateISO: string, flowLevel: CycleFlowLevel | undefined) => {
      dispatch({ type: 'SET_CYCLE_FLOW_LEVEL', dateISO, flowLevel });
      syncOp('UPSERT_CYCLE_PERIOD_DAY', {
        log_date: dateISO,
        is_period_day: true,
        flow_level: flowLevel ?? null,
      });
    },
    [syncOp]
  );

  const updateCyclePrivacy = useCallback(
    (patch: Partial<CyclePrivacy>) => {
      dispatch({ type: 'UPDATE_CYCLE_PRIVACY', patch });
      const dbPatch: Record<string, unknown> = {};
      if (typeof patch.shareSymptoms === 'boolean') dbPatch.share_symptoms = patch.shareSymptoms;
      if (typeof patch.shareNotes === 'boolean') dbPatch.share_notes = patch.shareNotes;
      if (Object.keys(dbPatch).length > 0) syncOp('UPDATE_CYCLE_CONFIG', dbPatch);
      pushToast(
        stateRef.current.settings.locale === 'en' ? 'Privacy updated' : 'Privacidad actualizada',
        { emoji: '🔒', tone: 'neutral' }
      );
    },
    [pushToast, syncOp]
  );

  const updateIntimateConfig = useCallback(
    (patch: Partial<IntimateConfig>) => {
      dispatch({ type: 'UPDATE_INTIMATE_CONFIG', patch });
      const dbPatch: Record<string, unknown> = {};
      if (typeof patch.enabled === 'boolean') dbPatch.intimate_enabled = patch.enabled;
      if (patch.tone === 'soft' || patch.tone === 'sensual' || patch.tone === 'bold') {
        dbPatch.intimate_tone = patch.tone;
      }
      if (typeof patch.discreetMode === 'boolean') dbPatch.intimate_discreet = patch.discreetMode;
      // Solo enviamos `share_intimate_signal` cuando cambia explícitamente para no disparar el trigger de privacidad
      if (patch.shareSignal !== undefined) dbPatch.share_intimate_signal = patch.shareSignal;
      if (Object.keys(dbPatch).length > 0) syncOp('UPDATE_CYCLE_CONFIG', dbPatch);
    },
    [syncOp]
  );

  const setCycleDesireLevel = useCallback(
    (dateISO: string, desireLevel: IntimateDesireLevel | undefined) => {
      dispatch({ type: 'SET_CYCLE_DESIRE_LEVEL', dateISO, desireLevel });
      syncOp('UPSERT_CYCLE_INTIMATE', {
        log_date: dateISO,
        desire_level: desireLevel ?? null,
      });
    },
    [syncOp]
  );

  const startPeriodToday = useCallback(() => {
    const todayISO = formatLocalISO(new Date());
    const cycle = stateRef.current.settings.cycle;
    const existingRec = (cycle.periodHistory ?? []).find((h) => h.startDate === todayISO);
    const recordId = existingRec?.id ?? createId('ph');
    dispatch({ type: 'START_PERIOD_TODAY', dateISO: todayISO, recordId });
    syncOp('UPDATE_CYCLE_CONFIG', { last_period_start: todayISO });
    syncOp('UPSERT_CYCLE_PERIOD', {
      client_id: recordId,
      start_date: todayISO,
      length_days: existingRec?.lengthDays ?? null,
      end_date: null,
      period_days: null,
    });
    syncOp('UPSERT_CYCLE_PERIOD_DAY', { log_date: todayISO, is_period_day: true });
    pushToast(t.inicio.startedToday, { emoji: '🌙', tone: 'success' });
  }, [pushToast, syncOp, t.inicio.startedToday]);

  const endCurrentPeriod = useCallback(
    (endDateISO?: string) => {
      const cycle = stateRef.current.settings.cycle;
      const activeStart = cycle.lastPeriodStart;
      if (!activeStart) return;

      const todayISO = formatLocalISO(new Date());
      const yesterdayISO = addDaysISO(todayISO, -1);

      let resolvedEndDate = endDateISO;
      if (!resolvedEndDate) {
        const hasFlowToday = Boolean(cycle.dailyLogs?.[todayISO]?.flowLevel);
        resolvedEndDate = todayISO > activeStart && !hasFlowToday ? yesterdayISO : todayISO;
      }
      if (resolvedEndDate < activeStart) resolvedEndDate = activeStart;
      if (resolvedEndDate > todayISO) resolvedEndDate = todayISO;

      const periodDays = Math.max(
        1,
        Math.min(15, diffDaysLocal(parseLocalDate(resolvedEndDate), parseLocalDate(activeStart)) + 1)
      );

      const history = cycle.periodHistory ?? [];
      const existingRec = history.find((h) => h.startDate === activeStart);
      const recordId = existingRec?.id ?? createId('ph');
      const draftHistory = existingRec
        ? history.map((h) =>
            h.startDate === activeStart ? { ...h, endDate: resolvedEndDate, periodDays } : h
          )
        : [
            ...history,
            { id: recordId, startDate: activeStart, endDate: resolvedEndDate, periodDays },
          ];
      const nextPeriodLength = getEffectivePeriodLength({
        ...cycle,
        periodHistory: draftHistory,
      });

      dispatch({
        type: 'END_CURRENT_PERIOD',
        startDateISO: activeStart,
        endDateISO: resolvedEndDate,
        todayISO,
        recordId,
        periodDays,
        nextPeriodLength,
      });

      syncOp('UPSERT_CYCLE_PERIOD', {
        client_id: recordId,
        start_date: activeStart,
        length_days: existingRec?.lengthDays ?? null,
        end_date: resolvedEndDate,
        period_days: periodDays,
      });
      syncOp('UPDATE_CYCLE_CONFIG', { period_length: nextPeriodLength });

      const spanDays = Math.min(14, Math.max(0, periodDays - 1));
      for (let i = 0; i <= spanDays; i++) {
        const dISO = addDaysISO(activeStart, i);
        if (dISO > resolvedEndDate) break;
        const prev = cycle.dailyLogs?.[dISO];
        syncOp('UPSERT_CYCLE_PERIOD_DAY', {
          log_date: dISO,
          is_period_day: true,
          flow_level: prev?.flowLevel ?? null,
        });
      }
      if (resolvedEndDate < todayISO) {
        syncOp('UPSERT_CYCLE_PERIOD_DAY', {
          log_date: todayISO,
          is_period_day: false,
          flow_level: null,
        });
      }

      void cancelPeriodEndReminderNative();
      const isEn = stateRef.current.settings.locale === 'en';
      pushToast(
        isEn
          ? `Period ended (${periodDays}d) · Avg updated to ${nextPeriodLength}d`
          : `Periodo cerrado (${periodDays} ${periodDays === 1 ? 'día' : 'días'}) · Media ajustada a ${nextPeriodLength} días`,
        { emoji: '✅', tone: 'success' }
      );
    },
    [pushToast, syncOp]
  );

  // Recordatorio automático (Android nativo + Web/PWA local deduplicado) cuando se cumplen los días estimados de sangrado
  useEffect(() => {
    const cycle = state.settings.cycle;
    const notif = state.settings.notifications;
    const isOwner = state.activeUserId === cycle.ownerId;
    if (!isOwner || !cycle.enabled || !isPeriodTrackingActive(cycle.stage) || !notif.enabled || !notif.cycleAlerts) {
      void cancelPeriodEndReminderNative();
      return;
    }

    const checkIn = evaluatePeriodEndCheckIn(cycle);
    const isEn = state.settings.locale === 'en';
    if (!checkIn.isPeriodOpen) {
      void cancelPeriodEndReminderNative();
      return;
    }

    if (checkIn.nextReminderDateISO) {
      void schedulePeriodEndReminderNative(
        checkIn.nextReminderDateISO,
        isEn ? 'Nexo · How is your period?' : 'Nexo · ¿Cómo va tu periodo?',
        isEn
          ? `Based on your ~${checkIn.expectedDays}-day average, your period may be ending. Tap to update.`
          : `Según tu media de ~${checkIn.expectedDays} días, tu regla podría haber terminado. Toca para confirmar cómo sigues.`
      );
    }

    if (checkIn.shouldPromptEndCheckIn && checkIn.activeStartDate) {
      const todayISO = formatLocalISO(new Date());
      const dedupKey = `${checkIn.activeStartDate}:${todayISO}`;
      const storageKey = 'nexo_period_end_reminder_v1';
      try {
        if (window.localStorage.getItem(storageKey) !== dedupKey) {
          window.localStorage.setItem(storageKey, dedupKey);
          void sendLocalNotification(
            isEn ? 'Nexo · How is your period?' : 'Nexo · ¿Cómo va tu periodo?',
            isEn
              ? `Your usual ~${checkIn.expectedDays} days have passed with no update. Mark whether it ended or if you are still bleeding.`
              : `Ya pasaron tus ~${checkIn.expectedDays} días habituales de sangrado sin cambios. Entra para marcar si ya terminó o si sigues con regla.`,
            'nexo-period-checkin'
          );
        }
      } catch {
        // Ignore storage errors in restricted webviews
      }
    }
  }, [
    state.activeUserId,
    state.settings.cycle,
    state.settings.locale,
    state.settings.notifications,
  ]);

  const updateHousehold = useCallback(
    (patch: Partial<HouseholdProfile>) => {
      const prev = stateRef.current.household;
      dispatch({ type: 'UPDATE_HOUSEHOLD', patch });
      const flags: Record<string, unknown> = {};
      if (typeof patch.hasPets === 'boolean') flags.has_pets = patch.hasPets;
      if (typeof patch.hasKids === 'boolean') flags.has_kids = patch.hasKids;
      if (typeof patch.configured === 'boolean') flags.household_configured = patch.configured;
      if (Object.keys(flags).length > 0) syncOp('UPDATE_HOUSEHOLD_FLAGS', flags);

      if (patch.pets) {
        const nextIds = new Set(patch.pets.map((p) => p.id));
        for (const p of prev.pets) {
          if (!nextIds.has(p.id)) syncOp('DELETE_DEPENDENT', { client_id: p.id });
        }
        for (const p of patch.pets) {
          syncOp('UPSERT_DEPENDENT', {
            client_id: p.id,
            group_type: 'pet',
            name: p.name,
            emoji: p.emoji,
            kind: p.kind ?? 'perro',
            note: p.note ?? null,
          });
        }
      }
      if (patch.kids) {
        const nextIds = new Set(patch.kids.map((k) => k.id));
        for (const k of prev.kids) {
          if (!nextIds.has(k.id)) syncOp('DELETE_DEPENDENT', { client_id: k.id });
        }
        for (const k of patch.kids) {
          syncOp('UPSERT_DEPENDENT', {
            client_id: k.id,
            group_type: 'kid',
            name: k.name,
            emoji: k.emoji,
            kind: k.kind ?? 'bebe',
            note: k.note ?? null,
          });
        }
      }
    },
    [syncOp]
  );

  const serializeCareTask = useCallback(
    (task: CareTask) => ({
      client_id: task.id,
      title: task.title,
      emoji: task.emoji,
      target_type: task.targetType,
      target_name: task.targetName,
      time_label: task.timeLabel ?? null,
      last_done_date: task.lastDoneDate ?? null,
      done_by: task.doneBy ?? null,
      sort_order: typeof task.sortOrder === 'number' ? task.sortOrder : 0,
      frequency: task.frequency ?? 'daily',
      interval_value:
        task.frequency === 'interval' ? Math.max(1, Math.round(task.intervalValue ?? 1)) : 1,
      interval_unit: task.intervalUnit ?? 'months',
      next_due_date: task.frequency === 'interval' ? task.nextDueDate ?? null : null,
      note: task.note ?? null,
    }),
    []
  );

  const toggleCareTaskToday = useCallback(
    (id: string) => {
      const today = formatLocalISO(new Date());
      const cur = stateRef.current;
      const task = cur.careTasks.find((c) => c.id === id);
      if (!task) return;

      if (task.frequency === 'interval') {
        const prev = {
          lastDoneDate: task.lastDoneDate,
          doneBy: task.doneBy,
          nextDueDate: task.nextDueDate,
        };
        const nextDueDate = addIntervalLocal(
          today,
          task.intervalValue ?? 1,
          task.intervalUnit ?? 'months'
        );
        const updated: CareTask = {
          ...task,
          lastDoneDate: today,
          doneBy: cur.activeUserId,
          nextDueDate,
        };
        dispatch({
          type: 'UPDATE_CARE_TASK',
          id,
          patch: { lastDoneDate: today, doneBy: cur.activeUserId, nextDueDate },
        });
        syncOp('UPSERT_CARE_TASK', serializeCareTask(updated));
        const nextShort = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
          day: 'numeric',
          month: 'short',
        }).format(parseLocalDate(nextDueDate));
        pushToast(
          locale === 'en'
            ? `${task.title} · next ${nextShort}`
            : `${task.title} · próxima ${nextShort}`,
          {
            emoji: task.emoji,
            tone: 'success',
            actionLabel: locale === 'en' ? 'Undo' : 'Deshacer',
            onAction: () => {
              const latest = stateRef.current.careTasks.find((c) => c.id === id);
              if (!latest) return;
              const reverted: CareTask = { ...latest, ...prev };
              dispatch({ type: 'UPDATE_CARE_TASK', id, patch: prev });
              syncOp('UPSERT_CARE_TASK', serializeCareTask(reverted));
            },
          }
        );
        return;
      }

      const isDoneToday = task.lastDoneDate === today;
      const updated: CareTask = {
        ...task,
        lastDoneDate: isDoneToday ? undefined : today,
        doneBy: isDoneToday ? undefined : cur.activeUserId,
      };
      dispatch({ type: 'TOGGLE_CARE_TASK', id, dateISO: today, userId: cur.activeUserId });
      syncOp('UPSERT_CARE_TASK', serializeCareTask(updated));
      if (!isDoneToday) pushToast(`${task.emoji} ${task.title}`, { tone: 'success' });
    },
    [locale, pushToast, serializeCareTask, syncOp]
  );

  const addCareTask = useCallback(
    (input: Omit<CareTask, 'id'>) => {
      const cur = stateRef.current;
      const freq = input.frequency ?? 'daily';
      const task: CareTask = {
        ...input,
        id: createId('care'),
        sortOrder: typeof input.sortOrder === 'number' ? input.sortOrder : cur.careTasks.length,
        frequency: freq,
        intervalValue: freq === 'interval' ? Math.max(1, Math.round(input.intervalValue ?? 1)) : 1,
        intervalUnit: input.intervalUnit ?? 'months',
        nextDueDate: freq === 'interval' ? input.nextDueDate ?? formatLocalISO(new Date()) : undefined,
        note: input.note?.trim() || undefined,
      };
      dispatch({ type: 'ADD_CARE_TASK', task });
      syncOp('UPSERT_CARE_TASK', serializeCareTask(task));
      pushToast(`${input.title}`, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast, serializeCareTask, syncOp]
  );

  const updateCareTask = useCallback(
    (id: string, patch: Partial<Omit<CareTask, 'id'>>) => {
      const target = stateRef.current.careTasks.find((c) => c.id === id);
      if (!target) return;
      const next: CareTask = { ...target, ...patch };
      dispatch({ type: 'UPDATE_CARE_TASK', id, patch });
      syncOp('UPSERT_CARE_TASK', serializeCareTask(next));
      pushToast(locale === 'en' ? 'Reminder updated' : 'Recordatorio actualizado', {
        emoji: next.emoji,
        tone: 'success',
      });
    },
    [locale, pushToast, serializeCareTask, syncOp]
  );

  const reorderCareTasks = useCallback(
    (orderedIds: string[]) => {
      dispatch({ type: 'REORDER_CARE_TASKS', orderedIds });
      const cur = stateRef.current;
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
      cur.careTasks.forEach((task) => {
        if (!orderMap.has(task.id)) return;
        const nextOrder = orderMap.get(task.id)!;
        if (task.sortOrder === nextOrder) return;
        syncOp('UPSERT_CARE_TASK', serializeCareTask({ ...task, sortOrder: nextOrder }));
      });
    },
    [serializeCareTask, syncOp]
  );

  const deleteCareTask = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_CARE_TASK', id });
      syncOp('DELETE_CARE_TASK', { client_id: id });
    },
    [syncOp]
  );

  const seedStarterItemsForCategory = useCallback(
    (category: 'bebes' | 'mascotas', label?: string) => {
      const cur = stateRef.current;
      const existingNames = new Set(cur.shopping.map((i) => i.name.toLowerCase()));
      const suffix = label?.trim() ? ` (${label.trim()})` : '';
      const templates =
        category === 'bebes'
          ? [
              { name: `Pañales${suffix}`, emoji: 'svg:panales', note: 'Revisar talla' },
              { name: 'Toallitas húmedas', emoji: 'svg:toallitas', note: 'Pack ahorro' },
              { name: 'Crema para pañal', emoji: '🧴', note: '' },
              { name: `Leche / Fórmula${suffix}`, emoji: 'svg:formula-bebe', note: '' },
              { name: 'Compotas / Papilla', emoji: '🥄', note: 'Frutas' },
            ]
          : [
              { name: `Comida${suffix || ' mascota'}`, emoji: 'svg:perrarina', note: 'Saco' },
              { name: 'Bolsas de caca', emoji: 'svg:bolsas-caca', note: 'Pack rollos' },
              { name: `Premios${suffix}`, emoji: '🦴', note: '' },
            ];
      let added = 0;
      const targetCategory: ShoppingCategory = category === 'bebes' ? 'aseo_salud' : 'mascotas';
      for (const tpl of templates) {
        if (existingNames.has(tpl.name.toLowerCase())) continue;
        const item: ShoppingItem = {
          id: createId('shop'),
          name: tpl.name,
          emoji: tpl.emoji,
          category: targetCategory,
          note: tpl.note,
          inCart: false,
          addedBy: cur.activeUserId,
          updatedAt: new Date().toISOString(),
        };
        dispatch({ type: 'ADD_SHOPPING_ITEM', item });
        syncOp('UPSERT_SHOPPING_ITEM', {
          client_id: item.id,
          name: item.name,
          emoji: item.emoji,
          category: item.category,
          note: item.note,
          in_cart: false,
          added_by: item.addedBy,
        });
        added++;
      }
      if (added > 0) {
        pushToast(category === 'bebes' ? `+${added} bebé` : `+${added} mascotas`, {
          emoji: category === 'bebes' ? '👶' : '🐾',
          tone: 'success',
        });
      }
    },
    [pushToast, syncOp]
  );

  const exportBackup = useCallback(() => storage.exportJson(stateRef.current), []);

  const importBackup = useCallback(
    (raw: string) => {
      const next = storage.importJson(raw);
      dispatch({ type: 'REPLACE_STATE', state: next });
      setHasLocalMigratableData(true);
      pushToast('OK', { emoji: '📦', tone: 'success' });
    },
    [pushToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = storage.reset();
    dispatch({ type: 'REPLACE_STATE', state: fresh });
    pushToast('Reset', { emoji: '🔄', tone: 'neutral' });
  }, [pushToast]);

  const activeUser = state.users[state.activeUserId];
  const partnerUser = state.users[state.activeUserId === 'A' ? 'B' : 'A'];

  const value = useMemo<NexoContextValue>(
    () => ({
      state,
      t,
      locale,
      activeUser,
      partnerUser,
      backendMode,
      isSupabaseEnabled: isSupabaseConfigured,
      isGoogleAuthEnabled,
      syncStatus,
      pendingSyncCount,
      needsHouseholdSetup,
      cloudUserEmail,
      hasLocalMigratableData,
      isHouseholdMigratedFlag,
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
      setLocale,
      loginWithCredentials,
      registerAdmin,
      joinWithInviteCode,
      loginWithGoogle,
      completeCloudHouseholdSetup,
      requestPasswordReset,
      enterDemo,
      logout,
      deleteAccountAndData,
      clearLocalBrowserCache,
      migrateLocalDataToCloud,
      syncNow,
      updateCurrency,
      updateNotificationPrefs,
      regenerateInviteCode,
      setOnboardingDone,
      saveQuestionAnswer,
      markQuestionPromptSeen,
      setMood,
      addCustomStore,
      removeCustomStore,
      toggleShoppingItem,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      updateFinancePrefs,
      addExpense,
      addExpensesBatch,
      updateExpense,
      deleteExpense,
      deleteExpenseBatch,
      resetEconomyData,
      addRecurringExpense,
      updateRecurringExpense,
      deleteRecurringExpense,
      confirmRecurringExpense,
      addContribution,
      deleteContribution,
      addLoan,
      updateLoan,
      deleteLoan,
      recordLoanPayment,
      addImportantDate,
      upsertImportantDate,
      updateImportantDate,
      deleteImportantDate,
      addBucketItem,
      updateBucketItem,
      deleteBucketItem,
      restoreBucketItem,
      duplicateBucketItem,
      reorderBucketItems,
      addFutureProject,
      updateFutureProject,
      deleteFutureProject,
      voteFutureProject,
      voteMatchIdea,
      resetMatchVote,
      saveMatchToBucket,
      addMatchIdea,
      updateUserName,
      updateUserFavorites,
      updateSettings,
      updateCycle,
      toggleCycleSymptom,
      saveCycleDailyNote,
      toggleCyclePeriodDay,
      setCycleFlowLevel,
      updateCyclePrivacy,
      updateIntimateConfig,
      setCycleDesireLevel,
      startPeriodToday,
      endCurrentPeriod,
      updateHousehold,
      toggleCareTaskToday,
      addCareTask,
      updateCareTask,
      reorderCareTasks,
      deleteCareTask,
      seedStarterItemsForCategory,
      exportBackup,
      importBackup,
      resetAllData,
    }),
    [
      state,
      t,
      locale,
      activeUser,
      partnerUser,
      backendMode,
      isGoogleAuthEnabled,
      syncStatus,
      pendingSyncCount,
      needsHouseholdSetup,
      cloudUserEmail,
      hasLocalMigratableData,
      isHouseholdMigratedFlag,
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
      setLocale,
      loginWithCredentials,
      registerAdmin,
      joinWithInviteCode,
      loginWithGoogle,
      completeCloudHouseholdSetup,
      requestPasswordReset,
      enterDemo,
      logout,
      deleteAccountAndData,
      clearLocalBrowserCache,
      migrateLocalDataToCloud,
      syncNow,
      updateCurrency,
      updateNotificationPrefs,
      regenerateInviteCode,
      setOnboardingDone,
      saveQuestionAnswer,
      markQuestionPromptSeen,
      setMood,
      addCustomStore,
      removeCustomStore,
      toggleShoppingItem,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      updateFinancePrefs,
      addExpense,
      addExpensesBatch,
      updateExpense,
      deleteExpense,
      deleteExpenseBatch,
      resetEconomyData,
      addRecurringExpense,
      updateRecurringExpense,
      deleteRecurringExpense,
      confirmRecurringExpense,
      addContribution,
      deleteContribution,
      addLoan,
      updateLoan,
      deleteLoan,
      recordLoanPayment,
      addImportantDate,
      upsertImportantDate,
      updateImportantDate,
      deleteImportantDate,
      addBucketItem,
      updateBucketItem,
      deleteBucketItem,
      restoreBucketItem,
      duplicateBucketItem,
      reorderBucketItems,
      addFutureProject,
      updateFutureProject,
      deleteFutureProject,
      voteFutureProject,
      voteMatchIdea,
      resetMatchVote,
      saveMatchToBucket,
      addMatchIdea,
      updateUserName,
      updateUserFavorites,
      updateSettings,
      updateCycle,
      toggleCycleSymptom,
      saveCycleDailyNote,
      toggleCyclePeriodDay,
      setCycleFlowLevel,
      updateCyclePrivacy,
      updateIntimateConfig,
      setCycleDesireLevel,
      startPeriodToday,
      endCurrentPeriod,
      updateHousehold,
      toggleCareTaskToday,
      addCareTask,
      updateCareTask,
      reorderCareTasks,
      deleteCareTask,
      seedStarterItemsForCategory,
      exportBackup,
      importBackup,
      resetAllData,
    ]
  );

  return <NexoContext.Provider value={value}>{children}</NexoContext.Provider>;
}
