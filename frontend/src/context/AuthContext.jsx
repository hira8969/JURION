import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";
import { userService } from "../services/userService";
import { getStoredTokens, setStoredTokens } from "../services/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadUser() {
    const tokens = getStoredTokens();
    if (!tokens?.accessToken) {
      setLoading(false);
      return;
    }
    try {
      const profile = await userService.getMe();
      setUser(profile);
    } catch {
      setStoredTokens(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  async function login(credentials) {
    const result = await authService.login(credentials);
    setUser(result.user);
    return result;
  }

  async function register(payload) {
    const result = await authService.register(payload);
    setUser(result.user);
    return result;
  }

  async function logout() {
    const tokens = getStoredTokens();
    await authService.logout(tokens?.refreshToken);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, refreshUser: loadUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

