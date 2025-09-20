// services/api.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * ⚠️ IMPORTANT: حدّد الـ baseURL حسب بيئتك:
 * - iOS Simulator: http://localhost:5033
 * - Android Emulator (AVD): http://10.0.2.2:5033
 * - Expo على جهاز حقيقي: استبدل localhost بـ IP جهاز اللابتوب، مثل: http://192.168.1.50:5033
 */
const BASE_URL = "http://10.0.2.2:5033"; // عدّلها حسب حالتك

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 15000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

// يضيف Authorization Bearer تلقائياً إن وُجد توكن
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// معالجة أخطاء موحّدة
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // يمكنك إضافة لوجيك إضافي هنا (تجديد توكن..الخ)
    return Promise.reject(err);
  }
);
