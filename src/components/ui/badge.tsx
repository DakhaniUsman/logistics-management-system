import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "danger" | "info";
  size?: "sm" | "md";
}

export function Badge({
  className,
  variant = "default",
  size = "md",
  ...props
}: BadgeProps) {
  const base = "inline-flex items-center font-medium rounded-full transition-colors border whitespace-nowrap";
  const sizeStyles = {
    sm: "px-2 py-0.5 text-[11px]",
    md: "px-2.5 py-0.5 text-[12px]",
  };

  const variantStyles = {
    default:
      "bg-[#F1F5F9] dark:bg-slate-800 text-[#172033] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700",
    secondary:
      "bg-[#F8FAFC] dark:bg-slate-800/80 text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700",
    outline:
      "bg-transparent text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700",
    success:
      "bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#15803D] dark:text-emerald-400 border-[#BBF7D0] dark:border-emerald-800",
    warning:
      "bg-[#FFFBEB] dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400 border-[#FDE68A] dark:border-amber-800",
    danger:
      "bg-[#FEF2F2] dark:bg-rose-950/60 text-[#B91C1C] dark:text-rose-400 border-[#FECACA] dark:border-rose-800",
    info: "bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 border-[#BFDBFE] dark:border-blue-800",
  };

  return (
    <span className={cn(base, sizeStyles[size], variantStyles[variant], className)} {...props} />
  );
}
