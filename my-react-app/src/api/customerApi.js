import api from "./axiosInstance";
export const customerApi = {
  getAll: (params) => api.get("/customers", { params }).then((r) => r.data),
  getSummary: () => api.get("/customers/summary").then((r) => r.data),
  getStats: () => api.get("/customers/stats").then((r) => r.data),
  getById: (id) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (data) => api.post("/customers", data).then((r) => r.data),
  update: (id, data) => api.put(`/customers/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/customers/${id}`).then((r) => r.data),
};
