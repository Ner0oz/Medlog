import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSelfSubjectIdCached } from './selfSubjectIdCache';

const KEY = 'selected_subject_id';

export async function setSelectedSubjectId(id: string | null) {
  if (id) await AsyncStorage.setItem(KEY, id);
  else await AsyncStorage.removeItem(KEY);
}

export async function getSelectedSubjectId(): Promise<string | null> {
  return (await AsyncStorage.getItem(KEY)) || null;
}

/** NEW: clear the saved selection */
export async function clearSelectedSubjectId(): Promise<void> {
  try { await AsyncStorage.removeItem(KEY); } catch {}
}

/** Resolve subjectId priority: explicit → saved selection → self */
export async function resolveActiveSubjectId(explicit?: string | null) {
  if (explicit) return explicit;
  const saved = await getSelectedSubjectId();
  if (saved) return saved;
  return await getSelfSubjectIdCached();
}
