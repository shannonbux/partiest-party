import type { ReactNode } from "react";

export function Modal({
  title,
  isOpen,
  onClose,
  children,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ background: "var(--scrim)" }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[24px] border bg-[var(--paper-soft)]"
        style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-lg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-4 border-b p-5"
          style={{ borderColor: "var(--line)" }}
        >
          <div className="p-h3">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] px-2 py-1 text-[14px] text-[var(--fg-3)] hover:bg-[var(--cocoa-tint)] hover:text-[var(--ink)]"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
