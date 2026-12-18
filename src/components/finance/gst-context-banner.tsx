"use client";

import React from "react";
import { ShieldCheck, Building2, UserCog, Sparkles } from "lucide-react";
import { useGSTStore } from "@/store/use-gst-store";
import { FinanceRole } from "@/types/gst";

const ROLES: FinanceRole[] = [
  "Admin",
  "Finance Manager",
  "GST Compliance Officer",
  "Operations Manager",
  "Viewer",
];

export function GSTContextBanner({ showRoleSwitcher = true }: { showRoleSwitcher?: boolean }) {
  const {
    organizations,
    activeOrgId,
    setActiveOrganization,
    registrations,
    activeRegistrationId,
    setActiveRegistration,
    currentRole,
    setCurrentRole,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const activeReg = orgRegs.find((r) => r.id === activeRegistrationId) || orgRegs[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-[12px]">
      <div className="flex flex-wrap items-center gap-3">
        {/* Organization Isolation Switcher */}
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400 shrink-0" />
          <span className="text-[#64748B] dark:text-slate-400 font-medium">Organization:</span>
          <select
            aria-label="Active Finance Organization"
            value={activeOrgId}
            onChange={(e) => setActiveOrganization(e.target.value)}
            className="h-7 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 text-[12px] font-semibold text-[#172033] dark:text-slate-100 outline-none focus:border-[#2563EB]"
          >
            {organizations.map((org) => (
              <option
                key={org.id}
                value={org.id}
                className="bg-white text-[#172033] dark:bg-slate-900 dark:text-slate-100"
              >
                {org.name} (PAN: {org.pan})
              </option>
            ))}
          </select>
        </div>

        {/* Active GSTIN Selector */}
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0" />
          <span className="text-[#64748B] dark:text-slate-400 font-medium">Active GSTIN:</span>
          {orgRegs.length > 0 ? (
            <select
              aria-label="Active GST Registration"
              value={activeReg?.id || ""}
              onChange={(e) => setActiveRegistration(e.target.value)}
              className="h-7 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 text-[12px] font-mono font-semibold text-[#172033] dark:text-slate-100 outline-none focus:border-[#2563EB]"
            >
              {orgRegs.map((reg) => (
                <option
                  key={reg.id}
                  value={reg.id}
                  className="bg-white text-[#172033] dark:bg-slate-900 dark:text-slate-100"
                >
                  {reg.gstin} — {reg.stateName} ({reg.stateCode}) {!reg.isActive ? "[Inactive]" : ""}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-[#B45309] dark:text-amber-400 font-medium">
              No GSTIN registered yet
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {showRoleSwitcher && (
          <div className="flex items-center gap-1.5">
            <UserCog className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400 shrink-0" />
            <span className="text-[#64748B] dark:text-slate-400 font-medium">Role:</span>
            <select
              aria-label="Active Finance Role"
              value={currentRole}
              onChange={(e) => setCurrentRole(e.target.value as FinanceRole)}
              className="h-7 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 text-[12px] font-medium text-[#172033] dark:text-slate-100 outline-none focus:border-[#2563EB]"
            >
              {ROLES.map((role) => (
                <option
                  key={role}
                  value={role}
                  className="bg-white text-[#172033] dark:bg-slate-900 dark:text-slate-100"
                >
                  {role}
                </option>
              ))}
            </select>
          </div>
        )}

        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
          title="Manual data & local simulation enabled; no live government GSP API calls are executed."
        >
          <Sparkles className="w-3 h-3" />
          DEMO / Manual Mode
        </span>
      </div>
    </div>
  );
}
