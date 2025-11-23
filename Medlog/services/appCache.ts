import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAllAvatarCache } from './avatarCache';
import { clearSelfSubjectIdCache } from './selfSubjectIdCache';
import { clearDependentsCache } from "./dependentsCache"
import { clearSelectedSubjectId } from '../services/subjectSelection';

const AS_KEYS = [
  'auth_token',
  'auth_user',
  'auth_profile',
  'account_health_basics', // your STORAGE_KEY in AccountScreen
  'self_subject_id',
];

export async function clearAllAppData() {
  try { await AsyncStorage.multiRemove(AS_KEYS); } catch {}
  try { await clearAllAvatarCache(); } catch {}
  try { await clearSelfSubjectIdCache(); } catch {}
  try { await clearDependentsCache(); } catch {}
  try { await clearSelectedSubjectId(); } catch{}
}
