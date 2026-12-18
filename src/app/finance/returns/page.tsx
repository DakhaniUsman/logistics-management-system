"use client";

import React, { useMemo, useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { MetricCard } from "@/components/ui/metric-card";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { buildGstr1SummaryAndJson, buildGstr3bSummary } from "@/lib/gst/reconciliation";
import { formatPaise } from "@/lib/gst/validators";
import { AlertTriangle, Download, CheckCircle2, FileText, Landmark } from "lucide-react";
import { toast } from "sonner";

export default function GSTReturnsPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    invoices,
    reconciliationItems,
    preparedReturns,
    savePreparedReturn,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentReg = orgRegs.find((r) => r.id === activeRegistrationId) || orgRegs[0];

  const [returnPeriod, setReturnPeriod] = useState("082026");
  const [activeTab, setActiveTab] = useState("gstr1");

  const orgSales = invoices.filter((i) => i.organizationId === activeOrgId && i.direction === "Sales");
  const orgPurchases = invoices.filter((i) => i.organizationId === activeOrgId && i.direction === "Purchase");

  const gstr1 = useMemo(() => {
    if (!currentReg) return null;
    return buildGstr1SummaryAndJson(currentReg, returnPeriod, orgSales);
  }, [currentReg, returnPeriod, orgSales]);

  const gstr3b = useMemo(() => {
    if (!currentReg) return null;
    return buildGstr3bSummary({
      reg: currentReg,
      returnPeriod,
      salesInvoices: orgSales,
      purchaseInvoices: orgPurchases,
      reconciliationItems: reconciliationItems.filter((r) => r.organizationId === activeOrgId),
    });
  }, [currentReg, returnPeriod, orgSales, orgPurchases, reconciliationItems, activeOrgId]);

  const handleDownloadJson = (type: "GSTR-1" | "GSTR-3B") => {
    const payload = type === "GSTR-1" ? gstr1?.gstnPayload : gstr3b;
    if (!payload || !currentReg) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}_${currentReg.gstin}_${returnPeriod}_LOCAL_PREP.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${type} JSON (Prepared Locally — Not Filed)`);
  };

  const handleSaveSnapshot = (type: "GSTR-1" | "GSTR-3B") => {
    if (!currentReg || !gstr1 || !gstr3b) return;
    const res = savePreparedReturn({
      gstRegistrationId: currentReg.id,
      gstin: currentReg.gstin,
      returnType: type,
      returnPeriod,
      status: "Prepared Locally",
      totalTaxablePaise:
        type === "GSTR-1"
          ? gstr1.hsnSummary.reduce((s, h) => s + h.taxablePaise, 0)
          : gstr3b.table3_1.a_outwardTaxable.taxablePaise,
      totalOutputTaxPaise: gstr3b.netTaxPayable.totalOutputTaxPaise,
      totalEligibleItcPaise: gstr3b.netTaxPayable.totalEligibleItcPaise,
      netPayablePaise: gstr3b.netTaxPayable.totalNetPayablePaise,
      validationWarnings: type === "GSTR-1" ? gstr1.validationWarnings : [],
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Saved ${type} local preparation snapshot`);
  };

  const regSnapshots = preparedReturns.filter(
    (s) => s.organizationId === activeOrgId && (!currentReg || s.gstRegistrationId === currentReg.id)
  );

  return (
    <PageContainer>
      <PageHeader
        title="GST Returns Preparation (GSTR-1 & GSTR-3B)"
        subtitle="Compile outward supply schedules, HSN summaries, RCM, and approved ITC net payable for local preparation and JSON export."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "GST Returns" }]}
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
                { label: "Dec 2026 (122026)", value: "122026" },
              ]}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Download}
              onClick={() => handleDownloadJson(activeTab === "gstr3b" ? "GSTR-3B" : "GSTR-1")}
            >
              Export {activeTab === "gstr3b" ? "GSTR-3B" : "GSTR-1"} JSON
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={CheckCircle2}
              onClick={() => handleSaveSnapshot(activeTab === "gstr3b" ? "GSTR-3B" : "GSTR-1")}
            >
              Save Local Snapshot
            </Button>
          </div>
        }
      />

      <GSTContextBanner />

      <div className="p-3 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300 flex items-center gap-2 text-[12px]">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          <strong>PREPARED LOCALLY — NOT FILED ON GST PORTAL:</strong> FLOQ computes return tables and JSON exports locally for review and offline upload. No GSTN return filing occurs here.
        </span>
      </div>

      {gstr1 && gstr3b && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <MetricCard
            title="Outward Taxable (3.1a)"
            value={formatPaise(gstr3b.table3_1.a_outwardTaxable.taxablePaise)}
            icon={FileText}
          />
          <MetricCard
            title="Gross Output Tax"
            value={formatPaise(gstr3b.netTaxPayable.totalOutputTaxPaise)}
            icon={Landmark}
          />
          <MetricCard
            title="Approved Eligible ITC"
            value={formatPaise(gstr3b.netTaxPayable.totalEligibleItcPaise)}
            subtitle={`${gstr3b.table4_itc.pendingReviewCount} pending ITC review`}
            icon={CheckCircle2}
          />
          <MetricCard
            title="Net Cash Payable"
            value={formatPaise(gstr3b.netTaxPayable.totalNetPayablePaise)}
            icon={Landmark}
          />
        </div>
      )}

      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "gstr1", label: "GSTR-1 (Outward Supplies)" },
              { id: "gstr3b", label: "GSTR-3B (Tax & ITC Summary)" },
              { id: "snapshots", label: "Local Return History", count: regSnapshots.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5 space-y-5">
          {activeTab === "gstr1" && gstr1 && (
            <>
              {gstr1.validationWarnings.length > 0 && (
                <div className="p-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 text-[12px] space-y-1">
                  <strong>Pre-Return Validation Warnings:</strong>
                  {gstr1.validationWarnings.map((w, idx) => (
                    <p key={idx}>• {w}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[12px]">
                <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[#64748B] dark:text-slate-400 block">4A/4B B2B Invoices</span>
                  <strong className="text-[16px] text-[#172033] dark:text-slate-100">{gstr1.b2b.length}</strong>
                </div>
                <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[#64748B] dark:text-slate-400 block">5A B2CL Large</span>
                  <strong className="text-[16px] text-[#172033] dark:text-slate-100">{gstr1.b2cl.length}</strong>
                </div>
                <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[#64748B] dark:text-slate-400 block">7 B2CS Small</span>
                  <strong className="text-[16px] text-[#172033] dark:text-slate-100">{gstr1.b2cs.length}</strong>
                </div>
                <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[#64748B] dark:text-slate-400 block">6A Exports</span>
                  <strong className="text-[16px] text-[#172033] dark:text-slate-100">{gstr1.exp.length}</strong>
                </div>
                <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[#64748B] dark:text-slate-400 block">9B Credit/Debit Notes</span>
                  <strong className="text-[16px] text-[#172033] dark:text-slate-100">{gstr1.cdnr.length}</strong>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-[14px] font-semibold text-[#172033] dark:text-slate-100">
                  Table 12 — HSN / SAC Outward Summary
                </h3>
                <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  <table className="w-full text-left text-[12px] logistics-table">
                    <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
                      <tr>
                        <th className="py-2 px-3">HSN / SAC</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Taxable Value</th>
                        <th className="py-2 px-3 text-right">IGST</th>
                        <th className="py-2 px-3 text-right">CGST</th>
                        <th className="py-2 px-3 text-right">SGST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {gstr1.hsnSummary.map((row) => (
                        <tr key={row.hsn}>
                          <td className="py-2 px-3 font-mono font-semibold">{row.hsn}</td>
                          <td className="py-2 px-3">{row.description}</td>
                          <td className="py-2 px-3 text-right font-mono">{row.qty}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatPaise(row.taxablePaise)}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatPaise(row.igstPaise)}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatPaise(row.cgstPaise)}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatPaise(row.sgstPaise)}</td>
                        </tr>
                      ))}
                      {gstr1.hsnSummary.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-[#64748B] dark:text-slate-400">
                            No issued outward invoices for period {returnPeriod}. Try period 082026.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === "gstr3b" && gstr3b && (
            <div className="space-y-4 text-[13px]">
              <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                Table 3.1 — Outward & Reverse Charge Inward Supplies
              </h3>
              <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                <table className="w-full text-left text-[12px] logistics-table">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Nature of Supplies</th>
                      <th className="py-2 px-3 text-right">Taxable Value</th>
                      <th className="py-2 px-3 text-right">IGST</th>
                      <th className="py-2 px-3 text-right">CGST</th>
                      <th className="py-2 px-3 text-right">SGST</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    <tr>
                      <td className="py-2.5 px-3 font-medium">(a) Outward taxable supplies</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.a_outwardTaxable.taxablePaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.a_outwardTaxable.igstPaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.a_outwardTaxable.cgstPaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.a_outwardTaxable.sgstPaise)}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium">(b) Zero rated / Export & SEZ</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.b_zeroRated.taxablePaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.b_zeroRated.igstPaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">—</td>
                      <td className="py-2.5 px-3 text-right font-mono">—</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium">(c) Nil-rated & Exempted</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.c_exemptNil.taxablePaise)}</td>
                      <td colSpan={3} className="py-2.5 px-3 text-right font-mono text-[#64748B]">—</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-medium">(d) Inward supplies liable to Reverse Charge</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.d_inwardRcm.taxablePaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.d_inwardRcm.igstPaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.d_inwardRcm.cgstPaise)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatPaise(gstr3b.table3_1.d_inwardRcm.sgstPaise)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2 text-[12px]">
                  <h4 className="font-semibold text-[13px] text-[#172033] dark:text-slate-100">
                    Table 4 — Approved Eligible ITC
                  </h4>
                  <div className="flex justify-between"><span>Approved IGST ITC</span><strong className="font-mono">{formatPaise(gstr3b.table4_itc.eligibleIgstPaise)}</strong></div>
                  <div className="flex justify-between"><span>Approved CGST ITC</span><strong className="font-mono">{formatPaise(gstr3b.table4_itc.eligibleCgstPaise)}</strong></div>
                  <div className="flex justify-between"><span>Approved SGST ITC</span><strong className="font-mono">{formatPaise(gstr3b.table4_itc.eligibleSgstPaise)}</strong></div>
                  <div className="flex justify-between text-[#B91C1C] dark:text-red-400"><span>Reversed / Ineligible ITC</span><strong className="font-mono">{formatPaise(gstr3b.table4_itc.reversedTotalPaise)}</strong></div>
                </div>
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2 text-[12px]">
                  <h4 className="font-semibold text-[13px] text-[#172033] dark:text-slate-100">
                    Table 6 — Net Tax Payable After ITC
                  </h4>
                  <div className="flex justify-between"><span>Net IGST Payable</span><strong className="font-mono">{formatPaise(gstr3b.netTaxPayable.igstPaise)}</strong></div>
                  <div className="flex justify-between"><span>Net CGST Payable</span><strong className="font-mono">{formatPaise(gstr3b.netTaxPayable.cgstPaise)}</strong></div>
                  <div className="flex justify-between"><span>Net SGST Payable</span><strong className="font-mono">{formatPaise(gstr3b.netTaxPayable.sgstPaise)}</strong></div>
                  <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-slate-800 font-semibold text-[13px]">
                    <span>Total Net Tax Payable</span>
                    <span className="font-mono text-[#2563EB] dark:text-blue-400">{formatPaise(gstr3b.netTaxPayable.totalNetPayablePaise)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "snapshots" && (
            <div className="space-y-2.5 text-[12px]">
              {regSnapshots.map((snap) => (
                <div key={snap.id} className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-[#172033] dark:text-slate-100">
                      <Badge variant="info">{snap.returnType}</Badge>
                      <span className="font-mono">{snap.gstin} ({snap.returnPeriod})</span>
                      <StatusBadge status={snap.status} />
                    </div>
                    <span className="text-[#64748B] dark:text-slate-400 block mt-1">
                      Prepared by {snap.preparedBy} at {snap.preparedAt} • Local Only (Not Portal Filed)
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-semibold block">{formatPaise(snap.netPayablePaise)} Net Payable</span>
                  </div>
                </div>
              ))}
              {regSnapshots.length === 0 && (
                <p className="text-center py-6 text-[#64748B] dark:text-slate-400">
                  No local return snapshots saved yet. Click &quot;Save Local Snapshot&quot; above.
                </p>
              )}
            </div>
          )}
        </div>
      </Card>
    </PageContainer>
  );
}
