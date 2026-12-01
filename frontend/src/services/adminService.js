import apiClient from "./apiClient";

export const adminService = {
  async getDashboard() {
    const { data } = await apiClient.get("/admin/dashboard");
    return data.data;
  },
  async getUsers(search = "") {
    const { data } = await apiClient.get(`/admin/users?search=${encodeURIComponent(search)}`);
    return data.data;
  },
  async updateUser(id, payload) {
    const { data } = await apiClient.patch(`/admin/users/${id}`, payload);
    return data.data.user;
  },
  async getInstitutions() {
    const { data } = await apiClient.get("/admin/institutions");
    return data.data.institutions;
  },
  async getPackages() {
    const { data } = await apiClient.get("/admin/credit-packages");
    return data.data.packages;
  },
  async savePackage(id, payload) {
    const { data } = id
      ? await apiClient.patch(`/admin/credit-packages/${id}`, payload)
      : await apiClient.post("/admin/credit-packages", payload);
    return data.data.package;
  },
  async getTariffs() {
    const { data } = await apiClient.get("/admin/tariffs");
    return data.data.tariffs;
  },
  async saveTariff(operation, payload) {
    const { data } = await apiClient.put(`/admin/tariffs/${operation}`, payload);
    return data.data.tariff;
  },
  async getTransactions() {
    const { data } = await apiClient.get("/admin/transactions");
    return data.data.transactions;
  },
  async getPayments() {
    const { data } = await apiClient.get("/admin/payments");
    return data.data.payments;
  },
  async getRefunds() {
    const { data } = await apiClient.get("/admin/refunds");
    return data.data.refunds;
  },
  async processRefund(id, status) {
    const { data } = await apiClient.patch(`/admin/refunds/${id}`, { status });
    return data.data.refund;
  },
  async getMonitoring() {
    const { data } = await apiClient.get("/admin/monitoring");
    return data.data;
  },
  async getCoupons() {
    const { data } = await apiClient.get("/admin/coupons");
    return data.data.coupons;
  },
  async createCoupon(payload) {
    const { data } = await apiClient.post("/admin/coupons", payload);
    return data.data.coupon;
  },
  async getEnquiries() {
    const { data } = await apiClient.get("/admin/enquiries");
    return data.data.enquiries;
  },
  async getAuditLogs() {
    const { data } = await apiClient.get("/admin/audit-logs");
    return data.data.logs;
  },
  async getSettings() {
    const { data } = await apiClient.get("/admin/settings");
    return data.data.settings;
  },
  async updateSetting(payload) {
    const { data } = await apiClient.put("/admin/settings", payload);
    return data.data.setting;
  },
};

