// services/subjectSelection.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSelfSubjectIdCached } from './selfSubjectIdCache';

async function currentUserId(): Promise<string | null> {
  const raw = await AsyncStorage.getItem('auth_user');
  const u = raw ? JSON.parse(raw) : null;
  return u?.Id ?? u?.id ?? null;
}
const keyFor = (uid: string) => `selected_subject_id:${uid}`;

export async function setSelectedSubjectId(id: string | null) {
  const uid = await currentUserId();
  if (!uid) return;
  const K = keyFor(uid);
  if (id) await AsyncStorage.setItem(K, id);
  else await AsyncStorage.removeItem(K);
}

export async function getSelectedSubjectId(): Promise<string | null> {
  const uid = await currentUserId();
  if (!uid) return null;
  const K = keyFor(uid);
  return (await AsyncStorage.getItem(K)) || null;
}

export async function clearSelectedSubjectId() {
  const uid = await currentUserId();
  if (uid) {
    await AsyncStorage.removeItem(keyFor(uid));
    return;
  }
  const keys = await AsyncStorage.getAllKeys();
  const hits = keys.filter(k => k.startsWith('selected_subject_id:'));
  if (hits.length) await AsyncStorage.multiRemove(hits);
}

/** priority: explicit → per-user saved → per-user self */
export async function resolveActiveSubjectId(explicit?: string | null) {
  if (explicit) return explicit;
  const saved = await getSelectedSubjectId();
  if (saved) return saved;
  return await getSelfSubjectIdCached();
}
