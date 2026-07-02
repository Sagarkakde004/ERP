import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { paymentApi } from "../../api/paymentApi";
import { accountApi } from "../../api/accountApi";
import { invoiceApi } from "../../api/invoiceApi";

import { formatCurrency, formatDate } from "../../utils/format";

import Spinner from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";

const TABS = ["📋 Payment Records", "📊 Balance Sheet", "⏳ Pending Dues"];

export default function PaymentsPage() {
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const qc = useQueryClient();

  // =========================
  // Queries
  // =========================

  const { data: stats } = useQuery({
    queryKey: ["pay-stats"],
    queryFn: paymentApi.getStats,
  });

  const { data: resp, isLoading } = useQuery({
    queryKey: ["payments", page],
    queryFn: () => paymentApi.getAll({ page, size: 20 }),
  });

  const { data: bs } = useQuery({
    queryKey: ["balance-sheet"],
    queryFn: accountApi.getBalanceSheet,
    enabled: tab === 1,
  });

  // ✅ FIXED: Static import instead of dynamic import
  const { data: invoiceStats } = useQuery({
    queryKey: ["inv-stats"],
    queryFn: invoiceApi.getStats,
    enabled: tab === 2,
  });

  // ✅ FIXED: Static import instead of dynamic import
  const { data: overdueInvs = [] } = useQuery({
    queryKey: ["overdue-inv"],
    queryFn: invoiceApi.getOverdue,
    enabled: tab === 2,
  });

  // =========================
  // Mutations
  // =========================

  const deleteMut = useMutation({
    mutationFn: paymentApi.delete,

    onSuccess: () => {
      toast.success("Payment deleted, balances updated");

      qc.invalidateQueries({
        queryKey: ["payments"],
      });

      qc.invalidateQueries({
        queryKey: ["pay-stats"],
      });

      qc.invalidateQueries({
        queryKey: ["balance-sheet"],
      });

      qc.invalidateQueries({
        queryKey: ["overdue-inv"],
      });
    },
  });

  // =========================
  // Stats Cards
  // =========================

  const STAT_CARDS = [
    {
      l: "Total Collected",
      v: stats?.totalCollected,
      c: "text-green-600",
      currency: true,
    },
    {
      l: "This Month",
      v: stats?.thisMonth,
      c: "text-blue-600",
      currency: true,
    },
    {
      l: "Pending Dues",
      v: stats?.pendingDues,
      c: "text-red-600",
      currency: true,
    },
    {
      l: "Confirmed Revenue",
      v: stats?.inAccounts,
      c: "text-green-600",
      currency: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* ========================= */}
      {/* Metric Cards */}
      {/* ========================= */}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ l, v, c, currency }) => (
          <div key={l} className="bg-white rounded-xl shadow-sm p-4">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {l}
            </div>

            <div className={`text-2xl font-bold mt-1 ${c}`}>
              {currency ? formatCurrency(v) : v || 0}
            </div>
          </div>
        ))}
      </div>

      {/* ========================= */}
      {/* Tabs */}
      {/* ========================= */}

      <div className="flex gap-0 border-b-2 border-slate-200">
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-0.5 ${
              tab === i
                ? "text-[#1a3c5e] border-[#1a3c5e]"
                : "text-slate-500 border-transparent hover:text-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ===================================================== */}
      {/* TAB 0 : PAYMENT RECORDS */}
      {/* ===================================================== */}

      {tab === 0 && (
        <div className="card">
          <div className="card-header">
            <h2>Payment Records ({resp?.totalElements || 0})</h2>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner size="lg" />
              </div>
            ) : (resp?.content || []).length === 0 ? (
              <EmptyState icon="💳" title="No payments yet" />
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      "#",
                      "Invoice",
                      "Customer",
                      "Event",
                      "Amount",
                      "Method",
                      "Date",
                      "Reference",
                      "In Accounts?",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-3 text-left text-xs font-bold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {(resp?.content || []).map((p, i) => (
                    <tr
                      key={p.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-3 py-3 text-slate-400">
                        {page * 20 + i + 1}
                      </td>

                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {p.invoiceNo}
                      </td>

                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {p.customerName}
                      </td>

                      <td className="px-3 py-3 text-slate-500 max-w-[120px] truncate">
                        {p.eventName || "—"}
                      </td>

                      <td className="px-3 py-3 font-bold text-green-600 whitespace-nowrap">
                        {formatCurrency(p.amount)}
                      </td>

                      <td className="px-3 py-3">
                        <span className="badge badge-info">{p.method}</span>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                        {formatDate(p.date)}
                      </td>

                      <td className="px-3 py-3">
                        <code className="text-xs bg-slate-100 px-2 py-0.5 rounded">
                          {p.reference || "—"}
                        </code>
                      </td>

                      <td className="px-3 py-3">
                        {p.inAccounts ? (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-semibold">
                            ✓ Yes
                          </span>
                        ) : (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">
                            ⏳ No
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(p)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="px-4 pb-4">
            <Pagination
              page={page}
              totalPages={resp?.totalPages || 0}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* ===================================================== */}
      {/* TAB 1 : BALANCE SHEET */}
      {/* ===================================================== */}

      {tab === 1 &&
        (bs ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LEFT SIDE */}

            <div className="space-y-5">
              {/* Income */}

              <div>
                <div className="bg-[#1a3c5e] text-white px-4 py-3 rounded-t-lg font-bold text-sm">
                  📥 INCOME
                </div>

                <div className="border border-slate-200 border-t-0 rounded-b-lg overflow-hidden">
                  <div className="bg-green-50 px-4 py-2 flex justify-between text-xs font-bold text-slate-500 uppercase">
                    <span>Source</span>
                    <span>Amount</span>
                  </div>

                  {(bs.incomeEntries || []).map((a, i) => (
                    <div
                      key={i}
                      className="flex justify-between px-4 py-2.5 border-b border-slate-100 text-sm"
                    >
                      <div>
                        <div className="truncate max-w-[230px]">
                          {a.description}
                        </div>

                        <div className="text-xs text-slate-400">
                          {formatDate(a.date)} · {a.reference}
                        </div>
                      </div>

                      <div className="font-semibold text-green-600 whitespace-nowrap ml-4">
                        {formatCurrency(a.amount)}
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-between px-4 py-3 bg-slate-50 font-bold text-sm border-t-2 border-slate-200">
                    <span>Total Confirmed Income</span>

                    <span className="text-green-600">
                      {formatCurrency(bs.totalIncome)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE */}

            <div className="space-y-5">
              <div>
                <div className="bg-red-700 text-white px-4 py-3 rounded-t-lg font-bold text-sm">
                  📤 EXPENSES
                </div>

                <div className="border border-slate-200 border-t-0 rounded-b-lg overflow-hidden">
                  {Object.entries(bs.expensesByCategory || {}).map(
                    ([cat, amt]) => (
                      <div
                        key={cat}
                        className="flex justify-between px-4 py-2.5 border-b border-slate-100 text-sm"
                      >
                        <span>{cat}</span>

                        <span className="font-semibold text-red-600">
                          {formatCurrency(amt)}
                        </span>
                      </div>
                    ),
                  )}

                  <div className="flex justify-between px-4 py-3 bg-slate-50 font-bold text-sm border-t-2 border-slate-200">
                    <span>Total Expenses</span>

                    <span className="text-red-600">
                      {formatCurrency(bs.totalExpenses)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ))}

      {/* ===================================================== */}
      {/* TAB 2 : PENDING DUES */}
      {/* ===================================================== */}

      {tab === 2 && (
        <div className="card">
          <div className="card-header">
            <h2>⏳ Pending Dues ({overdueInvs.length})</h2>
          </div>

          <div className="overflow-x-auto">
            {overdueInvs.length === 0 ? (
              <EmptyState
                icon="✅"
                title="No pending dues!"
                subtitle="All invoices are paid"
              />
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      "#",
                      "Invoice",
                      "Customer",
                      "Event",
                      "Total",
                      "Paid",
                      "Balance Due",
                      "Status",
                      "Due Date",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-3 text-left text-xs font-bold text-slate-500 uppercase border-b border-slate-200 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {overdueInvs.map((inv, i) => (
                    <tr
                      key={inv.id}
                      className={`border-b border-slate-100 ${
                        inv.isOverdue ? "bg-red-50" : ""
                      }`}
                    >
                      <td className="px-3 py-3 text-slate-400">{i + 1}</td>

                      <td className="px-3 py-3 font-semibold">{inv.invNo}</td>

                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {inv.customerName}
                      </td>

                      <td className="px-3 py-3 text-slate-500 max-w-[120px] truncate">
                        {inv.eventName}
                      </td>

                      <td className="px-3 py-3 font-bold">
                        {formatCurrency(inv.grandTotal)}
                      </td>

                      <td className="px-3 py-3 text-green-600 font-semibold">
                        {formatCurrency(inv.paidAmount)}
                      </td>

                      <td className="px-3 py-3 font-bold text-red-600">
                        {formatCurrency(inv.balanceDue)}
                      </td>

                      <td className="px-3 py-3">
                        <span className={`status-${inv.status}`}>
                          {inv.status}
                        </span>
                      </td>

                      <td
                        className={`px-3 py-3 whitespace-nowrap text-sm ${
                          inv.isOverdue
                            ? "text-red-600 font-bold"
                            : "text-slate-500"
                        }`}
                      >
                        {formatDate(inv.dueDate)}
                        {inv.isOverdue && " ⚠"}
                      </td>

                      <td className="px-3 py-3">
                        <a
                          href="/invoices"
                          className="btn btn-success btn-sm text-xs"
                        >
                          ✓ Go to Invoices
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ========================= */}
      {/* Confirm Delete */}
      {/* ========================= */}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Payment"
        message="Delete this payment? Invoice and event balance will be recalculated."
      />
    </div>
  );
}
