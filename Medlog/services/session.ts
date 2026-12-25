import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAxiosError } from 'axios';
import { api, setApiToken } from './api';
import { clearAvatars } from './avatars';
import { clearDependentsCache } from './dependentsCache';
import { clearMetricsCache } from './metricsCache';
import { cancelReminders } from './reminders';
import { clearSelfSubjectIdCache } from './selfSubjectIdCache';
import { clearSelectedSubjectId } from './subjectSelection';
import { deleteToken, readToken, writeToken } from './tokenStore';

export type Profile = { userId?: string; firstName?: string; lastName?: string; dob?: string; phone?: string; email?: string };
type SignInReply = { accessToken: string; user: { id: string; email: string }; profile?: Profile };

const USER_KEY = 'auth_user';
const PROFILE_KEY = 'auth_profile';

async function loadProfile(email?: string): Promise<Profile> {
  const { data } = await api.get<Profile>('/profile');
  const profile = { ...data, email };
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

async function begin(reply: SignInReply): Promise<Profile> {
  // Someone else may have used this phone before.
  await clearPersonalData();
  await writeToken(reply.accessToken);
  // A demo's address is only a placeholder, so it is never shown.
  const user = reply.user.email.endsWith('.invalid') ? { ...reply.user, email: '' } : reply.user;
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  setApiToken(reply.accessToken);
  return loadProfile(user.email);
}

export async function login(email: string, password: string) {
  return begin((await api.post<SignInReply>('/auth/login', { email: email.trim(), password })).data);
}

/** A private demo with made-up people. The server deletes it after a day. */
export async function startDemo() {
  return begin((await api.post<SignInReply>('/demo/sessions')).data);
}

export type NewAccount = { email: string; password: string; firstName: string; lastName: string; dob: string; phone: string };
export async function signUp(account: NewAccount) {
  return begin((await api.post<SignInReply>('/auth/signup', account)).data);
}

/** Continues the last session when the app opens. Returns null when the user has to sign in. */
export async function restoreSession(): Promise<Profile | null> {
  const token = await readToken();
  if (!token) return null;
  setApiToken(token);
  const user = JSON.parse((await AsyncStorage.getItem(USER_KEY)) ?? 'null') as SignInReply['user'] | null;
  try {
    return await loadProfile(user?.email);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      await endSession();
      return null;
    }
    // Offline: open with what is stored, and let each screen say that it can't load.
    return JSON.parse((await AsyncStorage.getItem(PROFILE_KEY)) ?? 'null') ?? { email: user?.email };
  }
}

export async function endSession() {
  await cancelReminders();
  setApiToken(null);
  await deleteToken();
  await clearPersonalData();
}

async function clearPersonalData() {
  // The chosen person is stored under the user's id, so this comes before removing the user.
  await clearSelectedSubjectId();
  await clearSelfSubjectIdCache();
  await clearMetricsCache();
  clearAvatars();
  clearDependentsCache();
  await AsyncStorage.multiRemove([USER_KEY, PROFILE_KEY]);
}
