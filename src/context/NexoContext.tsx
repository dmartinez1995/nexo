import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import { storage } from '../services/storage';
import { NexoContext, type NexoContextValue } from './useNexo';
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

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type Action =
  | { type: 'SET_ACTIVE_USER'; userId: UserId }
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
  | { type: 'REPLACE_STATE'; state: NexoState };

function nexoReducer(state: NexoState, action: Action): NexoState {
  switch (action.type) {
    case 'SET_ACTIVE_USER':
      return { ...state, activeUserId: action.userId };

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
      return {
        ...state,
        shopping: [action.item, ...state.shopping],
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
      return {
        ...state,
        shopping: state.shopping.filter((item) => item.id !== action.id),
      };

    case 'ADD_EXPENSE':
      return {
        ...state,
        expenses: [action.expense, ...state.expenses],
      };

    case 'UPDATE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.map((exp) =>
          exp.id === action.id ? { ...exp, ...action.patch } : exp
        ),
      };

    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter((exp) => exp.id !== action.id),
      };

    case 'ADD_DATE':
      return {
        ...state,
        importantDates: [...state.importantDates, action.item],
      };

    case 'UPDATE_DATE':
      return {
        ...state,
        importantDates: state.importantDates.map((d) =>
          d.id === action.id ? { ...d, ...action.patch } : d
        ),
      };

    case 'DELETE_DATE':
      return {
        ...state,
        importantDates: state.importantDates.filter((d) => d.id !== action.id),
      };

    case 'ADD_BUCKET':
      return {
        ...state,
        bucketList: [action.item, ...state.bucketList],
      };

    case 'UPDATE_BUCKET':
      return {
        ...state,
        bucketList: state.bucketList.map((b) =>
          b.id === action.id ? { ...b, ...action.patch } : b
        ),
      };

    case 'DELETE_BUCKET':
      return {
        ...state,
        bucketList: state.bucketList.filter((b) => b.id !== action.id),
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
      return {
        ...state,
        matchIdeas: [action.item, ...state.matchIdeas],
      };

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
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.patch,
        },
      };

    case 'UPDATE_CYCLE':
      return {
        ...state,
        settings: {
          ...state.settings,
          cycle: {
            ...state.settings.cycle,
            ...action.patch,
          },
        },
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

  // Persistir automáticamente cada cambio en localStorage
  useEffect(() => {
    storage.save(state);
  }, [state]);

  // Aplicar modo oscuro a <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, opts?: { emoji?: string; tone?: ToastMessage['tone'] }) => {
      const id = createId('toast');
      const next: ToastMessage = { id, text, emoji: opts?.emoji, tone: opts?.tone ?? 'neutral' };
      setToasts((prev) => [...prev.slice(-2), next]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const setActiveUser = useCallback(
    (userId: UserId) => {
      dispatch({ type: 'SET_ACTIVE_USER', userId });
      const user = state.users[userId];
      pushToast(`Vista cambiada a ${user.name} (${user.roleLabel})`, {
        emoji: user.avatarEmoji,
        tone: 'accent',
      });
    },
    [pushToast, state.users]
  );

  const toggleActiveUser = useCallback(() => {
    const next: UserId = state.activeUserId === 'A' ? 'B' : 'A';
    setActiveUser(next);
  }, [setActiveUser, state.activeUserId]);

  const setMood = useCallback(
    (userId: UserId, moodId: MoodId, note: string) => {
      dispatch({ type: 'SET_MOOD', userId, moodId, note: note.trim() });
      pushToast('Estado de ánimo actualizado', { emoji: '✨', tone: 'success' });
    },
    [pushToast]
  );

  const toggleShoppingItem = useCallback(
    (id: string) => {
      const target = state.shopping.find((item) => item.id === id);
      if (!target) return;
      dispatch({ type: 'TOGGLE_SHOPPING_ITEM', id, userId: state.activeUserId });
      const actor = state.users[state.activeUserId].name;
      if (!target.inCart) {
        pushToast(`${actor} añadió ${target.name} a la lista`, {
          emoji: target.emoji,
          tone: 'accent',
        });
      } else {
        pushToast(`${target.name} movido a despensa`, {
          emoji: '✓',
          tone: 'success',
        });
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
      pushToast(`${actor} añadió ${item.name}`, { emoji: item.emoji, tone: 'accent' });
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
      pushToast('Producto eliminado', { tone: 'neutral' });
    },
    [pushToast]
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
        input.isSettlement ? '¡Cuentas saldadas!' : `Gasto guardado: ${input.title}`,
        { emoji: input.isSettlement ? '🤝' : '💶', tone: 'success' }
      );
    },
    [pushToast]
  );

  const updateExpense = useCallback((id: string, patch: Partial<Omit<Expense, 'id'>>) => {
    dispatch({ type: 'UPDATE_EXPENSE', id, patch });
    pushToast('Gasto actualizado', { tone: 'success' });
  }, [pushToast]);

  const deleteExpense = useCallback((id: string) => {
    dispatch({ type: 'DELETE_EXPENSE', id });
    pushToast('Gasto eliminado', { tone: 'neutral' });
  }, [pushToast]);

  const addImportantDate = useCallback(
    (input: Omit<ImportantDate, 'id'>) => {
      dispatch({ type: 'ADD_DATE', item: { ...input, id: createId('date') } });
      pushToast('Fecha añadida', { emoji: input.emoji, tone: 'success' });
    },
    [pushToast]
  );

  const updateImportantDate = useCallback(
    (id: string, patch: Partial<Omit<ImportantDate, 'id'>>) => {
      dispatch({ type: 'UPDATE_DATE', id, patch });
      pushToast('Fecha actualizada', { tone: 'success' });
    },
    [pushToast]
  );

  const deleteImportantDate = useCallback((id: string) => {
    dispatch({ type: 'DELETE_DATE', id });
    pushToast('Fecha eliminada', { tone: 'neutral' });
  }, [pushToast]);

  const addBucketItem = useCallback(
    (input: { title: string; category: BucketCategory; emoji: string }) => {
      dispatch({
        type: 'ADD_BUCKET',
        item: {
          id: createId('bkt'),
          title: input.title.trim(),
          category: input.category,
          emoji: input.emoji,
          completed: false,
          createdBy: state.activeUserId,
          createdAt: new Date().toISOString(),
        },
      });
      pushToast('Idea añadida a la Bucket List', { emoji: input.emoji, tone: 'success' });
    },
    [pushToast, state.activeUserId]
  );

  const updateBucketItem = useCallback((id: string, patch: Partial<Omit<BucketItem, 'id'>>) => {
    dispatch({ type: 'UPDATE_BUCKET', id, patch });
  }, []);

  const deleteBucketItem = useCallback((id: string) => {
    dispatch({ type: 'DELETE_BUCKET', id });
    pushToast('Idea eliminada', { tone: 'neutral' });
  }, [pushToast]);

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
      pushToast('¡Match guardado en Bucket List!', { emoji: '💛', tone: 'success' });
    },
    [pushToast, state.activeUserId]
  );

  const addMatchIdea = useCallback(
    (input: { title: string; description: string; category: MatchCategory; emoji: string }) => {
      const item: MatchIdea = {
        id: createId('m'),
        title: input.title.trim(),
        description: input.description.trim() || 'Una idea propuesta para disfrutar juntos.',
        category: input.category,
        emoji: input.emoji,
        votes: { [state.activeUserId]: 'like' },
      };
      dispatch({ type: 'ADD_MATCH_IDEA', item });
      pushToast('Propuesta añadida con tu «Me gusta»', { emoji: input.emoji, tone: 'accent' });
    },
    [pushToast, state.activeUserId]
  );

  const updateUserName = useCallback((userId: UserId, name: string) => {
    dispatch({ type: 'UPDATE_USER_NAME', userId, name });
  }, []);

  const updateUserFavorites = useCallback((userId: UserId, patch: Partial<UserFavorites>) => {
    dispatch({ type: 'UPDATE_USER_FAVORITES', userId, patch });
    pushToast('Favoritos guardados', { emoji: '💛', tone: 'success' });
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<Omit<AppSettings, 'cycle'>>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  }, []);

  const updateCycle = useCallback((patch: Partial<CycleConfig>) => {
    dispatch({ type: 'UPDATE_CYCLE', patch });
    pushToast('Ciclo actualizado', { emoji: '🌙', tone: 'success' });
  }, [pushToast]);

  const exportBackup = useCallback(() => storage.exportJson(state), [state]);

  const importBackup = useCallback(
    (raw: string) => {
      const next = storage.importJson(raw);
      dispatch({ type: 'REPLACE_STATE', state: next });
      pushToast('Copia de seguridad restaurada', { emoji: '📦', tone: 'success' });
    },
    [pushToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = storage.reset();
    dispatch({ type: 'REPLACE_STATE', state: fresh });
    pushToast('Datos de prueba restaurados', { emoji: '🔄', tone: 'neutral' });
  }, [pushToast]);

  const activeUser = state.users[state.activeUserId];
  const partnerUser = state.users[state.activeUserId === 'A' ? 'B' : 'A'];

  const value = useMemo<NexoContextValue>(
    () => ({
      state,
      activeUser,
      partnerUser,
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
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
      exportBackup,
      importBackup,
      resetAllData,
    }),
    [
      state,
      activeUser,
      partnerUser,
      toasts,
      pushToast,
      dismissToast,
      setActiveUser,
      toggleActiveUser,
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
      exportBackup,
      importBackup,
      resetAllData,
    ]
  );

  return <NexoContext.Provider value={value}>{children}</NexoContext.Provider>;
}
