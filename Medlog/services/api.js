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
  headers: { "Content-Type": "application/json", Accept: "application/json", "ngrok-skip-browser-warning": "true" },
});

// Endpoints that should NOT carry Authorization (avoid CORS preflight)

function absolutize(url) {
  try { return new URL(url, api.defaults.baseURL).href; }
  catch { return (api.defaults.baseURL || "") + (url || ""); }
}

api.interceptors.request.use(async (config) => {
  // --- normalize path to avoid /api/v1/api/v1 ---
  if (typeof config.url === "string") {
    // ensure single leading slash
    let u = config.url.replace(/^\/*/, "/");

    // if baseURL already ends with /api/v1 and url also starts with /api/v1, strip the second
    if (api.defaults.baseURL?.endsWith("/api/v1") && u.startsWith("/api/v1/")) {
      u = u.replace(/^\/api\/v1\//, "/");
    }
    config.url = u;
  }
  
    const full = absolutize(config.url || "");
  const base = new URL(api.defaults.baseURL);
  const isSameOrigin = new URL(full).origin === base.origin;

  const PUBLIC_PATHS = ["/interactions/check"];
  const path = new URL(full).pathname.replace(/\/+$/, "");
  const isPublic = isSameOrigin && PUBLIC_PATHS.some((p) => path.endsWith(p));
  const isExternal = !isSameOrigin;

  if (isExternal || isPublic) {
    if (config.headers && "Authorization" in config.headers) delete config.headers.Authorization;
    return config;
  }

  const token = await AsyncStorage.getItem("auth_token");
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Optional: surface more context when things fail (helps debugging)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    let loggedUrl = "";
    try { loggedUrl = new URL(err?.config?.url || "", api.defaults.baseURL).href; }
    catch { loggedUrl = (api.defaults.baseURL || "") + (err?.config?.url || ""); }

    console.log("API error", {
      method: err?.config?.method,
      url: loggedUrl,
      status: err?.response?.status,
      data: err?.response?.data,
      msg: err?.message,
    });
    return Promise.reject(err);
  }
);
