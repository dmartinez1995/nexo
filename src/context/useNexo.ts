import { createContext, useContext } from 'react';
import type { TranslationPack } from '../i18n/translations';
import type {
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

export interface AuthResult {
  ok: boolean;
  error?: string;
}

export interface NexoContextValue {
  state: NexoState;
  t: TranslationPack;
  locale: Locale;
  activeUser: NexoState['users'][UserId];
  partnerUser: NexoState['users'][UserId];
  toasts: ToastMessage[];
  pushToast: (text: string, opts?: { emoji?: string; tone?: ToastMessage['tone'] }) => void;
  dismissToast: (id: string) => void;
  setActiveUser: (userId: UserId) => void;
  toggleActiveUser: () => void;
  setLocale: (locale: Locale) => void;
  loginWithCredentials: (identifier: string, password: string) => Promise<AuthResult>;
  registerAdmin: (input: {
    name: string;
    householdName?: string;
    identifier: string;
    password: string;
  }) => Promise<AuthResult>;
  joinWithInviteCode: (input: {
    name: string;
    inviteCode: string;
    identifier: string;
    password: string;
  }) => Promise<AuthResult>;
  loginWithGoogleDemo: (mode: 'login' | 'admin' | 'join', inviteCode?: string) => AuthResult;
  requestPasswordReset: (email: string) => AuthResult;
  enterDemo: () => void;
  logout: () => void;
  deleteAccountAndData: () => void;
  updateCurrency: (currency: CurrencyConfig) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  regenerateInviteCode: () => string;
  setOnboardingDone: (userId: UserId) => void;
  saveQuestionAnswer: (
    userId: UserId,
    questionId: string,
    category: QuestionCategory,
    answer: string
  ) => void;
  markQuestionPromptSeen: (userId: UserId) => void;
  updateAuthPreferences: (
    patch: Partial<Pick<AuthState, 'browserNotificationsEnabled' | 'questionFrequencyDays' | 'householdName'>>
  ) => void;
  setMood: (userId: UserId, moodId: MoodId, note: string) => void;
  toggleShoppingItem: (id: string) => void;
  addShoppingItem: (input: {
    name: string;
    emoji: string;
    category: ShoppingCategory;
    note?: string;
    inCart?: boolean;
  }) => void;
  updateShoppingItem: (id: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => void;
  deleteShoppingItem: (id: string) => void;
  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => void;
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id'>>) => void;
  deleteExpense: (id: string) => void;
  addImportantDate: (input: Omit<ImportantDate, 'id'>) => void;
  updateImportantDate: (id: string, patch: Partial<Omit<ImportantDate, 'id'>>) => void;
  deleteImportantDate: (id: string) => void;
  addBucketItem: (input: {
    title: string;
    category: BucketCategory;
    emoji: string;
    location?: string;
    mapsUrl?: string;
    extraUrl?: string;
    budget?: string;
  }) => void;
  updateBucketItem: (id: string, patch: Partial<Omit<BucketItem, 'id'>>) => void;
  deleteBucketItem: (id: string) => void;
  voteMatchIdea: (id: string, vote: 'like' | 'pass') => { matched: boolean; idea?: MatchIdea };
  resetMatchVote: (id: string) => void;
  saveMatchToBucket: (idea: MatchIdea) => void;
  addMatchIdea: (input: { title: string; description: string; category: MatchCategory; emoji: string }) => void;
  updateUserName: (userId: UserId, name: string) => void;
  updateUserFavorites: (userId: UserId, patch: Partial<UserFavorites>) => void;
  updateSettings: (patch: Partial<Omit<AppSettings, 'cycle'>>) => void;
  updateCycle: (patch: Partial<CycleConfig>) => void;
  toggleCycleSymptom: (dateISO: string, symptomId: CycleSymptomId) => void;
  saveCycleDailyNote: (dateISO: string, note: string) => void;
  toggleCyclePeriodDay: (dateISO: string) => void;
  updateCyclePrivacy: (patch: Partial<CyclePrivacy>) => void;
  startPeriodToday: () => void;
  updateHousehold: (patch: Partial<HouseholdProfile>) => void;
  toggleCareTaskToday: (id: string) => void;
  addCareTask: (input: Omit<CareTask, 'id'>) => void;
  deleteCareTask: (id: string) => void;
  seedStarterItemsForCategory: (category: 'bebes' | 'mascotas', label?: string) => void;
  exportBackup: () => string;
  importBackup: (raw: string) => void;
  resetAllData: () => void;
}

export const NexoContext = createContext<NexoContextValue | null>(null);

export function useNexo(): NexoContextValue {
  const ctx = useContext(NexoContext);
  if (!ctx) throw new Error('useNexo must be used inside NexoProvider');
  return ctx;
}
