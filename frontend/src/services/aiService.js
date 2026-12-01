import apiClient from "./apiClient";

export const aiService = {
  async ask(payload) {
    const { data } = await apiClient.post("/ai/ask", payload);
    return data.data;
  },
  async analyseDocument(formDataOrPayload, isMultipart = false) {
    const { data } = await apiClient.post("/ai/analyse-document", formDataOrPayload, {
      headers: isMultipart ? { "Content-Type": "multipart/form-data" } : undefined,
    });
    return data.data;
  },
  async compareCases(payload) {
    const { data } = await apiClient.post("/ai/compare-cases", payload);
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

