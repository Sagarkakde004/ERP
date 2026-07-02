import { useEffect } from "react";
import { createPortal } from "react-dom";

export default function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
  footer,
}) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  const sizes = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-black/45 z-[1000] flex items-center justify-center p-4
                 md:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`bg-white rounded-xl w-full ${sizes[size]} max-h-[92vh] flex flex-col
                       shadow-2xl my-auto`}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b border-slate-200
                        sticky top-0 bg-white rounded-t-xl z-10 flex-shrink-0"
        >
          <h3 className="text-base font-semibold text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-red-500 text-2xl leading-none
                       transition-colors bg-none border-none cursor-pointer p-1"
          >
            ×
          </button>
        </div>
        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {/* Footer */}
        {footer && (
          <div
            className="px-6 py-4 border-t border-slate-200 flex items-center
                          justify-end gap-3 flex-wrap flex-shrink-0 bg-white rounded-b-xl"
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
