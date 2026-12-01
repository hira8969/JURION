import apiClient from "./apiClient";

export const walletService = {
  async getWallet() {
    const { data } = await apiClient.get("/wallet");
    return data.data;
  },
  async getTransactions(page = 1, limit = 25) {
    const { data } = await apiClient.get(`/wallet/transactions?page=${page}&limit=${limit}`);
    return data.data;
  },
  async getPackagesAndTariffs() {
    const { data } = await apiClient.get("/wallet/packages");
    return data.data;
  },
};

