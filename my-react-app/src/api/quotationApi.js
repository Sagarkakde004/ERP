import api from "./axiosInstance";
export const quotationApi = {
  getAll: (params) => api.get("/quotations", { params }).then((r) => r.data),
  getStats: () => api.get("/quotations/stats").then((r) => r.data),
  getSummary: (eventId) =>
    api
      .get("/quotations/summary", { params: eventId ? { eventId } : {} })
      .then((r) => r.data),
  getById: (id) => api.get(`/quotations/${id}`).then((r) => r.data),
  create: (data) => api.post("/quotations", data).then((r) => r.data),
  update: (id, d) => api.put(`/quotations/${id}`, d).then((r) => r.data),
  updateStatus: (id, s) =>
    api.patch(`/quotations/${id}/status`, { status: s }).then((r) => r.data),
  delete: (id) => api.delete(`/quotations/${id}`).then((r) => r.data),
  downloadPdf: async (id, qno) => {
    const res = await api.get(`/quotations/${id}/pdf`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(
      new Blob([res.data], { type: "application/pdf" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${qno}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
