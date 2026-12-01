import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules } from "react-native";

function resolveApiBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl && !envUrl.includes("10.0.2.2")) {
    return envUrl;
  }

  // On physical devices in Expo Go, extract the Metro bundler's LAN IP automatically
  const scriptUrl = NativeModules?.SourceCode?.scriptURL || "";
  const match = scriptUrl.match(/^https?:\/\/([^/:]+):\d+/);
  if (match && match[1] && match[1] !== "localhost" && match[1] !== "127.0.0.1") {
    return `http://${match[1]}:5000/api/v1`;
  }

  return envUrl || "http://localhost:5000/api/v1";
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_KEY = "jurion_mobile_tokens";

export async function getTokens() {
  const raw = await AsyncStorage.getItem(TOKEN_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function saveTokens(tokens) {
  if (!tokens) {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

function generateIdempotencyKey() {
  return `mob-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

apiClient.interceptors.request.use(async (config) => {
  const tokens = await getTokens();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  if (!config.headers["X-Idempotency-Key"]) {
    config.headers["X-Idempotency-Key"] = generateIdempotencyKey();
  }
  return config;
});

export default apiClient;
