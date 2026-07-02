import api from "./axiosInstance";
export const attendanceApi = {
  getDaily: (date) =>
    api.get("/attendance/daily", { params: { date } }).then((r) => r.data),
  mark: (data) => api.post("/attendance/mark", data).then((r) => r.data),
  bulkPresent: (data) =>
    api.post("/attendance/bulk-present", data).then((r) => r.data),
  getMonthly: (year, month) =>
    api
      .get("/attendance/monthly", { params: { year, month } })
      .then((r) => r.data),
};
