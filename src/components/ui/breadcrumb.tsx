"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ElementType;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  showHome?: boolean;
  className?: string;
}

export function Breadcrumb({ items, showHome = true, className }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex items-center text-[12px] text-[#64748B] dark:text-slate-400", className)}
    >
      <ol className="flex items-center gap-1 flex-wrap">
        {showHome && (
          <li className="flex items-center">
            <Link
              href="/"
              className="flex items-center gap-1 hover:text-[#172033] dark:hover:text-slate-200 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="sr-only">Home</span>
            </Link>
          </li>
        )}

        {showHome && items.length > 0 && (
          <li className="flex items-center">
            <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          </li>
        )}

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const Icon = item.icon;

          return (
            <li key={idx} className="flex items-center gap-1">
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="flex items-center gap-1 hover:text-[#172033] dark:hover:text-slate-200 transition-colors"
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span
                  className={cn(
                    "flex items-center gap-1",
                    isLast
                      ? "font-medium text-[#172033] dark:text-slate-100"
                      : "text-[#64748B] dark:text-slate-400"
                  )}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{item.label}</span>
                </span>
              )}

              {!isLast && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumb as Breadcrumbs };
