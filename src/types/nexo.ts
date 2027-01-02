export type UserId = 'A' | 'B';

export type Locale = 'es-VE' | 'es-ES' | 'en';

export type MainTab = 'inicio' | 'casa' | 'economia' | 'planes' | 'nosotros';
export type CasaSubTab = 'compra' | 'finanzas';
export type PlanesSubTab = 'fechas' | 'proyectos' | 'bucket';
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

export type RecurrenceUnit = 'none' | 'days' | 'weeks' | 'months' | 'years';
export type CareIntervalUnit = 'days' | 'weeks' | 'months' | 'years';

export interface CareTask {
  id: string;
  title: string;
  emoji: string;
  targetType: 'pet' | 'kid';
  targetName: string;
  timeLabel?: string; // ej. "08:00", "Tarde"
  lastDoneDate?: string; // YYYY-MM-DD
  doneBy?: UserId;
  sortOrder?: number;
  frequency?: 'daily' | 'interval';
  intervalValue?: number; // ej. 1, 3, 15
  intervalUnit?: CareIntervalUnit;
  nextDueDate?: string; // YYYY-MM-DD (para tratamientos / vacunas periódicos)
  note?: string;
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
  | 'frutas_vegetales'
  | 'pan_pasteles'
  | 'leche_queso'
  | 'carne_pescado'
  | 'ingredientes_especias'
  | 'congelados_conveniencia'
  | 'cereales_pasta'
  | 'aperitivos_dulces'
  | 'bebidas'
  | 'hogar'
  | 'aseo_salud'
  | 'mascotas'
  | 'jardin_hogar'
  | 'propios';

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

export type FinanceMode = 'joint_and_personal' | 'personal_only' | 'simple_personal';

export type ExpenseScope = 'household' | 'personal';

export type ReimbursementMode = 'none' | 'extra' | 'reimburse' | 'deduct_next_month';

export type ReimbursementStatus = 'none' | 'pending' | 'settled';

export type ExpenseSubcategory =
  | 'supermercado'
  | 'hogar'
  | 'suministros'
  | 'transporte'
  | 'salud'
  | 'restaurantes'
  | 'ocio'
  | 'compras'
  | 'familia_mascotas'
  | 'deudas'
  | 'otros';

export type LoanType =
  | 'personal_loan'
  | 'credit_card'
  | 'auto_loan'
  | 'mortgage'
  | 'installment'
  | 'family_loan';

export interface FinanceLoan {
  id: string;
  name: string;
  lender?: string;
  loanType: LoanType;
  scope: ExpenseScope;
  isPrivate: boolean;
  ownerUserId: UserId;
  fundingSource: ExpenseFundingSource;
  initialAmount: number;
  remainingBalance: number;
  /** TIN anual en % (ej. 7.5 para 7,5% TIN). */
  annualInterestRate: number;
  monthlyPayment: number;
  /** Día habitual de cobro del mes (1..31). */
  paymentDay: number;
  /** Día de cierre/extracto para tarjetas de crédito (1..31). */
  statementDay?: number;
  /** Límite de crédito para calcular porcentaje de utilización (tarjetas). */
  creditLimit?: number;
  startDate: string; // YYYY-MM-DD
  totalInstallments?: number;
  paidInstallments: number;
  lastPaidDate?: string; // YYYY-MM-DD
  active: boolean;
  note?: string;
  createdAt: string;
}

export interface MerchantRule {
  pattern: string;
  label?: string;
  category: ExpenseCategory;
  subcategory?: ExpenseSubcategory;
  scope: ExpenseScope;
  reimbursementMode?: ReimbursementMode;
  isCostco?: boolean;
  countsTowardWaterfall?: boolean;
}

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
  /** Día habitual del mes (1..31) en que cada persona aporta al fondo común. */
  monthlyTargetDayByUser?: Record<UserId, number>;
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
  /** Ámbito: 'household' (casa/pareja) o 'personal' (privado del propietario). */
  expenseScope?: ExpenseScope;
  /** Si true, solo el propietario puede ver/editar este gasto (reforzado en RLS). */
  isPrivate?: boolean;
  /** Slot local del propietario para filtrado en modo local/demo. */
  ownerUserId?: UserId;
  /** Subcategoría detallada para informes y diagnóstico. */
  subcategory?: ExpenseSubcategory;
  /** Tratamiento cuando se pagó con cuenta personal para la casa. */
  reimbursementMode?: ReimbursementMode;
  /** Estado del reembolso para gastos marcados como 'reimburse'. */
  reimbursementStatus?: ReimbursementStatus;
  /** Mes YYYY-MM en que se descuenta del aporte al fondo común ('deduct_next_month'). */
  deductMonth?: string;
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
  /** Día habitual de cobro del mes (1..31). */
  dueDay?: number;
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

export interface BankAccountProfile {
  id: string;
  label: string;
  kind: 'personal' | 'credit_card' | 'joint';
  bankHint?: 'bbva' | 'revolut' | 'other';
  lastImportedDate?: string; // YYYY-MM-DD
  lastImportedAt?: string;   // ISO timestamp
  importedCount: number;
}

export interface FinancePreferences {
  discreetMode: boolean;
  prorateCostco: boolean;
  /** Permite ocultar la pestaña de Economía en Ajustes para una vista más minimalista (default: true). */
  showFinanceTab?: boolean;
  /** Modo de organización del dinero en pareja. */
  financeMode?: FinanceMode;
  /** Si ya se completó (o saltó) el asistente inicial de Finanzas. */
  setupCompleted?: boolean;
  /** Consentimiento explícito para consultar el nombre limpio de comercios desconocidos. */
  aiLookupConsent?: 'unset' | 'accepted' | 'declined';
  /** Reglas locales aprendidas de comercios ("Recordar siempre"). */
  merchantRules?: MerchantRule[];
  /** Perfiles de cuentas bancarias recordadas para deduplicación inteligente entre importaciones. */
  bankAccounts?: BankAccountProfile[];
  categoryBudgets: Partial<Record<ExpenseCategory, number>>;
  jointAccount: JointAccountConfig;
}

export type MoodId = string;

export interface UserMood {
  moodId: MoodId;
  moodIds: MoodId[];
  note: string;
  updatedAt: string;
}

export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type CycleStage = 'regular' | 'perimenopause' | 'menopause' | 'paused';

export type CycleSymptomId =
  | 'colicos'
  | 'fatiga'
  | 'antojos'
  | 'hinchazon'
  | 'dolor_cabeza'
  | 'piel_sensible'
  | 'buen_humor'
  | 'energia'
  | 'sensible'
  | 'sofocos'
  | 'sudoracion_nocturna'
  | 'insomnio'
  | 'niebla_mental'
  | 'sequedad'
  | 'dolor_articular'
  | 'revision_medica';

export type CycleFlowLevel = 'spotting' | 'light' | 'medium' | 'heavy';

export type IntimateTone = 'soft' | 'sensual' | 'bold';
export type IntimateDesireLevel = 'rest' | 'cuddles' | 'open' | 'high';

export interface IntimateConfig {
  enabled: boolean;
  tone: IntimateTone;
  discreetMode: boolean;
  shareSignal: boolean;
}

export interface CycleDailyLog {
  date: string; // YYYY-MM-DD
  symptoms: CycleSymptomId[];
  note: string;
  isPeriodDay?: boolean;
  flowLevel?: CycleFlowLevel;
  desireLevel?: IntimateDesireLevel;
}

export interface CyclePeriodRecord {
  id: string;
  startDate: string; // YYYY-MM-DD
  lengthDays?: number; // Duración del ciclo completo (15..60)
  endDate?: string; // YYYY-MM-DD (último día de sangrado)
  periodDays?: number; // Duración real del sangrado (1..15)
}

export interface CyclePrivacy {
  shareSymptoms: boolean;
  shareNotes: boolean;
}

export interface CycleConfig {
  enabled: boolean;
  stage?: CycleStage;
  ownerId: UserId;
  lastPeriodStart: string; // YYYY-MM-DD
  cycleLength: number; // e.g., 28
  periodLength: number; // e.g., 5
  privacy: CyclePrivacy;
  intimate?: IntimateConfig;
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
  recurrenceUnit?: RecurrenceUnit;
  recurrenceInterval?: number;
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

export type FutureProjectCategory =
  | 'viaje'
  | 'remodelacion'
  | 'compra'
  | 'hogar'
  | 'experiencia'
  | 'otro';

export type FutureProjectStatus =
  | 'exploring'
  | 'approved'
  | 'saving'
  | 'in_progress'
  | 'done'
  | 'discarded';

export type FutureProjectHorizon = 'soon' | 'this_year' | 'later';

export type ProjectVote = 'yes' | 'later' | 'no';

export interface ProjectNoteItem {
  id: string;
  text: string;
  by: UserId;
}

export interface ProjectChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ProjectLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface FutureProject {
  id: string;
  title: string;
  category: FutureProjectCategory;
  emoji: string;
  status: FutureProjectStatus;
  horizon: FutureProjectHorizon;
  description: string;
  budgetMin?: number;
  budgetIdeal?: number;
  savedAmount: number;
  monthlyTarget?: number;
  votes: Partial<Record<UserId, ProjectVote>>;
  pros: ProjectNoteItem[];
  cons: ProjectNoteItem[];
  checklist: ProjectChecklistItem[];
  links: ProjectLinkItem[];
  mapsUrl?: string;
  placeName?: string;
  targetDate?: string; // YYYY-MM-DD
  createdBy: UserId;
  createdAt: string;
  updatedAt: string;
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
  loans: FinanceLoan[];
  importantDates: ImportantDate[];
  bucketList: BucketItem[];
  futureProjects: FutureProject[];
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
