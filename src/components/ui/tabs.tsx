"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ElementType;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        "border-b border-[#E2E8F0] dark:border-slate-800 flex items-center gap-1 overflow-x-auto",
        className
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap -mb-px outline-none cursor-pointer",
              isActive
                ? "border-[#2563EB] text-[#2563EB] dark:text-blue-400 font-semibold"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700"
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[11px] font-medium tabular-nums",
                  isActive
                    ? "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950 dark:text-blue-300"
                    : "bg-[#F1F5F9] text-[#64748B] dark:bg-slate-800 dark:text-slate-400"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
