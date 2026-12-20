"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DialogSize = "confirmation" | "standard" | "large";

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
  size?: DialogSize;
  dismissible?: boolean;
  className?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = "lg",
  size,
  dismissible = true,
  className,
}: DialogProps) {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const headingId = useId();
  const descId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Body scroll lock, Escape handling, focus trap & focus restoration
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move initial focus inside dialog cleanly if not already focused inside
    const timer = window.setTimeout(() => {
      if (!panelRef.current) return;
      if (!panelRef.current.contains(document.activeElement)) {
        const firstFocusable = panelRef.current.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        if (firstFocusable) firstFocusable.focus();
        else panelRef.current.focus();
      }
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissible) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !panelRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, dismissible]);

  if (!isOpen || !mounted) return null;

  const resolvedSize: DialogSize =
    size ||
    (maxWidth === "sm"
      ? "confirmation"
      : maxWidth === "xl" || maxWidth === "2xl"
      ? "large"
      : "standard");

  // Responsive viewport dimensions targeting 60-70vh desktop height & centered layout
  const sizingClasses: Record<DialogSize, string> = {
    confirmation:
      "w-[94vw] sm:w-[460px] max-w-[480px] max-h-[85dvh] rounded-[18px]",
    standard:
      "w-[95vw] sm:w-[70vw] md:w-[64vw] max-w-[820px] sm:min-h-[min(60vh,460px)] max-h-[90dvh] sm:max-h-[70vh] rounded-[18px]",
    large:
      "w-[96vw] sm:w-[78vw] md:w-[74vw] max-w-[1000px] sm:min-h-[min(65vh,520px)] max-h-[90dvh] sm:max-h-[70vh] rounded-[20px]",
  };

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/50 backdrop-blur-[6px] floq-overlay-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? headingId : undefined}
      aria-describedby={description ? descId : undefined}
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.28)] overflow-hidden flex flex-col outline-none floq-modal-enter",
          sizingClasses[resolvedSize],
          className
        )}
      >
        {(title || description || dismissible) && (
          <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-start justify-between gap-4 shrink-0 bg-white dark:bg-slate-900">
            <div className="min-w-0">
              {title && (
                <h3
                  id={headingId}
                  className="text-[16px] sm:text-[17px] font-semibold text-[#172033] dark:text-slate-100 leading-snug"
                >
                  {title}
                </h3>
              )}
              {description && (
                <p
                  id={descId}
                  className="text-[13px] text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed"
                >
                  {description}
                </p>
              )}
            </div>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-1.5 rounded-[9px] text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/50"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-[#172033] dark:text-slate-100">
          {children}
        </div>

        {footer && (
          <div className="px-5 sm:px-6 py-3.5 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/80 flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
