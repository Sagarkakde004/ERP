import api from "./axiosInstance";
export const staffApi = {
  getAll: (params) => api.get("/staff", { params }).then((r) => r.data),
  getActive: () => api.get("/staff/active").then((r) => r.data),
  getStats: () => api.get("/staff/stats").then((r) => r.data),
  getById: (id) => api.get(`/staff/${id}`).then((r) => r.data),
  create: (data) => api.post("/staff", data).then((r) => r.data),
  update: (id, d) => api.put(`/staff/${id}`, d).then((r) => r.data),
  delete: (id) => api.delete(`/staff/${id}`).then((r) => r.data),
};
