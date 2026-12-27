import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import { getT } from '../i18n/translations';
import { storage } from '../services/storage';
import { generateInviteCode, hashPassword, normalizeEmail, validatePassword } from '../utils/auth';
import { formatLocalISO } from '../utils/dates';
import { NexoContext, type AuthResult, type NexoContextValue } from './useNexo';
import type {
  AccountRecord,
  AppSettings,
  AuthState,
  BucketCategory,
  BucketItem,
  CareTask,
  CurrencyConfig,
  CycleConfig,
  CyclePrivacy,
  CycleSymptomId,
  Expense,
  HouseholdProfile,
  ImportantDate,
  Locale,
  MatchCategory,
  MatchIdea,
  MoodId,
  NexoState,
  NotificationPreferences,
  QuestionCategory,
  ShoppingCategory,
  ShoppingItem,
  ToastMessage,
  UserFavorites,
  UserId,
} from '../types/nexo';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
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
    }
  | { type: 'MARK_QA_PROMPT_SEEN'; userId: UserId; dateISO: string }
  | { type: 'SET_MOOD'; userId: UserId; moodId: MoodId; note: string }
  | { type: 'TOGGLE_SHOPPING_ITEM'; id: string; userId: UserId }
  | { type: 'ADD_SHOPPING_ITEM'; item: ShoppingItem }
  | { type: 'UPDATE_SHOPPING_ITEM'; id: string; patch: Partial<Omit<ShoppingItem, 'id'>> }
  | { type: 'DELETE_SHOPPING_ITEM'; id: string }
  | { type: 'ADD_EXPENSE'; expense: Expense }
  | { type: 'UPDATE_EXPENSE'; id: string; patch: Partial<Omit<Expense, 'id'>> }
  | { type: 'DELETE_EXPENSE'; id: string }
  | { type: 'ADD_DATE'; item: ImportantDate }
  | { type: 'UPDATE_DATE'; id: string; patch: Partial<Omit<ImportantDate, 'id'>> }
  | { type: 'DELETE_DATE'; id: string }
  | { type: 'ADD_BUCKET'; item: BucketItem }
  | { type: 'UPDATE_BUCKET'; id: string; patch: Partial<Omit<BucketItem, 'id'>> }
  | { type: 'DELETE_BUCKET'; id: string }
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
  | { type: 'UPDATE_CYCLE_PRIVACY'; patch: Partial<CyclePrivacy> }
  | { type: 'START_PERIOD_TODAY'; dateISO: string }
  | { type: 'UPDATE_HOUSEHOLD'; patch: Partial<HouseholdProfile> }
  | { type: 'TOGGLE_CARE_TASK'; id: string; dateISO: string; userId: UserId }
  | { type: 'ADD_CARE_TASK'; task: CareTask }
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

    case 'SET_MOOD':
      return {
        ...state,
        moods: {
          ...state.moods,
          [action.userId]: {
            moodId: action.moodId,
            note: action.note,
            updatedAt: new Date().toISOString(),
          },
        },
      };

    case 'TOGGLE_SHOPPING_ITEM':
      return {
        ...state,
        shopping: state.shopping.map((item) =>
          item.id === action.id
            ? {
                ...item,
                inCart: !item.inCart,
                addedBy: !item.inCart ? action.userId : item.addedBy,
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      };

    case 'ADD_SHOPPING_ITEM':
      return { ...state, shopping: [action.item, ...state.shopping] };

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

    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.expense, ...state.expenses] };

    case 'UPDATE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.map((exp) =>
          exp.id === action.id ? { ...exp, ...action.patch } : exp
        ),
      };

    case 'DELETE_EXPENSE':
      return { ...state, expenses: state.expenses.filter((exp) => exp.id !== action.id) };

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
      return { ...state, bucketList: [action.item, ...state.bucketList] };

    case 'UPDATE_BUCKET':
      return {
        ...state,
        bucketList: state.bucketList.map((b) =>
          b.id === action.id ? { ...b, ...action.patch } : b
        ),
      };

    case 'DELETE_BUCKET':
      return { ...state, bucketList: state.bucketList.filter((b) => b.id !== action.id) };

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

    case 'START_PERIOD_TODAY': {
      const history = state.settings.cycle.periodHistory ?? [];
      const alreadyLogged = history.some((h) => h.startDate === action.dateISO);
      const nextHistory = alreadyLogged
        ? history
        : [...history, { id: createId('ph'), startDate: action.dateISO }].sort((a, b) =>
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

  const locale = state.settings.locale;
  const t = useMemo(() => getT(locale), [locale]);

  useEffect(() => {
    storage.save(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'es';
  }, [locale]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, opts?: { emoji?: string; tone?: ToastMessage['tone'] }) => {
      const id = createId('toast');
      const next: ToastMessage = { id, text, emoji: opts?.emoji, tone: opts?.tone ?? 'neutral' };
      setToasts((prev) => [...prev.slice(-2), next]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 2800);
    },
    []
  );

  const setActiveUser = useCallback(
    (userId: UserId) => {
      dispatch({ type: 'SET_ACTIVE_USER', userId });
      const user = state.users[userId];
      const role = userId === 'A' ? t.roleA : t.roleB;
      pushToast(`${t.viewRolePrefix}: ${user.name} (${role})`, {
        emoji: user.avatarEmoji,
        tone: 'accent',
      });
    },
    [pushToast, state.users, t.roleA, t.roleB, t.viewRolePrefix]
  );

  const toggleActiveUser = useCallback(() => {
    setActiveUser(state.activeUserId === 'A' ? 'B' : 'A');
  }, [setActiveUser, state.activeUserId]);

  const setLocale = useCallback((nextLocale: Locale) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch: { locale: nextLocale } });
  }, []);

  const loginWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<AuthResult> => {
      const norm = normalizeEmail(identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(password)) return { ok: false, error: t.auth.errShortPass };

      const hash = await hashPassword(password);
      const match = state.auth.accounts.find(
        (acc) => acc.identifier === norm.clean && acc.passwordHash === hash
      );
      if (!match) return { ok: false, error: t.auth.errWrongCreds };

      dispatch({ type: 'SET_ACTIVE_USER', userId: match.userId });
      dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
      pushToast(`¡${state.users[match.userId].name}!`, {
        emoji: state.users[match.userId].avatarEmoji,
        tone: 'success',
      });
      return { ok: true };
    },
    [pushToast, state.auth.accounts, state.users, t.auth]
  );

  const registerAdmin = useCallback(
    async (input: {
      name: string;
      householdName?: string;
      identifier: string;
      password: string;
    }): Promise<AuthResult> => {
      if (!input.name.trim()) return { ok: false, error: t.auth.errNameRequired };
      const norm = normalizeEmail(input.identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(input.password)) return { ok: false, error: t.auth.errShortPass };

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
          householdName: input.householdName?.trim() || state.auth.householdName,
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
      pushToast(`${t.auth.adminBadge}: ${inviteCode}`, { emoji: '🔑', tone: 'success' });
      return { ok: true };
    },
    [pushToast, state.auth.householdName, t.auth]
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
      if (!cleanCode || cleanCode !== state.auth.inviteCode.toUpperCase()) {
        return { ok: false, error: t.auth.errBadCode };
      }
      const norm = normalizeEmail(input.identifier);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      if (!validatePassword(input.password)) return { ok: false, error: t.auth.errShortPass };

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
    [pushToast, state.auth.inviteCode, t.auth]
  );

  const loginWithGoogleDemo = useCallback(
    (mode: 'login' | 'admin' | 'join', inviteCode?: string): AuthResult => {
      if (mode === 'join') {
        const cleanCode = (inviteCode ?? '').trim().toUpperCase();
        if (!cleanCode || cleanCode !== state.auth.inviteCode.toUpperCase()) {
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
          userName: state.users.B.name,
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
          userName: state.users.A.name,
          onboardingDone: false,
        });
        pushToast(`Google Admin · ${code}`, { emoji: '🔑', tone: 'success' });
        return { ok: true };
      }

      dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
      pushToast('Google (beta)', { emoji: '✨', tone: 'success' });
      return { ok: true };
    },
    [pushToast, state.auth.inviteCode, state.users.A.name, state.users.B.name, t.auth.errBadCode]
  );

  const requestPasswordReset = useCallback(
    (email: string): AuthResult => {
      const norm = normalizeEmail(email);
      if (!norm.valid) return { ok: false, error: t.auth.errInvalidId };
      pushToast(`Enlace preparado para ${norm.clean}`, { emoji: '📬', tone: 'success' });
      return { ok: true };
    },
    [pushToast, t.auth.errInvalidId]
  );

  const enterDemo = useCallback(() => {
    dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: true } });
    pushToast('Nexo Beta', { emoji: '✨', tone: 'accent' });
  }, [pushToast]);

  const deleteAccountAndData = useCallback(() => {
    const fresh = storage.reset();
    dispatch({ type: 'REPLACE_STATE', state: fresh });
    pushToast('Cuenta y datos eliminados', { emoji: '🗑️', tone: 'neutral' });
  }, [pushToast]);

  const updateCurrency = useCallback(
    (currency: CurrencyConfig) => {
      dispatch({ type: 'UPDATE_SETTINGS', patch: { currency } });
      pushToast(`${currency.code} (${currency.symbol})`, { emoji: '💱', tone: 'success' });
    },
    [pushToast]
  );

  const updateNotificationPrefs = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      dispatch({
        type: 'UPDATE_SETTINGS',
        patch: { notifications: { ...state.settings.notifications, ...patch } },
      });
    },
    [state.settings.notifications]
  );

  const logout = useCallback(() => {
    dispatch({ type: 'SET_AUTH', patch: { isAuthenticated: false } });
  }, []);

  const regenerateInviteCode = useCallback(() => {
    const nextCode = generateInviteCode();
    dispatch({
      type: 'SET_AUTH',
      patch: { inviteCode: nextCode, inviteCodeCreatedAt: new Date().toISOString() },
    });
    pushToast(`${nextCode}`, { emoji: '🔄', tone: 'success' });
    return nextCode;
  }, [pushToast]);

  const setOnboardingDone = useCallback((userId: UserId) => {
    dispatch({ type: 'SET_ONBOARDING_DONE', userId });
  }, []);

  const saveQuestionAnswer = useCallback(
    (userId: UserId, questionId: string, category: QuestionCategory, answer: string) => {
      if (!answer.trim()) return;
      dispatch({ type: 'SAVE_QA', userId, questionId, category, answer });
      dispatch({ type: 'MARK_QA_PROMPT_SEEN', userId, dateISO: formatLocalISO(new Date()) });
      const lower = answer.toLowerCase();
      if (questionId === 'sc-household-pets') {
        const hasPets = !lower.startsWith('no') && !lower.startsWith('not');
        dispatch({ type: 'UPDATE_HOUSEHOLD', patch: { hasPets, configured: true } });
      } else if (questionId === 'sc-household-kids') {
        const hasKids = !lower.startsWith('no') && !lower.startsWith('not');
        dispatch({ type: 'UPDATE_HOUSEHOLD', patch: { hasKids, configured: true } });
      }
      pushToast(t.common.save, { emoji: '💡', tone: 'success' });
    },
    [pushToast, t.common.save]
  );

  const markQuestionPromptSeen = useCallback((userId: UserId) => {
    dispatch({ type: 'MARK_QA_PROMPT_SEEN', userId, dateISO: formatLocalISO(new Date()) });
  }, []);

  const updateAuthPreferences = useCallback(
    (patch: Partial<Pick<AuthState, 'browserNotificationsEnabled' | 'questionFrequencyDays' | 'householdName'>>) => {
      dispatch({ type: 'SET_AUTH', patch });
    },
    []
  );

  const setMood = useCallback(
    (userId: UserId, moodId: MoodId, note: string) => {
      dispatch({ type: 'SET_MOOD', userId, moodId, note: note.trim() });
      pushToast(t.inicio.saveMood, { emoji: '✨', tone: 'success' });
    },
    [pushToast, t.inicio.saveMood]
  );

  const toggleShoppingItem = useCallback(
    (id: string) => {
      const target = state.shopping.find((item) => item.id === id);
      if (!target) return;
      dispatch({ type: 'TOGGLE_SHOPPING_ITEM', id, userId: state.activeUserId });
      const actor = state.users[state.activeUserId].name;
      if (!target.inCart) {
        pushToast(`${actor}: ${target.name}`, { emoji: target.emoji, tone: 'accent' });
      } else {
        pushToast(`${target.name}`, { emoji: '✓', tone: 'success' });
      }
    },
    [pushToast, state.activeUserId, state.shopping, state.users]
  );

  const addShoppingItem = useCallback(
    (input: {
      name: string;
      emoji: string;
      category: ShoppingCategory;
      note?: string;
      inCart?: boolean;
    }) => {
      const item: ShoppingItem = {
        id: createId('shop'),
        name: input.name.trim(),
        emoji: input.emoji || '🛒',
        category: input.category,
        note: (input.note ?? '').trim(),
        inCart: input.inCart ?? true,
        addedBy: state.activeUserId,
        updatedAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_SHOPPING_ITEM', item });
      const actor = state.users[state.activeUserId].name;
      pushToast(`${actor}: ${item.name}`, { emoji: item.emoji, tone: 'accent' });
    },
    [pushToast, state.activeUserId, state.users]
  );

  const updateShoppingItem = useCallback(
    (id: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => {
      dispatch({ type: 'UPDATE_SHOPPING_ITEM', id, patch });
    },
    []
  );

  const deleteShoppingItem = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_SHOPPING_ITEM', id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, t.common.delete]
  );

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>) => {
      const expense: Expense = {
        ...input,
        id: createId('exp'),
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_EXPENSE', expense });
      pushToast(
        input.isSettlement ? t.casa.settledTitle : `${input.title}`,
        { emoji: input.isSettlement ? '🤝' : '💶', tone: 'success' }
      );
    },
    [pushToast, t.casa.settledTitle]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<Expense, 'id'>>) => {
      dispatch({ type: 'UPDATE_EXPENSE', id, patch });
      pushToast(t.common.save, { tone: 'success' });
    },
    [pushToast, t.common.save]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_EXPENSE', id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, t.common.delete]
  );

  const addImportantDate = useCallback(
    (input: Omit<ImportantDate, 'id'>) => {
      dispatch({ type: 'ADD_DATE', item: { ...input, id: createId('date') } });
      pushToast(input.title, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast]
  );

  const updateImportantDate = useCallback(
    (id: string, patch: Partial<Omit<ImportantDate, 'id'>>) => {
      dispatch({ type: 'UPDATE_DATE', id, patch });
      pushToast(t.common.save, { tone: 'success' });
    },
    [pushToast, t.common.save]
  );

  const deleteImportantDate = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_DATE', id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, t.common.delete]
  );

  const addBucketItem = useCallback(
    (input: {
      title: string;
      category: BucketCategory;
      emoji: string;
      location?: string;
      mapsUrl?: string;
      extraUrl?: string;
      budget?: string;
    }) => {
      dispatch({
        type: 'ADD_BUCKET',
        item: {
          id: createId('bkt'),
          title: input.title.trim(),
          category: input.category,
          emoji: input.emoji,
          completed: false,
          location: input.location,
          mapsUrl: input.mapsUrl,
          extraUrl: input.extraUrl,
          budget: input.budget,
          createdBy: state.activeUserId,
          createdAt: new Date().toISOString(),
        },
      });
      pushToast(input.title, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast, state.activeUserId]
  );

  const updateBucketItem = useCallback((id: string, patch: Partial<Omit<BucketItem, 'id'>>) => {
    dispatch({ type: 'UPDATE_BUCKET', id, patch });
  }, []);

  const deleteBucketItem = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_BUCKET', id });
      pushToast(t.common.delete, { tone: 'neutral' });
    },
    [pushToast, t.common.delete]
  );

  const voteMatchIdea = useCallback(
    (id: string, vote: 'like' | 'pass'): { matched: boolean; idea?: MatchIdea } => {
      const target = state.matchIdeas.find((i) => i.id === id);
      if (!target) return { matched: false };
      dispatch({ type: 'VOTE_MATCH', id, userId: state.activeUserId, vote });
      const otherId: UserId = state.activeUserId === 'A' ? 'B' : 'A';
      const matched = vote === 'like' && target.votes[otherId] === 'like';
      return { matched, idea: target };
    },
    [state.activeUserId, state.matchIdeas]
  );

  const resetMatchVote = useCallback(
    (id: string) => {
      dispatch({ type: 'RESET_MATCH_VOTE', id, userId: state.activeUserId });
    },
    [state.activeUserId]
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
      dispatch({
        type: 'ADD_BUCKET',
        item: {
          id: createId('bkt'),
          title: idea.title,
          category: bucketCategory,
          emoji: idea.emoji,
          completed: false,
          createdBy: state.activeUserId,
          createdAt: new Date().toISOString(),
        },
      });
      dispatch({ type: 'MARK_MATCH_SAVED', id: idea.id });
      pushToast(idea.title, { emoji: '💛', tone: 'success' });
    },
    [pushToast, state.activeUserId]
  );

  const addMatchIdea = useCallback(
    (input: { title: string; description: string; category: MatchCategory; emoji: string }) => {
      const item: MatchIdea = {
        id: createId('m'),
        title: input.title.trim(),
        description: input.description.trim() || 'Una idea para disfrutar juntos.',
        category: input.category,
        emoji: input.emoji,
        votes: { [state.activeUserId]: 'like' },
      };
      dispatch({ type: 'ADD_MATCH_IDEA', item });
      pushToast(item.title, { emoji: item.emoji, tone: 'accent' });
    },
    [pushToast, state.activeUserId]
  );

  const updateUserName = useCallback((userId: UserId, name: string) => {
    dispatch({ type: 'UPDATE_USER_NAME', userId, name });
  }, []);

  const updateUserFavorites = useCallback(
    (userId: UserId, patch: Partial<UserFavorites>) => {
      dispatch({ type: 'UPDATE_USER_FAVORITES', userId, patch });
      pushToast(t.common.save, { emoji: '💛', tone: 'success' });
    },
    [pushToast, t.common.save]
  );

  const updateSettings = useCallback((patch: Partial<Omit<AppSettings, 'cycle'>>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  }, []);

  const updateCycle = useCallback(
    (patch: Partial<CycleConfig>) => {
      dispatch({ type: 'UPDATE_CYCLE', patch });
      pushToast(t.inicio.cycleTitle, { emoji: '🌙', tone: 'success' });
    },
    [pushToast, t.inicio.cycleTitle]
  );

  const toggleCycleSymptom = useCallback((dateISO: string, symptomId: CycleSymptomId) => {
    dispatch({ type: 'TOGGLE_CYCLE_SYMPTOM', dateISO, symptomId });
  }, []);

  const saveCycleDailyNote = useCallback(
    (dateISO: string, note: string) => {
      dispatch({ type: 'SAVE_CYCLE_NOTE', dateISO, note });
      pushToast(t.common.save, { emoji: '📝', tone: 'success' });
    },
    [pushToast, t.common.save]
  );

  const toggleCyclePeriodDay = useCallback((dateISO: string) => {
    dispatch({ type: 'TOGGLE_CYCLE_PERIOD_DAY', dateISO });
  }, []);

  const updateCyclePrivacy = useCallback(
    (patch: Partial<CyclePrivacy>) => {
      dispatch({ type: 'UPDATE_CYCLE_PRIVACY', patch });
      pushToast(t.common.save, { emoji: '🔒', tone: 'neutral' });
    },
    [pushToast, t.common.save]
  );

  const startPeriodToday = useCallback(() => {
    dispatch({ type: 'START_PERIOD_TODAY', dateISO: formatLocalISO(new Date()) });
    pushToast(t.inicio.startedToday, { emoji: '🌙', tone: 'success' });
  }, [pushToast, t.inicio.startedToday]);

  const updateHousehold = useCallback((patch: Partial<HouseholdProfile>) => {
    dispatch({ type: 'UPDATE_HOUSEHOLD', patch });
  }, []);

  const toggleCareTaskToday = useCallback(
    (id: string) => {
      const today = formatLocalISO(new Date());
      const task = state.careTasks.find((c) => c.id === id);
      dispatch({ type: 'TOGGLE_CARE_TASK', id, dateISO: today, userId: state.activeUserId });
      if (task && task.lastDoneDate !== today) {
        pushToast(`${task.emoji} ${task.title}`, { tone: 'success' });
      }
    },
    [pushToast, state.activeUserId, state.careTasks]
  );

  const addCareTask = useCallback(
    (input: Omit<CareTask, 'id'>) => {
      dispatch({ type: 'ADD_CARE_TASK', task: { ...input, id: createId('care') } });
      pushToast(`${input.title}`, { emoji: input.emoji, tone: 'success' });
    },
    [pushToast]
  );

  const deleteCareTask = useCallback((id: string) => {
    dispatch({ type: 'DELETE_CARE_TASK', id });
  }, []);

  const seedStarterItemsForCategory = useCallback(
    (category: 'bebes' | 'mascotas', label?: string) => {
      const existingNames = new Set(state.shopping.map((i) => i.name.toLowerCase()));
      const suffix = label?.trim() ? ` (${label.trim()})` : '';
      const templates =
        category === 'bebes'
          ? [
              { name: `Pañales${suffix}`, emoji: '👶', note: 'Revisar talla' },
              { name: 'Toallitas húmedas', emoji: '🧻', note: 'Pack ahorro' },
              { name: 'Crema para pañal', emoji: '🧴', note: '' },
              { name: `Leche / Fórmula${suffix}`, emoji: '🍼', note: '' },
              { name: 'Compotas / Papilla', emoji: '🥄', note: 'Frutas' },
            ]
          : [
              { name: `Comida${suffix || ' mascota'}`, emoji: '🐶', note: 'Saco' },
              { name: 'Bolsas de caca', emoji: '💩', note: 'Pack rollos' },
              { name: `Premios${suffix}`, emoji: '🦴', note: '' },
            ];
      let added = 0;
      for (const tpl of templates) {
        if (existingNames.has(tpl.name.toLowerCase())) continue;
        dispatch({
          type: 'ADD_SHOPPING_ITEM',
          item: {
            id: createId('shop'),
            name: tpl.name,
            emoji: tpl.emoji,
            category,
            note: tpl.note,
            inCart: false,
            addedBy: state.activeUserId,
            updatedAt: new Date().toISOString(),
          },
        });
        added++;
      }
      if (added > 0) {
        pushToast(
          category === 'bebes' ? `+${added} bebé` : `+${added} mascotas`,
          { emoji: category === 'bebes' ? '👶' : '🐾', tone: 'success' }
        );
      }
    },
    [pushToast, state.activeUserId, state.shopping]
  );

  const exportBackup = useCallback(() => storage.exportJson(state), [state]);

  const importBackup = useCallback(
    (raw: string) => {
      const next = storage.importJson(raw);
      dispatch({ type: 'REPLACE_STATE', state: next });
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
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
      setLocale,
      loginWithCredentials,
      registerAdmin,
      joinWithInviteCode,
      enterDemo,
      loginWithGoogleDemo,
      requestPasswordReset,
      deleteAccountAndData,
      updateCurrency,
      updateNotificationPrefs,
      logout,
      regenerateInviteCode,
      setOnboardingDone,
      saveQuestionAnswer,
      markQuestionPromptSeen,
      updateAuthPreferences,
      setMood,
      toggleShoppingItem,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      addExpense,
      updateExpense,
      deleteExpense,
      addImportantDate,
      updateImportantDate,
      deleteImportantDate,
      addBucketItem,
      updateBucketItem,
      deleteBucketItem,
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
      updateCyclePrivacy,
      startPeriodToday,
      updateHousehold,
      toggleCareTaskToday,
      addCareTask,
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
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
      setLocale,
      loginWithCredentials,
      registerAdmin,
      joinWithInviteCode,
      enterDemo,
      loginWithGoogleDemo,
      requestPasswordReset,
      deleteAccountAndData,
      updateCurrency,
      updateNotificationPrefs,
      logout,
      regenerateInviteCode,
      setOnboardingDone,
      saveQuestionAnswer,
      markQuestionPromptSeen,
      updateAuthPreferences,
      setMood,
      toggleShoppingItem,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      addExpense,
      updateExpense,
      deleteExpense,
      addImportantDate,
      updateImportantDate,
      deleteImportantDate,
      addBucketItem,
      updateBucketItem,
      deleteBucketItem,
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
      updateCyclePrivacy,
      startPeriodToday,
      updateHousehold,
      toggleCareTaskToday,
      addCareTask,
      deleteCareTask,
      seedStarterItemsForCategory,
      exportBackup,
      importBackup,
      resetAllData,
    ]
  );

  return <NexoContext.Provider value={value}>{children}</NexoContext.Provider>;
}
