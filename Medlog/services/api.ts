import axios, { isAxiosError } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { emit } from './events';
import { IS_DEMO, serverReady, serverStoppedAnswering, watchServer } from './server';

/**
 * Where the API is. Set EXPO_PUBLIC_API_URL for a hosted one. Otherwise it is expected on the computer that runs
 * `expo start`, whose address Expo already knows, so nobody has to type an IP address into the code.
 */
function findApi(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  const computer = Constants.expoConfig?.hostUri?.split(':')[0];
  if (Platform.OS === 'web' || !computer) return 'http://localhost:5033';
  // The Android emulator reaches the computer through its own address.
  return `http://${computer === 'localhost' || computer === '127.0.0.1' ? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost') : computer}:5033`;
}

export const API_ORIGIN = findApi();
export const api = axios.create({ baseURL: `${API_ORIGIN}/api/v1`, timeout: 15000 });
watchServer(API_ORIGIN);

let token: string | null = null;
export const setApiToken = (value: string | null) => { token = value; };
/** For uploads, which don't go through axios. */
export const authHeader = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

api.interceptors.request.use(async (config) => {
  await serverReady();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  const status = error?.response?.status;
  // No answer, or one from the host instead of our server. Reading again is safe. Changes are left for the user to repeat.
  if (isAxiosError(error) && error.config && (!status || status === 502 || status === 503 || status === 504)) {
    serverStoppedAnswering();
    const request = error.config as typeof error.config & { again?: boolean };
    if (IS_DEMO && request.method === 'get' && !request.again) return api.request({ ...request, again: true } as typeof request);
  }
  // Only the token in use now counts: a late answer to an older request must not end a new session.
  const sent = String(error?.config?.headers?.Authorization ?? '');
  if (error?.response?.status === 401 && token && sent === `Bearer ${token}`) emit('session:expired', {});
  return Promise.reject(error);
});

/** What to tell the user when a request fails. The server's own messages are in English, so known statuses get Arabic ones. */
export function describeError(error: unknown, byStatus: Record<number, string> = {}): string {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status && byStatus[status]) return byStatus[status];
  if (isAxiosError(error) && !error.response) return 'تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.';
  if (status === 401) return 'انتهت الجلسة. سجّل الدخول مرة أخرى.';
  if (status === 403) return 'لا تملك صلاحية الوصول إلى هذا السجل.';
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
