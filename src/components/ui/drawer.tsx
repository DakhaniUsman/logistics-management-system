"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  width?: "sm" | "md" | "lg" | "xl";
}

export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  width = "md",
}: DrawerProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthStyles = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <div
          className={cn(
            "w-screen bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 shadow-xl flex flex-col",
            widthStyles[width]
          )}
        >
          <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-start justify-between gap-4">
            <div className="min-w-0">
              {title && (
                <h3 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-[13px] text-[#64748B] dark:text-slate-400 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-1 rounded-md text-[#94A3B8] hover:text-[#172033] dark:hover:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1 text-[#172033] dark:text-slate-100">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export { Drawer as DetailDrawer };
