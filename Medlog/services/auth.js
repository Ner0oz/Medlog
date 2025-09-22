// services/auth.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';

function setAuthHeader(token) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

function extractToken(data) {
  return (
    data?.accessToken ||
    data?.token ||
    data?.jwt ||
    data?.result?.accessToken ||
    (typeof data === 'string' ? data : null)
  );
}

export async function signup({ email, password }) {
  const { data } = await api.post('/auth/signup', { email: email?.trim(), password });
  return data;
}

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email: email?.trim(), password });
  // ...

  const token = extractToken(data);
  if (!token) throw new Error('لم يتم استلام رمز الدخول من الخادم.');

  await AsyncStorage.multiSet([
    ['auth_token', String(token)],
    ['auth_user', JSON.stringify(data?.user ?? null)],
  ]);
  setAuthHeader(token);

  return data;
}

export async function logout() {
  await AsyncStorage.multiRemove(['auth_token', 'auth_user']);
  setAuthHeader(null);
}

export async function getToken() {
  return AsyncStorage.getItem('auth_token');
}

export async function bootstrapAuthHeader() {
  const token = await AsyncStorage.getItem('auth_token');
  setAuthHeader(token);
  return token;
}
