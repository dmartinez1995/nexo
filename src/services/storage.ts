import { createInitialState } from '../data/mockData';
import { normalizeShoppingCategory } from '../data/shoppingCategories';
import type { Locale, NexoState, QuestionAnswer } from '../types/nexo';
import { normalizeJointAccount } from '../utils/finance';

export const STORAGE_KEY = 'nexo_state_v1';
const CYCLE_SHARE_MIGRATION_KEY = 'nexo_v7_cycle_share_migrated';
const CATALOG_V3_MIGRATION_KEY = 'nexo_catalog_v3_migrated';

const LEGACY_QUESTION_ID_MAP: Record<string, string> = {
  'q-coffee-drink': 'q-coffee-order',
  'q-flowers-or-detail': 'q-small-detail',
};

function normalizeQuestionAnswers(rawList: unknown, fallback: QuestionAnswer[]): QuestionAnswer[] {
  if (!Array.isArray(rawList)) return fallback;
  const seen = new Set<string>();
  const result: QuestionAnswer[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as QuestionAnswer;
    if (typeof entry.questionId !== 'string') continue;
    const mappedId = LEGACY_QUESTION_ID_MAP[entry.questionId] ?? entry.questionId;
    if (seen.has(mappedId)) continue;
    seen.add(mappedId);
    result.push(mappedId === entry.questionId ? entry : { ...entry, questionId: mappedId });
  }
  return result;
}

/**
 * Interfaz preparada para sustituir fácilmente `localStorage` por Supabase/Firebase
 * sin acoplar el resto de la aplicación al motor de persistencia.
 */
export interface StorageAdapter {
  load(): NexoState;
  save(state: NexoState): void;
  exportJson(state: NexoState): string;
  importJson(raw: string): NexoState;
  reset(): NexoState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeLocale(value: unknown, fallback: Locale): Locale {
  if (value === 'es-VE' || value === 'es-ES' || value === 'en') return value;
  return fallback;
}

/**
 * Mezcla segura con el estado inicial por defecto para tolerar backups antiguos
 * o campos nuevos añadidos en futuras versiones.
 */
export function normalizeState(raw: unknown): NexoState {
  const fallback = createInitialState();
  if (!isRecord(raw)) return fallback;

  const activeUserId = raw.activeUserId === 'B' ? 'B' : 'A';
  const rawUsers = isRecord(raw.users) ? raw.users : {};
  const rawUserA = isRecord(rawUsers.A) ? rawUsers.A : {};
  const rawUserB = isRecord(rawUsers.B) ? rawUsers.B : {};

  const mergeUser = (id: 'A' | 'B', src: Record<string, unknown>) => {
    const base = fallback.users[id];
    const srcFav = isRecord(src.favorites) ? src.favorites : {};
    const name = typeof src.name === 'string' && src.name.trim() ? src.name.trim() : base.name;
    return {
      ...base,
      ...src,
      id,
      name,
      initial: name.charAt(0).toUpperCase(),
      favorites: {
        ...base.favorites,
        ...srcFav,
        giftIdeas: Array.isArray(srcFav.giftIdeas)
          ? srcFav.giftIdeas.filter((g): g is string => typeof g === 'string')
          : base.favorites.giftIdeas,
      },
    };
  };

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const rawCycle = isRecord(rawSettings.cycle) ? rawSettings.cycle : {};
  const rawAuth = isRecord(raw.auth) ? raw.auth : {};
  const rawQA = isRecord(raw.questionAnswers) ? raw.questionAnswers : {};

  const rawMoods = isRecord(raw.moods) ? raw.moods : {};
  const normalizeMood = (fallbackMood: NexoState['moods']['A'], src: unknown) => {
    if (!isRecord(src)) return fallbackMood;
    const moodId =
      typeof src.moodId === 'string' && src.moodId.trim() ? src.moodId.trim() : fallbackMood.moodId;
    const rawIds = Array.isArray(src.moodIds)
      ? src.moodIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
    const moodIds = rawIds.length > 0 ? Array.from(new Set(rawIds)) : [moodId];
    return {
      ...fallbackMood,
      ...src,
      moodId: moodIds[0],
      moodIds,
      note: typeof src.note === 'string' ? src.note : fallbackMood.note,
      updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : fallbackMood.updatedAt,
    };
  };
  const moodA = normalizeMood(fallback.moods.A, rawMoods.A);
  const moodB = normalizeMood(fallback.moods.B, rawMoods.B);

  const defaultSplit =
    typeof rawSettings.defaultSplitPercentA === 'number' &&
    rawSettings.defaultSplitPercentA >= 0 &&
    rawSettings.defaultSplitPercentA <= 100
      ? Math.round(rawSettings.defaultSplitPercentA)
      : fallback.settings.defaultSplitPercentA;

  const cycleLength =
    typeof rawCycle.cycleLength === 'number' && rawCycle.cycleLength >= 20 && rawCycle.cycleLength <= 45
      ? Math.round(rawCycle.cycleLength)
      : fallback.settings.cycle.cycleLength;

  const periodLength =
    typeof rawCycle.periodLength === 'number' && rawCycle.periodLength >= 2 && rawCycle.periodLength <= 10
      ? Math.round(rawCycle.periodLength)
      : fallback.settings.cycle.periodLength;

  const hasSavedAuth = typeof rawAuth.isAuthenticated === 'boolean';
  // Si el usuario ya tenía datos v1 guardados, le mantenemos dentro con su demo para no bloquearlo
  const isV1Upgrade = !hasSavedAuth && (Array.isArray(raw.shopping) || Array.isArray(raw.expenses));

  const rawHousehold = isRecord(raw.household) ? raw.household : {};

  return {
    version: 8,
    activeUserId,
    auth: {
      ...fallback.auth,
      householdId: typeof rawAuth.householdId === 'string' ? rawAuth.householdId : undefined,
      householdName:
        typeof rawAuth.householdName === 'string' && rawAuth.householdName.trim()
          ? rawAuth.householdName
          : fallback.auth.householdName,
      inviteCode:
        typeof rawAuth.inviteCode === 'string' && rawAuth.inviteCode.trim()
          ? rawAuth.inviteCode
          : fallback.auth.inviteCode,
      inviteCodeCreatedAt:
        typeof rawAuth.inviteCodeCreatedAt === 'string'
          ? rawAuth.inviteCodeCreatedAt
          : fallback.auth.inviteCodeCreatedAt,
      isAuthenticated: hasSavedAuth ? Boolean(rawAuth.isAuthenticated) : isV1Upgrade,
      adminUserId: rawAuth.adminUserId === 'B' ? 'B' : 'A',
      accounts: Array.isArray(rawAuth.accounts)
        ? (rawAuth.accounts as NexoState['auth']['accounts'])
        : fallback.auth.accounts,
      lastQuestionPromptByUser: isRecord(rawAuth.lastQuestionPromptByUser)
        ? (rawAuth.lastQuestionPromptByUser as NexoState['auth']['lastQuestionPromptByUser'])
        : fallback.auth.lastQuestionPromptByUser,
      gdprAcceptedAt: typeof rawAuth.gdprAcceptedAt === 'string' ? rawAuth.gdprAcceptedAt : undefined,
    },
    household: {
      configured:
        typeof rawHousehold.configured === 'boolean'
          ? rawHousehold.configured
          : fallback.household.configured,
      hasPets:
        typeof rawHousehold.hasPets === 'boolean'
          ? rawHousehold.hasPets
          : fallback.household.hasPets,
      pets: Array.isArray(rawHousehold.pets)
        ? (rawHousehold.pets as NexoState['household']['pets'])
        : fallback.household.pets,
      hasKids:
        typeof rawHousehold.hasKids === 'boolean'
          ? rawHousehold.hasKids
          : fallback.household.hasKids,
      kids: Array.isArray(rawHousehold.kids)
        ? (rawHousehold.kids as NexoState['household']['kids'])
        : fallback.household.kids,
    },
    careTasks: Array.isArray(raw.careTasks)
      ? (raw.careTasks as NexoState['careTasks'])
      : fallback.careTasks,
    users: {
      A: mergeUser('A', rawUserA),
      B: mergeUser('B', rawUserB),
    },
    questionAnswers: {
      A: normalizeQuestionAnswers(rawQA.A, fallback.questionAnswers.A),
      B: normalizeQuestionAnswers(rawQA.B, fallback.questionAnswers.B),
    },
    moods: {
      A: moodA,
      B: moodB,
    },
    shopping: (() => {
      const rawList = Array.isArray(raw.shopping)
        ? (raw.shopping as NexoState['shopping'])
        : fallback.shopping;
      let shouldCleanLegacy = false;
      try {
        if (typeof window !== 'undefined' && !window.localStorage.getItem(CATALOG_V3_MIGRATION_KEY)) {
          shouldCleanLegacy = true;
          window.localStorage.setItem(CATALOG_V3_MIGRATION_KEY, '1');
        }
      } catch {
        // ignore storage errors
      }
      const cleaned = shouldCleanLegacy
        ? rawList.filter((item) => item.inCart || !item.id.startsWith('shop-'))
        : rawList;
      return cleaned.map((item) => ({
        ...item,
        category: normalizeShoppingCategory(item.category),
      }));
    })(),
    expenses: Array.isArray(raw.expenses) ? (raw.expenses as NexoState['expenses']) : fallback.expenses,
    recurringExpenses: Array.isArray(raw.recurringExpenses)
      ? (raw.recurringExpenses as NexoState['recurringExpenses'])
      : fallback.recurringExpenses,
    contributions: Array.isArray(raw.contributions)
      ? (raw.contributions as NexoState['contributions'])
      : fallback.contributions,
    loans: Array.isArray(raw.loans) ? (raw.loans as NexoState['loans']) : fallback.loans,
    importantDates: Array.isArray(raw.importantDates)
      ? (raw.importantDates as NexoState['importantDates'])
      : fallback.importantDates,
    bucketList: Array.isArray(raw.bucketList)
      ? (raw.bucketList as NexoState['bucketList'])
      : fallback.bucketList,
    matchIdeas: Array.isArray(raw.matchIdeas)
      ? (raw.matchIdeas as NexoState['matchIdeas'])
      : fallback.matchIdeas,
    futureProjects: Array.isArray(raw.futureProjects)
      ? (raw.futureProjects as NexoState['futureProjects'])
      : [],
    settings: {
      locale: normalizeLocale(rawSettings.locale, fallback.settings.locale),
      darkMode: Boolean(rawSettings.darkMode),
      defaultSplitPercentA: defaultSplit,
      customStores: Array.isArray(rawSettings.customStores)
        ? rawSettings.customStores.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : fallback.settings.customStores,
      finance: isRecord(rawSettings.finance)
        ? {
            discreetMode: Boolean(rawSettings.finance.discreetMode),
            prorateCostco: Boolean(rawSettings.finance.prorateCostco),
            showFinanceTab:
              typeof rawSettings.finance.showFinanceTab === 'boolean'
                ? rawSettings.finance.showFinanceTab
                : true,
            financeMode:
              rawSettings.finance.financeMode === 'personal_only' ||
              rawSettings.finance.financeMode === 'simple_personal' ||
              rawSettings.finance.financeMode === 'joint_and_personal'
                ? rawSettings.finance.financeMode
                : 'joint_and_personal',
            setupCompleted: Boolean(rawSettings.finance.setupCompleted),
            aiLookupConsent:
              rawSettings.finance.aiLookupConsent === 'accepted' ||
              rawSettings.finance.aiLookupConsent === 'declined'
                ? rawSettings.finance.aiLookupConsent
                : 'unset',
            merchantRules: Array.isArray(rawSettings.finance.merchantRules)
              ? (rawSettings.finance.merchantRules as NexoState['settings']['finance']['merchantRules'])
              : [],
            categoryBudgets: isRecord(rawSettings.finance.categoryBudgets)
              ? {
                  ...fallback.settings.finance.categoryBudgets,
                  ...(rawSettings.finance.categoryBudgets as NexoState['settings']['finance']['categoryBudgets']),
                }
              : fallback.settings.finance.categoryBudgets,
            jointAccount: normalizeJointAccount(
              isRecord(rawSettings.finance.jointAccount)
                ? (rawSettings.finance.jointAccount as Partial<NexoState['settings']['finance']['jointAccount']>)
                : undefined
            ),
          }
        : fallback.settings.finance,
      currency: isRecord(rawSettings.currency)
        ? {
            code:
              typeof rawSettings.currency.code === 'string' && rawSettings.currency.code.trim()
                ? rawSettings.currency.code.trim().toUpperCase().slice(0, 6)
                : fallback.settings.currency.code,
            symbol:
              typeof rawSettings.currency.symbol === 'string' && rawSettings.currency.symbol.trim()
                ? rawSettings.currency.symbol.trim().slice(0, 6)
                : fallback.settings.currency.symbol,
            position: rawSettings.currency.position === 'before' ? 'before' : 'after',
          }
        : fallback.settings.currency,
      notifications: isRecord(rawSettings.notifications)
        ? {
            enabled: Boolean(rawSettings.notifications.enabled),
            shoppingAlerts:
              typeof rawSettings.notifications.shoppingAlerts === 'boolean'
                ? rawSettings.notifications.shoppingAlerts
                : true,
            careReminders:
              typeof rawSettings.notifications.careReminders === 'boolean'
                ? rawSettings.notifications.careReminders
                : true,
            cycleAlerts:
              typeof rawSettings.notifications.cycleAlerts === 'boolean'
                ? rawSettings.notifications.cycleAlerts
                : true,
            questionPrompts:
              typeof rawSettings.notifications.questionPrompts === 'boolean'
                ? rawSettings.notifications.questionPrompts
                : true,
            planReminders:
              typeof rawSettings.notifications.planReminders === 'boolean'
                ? rawSettings.notifications.planReminders
                : true,
            questionFrequencyDays:
              typeof rawSettings.notifications.questionFrequencyDays === 'number' &&
              rawSettings.notifications.questionFrequencyDays >= 1
                ? Math.round(rawSettings.notifications.questionFrequencyDays)
                : 3,
          }
        : fallback.settings.notifications,
      cycle: {
        enabled: typeof rawCycle.enabled === 'boolean' ? rawCycle.enabled : fallback.settings.cycle.enabled,
        stage:
          rawCycle.stage === 'perimenopause' ||
          rawCycle.stage === 'menopause' ||
          rawCycle.stage === 'paused' ||
          rawCycle.stage === 'regular'
            ? rawCycle.stage
            : 'regular',
        ownerId: rawCycle.ownerId === 'A' ? 'A' : 'B',
        lastPeriodStart:
          typeof rawCycle.lastPeriodStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawCycle.lastPeriodStart)
            ? rawCycle.lastPeriodStart
            : fallback.settings.cycle.lastPeriodStart,
        cycleLength,
        periodLength,
        privacy: isRecord(rawCycle.privacy)
          ? {
              shareSymptoms:
                typeof rawCycle.privacy.shareSymptoms === 'boolean'
                  ? rawCycle.privacy.shareSymptoms
                  : fallback.settings.cycle.privacy.shareSymptoms,
              shareNotes:
                typeof rawCycle.privacy.shareNotes === 'boolean'
                  ? rawCycle.privacy.shareNotes
                  : fallback.settings.cycle.privacy.shareNotes,
            }
          : fallback.settings.cycle.privacy,
        intimate: isRecord(rawCycle.intimate)
          ? {
              enabled: Boolean(rawCycle.intimate.enabled),
              tone:
                rawCycle.intimate.tone === 'soft' ||
                rawCycle.intimate.tone === 'sensual' ||
                rawCycle.intimate.tone === 'bold'
                  ? rawCycle.intimate.tone
                  : 'sensual',
              discreetMode:
                typeof rawCycle.intimate.discreetMode === 'boolean'
                  ? rawCycle.intimate.discreetMode
                  : true,
              shareSignal:
                typeof rawCycle.intimate.shareSignal === 'boolean'
                  ? rawCycle.intimate.shareSignal
                  : true,
            }
          : { enabled: false, tone: 'sensual', discreetMode: true, shareSignal: true },
        dailyLogs: isRecord(rawCycle.dailyLogs)
          ? (rawCycle.dailyLogs as NexoState['settings']['cycle']['dailyLogs'])
          : fallback.settings.cycle.dailyLogs,
        periodHistory: Array.isArray(rawCycle.periodHistory)
          ? (rawCycle.periodHistory as NexoState['settings']['cycle']['periodHistory'])
          : fallback.settings.cycle.periodHistory,
      },
    },
  };
}

class LocalStorageAdapter implements StorageAdapter {
  load(): NexoState {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const initial = createInitialState();
        this.save(initial);
        try {
          window.localStorage.setItem(CYCLE_SHARE_MIGRATION_KEY, '1');
        } catch {
          // ignore
        }
        return initial;
      }
      const parsed: unknown = JSON.parse(saved);
      const loaded = normalizeState(parsed);
      try {
        if (!window.localStorage.getItem(CYCLE_SHARE_MIGRATION_KEY)) {
          loaded.settings.cycle.privacy.shareNotes = true;
          this.save(loaded);
          window.localStorage.setItem(CYCLE_SHARE_MIGRATION_KEY, '1');
        }
      } catch {
        // ignore
      }
      return loaded;
    } catch {
      return createInitialState();
    }
  }

  save(state: NexoState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Silencioso si el almacenamiento está lleno o restringido
    }
  }

  exportJson(state: NexoState): string {
    return JSON.stringify(state, null, 2);
  }

  importJson(raw: string): NexoState {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || (!parsed.users && !parsed.shopping && !parsed.expenses)) {
      throw new Error('El archivo no tiene el formato de copia de seguridad de Nexo.');
    }
    const normalized = normalizeState(parsed);
    this.save(normalized);
    return normalized;
  }

  reset(): NexoState {
    const initial = createInitialState();
    this.save(initial);
    return initial;
  }
}

export const storage: StorageAdapter = new LocalStorageAdapter();

// ---------------------------------------------------------------------------
// Caché local por hogar para Supabase + asistente de migración de una sola vez
// ---------------------------------------------------------------------------
const CLOUD_CACHE_PREFIX = 'nexo_cloud_cache_';
const MIGRATED_PREFIX = 'nexo_migrated_hh_';

export function loadCloudCache(householdId: string): NexoState | null {
  try {
    const raw = window.localStorage.getItem(`${CLOUD_CACHE_PREFIX}${householdId}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return normalizeState(parsed);
  } catch {
    return null;
  }
}

export function saveCloudCache(householdId: string, state: NexoState): void {
  try {
    window.localStorage.setItem(`${CLOUD_CACHE_PREFIX}${householdId}`, JSON.stringify(state));
  } catch {
    // Silencioso si el almacenamiento está lleno
  }
}

export function clearCloudCache(householdId: string): void {
  try {
    window.localStorage.removeItem(`${CLOUD_CACHE_PREFIX}${householdId}`);
  } catch {
    // Silencioso
  }
}

export function hasRawLocalSnapshot(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return false;
    return (
      (Array.isArray(parsed.shopping) && parsed.shopping.length > 0) ||
      (Array.isArray(parsed.expenses) && parsed.expenses.length > 0) ||
      (Array.isArray(parsed.importantDates) && parsed.importantDates.length > 0) ||
      (Array.isArray(parsed.bucketList) && parsed.bucketList.length > 0)
    );
  } catch {
    return false;
  }
}

export function readRawLocalSnapshot(): NexoState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function isHouseholdMigrated(householdId: string): boolean {
  try {
    return window.localStorage.getItem(`${MIGRATED_PREFIX}${householdId}`) === 'true';
  } catch {
    return false;
  }
}

export function markHouseholdMigrated(householdId: string): void {
  try {
    window.localStorage.setItem(`${MIGRATED_PREFIX}${householdId}`, 'true');
  } catch {
    // Silencioso
  }
}

