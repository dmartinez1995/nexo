export type UserId = 'A' | 'B';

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
  favorites: UserFavorites;
}

export interface UserFavorites {
  clothingSize: string;
  shoeSize: string;
  deliveryOrder: string;
  allergiesAndPrefs: string;
  giftIdeas: string[];
}

export type ShoppingCategory =
  | 'fruta_verdura'
  | 'lacteos'
  | 'despensa'
  | 'carniceria'
  | 'limpieza'
  | 'otros';

export interface ShoppingItem {
  id: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  note: string;
  inCart: boolean;
  addedBy: UserId;
  updatedAt: string;
}

export type ExpenseCategory =
  | 'supermercado'
  | 'alquiler'
  | 'suministros'
  | 'ocio'
  | 'otros';

export type SplitType = '50_50' | 'proportional' | '100_other';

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
  note?: string;
}

export type MoodId =
  | 'energia'
  | 'cansado'
  | 'estresado'
  | 'mimoso'
  | 'plan'
  | 'espacio';

export interface UserMood {
  moodId: MoodId;
  note: string;
  updatedAt: string;
}

export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export interface CycleConfig {
  enabled: boolean;
  ownerId: UserId;
  lastPeriodStart: string; // YYYY-MM-DD
  cycleLength: number; // e.g., 28
  periodLength: number; // e.g., 5
}

export interface ImportantDate {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  emoji: string;
  type: 'aniversario' | 'cumple' | 'viaje' | 'cita' | 'otro';
  recurringYearly: boolean;
  note?: string;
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

export interface AppSettings {
  darkMode: boolean;
  defaultSplitPercentA: number; // 0..100
  cycle: CycleConfig;
}

export interface NexoState {
  version: number;
  activeUserId: UserId;
  users: Record<UserId, UserProfile>;
  moods: Record<UserId, UserMood>;
  shopping: ShoppingItem[];
  expenses: Expense[];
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
}
