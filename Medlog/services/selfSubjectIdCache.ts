// services/selfSubjectIdCache.ts
import { getSelfSubject } from './subjects';

let MEMO: string | null | undefined; // undefined = not loaded yet

export async function getSelfSubjectIdCached(): Promise<string | null> {
  if (MEMO !== undefined) return MEMO;               // cache hit (null is a valid value)
  const res = await getSelfSubject();
  MEMO = res?.id ?? null;
  return MEMO;
}

export function clearSelfSubjectIdCache() { MEMO = undefined; } // call on logout
