// services/subjectSelection.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSelfSubjectIdCached } from './selfSubjectIdCache';

const KEY = 'selected_subject_id';

export async function setSelectedSubjectId(id: string | null) {
  if (!id) { await AsyncStorage.removeItem(KEY); return; }
  await AsyncStorage.setItem(KEY, id);
}

export async function getSelectedSubjectId(): Promise<string | null> {
  return (await AsyncStorage.getItem(KEY)) ?? null;
}

export async function clearSelectedSubjectId() {
  await AsyncStorage.removeItem(KEY);
}

/** Resolve the subject id in this priority:
 *  1) route param (if provided)
 *  2) saved selection in storage
 *  3) self subject id (API/cache)
 */
export async function resolveSubjectId(priorityParam?: string | null): Promise<string | null> {
  if (priorityParam && String(priorityParam).length > 0) return priorityParam;
  const saved = await getSelectedSubjectId();
  if (saved) return saved;
  return await getSelfSubjectIdCached();
}
