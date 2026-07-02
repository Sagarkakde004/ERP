import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { accountApi } from "../../api/accountApi";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";
import { formatCurrency, formatDate, today } from "../../utils/format";

const EXPENSE_CATEGORIES = [
  "Raw Materials",
  "Salaries",
  "Utilities",
  "Equipment",
  "Rent",
  "Marketing",
  "Transport",
  "Other Expense",
];

function AddExpenseModal({ open, onClose }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    category: "Raw Materials",
    description: "",
    amount: "",
    date: today(),
    reference: "",
  });
  const mut = useMutation({
    mutationFn: accountApi.addExpense,
    onSuccess: () => {
      toast.success("Expense added");
      qc.invalidateQueries({ queryKey: ["accounts"] });
      onClose();
    },
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Expense"
      size="md"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger"
            onClick={() => mut.mutate({ ...form, amount: +form.amount })}
            disabled={mut.isPending}
          >
            {mut.isPending && <Spinner size="sm" />} Add Expense
          </button>
        </>
      }
    >
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-xs text-amber-800">
        ℹ Income entries are auto-created when invoices are marked paid. Only
        add manual entries for expenses here.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="form-label">Category *</label>
          <select
            className="form-input"
            value={form.category}
            onChange={(e) =>
              setForm((f) => ({ ...f, category: e.target.value }))
            }
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Amount (₹) *</label>
          <input
            type="number"
            className="form-input"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            placeholder="0"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label">Description *</label>
          <input
            className="form-input"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            placeholder="What was this expense for?"
          />
        </div>
        <div>
          <label className="form-label">Date</label>
          <input
            type="date"
            className="form-input"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div>
          <label className="form-label">Reference</label>
          <input
            className="form-input"
            value={form.reference}
            onChange={(e) =>
              setForm((f) => ({ ...f, reference: e.target.value }))
            }
            placeholder="Bill/PO/Receipt number"
          />
        </div>
      </div>
    </Modal>
  );
}

export default function AccountsPage() {
  const qc = useQueryClient();
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(0);
  const [addExpense, setAddExpense] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: stats } = useQuery({
    queryKey: ["acc-stats"],
    queryFn: accountApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["accounts", page, typeFilter],
    queryFn: () =>
      accountApi.getAll({ page, size: 20, type: typeFilter || undefined }),
  });
  const deleteMut = useMutation({
    mutationFn: accountApi.delete,
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (e) =>
      toast.error(
        e.response?.data?.message || "Cannot delete auto-created entry",
      ),
  });

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-5">
          <div className="text-xs font-bold text-green-700 uppercase tracking-wide mb-2">
            Confirmed Income
          </div>
          <div className="text-2xl font-extrabold text-green-600">
            {formatCurrency(stats?.totalIncome)}
          </div>
          <div className="text-xs text-green-600 mt-1">
            From fully paid invoices only
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="text-xs font-bold text-red-700 uppercase tracking-wide mb-2">
            Total Expenses
          </div>
          <div className="text-2xl font-extrabold text-red-600">
            {formatCurrency(stats?.totalExpenses)}
          </div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-2">
            Net Balance
          </div>
          <div className="text-2xl font-extrabold text-blue-600">
            {formatCurrency(stats?.netBalance)}
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-800">
        ℹ <strong>Finance Rule:</strong> Only <em>fully paid</em> invoices
        appear as income here. Partial/unpaid invoices are tracked in Payment
        Tracking → Pending Dues.
      </div>

      <div className="card">
        <div className="card-header flex-col sm:flex-row gap-3">
          <h2>Account Transactions ({resp?.totalElements || 0})</h2>
          <div className="flex gap-2 flex-wrap">
            <select
              className="form-input w-auto"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="income">Income Only</option>
              <option value="expense">Expense Only</option>
            </select>
            <button
              className="btn btn-danger"
              onClick={() => setAddExpense(true)}
            >
              + Add Expense
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (resp?.content || []).length === 0 ? (
            <EmptyState icon="📊" title="No transactions yet" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Type",
                    "Category",
                    "Description",
                    "Amount",
                    "Date",
                    "Reference",
                    "Source",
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
                {(resp?.content || []).map((a, i) => (
                  <tr
                    key={a.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-3 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`badge ${a.type === "income" ? "badge-success" : "badge-danger"}`}
                      >
                        {a.type.charAt(0).toUpperCase() + a.type.slice(1)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {a.category}
                    </td>
                    <td className="px-3 py-3 text-slate-700 max-w-[200px] truncate">
                      {a.description}
                    </td>
                    <td
                      className={`px-3 py-3 font-bold ${a.type === "income" ? "text-green-600" : "text-red-600"}`}
                    >
                      {a.type === "income" ? "+" : "-"}
                      {formatCurrency(a.amount)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                      {formatDate(a.date)}
                    </td>
                    <td className="px-3 py-3">
                      <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                        {a.reference || "—"}
                      </code>
                    </td>
                    <td className="px-3 py-3">
                      {a.isAutoCreated ? (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                          Invoice
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Manual</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {!a.isAutoCreated ? (
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(a)}
                        >
                          Delete
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Auto</span>
                      )}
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

      <AddExpenseModal open={addExpense} onClose={() => setAddExpense(false)} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Transaction"
        message="Delete this account entry?"
      />
    </div>
  );
}
