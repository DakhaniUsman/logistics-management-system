"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Breadcrumb, BreadcrumbItem } from "./breadcrumb";

export type { BreadcrumbItem };

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  statusBadge?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs = [],
  actions,
  statusBadge,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-2 pb-1", className)}>
      {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} className="mb-1" />}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#172033] dark:text-slate-50 leading-tight">
              {title}
            </h1>
            {statusBadge}
          </div>
          {subtitle && (
            <p className="text-[13px] text-[#64748B] dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
