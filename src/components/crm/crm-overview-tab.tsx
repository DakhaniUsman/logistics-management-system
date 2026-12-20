"use client";

import React from "react";
import { useCrmStore } from "@/store/use-crm-store";
import {
  normalizeFollowUpStatus,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import { resolveCompanyRelationshipStatus } from "@/lib/crm/company-crm";
import { formatCurrency } from "@/lib/utils";
import {
  Building2,
  Compass,
  UserCheck,
  Briefcase,
  IndianRupee,
  CalendarClock,
  AlertTriangle,
} from "lucide-react";

export interface CompanyDirectoryFilterIntent {
  relationshipStatus?: string;
  stage?: string;
  followUpAlert?: "ALL" | "DUE_TODAY" | "OVERDUE";
}

interface CrmOverviewTabProps {
  onFilterDirectory: (intent: CompanyDirectoryFilterIntent) => void;
}

export function CrmOverviewTab({ onFilterDirectory }: CrmOverviewTabProps) {
  const { companies, customers, leads, followUps } = useCrmStore();
  const today = new Date().toISOString().split("T")[0];

  const nonArchivedCompanies = companies.filter(
    (c) => resolveCompanyRelationshipStatus(c, customers, leads) !== "Archived"
  );
  const activeProspects = nonArchivedCompanies.filter(
    (c) => resolveCompanyRelationshipStatus(c, customers, leads) === "Prospect"
  );
  const activeCustomers = nonArchivedCompanies.filter(
    (c) => resolveCompanyRelationshipStatus(c, customers, leads) === "Active Customer"
  );

  const openOpportunities = leads.filter((l) => {
    const st = normalizeLeadToStage(l.status);
    return st !== "Won / Customer" && st !== "Lost";
  });
  const pipelineValue = openOpportunities.reduce((sum, l) => sum + (l.estimatedValue || 0), 0);

  const followUpsDueToday = followUps.filter((f) => {
    const eff = normalizeFollowUpStatus(f.column, f.dueDate, today);
    return eff !== "Completed" && f.dueDate === today;
  });

  const overdueFollowUps = followUps.filter(
    (f) => normalizeFollowUpStatus(f.column, f.dueDate, today) === "Overdue"
  );

  const cards = [
    {
      label: "Total Companies",
      value: nonArchivedCompanies.length.toString(),
      sub: `${companies.length - nonArchivedCompanies.length} archived`,
      icon: Building2,
      iconBg: "bg-[#F8FAFC] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
      intent: { relationshipStatus: "ALL", stage: "ALL", followUpAlert: "ALL" as const },
    },
    {
      label: "Active Prospects",
      value: activeProspects.length.toString(),
      sub: "In sales pipeline",
      icon: Compass,
      iconBg: "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400",
      intent: { relationshipStatus: "Prospect", stage: "ALL", followUpAlert: "ALL" as const },
    },
    {
      label: "Active Customers",
      value: activeCustomers.length.toString(),
      sub: "Won commercial accounts",
      icon: UserCheck,
      iconBg: "bg-[#F0FDF4] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-400",
      intent: { relationshipStatus: "Active Customer", stage: "ALL", followUpAlert: "ALL" as const },
    },
    {
      label: "Open Opportunities",
      value: openOpportunities.length.toString(),
      sub: "Active deals in flight",
      icon: Briefcase,
      iconBg: "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400",
      intent: { relationshipStatus: "ALL", stage: "OPEN", followUpAlert: "ALL" as const },
    },
    {
      label: "Pipeline Value",
      value: formatCurrency(pipelineValue),
      sub: "Open estimated value",
      icon: IndianRupee,
      iconBg: "bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400",
      intent: { relationshipStatus: "ALL", stage: "OPEN", followUpAlert: "ALL" as const },
    },
    {
      label: "Follow-ups Due Today",
      value: followUpsDueToday.length.toString(),
      sub: `Due ${today}`,
      icon: CalendarClock,
      iconBg: "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400",
      intent: { relationshipStatus: "ALL", stage: "ALL", followUpAlert: "DUE_TODAY" as const },
    },
    {
      label: "Overdue Follow-ups",
      value: overdueFollowUps.length.toString(),
      sub: overdueFollowUps.length > 0 ? "Requires action" : "All on schedule",
      icon: AlertTriangle,
      iconBg:
        overdueFollowUps.length > 0
          ? "bg-[#FEF2F2] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-400"
          : "bg-[#F8FAFC] text-[#64748B] dark:bg-slate-800 dark:text-slate-400",
      intent: { relationshipStatus: "ALL", stage: "ALL", followUpAlert: "OVERDUE" as const },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <button
            key={c.label}
            type="button"
            onClick={() => onFilterDirectory(c.intent)}
            title={`Filter Master Company Directory by ${c.label}`}
            className="text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/60 rounded-[14px] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 text-[#64748B] dark:text-slate-400">
              <span className="text-[11px] font-medium leading-tight">{c.label}</span>
              <span className={`p-1.5 rounded-lg shrink-0 ${c.iconBg}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2">
              <p className="text-[18px] sm:text-[20px] font-bold text-[#172033] dark:text-slate-50 tabular-nums truncate">
                {c.value}
              </p>
              <span className="text-[11px] text-[#64748B] dark:text-slate-400 block truncate mt-0.5">
                {c.sub}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
