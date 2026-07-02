import api from "./axiosInstance";
export const dashboardApi = {
  getStats: () => api.get("/dashboard/stats").then((r) => r.data),
  getUpcomingEvents: (limit) =>
    api
      .get("/dashboard/upcoming-events", { params: { limit } })
      .then((r) => r.data),
  getRevenueTrend: (months) =>
    api
      .get("/dashboard/revenue-trend", { params: { months } })
      .then((r) => r.data),
  getEventStatusBreakdown: () =>
    api.get("/dashboard/event-status-breakdown").then((r) => r.data),
  getPendingDuesSummary: () =>
    api.get("/dashboard/pending-dues-summary").then((r) => r.data),
};
