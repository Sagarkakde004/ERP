import clsx from "clsx";
import { formatCurrency } from "../../utils/format";

const colorMap = {
  blue: "text-[#0284c7]",
  green: "text-[#16a34a]",
  amber: "text-[#d97706]",
  red: "text-[#dc2626]",
  gray: "text-slate-700",
};

export default function MetricCard({
  label,
  value,
  sub,
  color = "gray",
  isCurrency = false,
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
        {label}
      </div>
      <div className={clsx("text-2xl font-bold", colorMap[color])}>
        {isCurrency ? formatCurrency(value) : value}
      </div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
    </div>
  );
}
