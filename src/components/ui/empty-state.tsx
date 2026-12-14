"use client";

import React from "react";
import { FolderOpen, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon = FolderOpen,
  action,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-10 text-center flex flex-col items-center justify-center",
        className
      )}
    >
      <div className="w-11 h-11 rounded-full bg-[#F1F5F9] dark:bg-slate-800 flex items-center justify-center text-[#64748B] mb-3.5">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
        {title}
      </h3>
      <p className="text-[13px] text-[#64748B] dark:text-slate-400 max-w-sm mt-1 mb-5">
        {description}
      </p>

      {action
        ? action
        : actionLabel && (
            <Button variant="primary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
    </div>
  );
}
