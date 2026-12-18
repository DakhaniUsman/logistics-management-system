"use client";

import React from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { SectionHeader } from "@/components/ui/section-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise } from "@/lib/gst/validators";
import {
  Receipt,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Landmark,
  ShieldCheck,
  QrCode,
  Route,
  FileText,
  GitCompare,
  Plus,
  ArrowRight,
  UploadCloud,
} from "lucide-react";

export default function FinanceDashboardPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    invoices,
    eInvoices,
    eWayBills,
    reconciliationItems,
    preparedReturns,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";

  const scopedInvoices = invoices.filter(
    (inv) => inv.organizationId === activeOrgId && (!currentRegId || inv.gstRegistrationId === currentRegId)
  );
  const salesInvoices = scopedInvoices.filter((inv) => inv.direction === "Sales");
  const activeSales = salesInvoices.filter((inv) => inv.status !== "Cancelled");

  const outstandingReceivablesPaise = activeSales.reduce((sum, inv) => sum + inv.balanceDuePaise, 0);
  const paidInvoicesCount = activeSales.filter((inv) => inv.status === "Paid").length;
  const pendingApprovalCount = scopedInvoices.filter(
    (inv) => inv.status === "Draft" || inv.status === "Pending Approval" || inv.status === "Approved"
  ).length;

  const gstOutputLiabilityPaise = activeSales
    .filter((inv) => inv.status === "Issued" || inv.status === "Partially Paid" || inv.status === "Paid")
    .reduce((sum, inv) => sum + (inv.documentKind === "Credit Note" ? -inv.taxTotalPaise : inv.taxTotalPaise), 0);

  const scopedRecon = reconciliationItems.filter(
    (r) => r.organizationId === activeOrgId && (!currentRegId || r.gstRegistrationId === currentRegId)
  );
  const itcUnderReviewPaise = scopedRecon
    .filter((r) => r.itcDecision === "Pending Review")
    .reduce((sum, r) => sum + (r.portalTaxPaise || r.booksTaxPaise), 0);
  const reconExceptionsCount = scopedRecon.filter(
    (r) => r.matchStatus !== "Exact Match" && r.matchStatus !== "Partial Match"
  ).length;

  const scopedEInvoices = eInvoices.filter(
    (e) => e.organizationId === activeOrgId && (!currentRegId || e.gstRegistrationId === currentRegId)
  );
  const activeDemoIrns = scopedEInvoices.filter((e) => e.status === "DEMO IRN Generated").length;

  const scopedEwbs = eWayBills.filter(
    (e) => e.organizationId === activeOrgId && (!currentRegId || e.gstRegistrationId === currentRegId)
  );
  const activeEwbs = scopedEwbs.filter((e) => e.status !== "Cancelled").length;

  const orgPreparedReturns = preparedReturns.filter(
    (r) => r.organizationId === activeOrgId && (!currentRegId || r.gstRegistrationId === currentRegId)
  );

  return (
    <PageContainer>
      <PageHeader
        title="Finance & GST Control Center"
        subtitle="Unified multi-GSTIN invoicing, tax computation, DEMO compliance workflows, and ITC reconciliation."
        breadcrumbs={[{ label: "Finance & GST" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/finance/imports">
              <Button variant="outline" size="sm" icon={UploadCloud}>
                Import Data
              </Button>
            </Link>
            <Link href="/finance/invoices/create">
              <Button variant="primary" size="sm" icon={Plus}>
                Create GST Invoice
              </Button>
            </Link>
          </div>
        }
      />

      <GSTContextBanner />

      {/* Core Calculated KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Link href="/finance/invoices" className="block">
          <MetricCard
            title="Sales Invoices"
            value={activeSales.length}
            subtitle={`${paidInvoicesCount} paid • ${pendingApprovalCount} pending`}
            icon={Receipt}
          />
        </Link>
        <Link href="/finance/invoices" className="block">
          <MetricCard
            title="Outstanding Receivables"
            value={formatPaise(outstandingReceivablesPaise)}
            subtitle="Open customer balances"
            icon={Clock}
          />
        </Link>
        <Link href="/finance/returns" className="block">
          <MetricCard
            title="GST Output Liability"
            value={formatPaise(gstOutputLiabilityPaise)}
            subtitle="Issued sales tax total"
            icon={Landmark}
          />
        </Link>
        <Link href="/finance/reconciliation" className="block">
          <MetricCard
            title="ITC Under Review"
            value={formatPaise(itcUnderReviewPaise)}
            subtitle={`${reconExceptionsCount} reconciliation exceptions`}
            icon={GitCompare}
          />
        </Link>
        <Link href="/finance/gstins" className="block">
          <MetricCard
            title="Active GSTINs"
            value={orgRegs.filter((r) => r.isActive).length}
            subtitle={`${orgRegs.length} registered in org`}
            icon={ShieldCheck}
          />
        </Link>
      </div>

      {/* Compliance & Operational Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-3">
          <SectionHeader
            title="Recent GST Invoices & Vouchers"
            description="Latest sales invoices, purchase vouchers, and immutable issued snapshots."
            actions={
              <Link href="/finance/invoices" className="text-[13px] font-medium text-[#2563EB] dark:text-blue-400 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <Card className="p-0 overflow-hidden">
            {scopedInvoices.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] logistics-table">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 text-[12px] font-medium border-b border-[#E2E8F0] dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Invoice No</th>
                      <th className="py-2.5 px-4">Party</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4 text-right">Tax</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {scopedInvoices.slice(0, 6).map((inv) => (
                      <tr key={inv.id} className="transition-colors">
                        <td className="py-3 px-4">
                          <Link
                            href={`/finance/invoices/${inv.id}`}
                            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
                          >
                            {inv.invoiceNumber}
                          </Link>
                          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                            {inv.invoiceDate} {inv.linkedJobNumber ? `• ${inv.linkedJobNumber}` : ""}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium text-[#172033] dark:text-slate-100 block">
                            {inv.counterpartyName}
                          </span>
                          <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
                            {inv.counterpartyGstin || "Unregistered (B2C/EXP)"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#64748B] dark:text-slate-300">
                          {inv.direction} • {inv.supplyCategory}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#64748B] dark:text-slate-300">
                          {formatPaise(inv.taxTotalPaise, inv.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#172033] dark:text-slate-100">
                          {formatPaise(inv.grandTotalPaise, inv.currency)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={inv.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-[13px] text-[#64748B] dark:text-slate-400">
                No GST invoices recorded for this organization / GSTIN yet.
              </div>
            )}
          </Card>
        </section>

        {/* Compliance Readiness Panel */}
        <section className="space-y-3">
          <SectionHeader
            title="Compliance & Return Status"
            description="Local DEMO simulation & return readiness."
          />
          <Card className="p-4 space-y-3.5 text-[13px]">
            <Link
              href="/finance/e-invoices"
              className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <QrCode className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <div>
                  <span className="font-medium text-[#172033] dark:text-slate-100 block">
                    E-Invoices (DEMO)
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {activeDemoIrns} simulated IRNs generated
                  </span>
                </div>
              </div>
              <StatusBadge status={activeDemoIrns > 0 ? "DEMO IRN Generated" : "Pending"} />
            </Link>

            <Link
              href="/finance/e-way-bills"
              className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Route className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <div>
                  <span className="font-medium text-[#172033] dark:text-slate-100 block">
                    E-Way Bills
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {activeEwbs} active (DEMO + External)
                  </span>
                </div>
              </div>
              <StatusBadge status={activeEwbs > 0 ? "DEMO EWB Generated" : "Pending"} />
            </Link>

            <Link
              href="/finance/returns"
              className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <div>
                  <span className="font-medium text-[#172033] dark:text-slate-100 block">
                    GSTR-1 & GSTR-3B
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {orgPreparedReturns.length > 0
                      ? `${orgPreparedReturns.length} local snapshot(s) prepared`
                      : "Ready for local preparation (Not Filed)"}
                  </span>
                </div>
              </div>
              <StatusBadge status={orgPreparedReturns.length > 0 ? "Prepared Locally" : "Pending"} />
            </Link>

            <Link
              href="/finance/reconciliation"
              className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2.5">
                {reconExceptionsCount > 0 ? (
                  <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                )}
                <div>
                  <span className="font-medium text-[#172033] dark:text-slate-100 block">
                    GSTR-2B Reconciliation
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {reconExceptionsCount} mismatch / missing items
                  </span>
                </div>
              </div>
              <StatusBadge status={reconExceptionsCount > 0 ? "Needs Review" : "Verified"} />
            </Link>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}
