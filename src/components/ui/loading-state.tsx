"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface LoadingStateProps {
  message?: string;
  className?: string;
}

export function LoadingState({ message = "Loading records...", className }: LoadingStateProps) {
  return (
    <div
      className={cn(
        "p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg",
        className
      )}
    >
      <div className="p-2.5 rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
      <p className="text-[13px] font-medium text-[#64748B] dark:text-slate-300">{message}</p>
    </div>
  );
}
