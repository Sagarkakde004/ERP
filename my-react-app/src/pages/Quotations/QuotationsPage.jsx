import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { quotationApi } from "../../api/quotationApi";
import { customerApi } from "../../api/customerApi";
import { eventApi } from "../../api/eventApi";
import { packageApi } from "../../api/packageApi";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";
import LineItemsEditor from "../../components/ui/LineItemsEditor";
import { formatCurrency, formatDate, today } from "../../utils/format";
import { calcTotals } from "../../utils/financeCalc";

function QuotationModal({ open, onClose, quotation }) {
  const qc = useQueryClient();
  const isEdit = !!quotation?.id;
  const [form, setForm] = useState(
    quotation || {
      customerId: "",
      eventId: "",
      date: today(),
      validTill: "",
      status: "draft",
      discount: 0,
      notes: "",
    },
  );
  const [items, setItems] = useState(
    quotation?.items?.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unit: i.unit,
      rate: i.rate,
      taxPercent: i.taxPercent,
      _isPkg: i.isPkg,
      _pkgName: i.pkgName,
      _menuItems: [],
    })) || [],
  );
  const [pkgPicker, setPkgPicker] = useState(false);

  const { data: customers = [] } = useQuery({
    queryKey: ["customer-summary"],
    queryFn: customerApi.getSummary,
  });
  const { data: events = [] } = useQuery({
    queryKey: ["event-summary", form.customerId],
    queryFn: () => eventApi.getSummary(form.customerId || undefined),
    enabled: true,
  });
  const { data: savedPkgs = [] } = useQuery({
    queryKey: ["pkg-saved-for-quot", form.customerId, form.eventId],
    queryFn: () =>
      packageApi.getSaved({
        eventId: form.eventId || undefined,
        customerId: form.customerId || undefined,
      }),
    enabled: pkgPicker && (!!form.customerId || !!form.eventId),
  });

  const createMut = useMutation({
    mutationFn: quotationApi.create,
    onSuccess: () => {
      toast.success("Quotation saved");
      qc.invalidateQueries({ queryKey: ["quotations"] });
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => quotationApi.update(id, data),
    onSuccess: () => {
      toast.success("Quotation updated");
      qc.invalidateQueries({ queryKey: ["quotations"] });
      onClose();
    },
  });

  const handleSubmit = () => {
    if (!form.customerId || !form.eventId) {
      toast.error("Customer and Event are required");
      return;
    }
    if (!items.length) {
      toast.error("Add at least one item");
      return;
    }
    const payload = {
      ...form,
      customerId: +form.customerId,
      eventId: +form.eventId,
      discount: +form.discount || 0,
      items: items.map((it, i) => ({
        description: it.description || "",
        quantity: +it.quantity,
        unit: it.unit || "plate",
        rate: +it.rate,
        taxPercent: +it.taxPercent || 0,
        sortOrder: i,
        isPkg: !!it._isPkg,
        pkgId: it._pkgId,
        pkgName: it._pkgName,
      })),
    };
    if (isEdit) updateMut.mutate({ id: quotation.id, data: payload });
    else createMut.mutate(payload);
  };

  const applyPkg = (sp) => {
    setItems((prev) => [
      ...prev,
      {
        description: `${sp.packageName} – ${sp.guestCount} Pax`,
        quantity: sp.guestCount,
        unit: "plate",
        rate: sp.perPlate,
        taxPercent: 5,
        _isPkg: true,
        _pkgId: sp.id,
        _pkgName: sp.packageName,
        _menuItems: sp.allMenuItems || [],
      },
    ]);
    setPkgPicker(false);
    toast.success(`${sp.packageName} added`);
  };

  const totals = calcTotals(items, form.discount);
  const busy = createMut.isPending || updateMut.isPending;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="xl"
        title={isEdit ? "Edit Quotation" : "New Quotation"}
        footer={
          <>
            <button className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-info"
              onClick={() => {
                if (quotation?.id)
                  quotationApi.downloadPdf(quotation.id, quotation.qno);
              }}
            >
              📄 PDF
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={busy}
            >
              {busy && <Spinner size="sm" />} Save Quotation
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div>
            <label className="form-label">Customer *</label>
            <select
              className="form-input"
              value={form.customerId}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  customerId: e.target.value,
                  eventId: "",
                }))
              }
            >
              <option value="">Select Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Event *</label>
            <select
              className="form-input"
              value={form.eventId}
              onChange={(e) =>
                setForm((f) => ({ ...f, eventId: e.target.value }))
              }
            >
              <option value="">Select Event</option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Date</label>
            <input
              type="date"
              className="form-input"
              value={form.date || ""}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label">Valid Till</label>
            <input
              type="date"
              className="form-input"
              value={form.validTill || ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, validTill: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="form-label">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              className="form-input"
              value={form.discount || 0}
              onChange={(e) =>
                setForm((f) => ({ ...f, discount: +e.target.value }))
              }
            />
          </div>
          <div>
            <label className="form-label">Status</label>
            <select
              className="form-input"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value }))
              }
            >
              {["draft", "sent", "approved", "rejected"].map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="form-label">Notes</label>
            <input
              className="form-input"
              value={form.notes || ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="flex items-center justify-between mb-3">
          <strong className="text-sm">Line Items</strong>
          <button
            className="btn btn-sm"
            style={{ background: "#f59e0b", color: "#fff" }}
            onClick={() => setPkgPicker(true)}
          >
            📦 Select Package
          </button>
        </div>
        <LineItemsEditor
          items={items}
          onChange={setItems}
          discount={form.discount || 0}
        />
      </Modal>

      {/* Package Picker */}
      <Modal
        open={pkgPicker}
        onClose={() => setPkgPicker(false)}
        title="Select a Package"
        size="md"
        footer={
          <button
            className="btn btn-outline"
            onClick={() => setPkgPicker(false)}
          >
            Cancel
          </button>
        }
      >
        {savedPkgs.length === 0 ? (
          <p className="text-slate-500 text-sm">
            No saved packages for this customer/event. Go to Packages to create
            one first.
          </p>
        ) : (
          savedPkgs.map((sp) => (
            <div
              key={sp.id}
              className="border border-slate-200 rounded-xl p-3 mb-3 cursor-pointer
                                      hover:border-blue-400 hover:bg-blue-50 transition-all"
              onClick={() => applyPkg(sp)}
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="font-bold text-sm">
                    {sp.pkgNo} – {sp.packageName}
                  </div>
                  <div className="text-xs text-slate-500">
                    {sp.eventName} · {sp.guestCount} guests
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {sp.allMenuItems?.slice(0, 6).join(" · ")}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-green-600">
                    {formatCurrency(sp.perPlate)}/plate
                  </div>
                  <div className="text-xs text-slate-500">
                    Total {formatCurrency(sp.total)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </Modal>
    </>
  );
}

export default function QuotationsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: stats } = useQuery({
    queryKey: ["quot-stats"],
    queryFn: quotationApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["quotations", page, search, statusFilter],
    queryFn: () =>
      quotationApi.getAll({
        page,
        size: 10,
        search: search || undefined,
        status: statusFilter || undefined,
      }),
  });

  const deleteMut = useMutation({
    mutationFn: quotationApi.delete,
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const STAT_ITEMS = [
    { k: "total", l: "Total", c: "blue" },
    { k: "draft", l: "Draft", c: "gray" },
    { k: "sent", l: "Sent", c: "info" },
    { k: "approved", l: "Approved", c: "green" },
    { k: "rejected", l: "Rejected", c: "red" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STAT_ITEMS.map(({ k, l }) => (
          <div key={k} className="bg-white rounded-xl shadow-sm p-4">
            <div className="text-xs font-semibold text-slate-500 uppercase">
              {l}
            </div>
            <div className="text-2xl font-bold text-slate-700 mt-1">
              {stats?.[k] || 0}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header flex-col sm:flex-row gap-3">
          <h2>Quotations ({resp?.totalElements || 0})</h2>
          <div className="flex gap-2 flex-wrap">
            <select
              className="form-input w-auto"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              {["draft", "sent", "approved", "rejected"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => setModal("new")}>
              + New Quotation
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (resp?.content || []).length === 0 ? (
            <EmptyState icon="📋" title="No quotations found" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Q.No",
                    "Customer",
                    "Event",
                    "Date",
                    "Valid Till",
                    "Amount",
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
                {(resp?.content || []).map((q, i) => (
                  <tr
                    key={q.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-3 py-3 text-slate-400">
                      {page * 10 + i + 1}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-800">
                      {q.qno}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {q.customerName}
                    </td>
                    <td className="px-3 py-3 text-slate-600 max-w-[130px] truncate">
                      {q.eventName}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                      {formatDate(q.date)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                      {formatDate(q.validTill)}
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-700">
                      {formatCurrency(q.grandTotal)}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`status-${q.status}`}>{q.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1.5">
                        <button
                          className="btn btn-outline btn-sm hover:border-blue-400 hover:text-blue-600"
                          onClick={() => setModal(q)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline btn-sm hover:border-green-400 hover:text-green-600"
                          onClick={() => quotationApi.downloadPdf(q.id, q.qno)}
                        >
                          PDF
                        </button>
                        <button
                          className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                          onClick={() => setDeleteTarget(q)}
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

      {(modal === "new" || modal?.id) && (
        <QuotationModal
          open={true}
          onClose={() => setModal(null)}
          quotation={modal !== "new" ? modal : null}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Quotation"
        message={`Delete ${deleteTarget?.qno}?`}
      />
    </div>
  );
}
