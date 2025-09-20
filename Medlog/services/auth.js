// services/auth.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "./api";

/**
 * Sign up
 * body: { email, password }
 */
export async function signup({ email, password }) {
  const { data } = await api.post("/auth/signup", { email, password });
  return data; // غالباً يرجّع OK / رسالة
}

/**
 * Login
 * body: { email, password }
 * يحفظ JWT في AsyncStorage تحت المفتاح 'auth_token'
 */
export async function login({ email, password }) {
  const { data } = await api.post("/auth/login", { email, password });
  // توقّع أن الـ API يرجّع { token: "..." , user: {...} } أو نص
  const token = data?.token ?? data; // لو API يرجّع نص التوكن مباشرة
  if (!token) throw new Error("Login response does not contain a token.");
  await AsyncStorage.setItem("auth_token", token.toString());
  return data;
}

/** حذف التوكن وتسجيل الخروج */
export async function logout() {
  await AsyncStorage.removeItem("auth_token");
}

/** جلب التوكن (اختياري) */
export async function getToken() {
  return AsyncStorage.getItem("auth_token");
}
