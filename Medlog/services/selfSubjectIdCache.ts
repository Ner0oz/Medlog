// services/selfSubjectIdCache.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSelfSubject } from './subjects';

const KEY = 'self_subject_id';

// In-memory memo for this process
let MEMO: string | null | undefined; // undefined = not loaded yet
let inflight: Promise<string | null> | null = null;

/** Get self subject id with 3-tier cache: MEMO -> AsyncStorage -> API */
export async function getSelfSubjectIdCached(opts?: { force?: boolean }): Promise<string | null> {
  // 0) optional forced refresh
  if (opts?.force) {
    const res = await getSelfSubject(); // -> { id: string }
    const id = res?.id ?? null;
    MEMO = id;
    try { id ? await AsyncStorage.setItem(KEY, id) : await AsyncStorage.removeItem(KEY); } catch {}
    return id;
  }

  // 1) in-memory
  if (MEMO !== undefined) return MEMO;

  // 2) de-dupe concurrent callers
  if (inflight) return inflight;

  inflight = (async () => {
    // 3) AsyncStorage
    try {
      const stored = await AsyncStorage.getItem(KEY);
      if (stored) { MEMO = stored; return stored; }
    } catch {}

    // 4) API
    const res = await getSelfSubject();
    const id = res?.id ?? null;
    MEMO = id;
    try { id ? await AsyncStorage.setItem(KEY, id) : await AsyncStorage.removeItem(KEY); } catch {}
    return id;
  })();

  try { return await inflight; } finally { inflight = null; }
}

export async function setSelfSubjectIdCached(id: string | null) {
  MEMO = id ?? null;
  try { id ? await AsyncStorage.setItem(KEY, id) : await AsyncStorage.removeItem(KEY); } catch {}
}

export async function clearSelfSubjectIdCache() {
  MEMO = undefined;
  try { await AsyncStorage.removeItem(KEY); } catch {}
}
