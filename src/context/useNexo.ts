import { createContext, useContext } from 'react';
import type { TranslationPack } from '../i18n/translations';
import type {
  AppSettings,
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

export interface AuthResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export interface MigrationResult {
  ok: boolean;
  importedCount: number;
  error?: string;
}

export interface HouseholdSetupInput {
  hasPets?: boolean;
  petName?: string;
  hasKids?: boolean;
  kidName?: string;
}

export interface NexoContextValue {
  state: NexoState;
  t: TranslationPack;
  locale: Locale;
  activeUser: NexoState['users'][UserId];
  partnerUser: NexoState['users'][UserId];
  backendMode: CloudBackendMode;
  isSupabaseEnabled: boolean;
  isGoogleAuthEnabled: boolean;
  syncStatus: CloudSyncStatus;
  pendingSyncCount: number;
  needsHouseholdSetup: boolean;
  cloudUserEmail: string | null;
  hasLocalMigratableData: boolean;
  isHouseholdMigratedFlag: boolean;
  toasts: ToastMessage[];
  pushToast: (
    text: string,
    opts?: {
      emoji?: string;
      tone?: ToastMessage['tone'];
      actionLabel?: string;
      onAction?: () => void;
    }
  ) => void;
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
  } & HouseholdSetupInput) => Promise<AuthResult>;
  joinWithInviteCode: (input: {
    name: string;
    inviteCode: string;
    identifier: string;
    password: string;
  }) => Promise<AuthResult>;
  loginWithGoogle: (
    mode: 'login' | 'admin' | 'join',
    opts?: { name?: string; householdName?: string; inviteCode?: string } & HouseholdSetupInput
  ) => Promise<AuthResult>;
  completeCloudHouseholdSetup: (input: {
    mode: 'admin' | 'join';
    name: string;
    householdName?: string;
    inviteCode?: string;
  } & HouseholdSetupInput) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  enterDemo: () => void;
  logout: () => Promise<void>;
  deleteAccountAndData: () => Promise<void>;
  clearLocalBrowserCache: () => void;
  migrateLocalDataToCloud: () => Promise<MigrationResult>;
  syncNow: () => Promise<void>;
  updateCurrency: (currency: CurrencyConfig) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  regenerateInviteCode: () => Promise<string | null>;
  setOnboardingDone: (userId: UserId) => void;
  saveQuestionAnswer: (
    userId: UserId,
    questionId: string,
    category: QuestionCategory,
    answer: string,
    selectedOptions?: string[]
  ) => void;
  markQuestionPromptSeen: (userId: UserId) => void;
  setMood: (userId: UserId, moodIds: MoodId[], note: string) => void;
  addCustomStore: (name: string) => void;
  removeCustomStore: (name: string) => void;
  toggleShoppingItem: (id: string) => void;
  addShoppingItem: (input: {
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
  }) => void;
  updateShoppingItem: (id: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => void;
  deleteShoppingItem: (id: string) => void;
  updateFinancePrefs: (patch: Partial<FinancePreferences>) => void;
  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => void;
  addExpensesBatch: (items: Omit<Expense, 'id' | 'createdAt'>[], batchId?: string) => string;
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id'>>) => void;
  deleteExpense: (id: string) => void;
  deleteExpenseBatch: (batchId: string) => number;
  resetEconomyData: () => void;
  addRecurringExpense: (input: Omit<RecurringExpense, 'id'>) => void;
  updateRecurringExpense: (id: string, patch: Partial<Omit<RecurringExpense, 'id'>>) => void;
  deleteRecurringExpense: (id: string) => void;
  confirmRecurringExpense: (id: string) => void;
  addContribution: (input: Omit<HouseholdContribution, 'id' | 'createdAt'>) => void;
  deleteContribution: (id: string) => void;
  addLoan: (input: Omit<FinanceLoan, 'id' | 'createdAt'>) => void;
  updateLoan: (id: string, patch: Partial<Omit<FinanceLoan, 'id' | 'createdAt'>>) => void;
  deleteLoan: (id: string) => void;
  recordLoanPayment: (id: string, extraPrincipal?: number) => void;
  addImportantDate: (input: Omit<ImportantDate, 'id'>) => void;
  upsertImportantDate: (item: ImportantDate) => void;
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
    placeName?: string;
    placeZone?: string;
    placeCategory?: string;
    placeNote?: string;
  }) => void;
  updateBucketItem: (id: string, patch: Partial<Omit<BucketItem, 'id'>>) => void;
  deleteBucketItem: (id: string) => void;
  restoreBucketItem: (item: BucketItem) => void;
  duplicateBucketItem: (id: string) => BucketItem | null;
  reorderBucketItems: (orderedIds: string[]) => void;
  addFutureProject: (
    input: Omit<FutureProject, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => FutureProject;
  updateFutureProject: (
    id: string,
    patch: Partial<Omit<FutureProject, 'id' | 'createdAt'>>
  ) => void;
  deleteFutureProject: (id: string) => void;
  voteFutureProject: (id: string, vote: ProjectVote | null) => { matched: boolean };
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
  setCycleFlowLevel: (dateISO: string, flowLevel: CycleFlowLevel | undefined) => void;
  updateCyclePrivacy: (patch: Partial<CyclePrivacy>) => void;
  updateIntimateConfig: (patch: Partial<IntimateConfig>) => void;
  setCycleDesireLevel: (dateISO: string, desireLevel: IntimateDesireLevel | undefined) => void;
  startPeriodToday: () => void;
  endCurrentPeriod: (endDateISO?: string) => void;
  updateHousehold: (patch: Partial<HouseholdProfile>) => void;
  toggleCareTaskToday: (id: string) => void;
  addCareTask: (input: Omit<CareTask, 'id'>) => void;
  updateCareTask: (id: string, patch: Partial<Omit<CareTask, 'id'>>) => void;
  reorderCareTasks: (orderedIds: string[]) => void;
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
