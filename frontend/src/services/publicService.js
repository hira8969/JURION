import apiClient from "./apiClient";

export const publicService = {
  async getHealth() {
    const { data } = await apiClient.get("/health");
    return data.data;
  },
  async getPricing() {
    const { data } = await apiClient.get("/public/pricing");
    return data.data;
  },
  async submitDemoEnquiry(payload) {
    const { data } = await apiClient.post("/public/demo-enquiry", payload);
    return data;
  },
};

