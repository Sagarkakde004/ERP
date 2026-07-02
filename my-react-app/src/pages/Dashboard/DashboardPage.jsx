import { useQuery } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { dashboardApi } from "../../api/dashboardApi";
import MetricCard from "../../components/ui/MetricCard";
import Spinner from "../../components/ui/Spinner";
import { formatCurrency, formatDate } from "../../utils/format";
import { useNavigate } from "react-router-dom";

const PIE_COLORS = {
  pending: "#d97706",
  confirmed: "#16a34a",
  completed: "#0284c7",
  cancelled: "#dc2626",
};

export default function DashboardPage() {
  const navigate = useNavigate();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: dashboardApi.getStats,
    staleTime: 60_000,
  });
  const { data: trend = [] } = useQuery({
    queryKey: ["revenue-trend"],
    queryFn: () => dashboardApi.getRevenueTrend(6),
    staleTime: 60_000,
  });
  const { data: statusBreakdown = [] } = useQuery({
    queryKey: ["event-status-breakdown"],
    queryFn: dashboardApi.getEventStatusBreakdown,
    staleTime: 60_000,
  });
  const { data: upcomingEvents = [] } = useQuery({
    queryKey: ["upcoming-events"],
    queryFn: () => dashboardApi.getUpcomingEvents(5),
    staleTime: 60_000,
  });
  const { data: pendingDues = [] } = useQuery({
    queryKey: ["pending-dues-summary"],
    queryFn: dashboardApi.getPendingDuesSummary,
    staleTime: 60_000,
  });

  if (isLoading)
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );

  const s = stats || {};

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard
          label="Total Revenue"
          value={s.totalRevenue}
          color="green"
          isCurrency
        />
        <MetricCard
          label="Total Customers"
          value={s.totalCustomers}
          color="blue"
          sub={`+${s.newCustomersThisMonth || 0} this month`}
        />
        <MetricCard
          label="Pending Events"
          value={s.pendingEvents}
          color="amber"
          sub={`${s.confirmedEvents || 0} confirmed`}
        />
        <MetricCard
          label="Total Events"
          value={s.totalEvents}
          color="gray"
          sub={`${s.completedEvents || 0} completed`}
        />
        <MetricCard
          label="Total Invoices"
          value={s.totalInvoices}
          color="blue"
          sub={`${s.paidInvoices || 0} paid`}
        />
        <MetricCard
          label="Staff Present Today"
          value={s.staffPresentToday}
          color="green"
          sub={`of ${s.activeStaff || 0} active`}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <div className="card">
          <div className="card-header">
            <h2>Revenue Trend (6 months)</h2>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={trend}
                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => "₹" + (v / 1000).toFixed(0) + "k"}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#16a34a"
                  fill="url(#incomeGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#dc2626"
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Status Donut */}
        <div className="card">
          <div className="card-header">
            <h2>Event Status Breakdown</h2>
          </div>
          <div className="card-body flex items-center justify-center">
            {statusBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    label={({ status, percentage }) =>
                      `${status} ${percentage}%`
                    }
                    labelLine={false}
                  >
                    {statusBreakdown.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={PIE_COLORS[entry.status] || "#94a3b8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v + " events", n]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-sm">No event data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Tables row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Events */}
        <div className="card">
          <div className="card-header">
            <h2>Upcoming Events</h2>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => navigate("/events")}
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Event
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Date
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Guests
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {upcomingEvents.length ? (
                  upcomingEvents.map((ev) => (
                    <tr
                      key={ev.id}
                      className="border-t border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 truncate max-w-[160px]">
                          {ev.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {ev.customerName}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDate(ev.date)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {ev.guestCount}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`status-${ev.status}`}>
                          {ev.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-slate-400 text-sm"
                    >
                      No upcoming events
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Dues */}
        <div className="card">
          <div className="card-header">
            <h2>⏳ Pending Dues</h2>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => navigate("/payments")}
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Invoice
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Customer
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-bold text-slate-500 uppercase tracking-wide">
                    Due
                  </th>
                </tr>
              </thead>
              <tbody>
                {pendingDues.length ? (
                  pendingDues.map((d) => (
                    <tr
                      key={d.invoiceId}
                      className={`border-t border-slate-100 hover:bg-slate-50 transition-colors ${d.isOverdue ? "bg-red-50" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">
                          {d.invoiceNo}
                        </div>
                        {d.isOverdue && (
                          <div className="text-xs text-red-600 font-semibold">
                            ⚠ OVERDUE
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 truncate max-w-[130px]">
                        {d.customerName}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">
                        {formatCurrency(d.balanceDue)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-slate-400 text-sm"
                    >
                      ✅ No pending dues!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2>Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                label: "New Event",
                icon: "📅",
                path: "/events",
                color: "bg-blue-50 border-blue-200 text-blue-700",
              },
              {
                label: "New Quotation",
                icon: "📋",
                path: "/quotations",
                color: "bg-amber-50 border-amber-200 text-amber-700",
              },
              {
                label: "New Invoice",
                icon: "🧾",
                path: "/invoices",
                color: "bg-green-50 border-green-200 text-green-700",
              },
              {
                label: "Record Payment",
                icon: "💳",
                path: "/payments",
                color: "bg-purple-50 border-purple-200 text-purple-700",
              },
            ].map((a) => (
              <button
                key={a.path}
                onClick={() => navigate(a.path)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all
                            hover:shadow-md hover:-translate-y-0.5 ${a.color}`}
              >
                <span className="text-2xl">{a.icon}</span>
                <span className="text-sm font-semibold">{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
