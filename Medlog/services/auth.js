// services/auth.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';

function setAuthHeader(token) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export async function signup({ email, password, firstName, lastName, dob, phone }) {
  // dob must be "YYYY-MM-DD"
  const { data } = await api.post('/auth/signup', { email: email?.trim(), password, firstName, lastName, dob, phone });

  const token =
    data?.accessToken ||
    data?.token ||
    (typeof data === 'string' ? data : null);

  if (!token) throw new Error('لم يتم استلام رمز الدخول من الخادم.');

  await AsyncStorage.multiSet([
    ['auth_token', String(token)],
    ['auth_user', JSON.stringify(data?.user ?? null)],
    ['auth_profile', JSON.stringify(data?.profile ?? null)],
  ]);
  setAuthHeader(token);

  return data; // contains { accessToken, user, profile }
}

// If you still keep login for existing users, you can leave it as-is.
// export async function login({ email, password }) { ... }
export async function logout() {
  await AsyncStorage.multiRemove(['auth_token', 'auth_user', 'auth_profile']);
  setAuthHeader(null);
}

export async function bootstrapAuthHeader() {
  const token = await AsyncStorage.getItem('auth_token');
  setAuthHeader(token);
  return token;
}
