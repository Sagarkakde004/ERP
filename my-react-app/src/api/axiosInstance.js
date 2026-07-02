import axios from "axios";
import toast from "react-hot-toast";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

// Request interceptor – attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("caterpro_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor – handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("caterpro_token");
      localStorage.removeItem("caterpro_user");
      window.location.href = "/login";
      return Promise.reject(error);
    }
    const msg =
      error.response?.data?.message || error.message || "Something went wrong";
    if (error.response?.status !== 404) {
      toast.error(msg);
    }
    return Promise.reject(error);
  },
);

export default api;
