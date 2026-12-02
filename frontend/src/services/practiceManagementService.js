import apiClient from "./apiClient";

export const practiceManagementService = {
  async listClients() {
    const { data } = await apiClient.get("/practice/clients");
    return data.data.clients;
  },
  async createClient(payload) {
    const { data } = await apiClient.post("/practice/clients", payload);
    return data.data.client;
  },
  async updateClient(id, payload) {
    const { data } = await apiClient.patch(`/practice/clients/${encodeURIComponent(id)}`, payload);
    return data.data.client;
  },
  async listMatters() {
    const { data } = await apiClient.get("/practice/matters");
    return data.data.matters;
  },
  async createMatter(payload) {
    const { data } = await apiClient.post("/practice/matters", payload);
    return data.data.matter;
  },
  async updateMatter(id, payload) {
    const { data } = await apiClient.patch(`/practice/matters/${encodeURIComponent(id)}`, payload);
    return data.data.matter;
  },
  async listAssignments() {
    const { data } = await apiClient.get("/practice/assignments");
    return data.data.assignments;
  },
  async createAssignment(payload) {
    const { data } = await apiClient.post("/practice/assignments", payload);
    return data.data.assignment;
  },
  async markInProgress(id) {
    const { data } = await apiClient.patch(`/practice/assignments/${encodeURIComponent(id)}/progress`);
    return data.data.assignment;
  },
  async submitAssignment(id, submission) {
    const { data } = await apiClient.patch(`/practice/assignments/${encodeURIComponent(id)}/submission`, { submission });
    return data.data.assignment;
  },
  async reviewAssignment(id, status, feedback) {
    const { data } = await apiClient.patch(`/practice/assignments/${encodeURIComponent(id)}/review`, { status, feedback });
    return data.data.assignment;
  },
};
