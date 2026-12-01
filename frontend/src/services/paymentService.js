import apiClient from "./apiClient";

export const paymentService = {
  async createOrder(packageId, couponCode = "") {
    const { data } = await apiClient.post("/payments/create-order", { packageId, couponCode });
    return data.data;
  },
  async verifyPayment(payload) {
    const { data } = await apiClient.post("/payments/verify", payload);
    return data.data;
  },
  async getInvoices() {
    const { data } = await apiClient.get("/payments/invoices");
    return data.data.invoices;
  },
  async getHistory() {
    const { data } = await apiClient.get("/payments/history");
    return data.data.payments;
  },
  async requestRefund(paymentId, reason) {
    const { data } = await apiClient.post("/payments/refunds", { paymentId, reason });
    return data.data.refund;
  },
};

