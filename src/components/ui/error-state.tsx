import React from "react";
import { AlertOctagon, RefreshCw } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Failed to load data",
  message = "An error occurred while loading operational records. Please try again.",
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#FECACA] dark:border-rose-900/50 rounded-lg p-8 text-center flex flex-col items-center justify-center",
        className
      )}
    >
      <div className="w-11 h-11 rounded-full bg-[#FEF2F2] dark:bg-rose-950/60 text-[#B91C1C] flex items-center justify-center mb-3">
        <AlertOctagon className="w-5 h-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
        {title}
      </h3>
      <p className="text-[13px] text-[#64748B] dark:text-slate-400 max-w-md mt-1 mb-5">
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" icon={RefreshCw} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
