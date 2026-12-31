const QUEUE_KEY = 'nexo_offline_queue_v1';

export type SyncOpName =
  | 'UPDATE_HOUSEHOLD_SETTINGS'
  | 'MERGE_FINANCE_PREFS'
  | 'UPDATE_HOUSEHOLD_FLAGS'
  | 'UPSERT_DEPENDENT'
  | 'DELETE_DEPENDENT'
  | 'UPSERT_CARE_TASK'
  | 'DELETE_CARE_TASK'
  | 'UPDATE_MEMBER_PREFS'
  | 'UPDATE_PROFILE'
  | 'UPSERT_QUESTION_ANSWER'
  | 'UPSERT_MOOD'
  | 'UPSERT_SHOPPING_ITEM'
  | 'DELETE_SHOPPING_ITEM'
  | 'UPSERT_EXPENSE'
  | 'DELETE_EXPENSE'
  | 'UPSERT_RECURRING_EXPENSE'
  | 'DELETE_RECURRING_EXPENSE'
  | 'UPSERT_CONTRIBUTION'
  | 'DELETE_CONTRIBUTION'
  | 'UPSERT_LOAN'
  | 'DELETE_LOAN'
  | 'UPSERT_IMPORTANT_DATE'
  | 'DELETE_IMPORTANT_DATE'
  | 'UPSERT_BUCKET_ITEM'
  | 'DELETE_BUCKET_ITEM'
  | 'UPSERT_FUTURE_PROJECT'
  | 'DELETE_FUTURE_PROJECT'
  | 'UPSERT_MATCH_IDEA'
  | 'UPDATE_CYCLE_CONFIG'
  | 'UPSERT_CYCLE_PERIOD'
  | 'UPSERT_CYCLE_PERIOD_DAY'
  | 'UPSERT_CYCLE_SYMPTOMS'
  | 'UPSERT_CYCLE_NOTE'
  | 'UPSERT_CYCLE_INTIMATE';

export interface QueuedSyncOp {
  id: string;
  householdId: string;
  op: SyncOpName;
  payload: Record<string, unknown>;
  createdAt: string;
}

function readAll(): QueuedSyncOp[] {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedSyncOp[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: QueuedSyncOp[]): void {
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Silencioso si el almacenamiento está lleno o restringido
  }
}

export function enqueueOp(
  householdId: string,
  op: SyncOpName,
  payload: Record<string, unknown>
): QueuedSyncOp {
  const entry: QueuedSyncOp = {
    id: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    householdId,
    op,
    payload,
    createdAt: new Date().toISOString(),
  };
  const next = [...readAll(), entry];
  writeAll(next);
  return entry;
}

export function listOps(householdId?: string): QueuedSyncOp[] {
  const all = readAll();
  return householdId ? all.filter((item) => item.householdId === householdId) : all;
}

export function removeOp(id: string): void {
  writeAll(readAll().filter((item) => item.id !== id));
}

export function clearOpsForHousehold(householdId: string): void {
  writeAll(readAll().filter((item) => item.householdId !== householdId));
}

export function countOpsForHousehold(householdId: string): number {
  return listOps(householdId).length;
}
