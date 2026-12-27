import { createContext, useContext } from 'react';
import type {
  AppSettings,
  BucketCategory,
  BucketItem,
  CycleConfig,
  Expense,
  ImportantDate,
  MatchCategory,
  MatchIdea,
  MoodId,
  NexoState,
  ShoppingCategory,
  ShoppingItem,
  ToastMessage,
  UserFavorites,
  UserId,
} from '../types/nexo';

export interface NexoContextValue {
  state: NexoState;
  activeUser: NexoState['users'][UserId];
  partnerUser: NexoState['users'][UserId];
  toasts: ToastMessage[];
  pushToast: (text: string, opts?: { emoji?: string; tone?: ToastMessage['tone'] }) => void;
  dismissToast: (id: string) => void;
  setActiveUser: (userId: UserId) => void;
  toggleActiveUser: () => void;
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
  addBucketItem: (input: { title: string; category: BucketCategory; emoji: string }) => void;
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
