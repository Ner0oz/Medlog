import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSelfSubject } from './subjects';

// The id of the user's own health record. It never changes, so it is asked for once and kept for offline use.
const KEY = 'self_subject_id';
let known: Promise<string> | null = null;

async function find(): Promise<string> {
  const stored = await AsyncStorage.getItem(KEY);
  if (stored) return stored;
  const { id } = await getSelfSubject();
  await AsyncStorage.setItem(KEY, id);
  return id;
}

export function getSelfSubjectIdCached(): Promise<string> {
  const current = (known ??= find());
  // A failed request must not be remembered.
  current.catch(() => { if (known === current) known = null; });
  return current;
}

export async function clearSelfSubjectIdCache() {
  known = null;
  await AsyncStorage.removeItem(KEY);
}
