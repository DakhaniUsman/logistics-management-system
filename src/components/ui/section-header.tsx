import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function SectionHeader({ title, description, actions, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between gap-2", className)}>
      <div>
        <h2 className="text-[17px] sm:text-[18px] font-semibold tracking-tight text-[#172033] dark:text-slate-100">
          {title}
        </h2>
        {description && (
          <p className="text-[13px] text-[#64748B] dark:text-slate-400 mt-0.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
