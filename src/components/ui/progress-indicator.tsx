import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProgressStep {
  id: string;
  label: string;
  status: "completed" | "current" | "upcoming";
}

interface ProgressIndicatorProps {
  steps: ProgressStep[];
  className?: string;
}

export function ProgressIndicator({ steps, className }: ProgressIndicatorProps) {
  return (
    <nav aria-label="Progress" className={cn("w-full overflow-x-auto", className)}>
      <ol className="flex items-center justify-between min-w-[480px] gap-2">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          return (
            <li key={step.id} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={cn(
                    "w-6 h-6 rounded-full text-[12px] font-semibold flex items-center justify-center border",
                    step.status === "completed" &&
                      "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800",
                    step.status === "current" &&
                      "bg-[#2563EB] text-white border-[#2563EB]",
                    step.status === "upcoming" &&
                      "bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700"
                  )}
                >
                  {step.status === "completed" ? <Check className="w-3.5 h-3.5" /> : index + 1}
                </span>
                <span
                  className={cn(
                    "text-[13px] whitespace-nowrap",
                    step.status === "current"
                      ? "font-semibold text-[#172033] dark:text-white"
                      : step.status === "completed"
                      ? "font-medium text-[#172033] dark:text-slate-200"
                      : "text-[#64748B] dark:text-slate-400"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {!isLast && (
                <div
                  className={cn(
                    "h-px flex-1 mx-3",
                    step.status === "completed"
                      ? "bg-[#BBF7D0] dark:bg-emerald-800"
                      : "bg-[#E2E8F0] dark:bg-slate-800"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
