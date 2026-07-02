import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuthStore } from "./store/authStore";
import AppLayout from "./components/layout/AppLayout";
import LoginPage from "./pages/Login/LoginPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import CustomersPage from "./pages/Customers/CustomersPage";
import EventsPage from "./pages/Events/EventsPage";
import PackagesPage from "./pages/Packages/PackagesPage";
import QuotationsPage from "./pages/Quotations/QuotationsPage";
import InvoicesPage from "./pages/Invoices/InvoicesPage";
import PaymentsPage from "./pages/Payments/PaymentsPage";
import AccountsPage from "./pages/Accounts/AccountsPage";
import StaffPage from "./pages/Staff/StaffPage";
import AttendancePage from "./pages/Attendance/AttendancePage";
import NotFound from "./pages/NotFound";

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const init = useAuthStore((s) => s.initializeFromStorage);
  useEffect(() => {
    init();
  }, [init]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="packages" element={<PackagesPage />} />
        <Route path="quotations" element={<QuotationsPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
