import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { packageApi } from "../../api/packageApi";
import { eventApi } from "../../api/eventApi";
import { formatCurrency } from "../../utils/format";
import Modal from "../../components/ui/Modal";
import Spinner from "../../components/ui/Spinner";
import ConfirmDialog from "../../components/ui/ConfirmDialog";

/* Mirrors PackagePricingService.calcPerPlate() in the backend exactly */
const TIERS = [
  [2000, 0.75],
  [1500, 0.8],
  [1000, 1.0],
  [750, 1.2],
  [500, 1.375],
  [300, 1.65],
  [200, 1.95],
  [100, 2.35],
  [0, 2.8],
];
const calcPerPlate = (baseRate, guestCount) => {
  const mult = (TIERS.find(([min]) => guestCount >= min) ||
    TIERS[TIERS.length - 1])[1];
  return Math.round((baseRate * mult) / 5) * 5;
};

/* ── Customize Modal ─────────────────────────────────────────────── */
function CustomizeModal({
  open,
  onClose,
  pkg,
  basePerPlate,
  guestCount,
  eventId,
}) {
  const qc = useQueryClient();
  const [sections, setSections] = useState(() =>
    (pkg?.sections || []).map((sec) => ({
      title: sec.title,
      items: (sec.items || []).map((it) => ({
        name: it.name,
        included: true,
        extraCost: 0,
      })),
    })),
  );
  const [extraItems, setExtraItems] = useState([]);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCost, setNewItemCost] = useState("");

  const saveMut = useMutation({
    mutationFn: packageApi.saveCustomized,
    onSuccess: () => {
      toast.success(`Customized ${pkg.name} saved!`);
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
      onClose();
    },
  });

  if (!pkg) return null;

  const totalDefaultItems = sections.reduce(
    (s, sec) => s + sec.items.length,
    0,
  );
  const includedCount = sections.reduce(
    (s, sec) => s + sec.items.filter((i) => i.included).length,
    0,
  );
  const extraFromItems = sections.reduce(
    (s, sec) =>
      s +
      sec.items
        .filter((i) => i.included)
        .reduce((s2, i) => s2 + (Number(i.extraCost) || 0), 0),
    0,
  );
  const extraFromCustom = extraItems.reduce(
    (s, i) => s + (Number(i.cost) || 0),
    0,
  );
  const totalExtraCost = extraFromItems + extraFromCustom;

  const includedRatio = includedCount / Math.max(totalDefaultItems, 1);
  const reduction = basePerPlate * 0.2 * (1 - includedRatio);
  let livePerPlate = basePerPlate - reduction + totalExtraCost;
  livePerPlate = Math.max(livePerPlate, basePerPlate * 0.5);
  livePerPlate = Math.round(livePerPlate / 5) * 5;
  const liveTotal = livePerPlate * guestCount;

  const toggleItem = (si, ii) => {
    setSections((prev) =>
      prev.map((sec, s) =>
        s !== si
          ? sec
          : {
              ...sec,
              items: sec.items.map((it, i) =>
                i !== ii ? it : { ...it, included: !it.included },
              ),
            },
      ),
    );
  };
  const setItemCost = (si, ii, val) => {
    setSections((prev) =>
      prev.map((sec, s) =>
        s !== si
          ? sec
          : {
              ...sec,
              items: sec.items.map((it, i) =>
                i !== ii ? it : { ...it, extraCost: val },
              ),
            },
      ),
    );
  };
  const addCustomItem = () => {
    if (!newItemName.trim()) {
      toast.error("Enter an item name");
      return;
    }
    setExtraItems((prev) => [
      ...prev,
      { name: newItemName.trim(), cost: Number(newItemCost) || 0 },
    ]);
    setNewItemName("");
    setNewItemCost("");
  };
  const removeCustomItem = (idx) =>
    setExtraItems((prev) => prev.filter((_, i) => i !== idx));

  const handleSave = () => {
    saveMut.mutate({
      packageId: pkg.id,
      eventId: Number(eventId),
      guestCount,
      sections: sections.map((sec) => ({
        title: sec.title,
        items: sec.items.map((it) => ({
          name: it.name,
          included: it.included,
          extraCost: Number(it.extraCost) || 0,
        })),
      })),
      extraItems: extraItems.map((i) => ({
        name: i.name,
        cost: Number(i.cost),
      })),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`✏ Customize ${pkg.name}`}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-success"
            onClick={handleSave}
            disabled={saveMut.isPending}
          >
            {saveMut.isPending && <Spinner size="sm" />} 💾 Save Package
          </button>
        </>
      }
    >
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-5 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs text-slate-500 mb-0.5">
            Per Plate (auto-calculated)
          </div>
          <div className="text-2xl font-extrabold text-green-600">
            {formatCurrency(livePerPlate)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 mb-0.5">
            Total ({guestCount} guests)
          </div>
          <div className="text-lg font-bold text-[#1a3c5e]">
            {formatCurrency(liveTotal)}
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        ✓ Uncheck items to remove them (lowers price). Add ₹ extra cost per item
        to increase it.
      </p>

      <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
        {sections.map((sec, si) => (
          <div key={si}>
            {sec.title && (
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                {sec.title}
              </div>
            )}
            <div className="space-y-1.5">
              {sec.items.map((it, ii) => (
                <div
                  key={ii}
                  className="flex items-center gap-2 py-1.5 border-b border-slate-100"
                >
                  <input
                    type="checkbox"
                    checked={it.included}
                    onChange={() => toggleItem(si, ii)}
                    className="w-4 h-4 accent-[#1a3c5e] cursor-pointer flex-shrink-0"
                  />
                  <span
                    className={`flex-1 text-sm ${it.included ? "text-slate-700" : "text-slate-400 line-through"}`}
                  >
                    {it.name}
                  </span>
                  <span className="text-xs text-slate-400 flex-shrink-0">
                    Extra ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={it.extraCost}
                    disabled={!it.included}
                    onChange={(e) => setItemCost(si, ii, e.target.value)}
                    className="w-16 px-2 py-1 border border-slate-300 rounded text-xs text-right disabled:bg-slate-50"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t-2 border-dashed border-slate-200">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
          ➕ Add Custom Item
        </div>
        <div className="flex gap-2 flex-wrap mb-2">
          <input
            className="form-input flex-1 min-w-[160px]"
            placeholder="Item name (e.g. Masala Paneer)"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
          />
          <input
            type="number"
            min="0"
            className="form-input w-32"
            placeholder="Extra ₹/plate"
            value={newItemCost}
            onChange={(e) => setNewItemCost(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" onClick={addCustomItem}>
            Add
          </button>
        </div>
        {extraItems.length > 0 && (
          <div className="space-y-1">
            {extraItems.map((it, i) => (
              <div key={i} className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked disabled className="w-4 h-4" />
                <span className="flex-1 text-green-700 font-semibold">
                  {it.name}
                </span>
                <span className="text-xs text-slate-500">
                  +₹{it.cost}/plate
                </span>
                <button
                  onClick={() => removeCustomItem(i)}
                  className="text-red-500 hover:text-red-700 text-base px-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ── Main PackagesPage ───────────────────────────────────────────── */
export default function PackagesPage() {
  const qc = useQueryClient();
  const [selectedEvent, setSelectedEvent] = useState("");
  const [customizeTarget, setCustomizeTarget] = useState(null);
  const [viewModal, setViewModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["event-summary"],
    queryFn: () => eventApi.getSummary(),
  });
  const { data: defaults = [], isLoading: pkgsLoading } = useQuery({
    queryKey: ["pkg-defaults"],
    queryFn: packageApi.getDefaults,
  });
  const { data: saved = [] } = useQuery({
    queryKey: ["pkg-saved", selectedEvent],
    queryFn: () =>
      packageApi.getSaved(selectedEvent ? { eventId: selectedEvent } : {}),
  });

  const event = events.find((e) => String(e.id) === String(selectedEvent));
  const guestCount = event?.guestCount || 100;

  const quickSaveMut = useMutation({
    mutationFn: packageApi.quickSave,
    onSuccess: () => {
      toast.success("Package saved!");
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
    },
  });
  const deleteMut = useMutation({
    mutationFn: packageApi.deleteSaved,
    onSuccess: () => {
      toast.success("Package deleted");
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-5">
        <label className="form-label">Select Event to Create Package</label>
        {eventsLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
            <Spinner size="sm" /> Loading events...
          </div>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-500 py-2">
            No events found.{" "}
            <a href="/events" className="text-blue-600 underline">
              Create an event first
            </a>
            , then come back here.
          </p>
        ) : (
          <select
            className="form-input max-w-lg"
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
          >
            <option value="">— Select an event —</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} – {e.customerName} ({e.guestCount} guests)
              </option>
            ))}
          </select>
        )}
      </div>

      {event && (
        <div className="bg-gradient-to-r from-[#1a3c5e] to-[#2563a8] rounded-xl p-5 text-white">
          <h3 className="font-bold text-base mb-3">🎉 {event.name}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Customer", event.customerName],
              ["Guest Count", event.guestCount],
              ["Date", event.date],
              ["Status", (event.status || "").toUpperCase()],
            ].map(([l, v]) => (
              <div key={l} className="bg-white/15 rounded-lg px-3 py-2">
                <div className="text-white/60 text-xs">{l}</div>
                <div className="font-bold text-sm mt-0.5">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedEvent && (
        <>
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
            📦 Catering Packages for {guestCount} Guests
          </h2>

          {pkgsLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : defaults.length === 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
              <div className="text-3xl mb-2">📦</div>
              <p className="text-amber-800 font-semibold">
                No catering packages found in the database.
              </p>
              <p className="text-amber-700 text-sm mt-1">
                Restart the backend once — packages are seeded automatically on
                first run.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {defaults.map((pkg) => {
                const perPlate = calcPerPlate(pkg.baseRate, guestCount);
                const total = perPlate * guestCount;
                return (
                  <div
                    key={pkg.id}
                    className="bg-white rounded-xl shadow-sm border-2 border-slate-200
                                               hover:shadow-md hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col"
                  >
                    <div className="bg-[#1a3c5e] text-white px-4 py-4">
                      <div className="font-bold text-sm">{pkg.name}</div>
                      <div className="text-2xl font-extrabold mt-1">
                        {formatCurrency(perPlate)}
                        <span className="text-sm font-normal opacity-70">
                          /plate
                        </span>
                      </div>
                      <div className="text-xs opacity-70 mt-0.5">
                        Total: {formatCurrency(total)} for {guestCount} guests
                      </div>
                    </div>
                    <div className="p-4 text-xs space-y-3 flex-1 overflow-y-auto max-h-48">
                      {(pkg.sections || []).map((sec, si) => (
                        <div key={si}>
                          {sec.title && (
                            <div className="font-bold text-slate-500 uppercase tracking-wide mb-1">
                              {sec.title}
                            </div>
                          )}
                          <ul className="space-y-0.5">
                            {(sec.items || []).map((it, ii) => (
                              <li
                                key={ii}
                                className="flex items-start gap-1 text-slate-700"
                              >
                                <span className="text-[#1a3c5e] font-bold mt-0.5">
                                  •
                                </span>
                                {it.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 p-3 border-t border-slate-100">
                      <button
                        className="btn btn-outline btn-sm flex-1"
                        onClick={() => setCustomizeTarget({ pkg, perPlate })}
                      >
                        ✏ Customize
                      </button>
                      <button
                        className="btn btn-success btn-sm flex-1"
                        disabled={quickSaveMut.isPending}
                        onClick={() =>
                          quickSaveMut.mutate({
                            packageId: pkg.id,
                            eventId: Number(selectedEvent),
                            guestCount,
                          })
                        }
                      >
                        💾 Save
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="card">
        <div className="card-header">
          <h2>Saved Packages ({saved.length})</h2>
        </div>
        <div className="card-body space-y-3">
          {saved.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              <div className="text-4xl mb-2">📦</div>
              <p>
                No packages saved yet. Select an event above and save a package.
              </p>
            </div>
          ) : (
            saved.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between gap-4 p-4 border border-slate-200
                                        rounded-xl hover:bg-slate-50 flex-wrap"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-800">
                    {sp.pkgNo} – {sp.packageName}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    📅 {sp.eventName} · 👤 {sp.customerName} · 👥{" "}
                    {sp.guestCount} guests
                  </div>
                  <div className="text-xs text-slate-400 mt-1 truncate">
                    {(sp.allMenuItems || []).slice(0, 6).join(" · ")}
                    {(sp.allMenuItems || []).length > 6
                      ? ` +${sp.allMenuItems.length - 6} more`
                      : ""}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-lg font-extrabold text-green-600">
                    {formatCurrency(sp.perPlate)}
                    <span className="text-xs font-normal text-slate-400">
                      /plate
                    </span>
                  </div>
                  <div className="text-sm text-slate-500">
                    Total: {formatCurrency(sp.total)}
                  </div>
                  <div className="flex gap-2 mt-2 justify-end">
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => setViewModal(sp)}
                    >
                      👁 View
                    </button>
                    <button
                      className="btn btn-outline btn-sm hover:border-red-400 hover:text-red-600"
                      onClick={() => setDeleteTarget(sp)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {customizeTarget && (
        <CustomizeModal
          open={true}
          onClose={() => setCustomizeTarget(null)}
          pkg={customizeTarget.pkg}
          basePerPlate={customizeTarget.perPlate}
          guestCount={guestCount}
          eventId={selectedEvent}
        />
      )}

      <Modal
        open={!!viewModal}
        onClose={() => setViewModal(null)}
        title={viewModal ? `${viewModal.pkgNo} – ${viewModal.packageName}` : ""}
        size="md"
        footer={
          <button
            className="btn btn-outline"
            onClick={() => setViewModal(null)}
          >
            Close
          </button>
        }
      >
        {viewModal && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-green-50 rounded-lg p-3 text-center">
                <div className="text-xs text-slate-500">Per Plate</div>
                <div className="text-xl font-extrabold text-green-600">
                  {formatCurrency(viewModal.perPlate)}
                </div>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 text-center">
                <div className="text-xs text-slate-500">Grand Total</div>
                <div className="text-xl font-extrabold text-blue-600">
                  {formatCurrency(viewModal.total)}
                </div>
                <div className="text-xs text-slate-400">
                  {viewModal.guestCount} guests
                </div>
              </div>
            </div>
            {(viewModal.sections || []).map((sec, si) => (
              <div key={si}>
                {sec.title && (
                  <div className="text-xs font-bold text-slate-500 uppercase mb-1">
                    {sec.title}
                  </div>
                )}
                <ul className="text-sm text-slate-700 space-y-0.5">
                  {(sec.items || []).map((it, ii) => (
                    <li key={ii} className="flex gap-1">
                      <span className="text-[#1a3c5e]">•</span>
                      {it.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteMut.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Package"
        message={`Delete "${deleteTarget?.packageName}"?`}
      />
    </div>
  );
}
