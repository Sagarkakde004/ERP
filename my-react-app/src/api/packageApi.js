import api from "./axiosInstance";
export const packageApi = {
  getDefaults: () => api.get("/packages/defaults").then((r) => r.data),
  calcPrice: (id, n) =>
    api
      .get(`/packages/defaults/${id}/price`, { params: { guestCount: n } })
      .then((r) => r.data),
  findBest: (b, n) =>
    api
      .get("/packages/defaults/best", { params: { budget: b, guestCount: n } })
      .then((r) => r.data),
  getSaved: (p) =>
    api.get("/packages/saved", { params: p }).then((r) => r.data),
  getSavedById: (id) => api.get(`/packages/saved/${id}`).then((r) => r.data),
  quickSave: (data) => api.post("/packages/saved", data).then((r) => r.data),
  saveCustomized: (data) =>
    api.post("/packages/saved/customize", data).then((r) => r.data),
  deleteSaved: (id) => api.delete(`/packages/saved/${id}`).then((r) => r.data),
};
