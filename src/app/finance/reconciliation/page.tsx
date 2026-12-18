"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { MetricCard } from "@/components/ui/metric-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise } from "@/lib/gst/validators";
import { ITCDecisionStatus, ReconciliationItem } from "@/types/gst";
import { GitCompare, RefreshCw, UploadCloud, ShieldAlert, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function GSTR2BReconciliationPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    reconciliationItems,
    recomputeReconciliation,
    decideItcEligibility,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";
  const [returnPeriod, setReturnPeriod] = useState("082026");
  const [matchFilter, setMatchFilter] = useState("All");
  const [decisionTarget, setDecisionTarget] = useState<ReconciliationItem | null>(null);
  const [decisionChoice, setDecisionChoice] = useState<ITCDecisionStatus>("ITC Approved");
  const [decisionNotes, setDecisionNotes] = useState("");

  const scoped = reconciliationItems.filter(
    (r) =>
      r.organizationId === activeOrgId &&
      (!currentRegId || r.gstRegistrationId === currentRegId) &&
      r.returnPeriod === returnPeriod
  );

  const filtered = scoped.filter((r) => matchFilter === "All" || r.matchStatus === matchFilter);

  const exactCount = scoped.filter((r) => r.matchStatus === "Exact Match" || r.matchStatus === "Partial Match").length;
  const mismatchCount = scoped.filter(
    (r) => r.matchStatus !== "Exact Match" && r.matchStatus !== "Partial Match"
  ).length;
  const approvedItcPaise = scoped
    .filter((r) => r.itcDecision === "ITC Approved")
    .reduce((sum, r) => sum + (r.booksTaxPaise || r.portalTaxPaise), 0);

  const handleDecisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    const res = decideItcEligibility(decisionTarget.id, decisionChoice, decisionNotes);
    if (!res.ok) return toast.error(res.error);
    toast.success(`ITC marked "${decisionChoice}" for ${decisionTarget.invoiceNumber}`);
    setDecisionTarget(null);
    setDecisionNotes("");
  };

  return (
    <PageContainer>
      <PageHeader
        title="GSTR-2B Purchase Reconciliation & ITC Review"
        subtitle="Match imported supplier GSTR-2B records against Purchase Invoices and record explicit ITC eligibility decisions."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "2B Reconciliation" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              aria-label="Return Period"
              value={returnPeriod}
              onChange={(e) => setReturnPeriod(e.target.value)}
              options={[
                { label: "Aug 2026 (082026)", value: "082026" },
                { label: "Jul 2026 (072026)", value: "072026" },
                { label: "Sep 2026 (092026)", value: "092026" },
              ]}
            />
            <Link href="/finance/imports">
              <Button variant="outline" size="sm" icon={UploadCloud}>
                Import GSTR-2B
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              icon={RefreshCw}
              onClick={() => {
                if (!currentRegId) return;
                recomputeReconciliation(currentRegId, returnPeriod);
                toast.success(`Re-ran reconciliation matching for ${returnPeriod}`);
              }}
            >
              Run Matching
            </Button>
          </div>
        }
      />

      <GSTContextBanner />

      <div className="p-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 flex items-center gap-2 text-[12px]">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>
          <strong>COMPLIANCE RULE:</strong> Numeric value match alone never grants ITC eligibility. Authorized users must review Section 16/17(5) eligibility before approving ITC into GSTR-3B.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard title="Matched Records" value={exactCount} subtitle={`Out of ${scoped.length} total lines`} icon={CheckCircle2} />
        <MetricCard title="Discrepancies / Missing" value={mismatchCount} icon={AlertTriangle} />
        <MetricCard title="Approved Eligible ITC" value={formatPaise(approvedItcPaise)} icon={GitCompare} />
      </div>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            Reconciliation Queue ({filtered.length})
          </h2>
          <Select
            aria-label="Filter Match Status"
            value={matchFilter}
            onChange={(e) => setMatchFilter(e.target.value)}
            options={[
              { label: "All Match Results", value: "All" },
              { label: "Exact Match", value: "Exact Match" },
              { label: "Partial Match", value: "Partial Match" },
              { label: "Tax Mismatch", value: "Tax Mismatch" },
              { label: "Date Mismatch", value: "Date Mismatch" },
              { label: "Missing in Books", value: "Missing in Books" },
              { label: "Missing in 2B", value: "Missing in 2B" },
              { label: "Duplicate", value: "Duplicate" },
            ]}
          />
        </div>

        <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
          <table className="w-full text-left text-[12px] logistics-table">
            <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Supplier & Invoice</th>
                <th className="py-2.5 px-3">Match Status</th>
                <th className="py-2.5 px-3 text-right">Books Tax</th>
                <th className="py-2.5 px-3 text-right">2B Tax</th>
                <th className="py-2.5 px-3 text-right">Variance</th>
                <th className="py-2.5 px-3">ITC Decision</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-[#172033] dark:text-slate-100 block">
                      {item.supplierName}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {item.supplierGstin} • {item.invoiceNumber} ({item.invoiceDate})
                    </span>
                    {item.discrepancyNote && (
                      <span className="text-[11px] text-[#B45309] dark:text-amber-400 block mt-0.5">
                        {item.discrepancyNote}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={item.matchStatus} />
                  </td>
                  <td className="py-3 px-3 text-right font-mono">{formatPaise(item.booksTaxPaise)}</td>
                  <td className="py-3 px-3 text-right font-mono">{formatPaise(item.portalTaxPaise)}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-[#B91C1C] dark:text-red-400">
                    {item.variancePaise !== 0 ? formatPaise(item.variancePaise) : "₹0.00"}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={item.itcDecision} />
                    {item.itcDecisionBy && (
                      <span className="block text-[10px] text-[#64748B] dark:text-slate-400 mt-0.5">
                        By {item.itcDecisionBy}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setDecisionTarget(item);
                        setDecisionChoice(item.itcDecision);
                        setDecisionNotes(item.itcDecisionNotes || "");
                      }}
                    >
                      Decide ITC
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#64748B] dark:text-slate-400">
                    No reconciliation items for this period/GSTIN. Import GSTR-2B or click Run Matching.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog
        isOpen={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={`ITC Eligibility Review: ${decisionTarget?.invoiceNumber || ""}`}
        maxWidth="md"
      >
        <form onSubmit={handleDecisionSubmit} className="space-y-3.5">
          <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 text-[12px] space-y-1">
            <p className="font-semibold text-[#172033] dark:text-slate-100">{decisionTarget?.supplierName}</p>
            <p className="text-[#64748B] dark:text-slate-400">
              Match: {decisionTarget?.matchStatus} • Books Tax: {formatPaise(decisionTarget?.booksTaxPaise || 0)} • 2B Tax: {formatPaise(decisionTarget?.portalTaxPaise || 0)}
            </p>
          </div>
          <Select
            label="ITC Decision *"
            value={decisionChoice}
            onChange={(e) => setDecisionChoice(e.target.value as ITCDecisionStatus)}
            options={[
              { label: "ITC Approved (Eligible u/s 16)", value: "ITC Approved" },
              { label: "ITC On Hold / Pending Vendor Clarification", value: "ITC On Hold" },
              { label: "Ineligible ITC (Sec 17(5) Blocked)", value: "Ineligible" },
              { label: "Reversed ITC (Rule 37/42/43)", value: "Reversed" },
              { label: "Pending Review", value: "Pending Review" },
            ]}
          />
          <Input
            label="Compliance Verification Notes"
            value={decisionNotes}
            onChange={(e) => setDecisionNotes(e.target.value)}
            placeholder="Goods/services received; supplier filed GSTR-1 cleanly."
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setDecisionTarget(null)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save ITC Decision</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
