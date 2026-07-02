import { useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import clsx from "clsx";

const NAV_ITEMS = [
  { section: "Main" },
  { path: "/dashboard", label: "Dashboard", icon: "⊞" },
  { section: "Operations" },
  { path: "/customers", label: "Customers", icon: "👥" },
  { path: "/events", label: "Events", icon: "📅" },
  { path: "/packages", label: "Packages", icon: "📦" },
  { path: "/quotations", label: "Quotations", icon: "📋" },
  { path: "/invoices", label: "Invoices", icon: "🧾" },
  { section: "Finance" },
  { path: "/payments", label: "Payment Tracking", icon: "💳" },
  { path: "/accounts", label: "Accounts", icon: "💰" },
  { section: "HR" },
  { path: "/staff", label: "Staff Management", icon: "👤" },
  { path: "/attendance", label: "Attendance", icon: "✅" },
];

const PAGE_TITLES = {
  "/dashboard": "Dashboard",
  "/customers": "Customers",
  "/events": "Events",
  "/packages": "Packages",
  "/quotations": "Quotations",
  "/invoices": "Invoices",
  "/payments": "Payment Tracking",
  "/accounts": "Accounts",
  "/staff": "Staff Management",
  "/attendance": "Attendance",
};

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const pageTitle = PAGE_TITLES[location.pathname] || "CaterPro";

  const handleNav = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const dateStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex min-h-screen bg-[#f0f4f8]">
      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[99] md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed left-0 top-0 bottom-0 w-60 bg-[#1a3c5e] z-[100] flex flex-col overflow-y-auto",
          "transition-transform duration-300 ease-in-out",
          "md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/10 flex-shrink-0">
          <div className="text-xl font-bold text-white">
            Cater<span className="text-[#f59e0b]">Pro</span>
          </div>
          <p className="text-white/40 text-xs mt-0.5">ERP System</p>
        </div>

        {/* User */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2.5 flex-shrink-0">
          <div
            className="w-8 h-8 rounded-full bg-[#f59e0b] flex items-center justify-center
                          text-white font-bold text-sm flex-shrink-0"
          >
            {user?.fullName?.[0] || "A"}
          </div>
          <div className="min-w-0">
            <div className="text-white text-xs font-semibold truncate">
              {user?.fullName}
            </div>
            <div className="text-white/40 text-[10px]">{user?.role}</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-2 overflow-y-auto">
          {NAV_ITEMS.map((item, idx) => {
            if (item.section) {
              return (
                <div
                  key={idx}
                  className="px-4 pt-4 pb-1 text-[10px] font-semibold text-white/40
                             uppercase tracking-widest border-t border-white/8 mt-2 first:border-0 first:mt-0"
                >
                  {item.section}
                </div>
              );
            }
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={clsx(
                  "w-full flex items-center gap-2.5 px-5 py-2.5 text-sm transition-all duration-150",
                  "border-l-[3px] text-left",
                  active
                    ? "bg-white/12 text-white border-[#f59e0b]"
                    : "text-white/70 border-transparent hover:bg-white/8 hover:text-white hover:border-white/30",
                )}
              >
                <span className="text-base w-5 text-center">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 flex-shrink-0">
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm
                       text-white/60 border border-white/15 bg-white/5
                       hover:bg-white/10 hover:text-white transition-all"
          >
            <span>↩</span> Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-60">
        {/* Topbar */}
        <header
          className="bg-white border-b border-slate-200 h-14 flex items-center
                           justify-between px-4 md:px-7 sticky top-0 z-50 flex-shrink-0"
        >
          <div className="flex items-center gap-3">
            {/* Hamburger */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden flex flex-col gap-1.5 p-1.5 rounded-lg bg-none border-none cursor-pointer"
              aria-label="Menu"
            >
              <span className="block w-5 h-0.5 bg-slate-700 rounded transition-all" />
              <span className="block w-5 h-0.5 bg-slate-700 rounded transition-all" />
              <span className="block w-5 h-0.5 bg-slate-700 rounded transition-all" />
            </button>
            <h1 className="text-base font-semibold text-slate-800">
              {pageTitle}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-xs text-slate-400">
              {dateStr}
            </span>
            <div
              className="w-8 h-8 rounded-full bg-[#f59e0b] flex items-center justify-center
                            text-white font-bold text-xs"
            >
              {user?.fullName?.[0] || "A"}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-7 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
