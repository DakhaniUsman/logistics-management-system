"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { MetricCard } from "@/components/ui/metric-card";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise, toMajor, toPaise } from "@/lib/gst/validators";
import { TaxChallanPayment } from "@/types/gst";
import { Plus, Download, Landmark, Clock, Receipt } from "lucide-react";
import { toast } from "sonner";

export default function FinanceReportsAndPaymentsPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    invoices,
    taxPayments,
    recordTaxPayment,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";
  const currentReg = orgRegs.find((r) => r.id === currentRegId) || orgRegs[0];

  const scopedSales = invoices.filter(
    (i) =>
      i.organizationId === activeOrgId &&
      (!currentRegId || i.gstRegistrationId === currentRegId) &&
      i.direction === "Sales" &&
      i.status !== "Cancelled"
  );
  const orgChallans = taxPayments.filter(
    (p) => p.organizationId === activeOrgId && (!currentRegId || p.gstRegistrationId === currentRegId)
  );

  // Real calculated Receivables Aging buckets
  const todayMs = Date.now();
  const agingBuckets = { current: 0, days31_60: 0, days61_90: 0, over90: 0 };
  for (const inv of scopedSales) {
    if (inv.balanceDuePaise <= 0) continue;
    const invMs = new Date(inv.invoiceDate).getTime();
    const ageDays = Math.max(0, Math.floor((todayMs - invMs) / 86400000));
    if (ageDays <= 30) agingBuckets.current += inv.balanceDuePaise;
    else if (ageDays <= 60) agingBuckets.days31_60 += inv.balanceDuePaise;
    else if (ageDays <= 90) agingBuckets.days61_90 += inv.balanceDuePaise;
    else agingBuckets.over90 += inv.balanceDuePaise;
  }

  const totalChallansPaidPaise = orgChallans.reduce((s, c) => s + c.totalPaidPaise, 0);

  const [isChallanOpen, setIsChallanOpen] = useState(false);
  const [form, setForm] = useState({
    returnPeriod: "082026",
    challanNumber: `DEMO-CPIN-${Date.now().toString().slice(-8)}`,
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMode: "Online NEFT/RTGS" as TaxChallanPayment["paymentMode"],
    igstMajor: 0,
    cgstMajor: 0,
    sgstMajor: 0,
    interestMajor: 0,
  });

  const handleSaveChallan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentReg) return toast.error("Select an active GSTIN first.");
    const igst = toPaise(Number(form.igstMajor));
    const cgst = toPaise(Number(form.cgstMajor));
    const sgst = toPaise(Number(form.sgstMajor));
    const interest = toPaise(Number(form.interestMajor));
    const total = igst + cgst + sgst + interest;
    if (total <= 0) return toast.error("Enter a positive tax payment amount.");

    const res = recordTaxPayment({
      gstRegistrationId: currentReg.id,
      returnPeriod: form.returnPeriod,
      challanNumber: form.challanNumber,
      paymentDate: form.paymentDate,
      paymentMode: form.paymentMode,
      igstPaise: igst,
      cgstPaise: cgst,
      sgstPaise: sgst,
      cessPaise: 0,
      interestPaise: interest,
      lateFeePaise: 0,
      totalPaidPaise: total,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Recorded tax challan ${form.challanNumber}`);
    setIsChallanOpen(false);
  };

  const handleExportRegisterCsv = () => {
    const header = "InvoiceNumber,Date,Direction,Party,GSTIN,Job,TaxableINR,TaxINR,TotalINR,Status\n";
    const rows = invoices
      .filter((i) => i.organizationId === activeOrgId)
      .map(
        (i) =>
          `"${i.invoiceNumber}","${i.invoiceDate}","${i.direction}","${i.counterpartyName}","${i.counterpartyGstin || "URP"}","${i.linkedJobNumber || ""}",${toMajor(i.taxableValuePaise)},${toMajor(i.taxTotalPaise)},${toMajor(i.grandTotalPaise)},"${i.status}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `floq_gst_register_${activeOrgId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded GST Invoice Register CSV");
  };

  return (
    <PageContainer>
      <PageHeader
        title="Tax Liability Payments & Financial Reports"
        subtitle="Track GST challan (PMT-06) tax payments, receivables aging buckets, and export audit-ready tax registers."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "Reports & Payments" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" icon={Download} onClick={handleExportRegisterCsv}>
              Export GST Register CSV
            </Button>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsChallanOpen(true)}>
              Record Tax Challan
            </Button>
          </div>
        }
      />

      <GSTContextBanner />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard title="Challan Payments Recorded" value={formatPaise(totalChallansPaidPaise)} icon={Landmark} />
        <MetricCard
          title="Receivables 0-30 Days"
          value={formatPaise(agingBuckets.current)}
          icon={Clock}
        />
        <MetricCard
          title="Receivables > 30 Days"
          value={formatPaise(agingBuckets.days31_60 + agingBuckets.days61_90 + agingBuckets.over90)}
          icon={Receipt}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            GST Challan Payment Ledger ({orgChallans.length})
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md text-[12px]">
            {orgChallans.map((c) => (
              <div key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">{c.challanNumber}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-[#64748B] dark:text-slate-400 mt-0.5">
                    Period {c.returnPeriod} • {c.paymentDate} • {c.paymentMode}
                  </p>
                  <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                    IGST {formatPaise(c.igstPaise)} | CGST {formatPaise(c.cgstPaise)} | SGST {formatPaise(c.sgstPaise)}
                  </p>
                </div>
                <span className="font-mono font-bold text-[#15803D] dark:text-emerald-400">
                  {formatPaise(c.totalPaidPaise)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            Accounts Receivable Aging Summary
          </h2>
          <div className="space-y-2.5 text-[13px]">
            <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800 flex justify-between">
              <span>0 – 30 Days (Current)</span>
              <strong className="font-mono">{formatPaise(agingBuckets.current)}</strong>
            </div>
            <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800 flex justify-between">
              <span>31 – 60 Days</span>
              <strong className="font-mono">{formatPaise(agingBuckets.days31_60)}</strong>
            </div>
            <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800 flex justify-between">
              <span>61 – 90 Days</span>
              <strong className="font-mono">{formatPaise(agingBuckets.days61_90)}</strong>
            </div>
            <div className="p-3 rounded bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#FECACA] dark:border-rose-900 flex justify-between text-[#B91C1C] dark:text-red-400">
              <span>90+ Days Overdue</span>
              <strong className="font-mono">{formatPaise(agingBuckets.over90)}</strong>
            </div>
          </div>
        </Card>
      </div>

      <Dialog isOpen={isChallanOpen} onClose={() => setIsChallanOpen(false)} title="Record Local GST Tax Challan (PMT-06)" maxWidth="md">
        <form onSubmit={handleSaveChallan} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Return Period *"
              value={form.returnPeriod}
              onChange={(e) => setForm({ ...form, returnPeriod: e.target.value })}
              required
            />
            <Input
              label="CPIN / Challan Ref *"
              value={form.challanNumber}
              onChange={(e) => setForm({ ...form, challanNumber: e.target.value })}
              required
            />
            <Input
              label="Payment Date *"
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              required
            />
            <Select
              label="Mode"
              value={form.paymentMode}
              onChange={(e) => setForm({ ...form, paymentMode: e.target.value as TaxChallanPayment["paymentMode"] })}
              options={[
                { label: "Online NEFT/RTGS", value: "Online NEFT/RTGS" },
                { label: "Net Banking", value: "Net Banking" },
                { label: "Over the Counter", value: "Over the Counter" },
              ]}
            />
            <Input label="IGST Paid (₹)" type="number" step="0.01" value={form.igstMajor} onChange={(e) => setForm({ ...form, igstMajor: Number(e.target.value) })} />
            <Input label="CGST Paid (₹)" type="number" step="0.01" value={form.cgstMajor} onChange={(e) => setForm({ ...form, cgstMajor: Number(e.target.value) })} />
            <Input label="SGST Paid (₹)" type="number" step="0.01" value={form.sgstMajor} onChange={(e) => setForm({ ...form, sgstMajor: Number(e.target.value) })} />
            <Input label="Interest / Fee (₹)" type="number" step="0.01" value={form.interestMajor} onChange={(e) => setForm({ ...form, interestMajor: Number(e.target.value) })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsChallanOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Tax Payment</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
