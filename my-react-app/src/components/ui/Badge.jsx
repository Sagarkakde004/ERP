import clsx from "clsx";

const variants = {
  Regular: "bg-slate-100 text-slate-600",
  VIP: "bg-amber-100 text-amber-800",
  Corporate: "bg-blue-100 text-blue-800",
  Wedding: "bg-pink-100 text-pink-800",
  Corporate2: "bg-blue-100 text-blue-800",
  Kitchen: "bg-orange-100 text-orange-800",
  Service: "bg-blue-100 text-blue-800",
  Operations: "bg-purple-100 text-purple-700",
  Finance: "bg-green-100 text-green-800",
  Logistics: "bg-slate-100 text-slate-600",
  Management: "bg-indigo-100 text-indigo-800",
};

export default function Badge({ label, variant }) {
  const cls =
    variants[variant] || variants[label] || "bg-slate-100 text-slate-600";
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold",
        cls,
      )}
    >
      {label}
    </span>
  );
}
