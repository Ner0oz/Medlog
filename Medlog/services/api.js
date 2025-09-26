// services/api.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * غيّر الـ BASE_URL حسب بيئتك:
 * - Android Emulator:  http://10.0.2.2:5033
 * - iOS Simulator:     http://localhost:5033
 * - جهاز حقيقي عبر Expo: http://IP-اللابتوب:5033
 */
const BASE_URL = "https://morning-photograph-basketball-pressure.trycloudflare.com";

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 15000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
