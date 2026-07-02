import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { invoiceApi } from "../../api/invoiceApi";
import { customerApi } from "../../api/customerApi";
import { eventApi } from "../../api/eventApi";
import { quotationApi } from "../../api/quotationApi";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";
import LineItemsEditor from "../../components/ui/LineItemsEditor";
import { formatCurrency, formatDate, today } from "../../utils/format";

/* ── Mark Paid Modal ─────────────────────────────────────── */
function MarkPaidModal({ open, onClose, invoice }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    method: "Cash",
    date: today(),
    reference: "",
    notes: "",
  });
  const mut = useMutation({
    mutationFn: (data) => invoiceApi.markPaid(invoice?.id, data),
    onSuccess: () => {
      toast.success("Invoice marked paid ✓ — Revenue recorded in Accounts");
      qc.invalidateQueries({ queryKey: ["invoices"] });
      onClose();
    },
  });
  if (!invoice) return null;
  const alreadyPaid = invoice.paidAmount || 0;
  const remaining = Math.max(0, (invoice.grandTotal || 0) - alreadyPaid);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="✅ Mark Invoice Paid"
      size="md"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-success"
            onClick={() => mut.mutate(form)}
            disabled={mut.isPending}
          >
            {mut.isPending && <Spinner size="sm" />} Confirm Mark Paid & Save to
            Accounts
          </button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3 mb-4 bg-green-50 rounded-xl p-4 text-center">
        <div>
          <div className="text-xs text-slate-500">Invoice Total</div>
          <div className="font-bold text-base">
            {formatCurrency(invoice.grandTotal)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Already Paid</div>
          <div className="font-bold text-base text-green-600">
            {formatCurrency(alreadyPaid)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Amount Due</div>
          <div className="font-bold text-base text-red-600">
            {formatCurrency(remaining)}
          </div>
        </div>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-xs text-amber-800">
        <strong>What happens:</strong> ✓ Payment record created · ✓ Income entry
        (₹{remaining.toLocaleString("en-IN")}) added to Accounts · ✓ Event
        balance updated
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Payment Method *</label>
          <select
            className="form-input"
            value={form.method}
            onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
          >
            {[
              "Cash",
              "Bank Transfer",
              "Online Transfer",
              "Cheque",
              "UPI",
              "Card",
            ].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Payment Date</label>
          <input
            type="date"
            className="form-input"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div>
          <label className="form-label">Reference No.</label>
          <input
            className="form-input"
            placeholder="TXN / Cheque ref"
            value={form.reference}
            onChange={(e) =>
              setForm((f) => ({ ...f, reference: e.target.value }))
            }
          />
        </div>
        <div>
          <label className="form-label">Notes</label>
          <input
            className="form-input"
            placeholder="Payment notes"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>
      </div>
    </Modal>
  );
}

/* ── Partial Payment Modal ───────────────────────────────── */
function PartialPayModal({ open, onClose, invoice }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    amount: "",
    method: "Cash",
    date: today(),
    reference: "",
    notes: "",
  });
  const mut = useMutation({
    mutationFn: (data) => invoiceApi.partialPayment(invoice?.id, data),
    onSuccess: () => {
      toast.success("Payment recorded");
      qc.invalidateQueries({ queryKey: ["invoices"] });
      onClose();
    },
  });
  if (!invoice) return null;
  const alreadyPaid = invoice.paidAmount || 0;
  const remaining = Math.max(0, (invoice.grandTotal || 0) - alreadyPaid);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`💳 Partial Payment – ${invoice.invNo}`}
      size="md"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-warning"
            onClick={() => mut.mutate({ ...form, amount: +form.amount })}
            disabled={mut.isPending}
          >
            {mut.isPending && <Spinner size="sm" />} Record Payment
          </button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3 mb-4 bg-blue-50 rounded-xl p-3 text-center text-sm">
        <div>
          <div className="text-xs text-slate-500">Invoice Total</div>
          <div className="font-bold">{formatCurrency(invoice.grandTotal)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Paid So Far</div>
          <div className="font-bold text-green-600">
            {formatCurrency(alreadyPaid)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Remaining</div>
          <div className="font-bold text-red-600">
            {formatCurrency(remaining)}
          </div>
        </div>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-xs text-amber-800">
        ⚠ Partial payments go to Payment Tracking but{" "}
        <strong>not to Accounts</strong> until invoice is fully paid.
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Amount (₹) *</label>
          <input
            type="number"
            className="form-input"
            value={form.amount}
            max={remaining}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            placeholder={remaining}
          />
        </div>
        <div>
          <label className="form-label">Payment Method</label>
          <select
            className="form-input"
            value={form.method}
            onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
          >
            {[
              "Cash",
              "Bank Transfer",
              "Online Transfer",
              "Cheque",
              "UPI",
              "Card",
            ].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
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
            placeholder="TXN ref"
          />
        </div>
      </div>
    </Modal>
  );
}

/* ── Invoice Modal ───────────────────────────────────────── */
function InvoiceModal({ open, onClose, invoice }) {
  const qc = useQueryClient();
  const isEdit = !!invoice?.id;
  const [form, setForm] = useState(
    invoice || {
      customerId: "",
      eventId: "",
      quotationId: "",
      date: today(),
      dueDate: "",
      status: "unpaid",
      discount: 0,
      notes: "",
    },
  );
  const [items, setItems] = useState(
    invoice?.items?.map((i) => ({
      description: i.description,
      quantity: +i.quantity,
      unit: i.unit,
      rate: +i.rate,
      taxPercent: +i.taxPercent,
    })) || [],
  );
  const [markPaidNow, setMarkPaidNow] = useState(false);
  const [payForm, setPayForm] = useState({
    method: "Cash",
    date: today(),
    reference: "",
    notes: "",
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customer-summary"],
    queryFn: customerApi.getSummary,
  });
  const { data: events = [] } = useQuery({
    queryKey: ["event-summary", form.customerId],
    queryFn: () => eventApi.getSummary(form.customerId || undefined),
  });
  const { data: quotations = [] } = useQuery({
    queryKey: ["quot-summary", form.eventId],
    queryFn: () => quotationApi.getSummary(form.eventId || undefined),
    enabled: !!form.eventId,
  });

  // Auto-load items from quotation
  const handleQuotationChange = async (e) => {
    const qid = e.target.value;
    setForm((f) => ({ ...f, quotationId: qid }));
    if (qid && !items.length) {
      const q = await quotationApi.getById(qid);
      if (q?.items?.length) {
        setItems(
          q.items.map((i) => ({
            description: i.description,
            quantity: +i.quantity,
            unit: i.unit,
            rate: +i.rate,
            taxPercent: +i.taxPercent,
          })),
        );
        toast.success("Line items loaded from quotation");
      }
    }
  };

  const createMut = useMutation({
    mutationFn: invoiceApi.create,
    onSuccess: () => {
      toast.success("Invoice created");
      qc.invalidateQueries({ queryKey: ["invoices"] });
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => invoiceApi.update(id, data),
    onSuccess: () => {
      toast.success("Invoice updated");
      qc.invalidateQueries({ queryKey: ["invoices"] });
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
      quotationId: form.quotationId ? +form.quotationId : null,
      discount: +form.discount || 0,
      items: items.map((it, i) => ({
        description: it.description || "",
        quantity: +it.quantity,
        unit: it.unit || "plate",
        rate: +it.rate,
        taxPercent: +it.taxPercent || 0,
        sortOrder: i,
      })),
      markPaidNow: !isEdit && markPaidNow,
      ...(markPaidNow && !isEdit
        ? {
            paymentMethod: payForm.method,
            paymentDate: payForm.date,
            paymentReference: payForm.reference,
            paymentNotes: payForm.notes,
          }
        : {}),
    };
    if (isEdit) updateMut.mutate({ id: invoice.id, data: payload });
    else createMut.mutate(payload);
  };

  const busy = createMut.isPending || updateMut.isPending;
  const isPaid = invoice?.status === "paid";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={isEdit ? "Edit Invoice" : "New Invoice"}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          {invoice?.id && (
            <button
              className="btn btn-info"
              onClick={() => invoiceApi.downloadPdf(invoice.id, invoice.invNo)}
            >
              📄 PDF
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={busy}
          >
            {busy && <Spinner size="sm" />} Save Invoice
          </button>
        </>
      }
    >
      {isPaid && (
        <div className="bg-green-50 border-2 border-green-400 rounded-lg p-3 mb-4 text-green-700 font-semibold text-sm">
          ✅ This invoice is PAID — revenue has been recorded in Accounts
        </div>
      )}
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
                quotationId: "",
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
              setForm((f) => ({
                ...f,
                eventId: e.target.value,
                quotationId: "",
              }))
            }
          >
            <option value="">Select Event</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.status === "confirmed" ? "✓" : ""} {e.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Linked Quotation</label>
          <select
            className="form-input"
            value={form.quotationId || ""}
            onChange={handleQuotationChange}
          >
            <option value="">No quotation</option>
            {quotations.map((q) => (
              <option key={q.id} value={q.id}>
                {q.qno} – {formatCurrency(q.grandTotal)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={form.status}
            disabled={isPaid}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
          >
            {["unpaid", "partial", "paid"].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Invoice Date</label>
          <input
            type="date"
            className="form-input"
            value={form.date || ""}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div>
          <label className="form-label">Due Date</label>
          <input
            type="date"
            className="form-input"
            value={form.dueDate || ""}
            onChange={(e) =>
              setForm((f) => ({ ...f, dueDate: e.target.value }))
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
          <label className="form-label">Notes</label>
          <input
            className="form-input"
            value={form.notes || ""}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>
      </div>
      <strong className="text-sm block mb-3">Line Items</strong>
      <LineItemsEditor
        items={items}
        onChange={setItems}
        discount={form.discount || 0}
        readOnly={isPaid}
      />
      {!isEdit && !isPaid && (
        <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-sm text-amber-800 mb-3">
            <input
              type="checkbox"
              checked={markPaidNow}
              onChange={(e) => setMarkPaidNow(e.target.checked)}
              className="w-4 h-4 accent-amber-600"
            />
            Mark as paid immediately (optional)
          </label>
          {markPaidNow && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Payment Method</label>
                <select
                  className="form-input"
                  value={payForm.method}
                  onChange={(e) =>
                    setPayForm((f) => ({ ...f, method: e.target.value }))
                  }
                >
                  {[
                    "Cash",
                    "Bank Transfer",
                    "Online Transfer",
                    "Cheque",
                    "UPI",
                    "Card",
                  ].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Payment Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={payForm.date}
                  onChange={(e) =>
                    setPayForm((f) => ({ ...f, date: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="form-label">Reference No.</label>
                <input
                  className="form-input"
                  value={payForm.reference}
                  onChange={(e) =>
                    setPayForm((f) => ({ ...f, reference: e.target.value }))
                  }
                  placeholder="TXN ref"
                />
              </div>
              <div>
                <label className="form-label">Notes</label>
                <input
                  className="form-input"
                  value={payForm.notes}
                  onChange={(e) =>
                    setPayForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  placeholder="Payment notes"
                />
              </div>
              <div className="col-span-2 text-xs text-green-700 font-semibold">
                ✓ On save: payment record + account income entry will be created
                automatically
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ── Main InvoicesPage ───────────────────────────────────── */
export default function InvoicesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState(null);
  const [markPaidTarget, setMarkPaidTarget] = useState(null);
  const [partialTarget, setPartialTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: stats } = useQuery({
    queryKey: ["inv-stats"],
    queryFn: invoiceApi.getStats,
  });
  const { data: resp, isLoading } = useQuery({
    queryKey: ["invoices", page, statusFilter],
    queryFn: () =>
      invoiceApi.getAll({ page, size: 10, status: statusFilter || undefined }),
  });
  const deleteMut = useMutation({
    mutationFn: invoiceApi.delete,
    onSuccess: () => {
      toast.success("Invoice deleted");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });

  const STAT_CARDS = [
    {
      l: "Total Invoiced",
      v: stats?.totalInvoiced,
      c: "text-blue-600",
      currency: true,
    },
    {
      l: "Collected",
      v: stats?.totalCollected,
      c: "text-green-600",
      currency: true,
    },
    {
      l: "Partial",
      v: stats?.partialCount,
      c: "text-amber-600",
      currency: false,
    },
    {
      l: "Pending Dues",
      v: stats?.pendingDues,
      c: "text-red-600",
      currency: true,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ l, v, c, currency }) => (
          <div key={l} className="bg-white rounded-xl shadow-sm p-4">
            <div className="text-xs font-semibold text-slate-500 uppercase">
              {l}
            </div>
            <div className={`text-2xl font-bold mt-1 ${c}`}>
              {currency ? formatCurrency(v) : v || 0}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header flex-col sm:flex-row gap-3">
          <h2>Invoices ({resp?.totalElements || 0})</h2>
          <div className="flex gap-2 flex-wrap">
            <select
              className="form-input w-auto"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              {["paid", "partial", "unpaid"].map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => setModal("new")}>
              + New Invoice
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : (resp?.content || []).length === 0 ? (
            <EmptyState icon="🧾" title="No invoices found" />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "#",
                    "Invoice No",
                    "Customer",
                    "Event",
                    "Date",
                    "Due",
                    "Total",
                    "Paid",
                    "Balance",
                    "Status",
                    "Finance",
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
                {(resp?.content || []).map((inv, i) => {
                  const overdue = inv.isOverdue;
                  return (
                    <tr
                      key={inv.id}
                      className={`border-b border-slate-100 hover:bg-slate-50 ${overdue ? "bg-red-50" : ""}`}
                    >
                      <td className="px-3 py-3 text-slate-400">
                        {page * 10 + i + 1}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {inv.invNo}
                      </td>
                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {inv.customerName}
                      </td>
                      <td className="px-3 py-3 text-slate-600 max-w-[120px] truncate">
                        {inv.eventName}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                        {formatDate(inv.date)}
                      </td>
                      <td
                        className={`px-3 py-3 whitespace-nowrap ${overdue ? "text-red-600 font-semibold" : ""}`}
                      >
                        {formatDate(inv.dueDate)}
                        {overdue && " ⚠"}
                      </td>
                      <td className="px-3 py-3 font-bold text-slate-700">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="px-3 py-3 font-semibold text-green-600">
                        {formatCurrency(inv.paidAmount)}
                      </td>
                      <td
                        className={`px-3 py-3 font-semibold ${inv.balanceDue > 0 ? "text-red-600" : "text-green-600"}`}
                      >
                        {formatCurrency(inv.balanceDue)}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`status-${inv.status}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {inv.inAccounts ? (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-semibold">
                            ✓ In Accounts
                          </span>
                        ) : (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">
                            ⏳ Pending
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1 flex-wrap">
                          {inv.status !== "paid" && (
                            <button
                              className="btn btn-success btn-sm text-xs px-2 py-1"
                              onClick={() => setMarkPaidTarget(inv)}
                            >
                              ✓ Mark Paid
                            </button>
                          )}
                          {(inv.status === "unpaid" ||
                            inv.status === "partial") && (
                            <button
                              className="btn btn-warning btn-sm text-xs px-2 py-1"
                              onClick={() => setPartialTarget(inv)}
                            >
                              + Pay
                            </button>
                          )}
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => setModal(inv)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline btn-sm hover:border-green-400 hover:text-green-600"
                            onClick={() =>
                              invoiceApi.downloadPdf(inv.id, inv.invNo)
                            }
                          >
                            PDF
                          </button>
                          <button
                            className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                            onClick={() => setDeleteTarget(inv)}
                          >
                            Del
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
        <InvoiceModal
          open={true}
          onClose={() => setModal(null)}
          invoice={modal !== "new" ? modal : null}
        />
      )}
      <MarkPaidModal
        open={!!markPaidTarget}
        onClose={() => setMarkPaidTarget(null)}
        invoice={markPaidTarget}
      />
      <PartialPayModal
        open={!!partialTarget}
        onClose={() => setPartialTarget(null)}
        invoice={partialTarget}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Invoice"
        message="This will also remove linked payments and account entries."
      />
    </div>
  );
}
