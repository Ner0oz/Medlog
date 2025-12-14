// services/subjectSelection.ts
import { getSelfSubjectIdCached } from './selfSubjectIdCache';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'selected_subject_id';

export async function setSelectedSubjectId(id: string | null) {
  if (id) await AsyncStorage.setItem(KEY, id);
  else await AsyncStorage.removeItem(KEY);
}

export async function getSelectedSubjectId(): Promise<string | null> {
  return (await AsyncStorage.getItem(KEY)) || null;
}

/** Resolve subjectId in this priority:
 *  1) explicit param
 *  2) saved selection
 *  3) self
 */
export async function resolveActiveSubjectId(explicit?: string | null) {
  if (explicit) return explicit;
  const saved = await getSelectedSubjectId();
  if (saved) return saved;
  return await getSelfSubjectIdCached();
}
