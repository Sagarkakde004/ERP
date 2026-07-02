import { formatCurrency } from "../../utils/format";
import { calcTotals } from "../../utils/financeCalc";
import { useState } from "react";

const UNITS = ["plate", "glass", "lumpsum", "kg", "person", "day", "hour"];

export default function LineItemsEditor({
  items,
  onChange,
  discount = 0,
  readOnly = false,
}) {
  const updateItem = (idx, field, val) => {
    const updated = items.map((it, i) =>
      i === idx ? { ...it, [field]: val } : it,
    );
    onChange(updated);
  };
  const removeItem = (idx) => onChange(items.filter((_, i) => i !== idx));
  const addItem = () =>
    onChange([
      ...items,
      { description: "", quantity: 1, unit: "plate", rate: 0, taxPercent: 5 },
    ]);

  const totals = calcTotals(items, discount);

  return (
    <div>
      {/* Header */}
      <div
        className="hidden md:grid gap-2 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide"
        style={{ gridTemplateColumns: "1fr 70px 90px 90px 90px 36px" }}
      >
        <span>Description</span>
        <span>Qty</span>
        <span>Unit</span>
        <span>Rate (₹)</span>
        <span>Tax %</span>
        <span></span>
      </div>

      {/* Items */}
      {items.map((it, i) =>
        it._isPkg ? (
          <div
            key={i}
            className="bg-green-50 border-2 border-green-200 rounded-lg p-3 mb-2 flex items-start gap-3 flex-wrap"
          >
            <div className="flex-1 min-w-[160px]">
              <div className="font-bold text-sm text-green-700">
                📦 {it._pkgName}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {(it._menuItems || []).slice(0, 6).join(" • ")}
                {(it._menuItems || []).length > 6
                  ? ` +${it._menuItems.length - 6} more`
                  : ""}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-center">
                <div className="text-xs text-slate-500 mb-1">Guests</div>
                <input
                  type="number"
                  value={it.quantity}
                  min="1"
                  onChange={(e) => updateItem(i, "quantity", +e.target.value)}
                  className="w-16 form-input text-center font-bold py-1.5"
                  disabled={readOnly}
                />
              </div>
              <div className="text-center">
                <div className="text-xs text-slate-500 mb-1">₹/plate</div>
                <input
                  type="number"
                  value={it.rate}
                  min="0"
                  onChange={(e) => updateItem(i, "rate", +e.target.value)}
                  className="w-20 form-input text-center font-bold text-green-700 py-1.5"
                  disabled={readOnly}
                />
              </div>
              <div className="text-center">
                <div className="text-xs text-slate-500 mb-1">Tax%</div>
                <input
                  type="number"
                  value={it.taxPercent}
                  min="0"
                  onChange={(e) => updateItem(i, "taxPercent", +e.target.value)}
                  className="w-14 form-input text-center py-1.5"
                  disabled={readOnly}
                />
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500 mb-1">Amount</div>
                <div className="font-bold text-[#1a3c5e]">
                  {formatCurrency(it.quantity * it.rate)}
                </div>
              </div>
              {!readOnly && (
                <button
                  onClick={() => removeItem(i)}
                  className="bg-red-500 text-white border-none rounded-lg px-2 py-1 cursor-pointer text-base"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            key={i}
            className="grid gap-1.5 mb-2 items-center"
            style={{ gridTemplateColumns: "1fr 70px 90px 90px 90px 36px" }}
          >
            <input
              value={it.description || ""}
              placeholder="Item description"
              onChange={(e) => updateItem(i, "description", e.target.value)}
              className="form-input"
              disabled={readOnly}
            />
            <input
              type="number"
              value={it.quantity}
              min="0"
              onChange={(e) => updateItem(i, "quantity", +e.target.value)}
              className="form-input"
              disabled={readOnly}
            />
            <select
              value={it.unit || "plate"}
              onChange={(e) => updateItem(i, "unit", e.target.value)}
              className="form-input"
              disabled={readOnly}
            >
              {UNITS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <input
              type="number"
              value={it.rate}
              min="0"
              onChange={(e) => updateItem(i, "rate", +e.target.value)}
              className="form-input"
              disabled={readOnly}
            />
            <input
              type="number"
              value={it.taxPercent}
              min="0"
              max="28"
              onChange={(e) => updateItem(i, "taxPercent", +e.target.value)}
              className="form-input"
              disabled={readOnly}
            />
            {!readOnly ? (
              <button
                onClick={() => removeItem(i)}
                className="bg-red-500 text-white border-none rounded-lg w-9 h-9 cursor-pointer text-lg flex items-center justify-center"
              >
                ×
              </button>
            ) : (
              <div />
            )}
          </div>
        ),
      )}

      {!readOnly && (
        <button onClick={addItem} className="btn btn-outline btn-sm mt-1">
          + Add Item
        </button>
      )}

      {/* Totals */}
      <div className="mt-4 pt-4 border-t border-slate-200">
        <div className="flex justify-between py-1 text-sm">
          <span className="text-slate-500">Subtotal</span>
          <span>{formatCurrency(totals.subtotal)}</span>
        </div>
        <div className="flex justify-between py-1 text-sm">
          <span className="text-slate-500">Discount ({discount}%)</span>
          <span className="text-red-600">
            - {formatCurrency(totals.discountAmount)}
          </span>
        </div>
        <div className="flex justify-between py-1 text-sm">
          <span className="text-slate-500">GST / Tax</span>
          <span>{formatCurrency(totals.taxAmount)}</span>
        </div>
        <div className="flex justify-between py-1.5 text-base font-bold border-t border-slate-200 mt-1">
          <span>Grand Total</span>
          <span className="text-green-700">
            {formatCurrency(totals.grandTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
