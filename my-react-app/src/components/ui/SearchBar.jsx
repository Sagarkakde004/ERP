import { useState, useEffect } from "react";
export default function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
}) {
  const [local, setLocal] = useState(value || "");
  useEffect(() => {
    const t = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(t);
  }, [local]);
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
        🔍
      </span>
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="form-input pl-9 w-full min-w-[200px] rounded-full bg-slate-50"
      />
    </div>
  );
}
