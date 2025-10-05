// services/api.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// ---- Base URL selection ----
// Devs can create services/api.local.js exporting { API_BASE_URL: "http://<LAN-IP>:5033" }
let LOCAL_BASE = null;
try {
  ({ API_BASE_URL: LOCAL_BASE } = require("./api.local"));
} catch { /* optional */ }

const DEFAULT_DEV =
  Platform?.OS === "android" ? "http://10.0.2.2:5033" : "http://localhost:5033";

const BASE_URL = LOCAL_BASE ?? DEFAULT_DEV;

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 15000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

// Endpoints that should NOT carry Authorization (avoid CORS preflight)
const PUBLIC_PATHS = [
  "/interactions/check",     // POST { names: [...] }
  // add more public GET/POST routes here if needed
];

function isPublicPath(url = "") {
  // url may be relative ("/interactions/check") or absolute (with baseURL)
  try {
    // Normalize to just the path portion
    const u = url.startsWith("http") ? new URL(url) : new URL(url, BASE_URL);
    const path = u.pathname.replace(/\/+$/, ""); // strip trailing slash
    return PUBLIC_PATHS.some((p) => path.endsWith(p));
  } catch {
    // Fallback: simple includes check
    return PUBLIC_PATHS.some((p) => String(url).includes(p));
  }
}

api.interceptors.request.use(async (config) => {
  // Skip auth header on public endpoints to prevent unnecessary OPTIONS preflight / 405
  if (isPublicPath(config.url)) {
    if (config.headers && "Authorization" in config.headers) {
      delete config.headers.Authorization;
    }
    return config;
  }

  const token = await AsyncStorage.getItem("auth_token");
  if (token) {
    if (!config.headers) config.headers = {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Optional: surface more context when things fail (helps debugging)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // eslint-disable-next-line no-console
    console.log("API error", {
      method: err?.config?.method,
      url: (api.defaults.baseURL || "") + (err?.config?.url || ""),
      status: err?.response?.status,
      data: err?.response?.data,
      msg: err?.message,
    });
    return Promise.reject(err);
  }
);
