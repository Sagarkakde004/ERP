import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { eventApi } from "../../api/eventApi";
import { customerApi } from "../../api/customerApi";
import Modal from "../../components/ui/Modal";
import SearchBar from "../../components/ui/SearchBar";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Spinner from "../../components/ui/Spinner";
import Pagination from "../../components/ui/Pagination";
import { formatCurrency, formatDate, today } from "../../utils/format";

const STATUSES = ["All", "pending", "confirmed", "completed", "cancelled"];
const EVENT_TYPES = [
  "Wedding",
  "Engagement",
  "Anniversary",
  "Birthday",
  "Corporate",
  "Social",
  "Other",
];

function EventModal({ open, onClose, event }) {
  const qc = useQueryClient();
  const { data: customers = [] } = useQuery({
    queryKey: ["customer-summary"],
    queryFn: customerApi.getSummary,
  });
  const [form, setForm] = useState(
    event || {
      name: "",
      customerId: "",
      type: "Wedding",
      date: "",
      venue: "",
      guestCount: "",
      budget: "",
      status: "pending",
      notes: "",
    },
  );
  const [errors, setErrors] = useState({});

  const createMut = useMutation({
    mutationFn: eventApi.create,
    onSuccess: () => {
      toast.success("Event added");
      qc.invalidateQueries({ queryKey: ["events"] });
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => eventApi.update(id, data),
    onSuccess: () => {
      toast.success("Event updated");
      qc.invalidateQueries({ queryKey: ["events"] });
      onClose();
    },
  });

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = "Event name is required";
    if (!form.customerId) e.customerId = "Customer is required";
    if (!form.date) e.date = "Date is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const payload = {
      ...form,
      customerId: parseInt(form.customerId),
      guestCount: parseInt(form.guestCount) || 0,
      budget: parseFloat(form.budget) || 0,
    };
    if (event?.id) updateMut.mutate({ id: event.id, data: payload });
    else createMut.mutate(payload);
  };

  const busy = createMut.isPending || updateMut.isPending;
  const f = (k) => (v) =>
    setForm((p) => ({ ...p, [k]: typeof v === "string" ? v : v.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={event?.id ? "Edit Event" : "Add New Event"}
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
            {busy && <Spinner size="sm" />} Save Event
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="form-label">Event Name *</label>
          <input
            className="form-input"
            value={form.name}
            onChange={f("name")}
            placeholder="e.g. Sharma Wedding Reception"
          />
          {errors.name && <p className="form-error">{errors.name}</p>}
        </div>
        <div>
          <label className="form-label">Customer *</label>
          <select
            className="form-input"
            value={form.customerId}
            onChange={f("customerId")}
          >
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} – {c.phone}
              </option>
            ))}
          </select>
          {errors.customerId && (
            <p className="form-error">{errors.customerId}</p>
          )}
        </div>
        <div>
          <label className="form-label">Event Type</label>
          <select className="form-input" value={form.type} onChange={f("type")}>
            {EVENT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Event Date *</label>
          <input
            type="date"
            className="form-input"
            value={form.date || ""}
            onChange={f("date")}
          />
          {errors.date && <p className="form-error">{errors.date}</p>}
        </div>
        <div>
          <label className="form-label">Guest Count</label>
          <input
            type="number"
            className="form-input"
            value={form.guestCount || ""}
            onChange={f("guestCount")}
            placeholder="Number of guests"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label">Venue</label>
          <input
            className="form-input"
            value={form.venue || ""}
            onChange={f("venue")}
            placeholder="Venue name and address"
          />
        </div>
        <div>
          <label className="form-label">Budget (₹)</label>
          <input
            type="number"
            className="form-input"
            value={form.budget || ""}
            onChange={f("budget")}
            placeholder="Estimated budget"
          />
        </div>
        <div>
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={form.status}
            onChange={f("status")}
          >
            {["pending", "confirmed", "completed", "cancelled"].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="form-label">Notes</label>
          <textarea
            className="form-input h-16 resize-none"
            value={form.notes || ""}
            onChange={f("notes")}
          />
        </div>
      </div>
    </Modal>
  );
}

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const qc = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ["event-stats"],
    queryFn: eventApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["events", search, status, page],
    queryFn: () =>
      eventApi.getAll({
        search: search || undefined,
        status: status !== "All" ? status : undefined,
        page,
        size: 10,
      }),
  });

  const deleteMut = useMutation({
    mutationFn: eventApi.delete,
    onSuccess: () => {
      toast.success("Event deleted");
      qc.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (e) =>
      toast.error(e.response?.data?.message || "Cannot delete event"),
  });

  const events = resp?.content || [];

  return (
    <div className="space-y-5">
      {/* Status filter pills */}
      <div className="flex gap-2 flex-wrap items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatus(s);
                setPage(0);
              }}
              className={`btn btn-sm ${status === s ? "btn-primary" : "btn-outline"}`}
            >
              {s === "All"
                ? `All (${stats ? Object.values(stats).reduce((a, b) => a + b, 0) : 0})`
                : `${s.charAt(0).toUpperCase() + s.slice(1)} (${stats?.[s] || 0})`}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setModal("add")}>
          + Add Event
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Events ({resp?.totalElements || 0})</h2>
          <SearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(0);
            }}
            placeholder="Search events..."
          />
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              icon="📅"
              title="No events found"
              action={
                <button
                  className="btn btn-primary"
                  onClick={() => setModal("add")}
                >
                  + Add Event
                </button>
              }
            />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Event",
                    "Customer",
                    "Type",
                    "Date",
                    "Guests",
                    "Budget",
                    "Paid ✓",
                    "Balance",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wide border-b border-slate-200 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {events.map((ev, i) => (
                  <tr
                    key={ev.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-3 py-3 text-slate-400">
                      {page * 10 + i + 1}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-800 max-w-[150px] truncate">
                        {ev.name}
                      </div>
                      {ev.quotationId && (
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                          Q-linked
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {ev.customerName}
                    </td>
                    <td className="px-3 py-3">
                      <span className="badge badge-info">{ev.type}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {formatDate(ev.date)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {ev.guestCount}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700">
                      {formatCurrency(ev.budget)}
                    </td>
                    <td className="px-3 py-3 font-semibold text-green-600">
                      {formatCurrency(ev.paid)}
                    </td>
                    <td
                      className={`px-3 py-3 font-semibold ${ev.balance > 0 ? "text-red-600" : "text-green-600"}`}
                    >
                      {formatCurrency(ev.balance)}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`status-${ev.status}`}>{ev.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1.5">
                        <button
                          className="btn btn-outline btn-sm hover:border-blue-400 hover:text-blue-600"
                          onClick={() => setModal(ev)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(ev)}
                        >
                          Del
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

      {(modal === "add" || (modal && modal.id)) && (
        <EventModal
          open={true}
          onClose={() => setModal(null)}
          event={modal !== "add" ? modal : null}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Event"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
      />
    </div>
  );
}
