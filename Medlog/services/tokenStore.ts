import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'auth_token';
const inBrowser = Platform.OS === 'web';

// The sign-in token opens a health record, so phones keep it in the Keychain or Keystore. Browsers have neither.
export async function readToken(): Promise<string | null> {
  if (inBrowser) return AsyncStorage.getItem(KEY);
  // Earlier versions kept it in plain storage. Those users sign in once more.
  await AsyncStorage.removeItem(KEY);
  return SecureStore.getItemAsync(KEY);
}

export const writeToken = (token: string) => (inBrowser ? AsyncStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token));
export const deleteToken = () => (inBrowser ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));
