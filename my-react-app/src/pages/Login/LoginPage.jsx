import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import Spinner from "../../components/ui/Spinner";

export default function LoginPage() {
  const [form, setForm] = useState({ username: "admin", password: "admin123" });
  const [error, setError] = useState("");
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.isLoading);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.username || !form.password) {
      setError("Please enter both username and password.");
      return;
    }
    const ok = await login(form);
    if (ok) navigate("/dashboard");
    else setError("Invalid username or password. Please try again.");
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left brand panel */}
      <div
        className="hidden md:flex md:w-5/12 bg-gradient-to-br from-[#1a3c5e] via-[#2563a8] to-[#1e40af]
                      flex-col items-center justify-center px-10 py-16 text-white"
      >
        <div className="max-w-xs text-center">
          <div className="text-4xl font-extrabold mb-3">
            Cater<span className="text-[#f59e0b]">Pro</span> ERP
          </div>
          <p className="text-white/70 text-base mb-10">
            Professional Catering Business Management
          </p>
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              ["📅", "Event Management"],
              ["📦", "Package Pricing"],
              ["🧾", "Invoice & PDF"],
              ["💰", "Finance Tracking"],
              ["👥", "Customer CRM"],
              ["✅", "Staff & Attendance"],
            ].map(([icon, label]) => (
              <div
                key={label}
                className="flex items-center gap-2 text-white/80 text-sm"
              >
                <span className="text-lg">{icon}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-10 text-white/40 text-xs">
            Latur, Maharashtra • Since 2022
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="md:hidden text-center mb-8">
            <div className="text-3xl font-extrabold text-[#1a3c5e]">
              Cater<span className="text-[#f59e0b]">Pro</span> ERP
            </div>
            <p className="text-slate-500 text-sm mt-1">
              Catering Management System
            </p>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-1">
            Welcome back
          </h2>
          <p className="text-slate-500 text-sm mb-8">Sign in to your account</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) =>
                  setForm((f) => ({ ...f, username: e.target.value }))
                }
                placeholder="Enter username"
                className="form-input"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e)}
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                placeholder="Enter password"
                className="form-input"
                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e)}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-block btn-lg mt-2"
            >
              {loading ? <Spinner size="sm" /> : null}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">
              Demo Credentials
            </p>
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Admin:</span>
                <code className="bg-white px-2 py-0.5 rounded border border-slate-200">
                  admin / admin123
                </code>
              </div>
              <div className="flex justify-between">
                <span>Manager:</span>
                <code className="bg-white px-2 py-0.5 rounded border border-slate-200">
                  manager / manager123
                </code>
              </div>
              <div className="flex justify-between">
                <span>Staff:</span>
                <code className="bg-white px-2 py-0.5 rounded border border-slate-200">
                  staff / staff123
                </code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
