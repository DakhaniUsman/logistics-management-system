"use client";

import React from "react";
import { Dialog } from "./dialog";
import { Button } from "./button";
import { AlertTriangle, Info } from "lucide-react";

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message?: string;
  description?: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  isLoading?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  description,
  confirmLabel,
  confirmText,
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
}: ConfirmationDialogProps) {
  const displayMessage = message || description || "";
  const displayConfirmLabel = confirmText || confirmLabel || "Confirm";

  return (
    <Dialog isOpen={isOpen} onClose={onClose} size="confirmation" maxWidth="sm" dismissible={!isLoading}>
      <div className="flex items-start gap-3.5">
        <div
          className={`p-2.5 rounded-full shrink-0 ${
            variant === "danger"
              ? "bg-[#FEF2F2] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-400"
              : variant === "warning"
              ? "bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400"
              : "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-400"
          }`}
        >
          {variant === "danger" || variant === "warning" ? (
            <AlertTriangle className="w-5 h-5" />
          ) : (
            <Info className="w-5 h-5" />
          )}
        </div>

        <div>
          <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            {title}
          </h3>
          {displayMessage && (
            <p className="text-[13px] text-[#64748B] dark:text-slate-400 mt-1">
              {displayMessage}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
        <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
          {cancelLabel}
        </Button>
        <Button
          variant={variant === "danger" ? "destructive" : "primary"}
          size="sm"
          onClick={onConfirm}
          isLoading={isLoading}
        >
          {displayConfirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

export { ConfirmationDialog as ConfirmDialog };
