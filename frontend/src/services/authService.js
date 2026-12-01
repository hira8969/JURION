import apiClient, { setStoredTokens } from "./apiClient";

export const authService = {
  async register(payload) {
    const { data } = await apiClient.post("/auth/register", payload);
    if (data?.data?.accessToken) {
      setStoredTokens({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken,
      });
    }
    return data.data;
  },

  async login(payload) {
    const { data } = await apiClient.post("/auth/login", payload);
    if (data?.data?.accessToken) {
      setStoredTokens({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken,
      });
    }
    return data.data;
  },

  async logout(refreshToken) {
    try {
      await apiClient.post("/auth/logout", { refreshToken });
    } finally {
      setStoredTokens(null);
    }
  },

  async verifyEmail(token) {
    const { data } = await apiClient.post("/auth/verify-email", { token });
    return data.data;
  },

  async forgotPassword(email) {
    const { data } = await apiClient.post("/auth/forgot-password", { email });
    return data.data;
  },

  async resetPassword(token, newPassword) {
    const { data } = await apiClient.post("/auth/reset-password", { token, newPassword });
    return data.data;
  },
};

