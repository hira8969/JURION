import apiClient from "./apiClient";

export const userService = {
  async getMe() {
    const { data } = await apiClient.get("/users/me");
    return data.data.user;
  },
  async updateMe(payload) {
    const { data } = await apiClient.patch("/users/me", payload);
    return data.data.user;
  },
  async getSessions() {
    const { data } = await apiClient.get("/users/me/sessions");
    return data.data.sessions;
  },
  async revokeAllSessions() {
    const { data } = await apiClient.post("/users/me/sessions/revoke-all");
    return data;
  },
  async getNotifications() {
    const { data } = await apiClient.get("/users/me/notifications");
    return data.data.notifications;
  },
  async markNotificationRead(id) {
    const { data } = await apiClient.patch(`/users/me/notifications/${id}/read`);
    return data.data.notification;
  },
  async listTickets() {
    const { data } = await apiClient.get("/support");
    return data.data.tickets;
  },
  async createTicket(payload) {
    const { data } = await apiClient.post("/support", payload);
    return data.data.ticket;
  },
};

