import React from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react";

export interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: number;
  changePeriod?: string;
  icon?: LucideIcon;
  iconBgColor?: string;
  className?: string;
  onClick?: () => void;
}

export function StatsCard({
  title,
  value,
  subtitle,
  change,
  changePeriod = "vs last month",
  icon: Icon,
  className,
  onClick,
}: StatsCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-4 transition-colors",
        onClick && "cursor-pointer hover:border-[#2563EB]/50",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            className="text-[12px] font-medium text-[#64748B] dark:text-slate-400 truncate"
            title={title}
          >
            {title}
          </p>
          <p className="text-2xl font-semibold tracking-tight text-[#172033] dark:text-slate-50 mt-1 tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="p-2 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {(change !== undefined || subtitle) && (
        <div className="mt-2.5 flex items-center gap-2 text-[12px]">
          {change !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium rounded px-1.5 py-0.5 shrink-0",
                isPositive && "bg-[#F0FDF4] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400",
                isNegative && "bg-[#FEF2F2] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-400",
                !isPositive && !isNegative && "bg-[#F1F5F9] text-[#64748B] dark:bg-slate-800 dark:text-slate-400"
              )}
            >
              {isPositive && <TrendingUp className="w-3 h-3" />}
              {isNegative && <TrendingDown className="w-3 h-3" />}
              {!isPositive && !isNegative && <Minus className="w-3 h-3" />}
              {change > 0 ? `+${change}%` : `${change}%`}
            </span>
          )}
          <span className="text-[#64748B] dark:text-slate-400 truncate">
            {subtitle || changePeriod}
          </span>
        </div>
      )}
    </div>
  );
}
