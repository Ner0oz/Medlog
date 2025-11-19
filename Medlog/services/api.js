// services/api.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

<<<<<<< Updated upstream
/**
 * غيّر الـ BASE_URL حسب بيئتك:
 * - Android Emulator:  http://10.0.2.2:5033
 * - iOS Simulator:     http://localhost:5033
 * - جهاز حقيقي عبر Expo: http://IP-اللابتوب:5033
 */
const BASE_URL = "https://frozen-empire-remainder-paxil.trycloudflare.com";
=======
// ---- Base URL selection ----
// Devs can create services/api.local.js exporting { API_BASE_URL: "http://<LAN-IP>:5033" }
let LOCAL_BASE = null;
try {
  ({ API_BASE_URL: LOCAL_BASE } = require("./api.local"));
} catch { /* optional */ }

const DEFAULT_DEV = "http://192.168.1.107:5033"; 

// We commented out the old logic because 10.0.2.2 only works on Emulators, not physical phones.
// const DEFAULT_DEV =
//   Platform?.OS === "android" ? "http://10.0.2.2:5033" : "http://localhost:5033";

const BASE_URL = LOCAL_BASE ?? DEFAULT_DEV;
>>>>>>> Stashed changes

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
