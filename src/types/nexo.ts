export type UserId = 'A' | 'B';

export type Locale = 'es-VE' | 'es-ES' | 'en';

export type MainTab = 'inicio' | 'casa' | 'planes' | 'nosotros';
export type CasaSubTab = 'compra' | 'finanzas';
export type PlanesSubTab = 'fechas' | 'bucket';
export type NosotrosSubTab = 'match' | 'favoritos' | 'ajustes';

export interface UserProfile {
  id: UserId;
  name: string;
  roleLabel: string;
  initial: string;
  avatarEmoji: string;
  accentColor: string;
  email?: string;
  birthDate?: string; // YYYY-MM-DD (opcional)
  isAdmin?: boolean;
  onboardingDone?: boolean;
  favorites: UserFavorites;
}

export interface UserFavorites {
  clothingSize: string;
  shoeSize: string;
  deliveryOrder: string;
  allergiesAndPrefs: string;
  giftIdeas: string[];
}

export interface HouseholdMember {
  id: string;
  name: string;
  emoji: string;
  kind?: 'perro' | 'gato' | 'otro' | 'bebe' | 'nino';
  note?: string;
}

export interface CareTask {
  id: string;
  title: string;
  emoji: string;
  targetType: 'pet' | 'kid';
  targetName: string;
  timeLabel?: string; // ej. "08:00", "Tarde"
  lastDoneDate?: string; // YYYY-MM-DD
  doneBy?: UserId;
}

export interface HouseholdProfile {
  configured: boolean;
  hasPets: boolean;
  pets: HouseholdMember[];
  hasKids: boolean;
  kids: HouseholdMember[];
}

export type QuestionCategory =
  | 'comida'
  | 'gustos'
  | 'romance'
  | 'suenos'
  | 'trivia'
  | 'rutina';

export interface QuestionAnswer {
  questionId: string;
  answer: string;
  selectedOptions?: string[];
  category: QuestionCategory;
  updatedAt: string;
}

export interface AccountRecord {
  userId: UserId;
  provider?: 'email' | 'google';
  identifier: string; // correo normalizado
  email?: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  householdId?: string;
  householdName: string;
  inviteCode: string;
  inviteCodeCreatedAt: string;
  adminUserId: UserId;
  accounts: AccountRecord[];
  lastQuestionPromptByUser: Partial<Record<UserId, string>>; // YYYY-MM-DD
  gdprAcceptedAt?: string;
}

export type CloudBackendMode = 'local' | 'supabase';
export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'offline' | 'error';

export type ShoppingCategory =
  | 'fruta_verdura'
  | 'lacteos'
  | 'despensa'
  | 'carniceria'
  | 'farmacia'
  | 'bebes'
  | 'mascotas'
  | 'limpieza'
  | 'otros';

export type ShoppingUrgency = 'normal' | 'alta';

export interface ShoppingItem {
  id: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  note: string;
  inCart: boolean;
  addedBy: UserId;
  updatedAt: string;
  store?: string;
  urgency?: ShoppingUrgency;
  isBulkRestock?: boolean;
  buyCount?: number;
  lastBoughtAt?: string;
  avgIntervalDays?: number;
  buyHistory?: string[];
}

export type ExpenseCategory =
  | 'supermercado'
  | 'alquiler'
  | 'suministros'
  | 'ocio'
  | 'otros';

export type SplitType = '50_50' | 'proportional' | '100_other';

export type ExpenseFundingSource = 'personal' | 'joint';

export type JointPriorityKind = 'fixed' | 'variable';

export interface JointPriorityItem {
  id: string;
  label: string;
  emoji: string;
  kind: JointPriorityKind;
  estimatedAmount: number;
  /** Importe real confirmado por mes YYYY-MM (si existe, sustituye al estimado para ese mes). */
  actualByMonth?: Record<string, number>;
  /** Meses YYYY-MM en los que esta prioridad fija ya quedó pagada/cubierta. */
  paidMonths?: string[];
  note?: string;
}

export interface JointAccountConfig {
  name: string;
  monthlyTargetByUser: Record<UserId, number>;
  priorities: JointPriorityItem[];
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: UserId;
  splitType: SplitType;
  /** Porcentaje que corresponde al Usuario A cuando splitType === 'proportional'. Guardado en el gasto para preservar el histórico. */
  splitPercentA: number;
  date: string; // YYYY-MM-DD
  createdAt: string;
  isSettlement?: boolean;
  /** Origen del pago: 'joint' (fondo común Revolut, no genera deuda personal) o 'personal' (default legado). */
  fundingSource?: ExpenseFundingSource;
  /** Si true, el gasto pertenece a la cascada de fijos del fondo común (evita doble descuento). */
  countsTowardWaterfall?: boolean;
  /** ID del lote de importación para revertir una importación completa sin tocar gastos manuales. */
  importBatchId?: string;
  note?: string;
  merchant?: string;
  isCostco?: boolean;
  /** Número de meses entre los que se puede prorratear la compra (1 = mes actual, 2..12 = reposición multipack/Costco). */
  prorateMonths?: number;
}

export type RecurrenceFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly';

export interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: UserId;
  splitType: SplitType;
  splitPercentA: number;
  frequency: RecurrenceFrequency;
  nextDueDate: string; // YYYY-MM-DD
  active: boolean;
  fundingSource?: ExpenseFundingSource;
  isCostco?: boolean;
  prorateMonths?: number;
  note?: string;
  lastConfirmedAt?: string;
}

export interface HouseholdContribution {
  id: string;
  userId: UserId;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export interface FinancePreferences {
  discreetMode: boolean;
  prorateCostco: boolean;
  /** Permite ocultar la pestaña de Economía en Ajustes para una vista más minimalista (default: true). */
  showFinanceTab?: boolean;
  categoryBudgets: Partial<Record<ExpenseCategory, number>>;
  jointAccount: JointAccountConfig;
}

export type BuiltInMoodId =
  | 'energia'
  | 'cansado'
  | 'estresado'
  | 'mimoso'
  | 'plan'
  | 'espacio';

export type MoodId = string;

export interface UserMood {
  moodId: MoodId;
  moodIds: MoodId[];
  note: string;
  updatedAt: string;
}

export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type CycleSymptomId =
  | 'colicos'
  | 'fatiga'
  | 'antojos'
  | 'hinchazon'
  | 'dolor_cabeza'
  | 'piel_sensible'
  | 'buen_humor'
  | 'energia'
  | 'sensible';

export interface CycleDailyLog {
  date: string; // YYYY-MM-DD
  symptoms: CycleSymptomId[];
  note: string;
  isPeriodDay?: boolean;
}

export interface CyclePeriodRecord {
  id: string;
  startDate: string; // YYYY-MM-DD
  lengthDays?: number;
}

export interface CyclePrivacy {
  shareSymptoms: boolean;
  shareNotes: boolean;
}

export interface CycleConfig {
  enabled: boolean;
  ownerId: UserId;
  lastPeriodStart: string; // YYYY-MM-DD
  cycleLength: number; // e.g., 28
  periodLength: number; // e.g., 5
  privacy: CyclePrivacy;
  dailyLogs: Record<string, CycleDailyLog>;
  periodHistory: CyclePeriodRecord[];
}

export interface ImportantDate {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  emoji: string;
  type: 'aniversario' | 'cumple' | 'viaje' | 'cita' | 'otro';
  recurringYearly: boolean;
  note?: string;
  location?: string;
  placeName?: string;
  placeZone?: string;
  mapsUrl?: string;
  extraUrl?: string;
  budget?: string;
}

export type BucketCategory =
  | 'restaurantes'
  | 'escapadas'
  | 'pelis_series'
  | 'en_casa'
  | 'aventura';

export interface BucketItem {
  id: string;
  title: string;
  category: BucketCategory;
  emoji: string;
  completed: boolean;
  completedAt?: string;
  memoryNote?: string;
  location?: string;
  mapsUrl?: string;
  extraUrl?: string;
  budget?: string;
  sortOrder?: number;
  placeName?: string;
  placeZone?: string;
  placeCategory?: string;
  placeNote?: string;
  createdBy: UserId;
  createdAt: string;
}

export type MatchCategory = 'cenas' | 'finde' | 'en_casa';

export interface MatchIdea {
  id: string;
  title: string;
  description: string;
  category: MatchCategory;
  emoji: string;
  votes: Partial<Record<UserId, 'like' | 'pass'>>;
  matchedAt?: string;
  savedToBucket?: boolean;
}

export interface CurrencyConfig {
  code: string; // ej: 'EUR', 'USD', 'VES', 'MXN', etc.
  symbol: string; // ej: '€', '$', 'Bs.'
  position: 'before' | 'after';
}

export interface NotificationPreferences {
  enabled: boolean;
  shoppingAlerts: boolean;
  careReminders: boolean;
  cycleAlerts: boolean;
  questionPrompts: boolean;
  planReminders: boolean;
  questionFrequencyDays: number;
}

export interface AppSettings {
  locale: Locale;
  darkMode: boolean;
  defaultSplitPercentA: number; // 0..100
  currency: CurrencyConfig;
  notifications: NotificationPreferences;
  cycle: CycleConfig;
  customStores: string[];
  finance: FinancePreferences;
}

export interface NexoState {
  version: number;
  activeUserId: UserId;
  auth: AuthState;
  household: HouseholdProfile;
  careTasks: CareTask[];
  users: Record<UserId, UserProfile>;
  questionAnswers: Record<UserId, QuestionAnswer[]>;
  moods: Record<UserId, UserMood>;
  shopping: ShoppingItem[];
  expenses: Expense[];
  recurringExpenses: RecurringExpense[];
  contributions: HouseholdContribution[];
  importantDates: ImportantDate[];
  bucketList: BucketItem[];
  matchIdeas: MatchIdea[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'neutral' | 'success' | 'accent';
  emoji?: string;
  actionLabel?: string;
  onAction?: () => void;
}
