import api from "./axiosInstance";
export const paymentApi = {
  getAll: (params) => api.get("/payments", { params }).then((r) => r.data),
  getStats: () => api.get("/payments/stats").then((r) => r.data),
  delete: (id) => api.delete(`/payments/${id}`).then((r) => r.data),
};
