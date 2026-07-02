import clsx from "clsx";
export default function Spinner({ size = "md", className = "" }) {
  const s = {
    sm: "w-4 h-4 border-2",
    md: "w-7 h-7 border-2",
    lg: "w-10 h-10 border-3",
  };
  return (
    <div
      className={clsx(
        "animate-spin rounded-full border-slate-200 border-t-[#1a3c5e]",
        s[size],
        className,
      )}
    />
  );
}
