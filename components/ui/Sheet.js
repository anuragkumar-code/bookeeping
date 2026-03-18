"use client";

import { useEffect, useCallback } from "react";
import { X } from "lucide-react";
import { clsx } from "clsx";

const WIDTHS = {
  sm:   "w-full max-w-sm",
  md:   "w-full max-w-md",
  lg:   "w-full max-w-lg",
  xl:   "w-full max-w-xl",
  "2xl":"w-full max-w-2xl",
};

/**
 * Sheet — slide-in side panel
 */
export function Sheet({ open, onClose, title, description, children, width = "md", footer }) {
  // Close on Escape key
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape" && open) onClose();
    },
    [open, onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Prevent body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={clsx(
          "fixed top-0 right-0 h-full bg-white z-50 flex flex-col shadow-2xl animate-slide-in-right",
          WIDTHS[width]
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-neutral-100 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
            {description && <p className="text-sm text-neutral-500 mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="ml-4 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex-shrink-0 px-6 py-4 border-t border-neutral-100 bg-neutral-50/50">
            {footer}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * SheetField — labeled row inside a sheet
 */
export function SheetField({ label, children, className }) {
  return (
    <div className={clsx("mb-4", className)}>
      <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

/**
 * SheetSection — grouped section inside a sheet
 */
export function SheetSection({ title, children, className }) {
  return (
    <div className={clsx("mb-6", className)}>
      {title && (
        <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}
