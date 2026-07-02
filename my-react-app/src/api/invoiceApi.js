import api from "./axiosInstance";
export const invoiceApi = {
  getAll: (params) => api.get("/invoices", { params }).then((r) => r.data),
  getStats: () => api.get("/invoices/stats").then((r) => r.data),
  getOverdue: () => api.get("/invoices/overdue").then((r) => r.data),
  getById: (id) => api.get(`/invoices/${id}`).then((r) => r.data),
  create: (data) => api.post("/invoices", data).then((r) => r.data),
  update: (id, data) => api.put(`/invoices/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/invoices/${id}`).then((r) => r.data),
  markPaid: (id, data) =>
    api.post(`/invoices/${id}/mark-paid`, data).then((r) => r.data),
  partialPayment: (id, data) =>
    api.post(`/invoices/${id}/partial-payment`, data).then((r) => r.data),
  downloadPdf: async (id, invNo) => {
    const res = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
    const url = URL.createObjectURL(
      new Blob([res.data], { type: "application/pdf" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${invNo}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
