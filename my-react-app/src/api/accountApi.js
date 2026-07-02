import api from "./axiosInstance";
export const accountApi = {
  getAll: (params) => api.get("/accounts", { params }).then((r) => r.data),
  getStats: () => api.get("/accounts/stats").then((r) => r.data),
  getBalanceSheet: () => api.get("/accounts/balance-sheet").then((r) => r.data),
  addExpense: (data) => api.post("/accounts/expense", data).then((r) => r.data),
  delete: (id) => api.delete(`/accounts/${id}`).then((r) => r.data),
};
