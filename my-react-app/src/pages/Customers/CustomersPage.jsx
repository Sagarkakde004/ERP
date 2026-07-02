import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { customerApi } from "../../api/customerApi";
import MetricCard from "../../components/ui/MetricCard";
import Modal from "../../components/ui/Modal";
import SearchBar from "../../components/ui/SearchBar";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Spinner from "../../components/ui/Spinner";
import { formatDate } from "../../utils/format";

const TYPE_FILTERS = ["All", "Regular", "VIP", "Corporate"];
const TYPE_BADGE = {
  Regular: "badge badge-gray",
  VIP: "badge badge-warning",
  Corporate: "badge badge-info",
};

function CustomerModal({ open, onClose, customer, onSave }) {
  const [form, setForm] = useState(
    customer || {
      name: "",
      phone: "",
      email: "",
      address: "",
      city: "Latur",
      type: "Regular",
      notes: "",
    },
  );
  const [errors, setErrors] = useState({});
  const qc = useQueryClient();

  const createMut = useMutation({
    mutationFn: customerApi.create,
    onSuccess: () => {
      toast.success("Customer added");
      qc.invalidateQueries({ queryKey: ["customers"] });
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => customerApi.update(id, data),
    onSuccess: () => {
      toast.success("Customer updated");
      qc.invalidateQueries({ queryKey: ["customers"] });
      onClose();
    },
  });

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = "Name is required";
    if (!form.phone?.trim()) e.phone = "Phone is required";
    else if (!/^[6-9]\d{9}$/.test(form.phone))
      e.phone = "Invalid Indian mobile number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    if (customer?.id) updateMut.mutate({ id: customer.id, data: form });
    else createMut.mutate(form);
  };

  const busy = createMut.isPending || updateMut.isPending;
  const f = (k) => (v) =>
    setForm((p) => ({ ...p, [k]: typeof v === "string" ? v : v.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={customer?.id ? "Edit Customer" : "Add New Customer"}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={busy}
          >
            {busy ? <Spinner size="sm" /> : null} Save Customer
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="form-label">Full Name *</label>
          <input
            className="form-input"
            value={form.name}
            onChange={f("name")}
            placeholder="Customer full name"
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>
        <div>
          <label className="form-label">Phone *</label>
          <input
            className="form-input"
            value={form.phone}
            onChange={f("phone")}
            placeholder="10-digit mobile"
          />
          {errors.phone && <p className="form-error">{errors.phone}</p>}
        </div>
        <div>
          <label className="form-label">Email</label>
          <input
            className="form-input"
            type="email"
            value={form.email || ""}
            onChange={f("email")}
            placeholder="email@example.com"
          />
        </div>
        <div>
          <label className="form-label">City</label>
          <input
            className="form-input"
            value={form.city || ""}
            onChange={f("city")}
            placeholder="City"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label">Address</label>
          <textarea
            className="form-input h-16 resize-none"
            value={form.address || ""}
            onChange={f("address")}
          />
        </div>
        <div>
          <label className="form-label">Customer Type</label>
          <select className="form-input" value={form.type} onChange={f("type")}>
            {["Regular", "VIP", "Corporate"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <input
            className="form-input"
            value={form.notes || ""}
            onChange={f("notes")}
            placeholder="Any special notes"
          />
        </div>
      </div>
    </Modal>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null); // null | 'add' | customer object
  const [deleteTarget, setDeleteTarget] = useState(null);
  const qc = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ["customer-stats"],
    queryFn: customerApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["customers", search, typeFilter, page],
    queryFn: () =>
      customerApi.getAll({
        search: search || undefined,
        type: typeFilter !== "All" ? typeFilter : undefined,
        page,
        size: 10,
      }),
  });

  const deleteMut = useMutation({
    mutationFn: customerApi.delete,
    onSuccess: () => {
      toast.success("Customer deleted");
      qc.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (e) =>
      toast.error(e.response?.data?.message || "Cannot delete customer"),
  });

  const customers = resp?.content || [];
  const totalPages = resp?.totalPages || 0;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard
          label="Total Customers"
          value={stats?.total || 0}
          color="blue"
        />
        <MetricCard label="Regular" value={stats?.regular || 0} color="gray" />
        <MetricCard label="VIP" value={stats?.vip || 0} color="amber" />
        <MetricCard
          label="Corporate"
          value={stats?.corporate || 0}
          color="info"
        />
      </div>

      {/* Table card */}
      <div className="card">
        <div className="card-header flex-col sm:flex-row gap-3">
          <h2>All Customers ({resp?.totalElements || 0})</h2>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {/* Type filter */}
            <div className="flex gap-1 flex-wrap">
              {TYPE_FILTERS.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setTypeFilter(t);
                    setPage(0);
                  }}
                  className={`btn btn-sm ${typeFilter === t ? "btn-primary" : "btn-outline"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(0);
              }}
              placeholder="Search customers..."
            />
            <button
              className="btn btn-primary whitespace-nowrap"
              onClick={() => setModal("add")}
            >
              + Add Customer
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : customers.length === 0 ? (
            <EmptyState
              icon="👥"
              title="No customers found"
              subtitle={
                search
                  ? "Try a different search term"
                  : "Add your first customer"
              }
              action={
                <button
                  className="btn btn-primary"
                  onClick={() => setModal("add")}
                >
                  + Add Customer
                </button>
              }
            />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Name",
                    "Phone",
                    "Email",
                    "City",
                    "Type",
                    "Events",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wide border-b border-slate-200"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((c, i) => (
                  <tr
                    key={c.id}
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-slate-500">
                      {page * 10 + i + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">
                        {c.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[160px]">
                        {c.address}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {c.phone}
                    </td>
                    <td className="px-4 py-3 text-slate-500 truncate max-w-[150px]">
                      {c.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.city || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={TYPE_BADGE[c.type] || "badge badge-gray"}
                      >
                        {c.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">
                      {c.totalEvents}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          className="btn btn-outline btn-sm hover:border-blue-400 hover:text-blue-600"
                          onClick={() => setModal(c)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(c)}
                        >
                          Delete
                        </button>
                      </div>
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
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* Modals */}
      {(modal === "add" || (modal && modal.id)) && (
        <CustomerModal
          open={true}
          onClose={() => setModal(null)}
          customer={modal !== "add" ? modal : null}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Customer"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete Customer"
      />
    </div>
  );
}
