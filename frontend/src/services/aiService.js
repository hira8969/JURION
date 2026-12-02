import apiClient, { getStoredTokens } from "./apiClient";
import { appConfig } from "../config/appConfig";

export const aiService = {
  async ask(payload, requestOptions = {}) {
    const { data } = await apiClient.post("/ai/ask", payload, requestOptions);
    return data.data;
  },
  async askStream(payload, { signal, idempotencyKey, onDelta } = {}) {
    const tokens = getStoredTokens();
    const response = await fetch(`${appConfig.apiBaseUrl}/ai/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
        ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({ ...payload, stream: true }),
      signal,
    });
    if (!response.ok || !response.body) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body?.error?.message || body?.message || "Unable to start the AI response.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = "";
    let eventName = "message";
    let result = null;
    async function readEvent(line) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
        return;
      }
      if (!line.startsWith("data:")) return;
      const raw = line.slice(5).trim();
      if (!raw) return;
      const payloadData = JSON.parse(raw);
      if (eventName === "delta") onDelta?.(payloadData.text || "");
      if (eventName === "done") result = payloadData;
      if (eventName === "error") throw new Error(payloadData.message || "Unable to complete the AI response.");
      eventName = "message";
    }

    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() || "";
      for (const line of lines) await readEvent(line);
      if (done) break;
    }
    if (pending) await readEvent(pending);
    if (!result) throw new Error("The AI stream ended before the response was saved.");
    return result;
  },
  async analyseDocument(formDataOrPayload, isMultipart = false, { signal, idempotencyKey } = {}) {
    const { data } = await apiClient.post("/ai/analyse-document", formDataOrPayload, {
      signal,
      timeout: 70000,
      headers: {
        ...(isMultipart ? { "Content-Type": "multipart/form-data" } : {}),
        ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
      },
    });
    return data.data;
  },
  async analyseDocumentRequest(payload, { signal, idempotencyKey } = {}) {
    const { data } = await apiClient.post("/ai/analyse-document", payload, {
      signal,
      timeout: 70000,
      headers: idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : undefined,
    });
    return data.data;
  },
  async extractDocuments(files) {
    const formData = new FormData();
    files.forEach((file) => formData.append("documents", file));
    const { data } = await apiClient.post("/ai/extract-documents", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    });
    return data.data.documents;
  },
  async compareCases(payload, { signal, idempotencyKey } = {}) {
    const { data } = await apiClient.post("/ai/compare-cases", payload, {
      signal,
      headers: idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : undefined,
    });
    return data.data;
  },
  async getConversations() {
    const { data } = await apiClient.get("/ai/conversations");
    return data.data.conversations;
  },
  async getConversation(id) {
    const { data } = await apiClient.get(`/ai/conversations/${encodeURIComponent(id)}`);
    return data.data.conversation;
  },
};

