import axios from "axios";
import { appConfig } from "../config/appConfig";

const TOKEN_STORAGE_KEY = "jurion_tokens";

export function getStoredTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

const apiClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

apiClient.interceptors.request.use((config) => {
  const tokens = getStoredTokens();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  if (!config.headers["X-Idempotency-Key"]) {
    config.headers["X-Idempotency-Key"] = generateIdempotencyKey();
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      const tokens = getStoredTokens();
      if (!tokens?.refreshToken) {
        return Promise.reject(error);
      }
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${appConfig.apiBaseUrl}/auth/refresh`, {
              refreshToken: tokens.refreshToken,
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const res = await refreshPromise;
        const newTokens = res.data?.data;
        if (newTokens?.accessToken) {
          setStoredTokens(newTokens);
          originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        setStoredTokens(null);
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = "Request failed.") {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export default apiClient;

