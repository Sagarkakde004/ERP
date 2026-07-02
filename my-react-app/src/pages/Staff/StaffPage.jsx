import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { staffApi } from "../../api/staffApi";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";
import SearchBar from "../../components/ui/SearchBar";
import { formatCurrency, formatDate } from "../../utils/format";

const DEPTS = [
  "Kitchen",
  "Service",
  "Operations",
  "Finance",
  "Logistics",
  "Management",
];
const DEPT_COLOR = {
  Kitchen: "bg-orange-100 text-orange-800",
  Service: "bg-blue-100 text-blue-800",
  Operations: "bg-purple-100 text-purple-700",
  Finance: "bg-green-100 text-green-800",
  Logistics: "bg-slate-100 text-slate-600",
  Management: "bg-indigo-100 text-indigo-800",
};

function StaffModal({ open, onClose, staff }) {
  const qc = useQueryClient();
  const isEdit = !!staff?.id;
  const [form, setForm] = useState(
    staff || {
      name: "",
      phone: "",
      email: "",
      role: "",
      department: "Kitchen",
      salary: "",
      joinDate: "",
      status: "active",
    },
  );
  const [errors, setErrors] = useState({});
  const createMut = useMutation({
    mutationFn: staffApi.create,
    onSuccess: () => {
      toast.success("Staff added");
      qc.invalidateQueries({ queryKey: ["staff"] });
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => staffApi.update(id, data),
    onSuccess: () => {
      toast.success("Staff updated");
      qc.invalidateQueries({ queryKey: ["staff"] });
      onClose();
    },
  });

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = "Name is required";
    if (!form.phone?.trim()) e.phone = "Phone is required";
    if (!form.role?.trim()) e.role = "Role is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const payload = { ...form, salary: parseFloat(form.salary) || 0 };
    if (isEdit) updateMut.mutate({ id: staff.id, data: payload });
    else createMut.mutate(payload);
  };

  const busy = createMut.isPending || updateMut.isPending;
  const f = (k) => (v) =>
    setForm((p) => ({ ...p, [k]: typeof v === "string" ? v : v.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Staff" : "Add Staff Member"}
      size="md"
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
            {busy && <Spinner size="sm" />} Save Staff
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
            placeholder="Staff full name"
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>
        <div>
          <label className="form-label">Phone *</label>
          <input
            className="form-input"
            value={form.phone}
            onChange={f("phone")}
            placeholder="Mobile number"
          />
          {errors.phone && <p className="form-error">{errors.phone}</p>}
        </div>
        <div>
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-input"
            value={form.email || ""}
            onChange={f("email")}
          />
        </div>
        <div>
          <label className="form-label">Role *</label>
          <input
            className="form-input"
            value={form.role}
            onChange={f("role")}
            placeholder="e.g. Head Chef, Waiter"
          />
          {errors.role && <p className="form-error">{errors.role}</p>}
        </div>
        <div>
          <label className="form-label">Department</label>
          <select
            className="form-input"
            value={form.department}
            onChange={f("department")}
          >
            {DEPTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Salary (₹/month)</label>
          <input
            type="number"
            className="form-input"
            value={form.salary || ""}
            onChange={f("salary")}
          />
        </div>
        <div>
          <label className="form-label">Join Date</label>
          <input
            type="date"
            className="form-input"
            value={form.joinDate || ""}
            onChange={f("joinDate")}
          />
        </div>
        <div>
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={form.status}
            onChange={f("status")}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}

export default function StaffPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: stats } = useQuery({
    queryKey: ["staff-stats"],
    queryFn: staffApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["staff", search, page],
    queryFn: () =>
      staffApi.getAll({ search: search || undefined, page, size: 10 }),
  });
  const deleteMut = useMutation({
    mutationFn: staffApi.delete,
    onSuccess: () => {
      toast.success("Staff set to inactive");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Total Staff
          </div>
          <div className="text-2xl font-bold mt-1">{stats?.total || 0}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Active
          </div>
          <div className="text-2xl font-bold mt-1 text-green-600">
            {stats?.active || 0}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Inactive
          </div>
          <div className="text-2xl font-bold mt-1 text-red-600">
            {stats?.inactive || 0}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Monthly Payroll
          </div>
          <div className="text-2xl font-bold mt-1 text-amber-600">
            {formatCurrency(stats?.monthlyPayroll)}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex-col sm:flex-row gap-3">
          <h2>Staff Directory ({resp?.totalElements || 0})</h2>
          <div className="flex gap-2">
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(0);
              }}
              placeholder="Search staff..."
            />
            <button className="btn btn-primary" onClick={() => setModal("add")}>
              + Add Staff
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (resp?.content || []).length === 0 ? (
            <EmptyState icon="👤" title="No staff found" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Name",
                    "Role",
                    "Department",
                    "Phone",
                    "Salary",
                    "Join Date",
                    "Status",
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
                {(resp?.content || []).map((s, i) => (
                  <tr
                    key={s.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-3 py-3 text-slate-400">
                      {page * 10 + i + 1}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-800">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-400">{s.email}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{s.role}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`badge ${DEPT_COLOR[s.department] || "badge-gray"}`}
                      >
                        {s.department}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {s.phone}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700">
                      {formatCurrency(s.salary)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                      {formatDate(s.joinDate)}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={
                          s.status === "active"
                            ? "status-confirmed"
                            : "status-cancelled"
                        }
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1.5">
                        <button
                          className="btn btn-outline btn-sm hover:border-blue-400 hover:text-blue-600"
                          onClick={() => setModal(s)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(s)}
                        >
                          Remove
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
            totalPages={resp?.totalPages || 0}
            onPageChange={setPage}
          />
        </div>
      </div>

      {(modal === "add" || modal?.id) && (
        <StaffModal
          open={true}
          onClose={() => setModal(null)}
          staff={modal !== "add" ? modal : null}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Remove Staff"
        message={`Set "${deleteTarget?.name}" as inactive?`}
        confirmLabel="Set Inactive"
        variant="warning"
      />
    </div>
  );
}
