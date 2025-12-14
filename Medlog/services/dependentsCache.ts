import { fetchDependents, type DependentRow } from './dependents';

let MEMO: DependentRow[] | null | undefined; // undefined = never fetched
let LAST: number | null = null;

/** Fetch from API only when never loaded or stale; pass force=true to refetch now. */
export async function getDependentsCached(force = false, ttlMs = 60_000): Promise<DependentRow[]> {
  const now = Date.now();
  const stale = LAST == null || (now - (LAST ?? 0)) > ttlMs;

  if (force || MEMO === undefined || stale) {
    const rows = await fetchDependents();
    MEMO = rows;
    LAST = now;
    return rows;
  }

  return MEMO ?? [];
}

/** Update the cache manually (e.g., after linking/unlinking). */
export function setDependentsCache(rows: DependentRow[] | null) {
  MEMO = rows;
  LAST = rows ? Date.now() : null;
}

/** Clear on logout. */
export function clearDependentsCache() {
  MEMO = undefined;
  LAST = null;
}
