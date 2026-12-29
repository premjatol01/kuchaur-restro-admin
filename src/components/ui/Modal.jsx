import { X } from "lucide-react";
import { useEffect } from "react";

export default function Modal({ isOpen, onClose, title, children, size = "md" }) {
  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    if (isOpen) { document.addEventListener("keydown", esc); document.body.style.overflow = "hidden"; }
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className={`relative bg-surface rounded-t-2xl sm:rounded-2xl border border-theme w-full ${sizes[size]} max-h-[92dvh] sm:max-h-[90vh] overflow-hidden flex flex-col shadow-[0_8px_24px_rgba(0,0,0,0.08)]`}>
        <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-theme shrink-0">
          <h2 className="text-base font-medium text-theme truncate pr-2">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-muted hover:text-theme hover:bg-surface-raised rounded-lg transition-colors duration-150 cursor-pointer shrink-0"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}