import { create } from "zustand";
import { authApi } from "../api/authApi";
import toast from "react-hot-toast";

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,

  initializeFromStorage: () => {
    const token = localStorage.getItem("caterpro_token");
    const userStr = localStorage.getItem("caterpro_user");
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ token, user, isAuthenticated: true });
      } catch {
        localStorage.clear();
      }
    }
  },

  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const data = await authApi.login(credentials);
      localStorage.setItem("caterpro_token", data.token);
      localStorage.setItem("caterpro_user", JSON.stringify(data.user));
      set({
        token: data.token,
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      toast.success(`Welcome back, ${data.user.fullName}!`);
      return true;
    } catch (err) {
      set({ isLoading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem("caterpro_token");
    localStorage.removeItem("caterpro_user");
    set({ user: null, token: null, isAuthenticated: false });
  },
}));
