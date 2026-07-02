import api from "./axiosInstance";
export const eventApi = {
  getAll: (params) => api.get("/events", { params }).then((r) => r.data),
  getSummary: (customerId) =>
    api
      .get("/events/summary", { params: customerId ? { customerId } : {} })
      .then((r) => r.data),
  getUpcoming: (limit = 5) =>
    api.get("/events/upcoming", { params: { limit } }).then((r) => r.data),
  getStats: () => api.get("/events/stats").then((r) => r.data),
  getById: (id) => api.get(`/events/${id}`).then((r) => r.data),
  create: (data) => api.post("/events", data).then((r) => r.data),
  update: (id, data) => api.put(`/events/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/events/${id}`).then((r) => r.data),
};
