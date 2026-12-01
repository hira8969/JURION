import apiClient from "./apiClient";

export const researchService = {
  async search(query, page = 0) {
    const { data } = await apiClient.post("/research/search", { query, page });
    return data.data;
  },
  async getDocument(id) {
    const { data } = await apiClient.get(`/research/documents/${encodeURIComponent(id)}`);
    return data.data;
  },
  async getHistory() {
    const { data } = await apiClient.get("/research/history");
    return data.data.history;
  },
  async getHistoryItem(id) {
    const { data } = await apiClient.get(`/research/history/${encodeURIComponent(id)}`);
    return data.data.item;
  },
  async getSavedJudgments() {
    const { data } = await apiClient.get("/research/saved");
    return data.data.saved;
  },
  async saveJudgment(payload) {
    const { data } = await apiClient.post("/research/saved", payload);
    return data.data.saved;
  },
  async deleteSavedJudgment(id) {
    const { data } = await apiClient.delete(`/research/saved/${id}`);
    return data;
  },
};

