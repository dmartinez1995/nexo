import { createInitialState } from '../data/mockData';
import type { NexoState } from '../types/nexo';

export const STORAGE_KEY = 'nexo_state_v1';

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

  const rawMoods = isRecord(raw.moods) ? raw.moods : {};
  const moodA = isRecord(rawMoods.A) ? { ...fallback.moods.A, ...rawMoods.A } : fallback.moods.A;
  const moodB = isRecord(rawMoods.B) ? { ...fallback.moods.B, ...rawMoods.B } : fallback.moods.B;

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

  return {
    version: 1,
    activeUserId,
    users: {
      A: mergeUser('A', rawUserA),
      B: mergeUser('B', rawUserB),
    },
    moods: {
      A: moodA,
      B: moodB,
    },
    shopping: Array.isArray(raw.shopping) ? (raw.shopping as NexoState['shopping']) : fallback.shopping,
    expenses: Array.isArray(raw.expenses) ? (raw.expenses as NexoState['expenses']) : fallback.expenses,
    importantDates: Array.isArray(raw.importantDates)
      ? (raw.importantDates as NexoState['importantDates'])
      : fallback.importantDates,
    bucketList: Array.isArray(raw.bucketList)
      ? (raw.bucketList as NexoState['bucketList'])
      : fallback.bucketList,
    matchIdeas: Array.isArray(raw.matchIdeas)
      ? (raw.matchIdeas as NexoState['matchIdeas'])
      : fallback.matchIdeas,
    settings: {
      darkMode: Boolean(rawSettings.darkMode),
      defaultSplitPercentA: defaultSplit,
      cycle: {
        enabled: typeof rawCycle.enabled === 'boolean' ? rawCycle.enabled : fallback.settings.cycle.enabled,
        ownerId: rawCycle.ownerId === 'A' ? 'A' : 'B',
        lastPeriodStart:
          typeof rawCycle.lastPeriodStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawCycle.lastPeriodStart)
            ? rawCycle.lastPeriodStart
            : fallback.settings.cycle.lastPeriodStart,
        cycleLength,
        periodLength,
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
        return initial;
      }
      const parsed: unknown = JSON.parse(saved);
      return normalizeState(parsed);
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
