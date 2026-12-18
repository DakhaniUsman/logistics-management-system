"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { MetricCard } from "@/components/ui/metric-card";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise } from "@/lib/gst/validators";
import { GSTInvoice } from "@/types/gst";
import { TableColumn } from "@/types/common";
import { Plus, Receipt, CheckCircle2, Clock, ExternalLink } from "lucide-react";

export default function GSTInvoicesPage() {
  const { activeOrgId, activeRegistrationId, registrations, invoices } = useGSTStore();
  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";

  const [directionFilter, setDirectionFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const scoped = invoices.filter(
    (inv) =>
      inv.organizationId === activeOrgId &&
      (!currentRegId || inv.gstRegistrationId === currentRegId)
  );

  const filtered = scoped.filter((inv) => {
    if (directionFilter !== "All" && inv.direction !== directionFilter) return false;
    if (statusFilter !== "All" && inv.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.counterpartyName.toLowerCase().includes(q) ||
        (inv.counterpartyGstin || "").toLowerCase().includes(q) ||
        (inv.linkedJobNumber || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const salesTotal = scoped
    .filter((i) => i.direction === "Sales" && i.status !== "Cancelled")
    .reduce((acc, i) => acc + i.grandTotalPaise, 0);
  const openReceivables = scoped
    .filter((i) => i.direction === "Sales" && i.status !== "Cancelled")
    .reduce((acc, i) => acc + i.balanceDuePaise, 0);
  const purchaseTotal = scoped
    .filter((i) => i.direction === "Purchase" && i.status !== "Cancelled")
    .reduce((acc, i) => acc + i.grandTotalPaise, 0);

  const columns: TableColumn<GSTInvoice>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice / Doc",
      sortable: true,
      accessor: (inv) => (
        <div>
          <Link
            href={`/finance/invoices/${inv.id}`}
            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            {inv.invoiceNumber}
            <ExternalLink className="w-3 h-3" />
          </Link>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
            {inv.invoiceDate} • {inv.documentKind}
          </span>
        </div>
      ),
    },
    {
      key: "direction",
      header: "Direction",
      accessor: (inv) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={inv.direction === "Sales" ? "info" : "warning"}>{inv.direction}</Badge>
          <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
            {inv.supplyCategory}
          </span>
        </div>
      ),
    },
    {
      key: "counterpartyName",
      header: "Party & GSTIN",
      sortable: true,
      accessor: (inv) => (
        <div>
          <span className="font-medium text-[#172033] dark:text-slate-100 block">
            {inv.counterpartyName}
          </span>
          <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
            {inv.counterpartyGstin || "Unregistered"} • POS {inv.placeOfSupplyStateCode}
          </span>
        </div>
      ),
    },
    {
      key: "linkedJobNumber",
      header: "Linked Job",
      accessor: (inv) =>
        inv.linkedJobNumber ? (
          <Link
            href={`/operations/jobs/${inv.linkedJobId || inv.linkedJobNumber}`}
            className="font-mono text-[12px] text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            {inv.linkedJobNumber}
          </Link>
        ) : (
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">—</span>
        ),
    },
    {
      key: "taxTotalPaise",
      header: "Tax Breakup",
      accessor: (inv) => (
        <div className="text-[11px] font-mono text-[#64748B] dark:text-slate-300">
          {inv.isIntraState ? (
            <>
              <span>CGST: {formatPaise(inv.cgstTotalPaise, inv.currency)}</span>
              <span className="block">SGST: {formatPaise(inv.sgstTotalPaise, inv.currency)}</span>
            </>
          ) : (
            <span>IGST: {formatPaise(inv.igstTotalPaise, inv.currency)}</span>
          )}
        </div>
      ),
    },
    {
      key: "grandTotalPaise",
      header: "Total & Balance",
      sortable: true,
      accessor: (inv) => (
        <div className="font-mono">
          <span className="font-semibold text-[#172033] dark:text-slate-100 block">
            {formatPaise(inv.grandTotalPaise, inv.currency)}
          </span>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
            Due: {formatPaise(inv.balanceDuePaise, inv.currency)}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (inv) => <StatusBadge status={inv.status} />,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="GST Invoices & Purchase Vouchers"
        subtitle="Issue GST-compliant sales tax invoices, manage vendor purchase bills, and lock immutable snapshots."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "Invoices" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/finance/invoices/create?direction=Purchase">
              <Button variant="outline" size="sm" icon={Plus}>
                Record Purchase Bill
              </Button>
            </Link>
            <Link href="/finance/invoices/create?direction=Sales">
              <Button variant="primary" size="sm" icon={Plus}>
                Create Sales Invoice
              </Button>
            </Link>
          </div>
        }
      />

      <GSTContextBanner />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard title="Total Sales Billed" value={formatPaise(salesTotal)} icon={Receipt} />
        <MetricCard title="Open Receivables" value={formatPaise(openReceivables)} icon={Clock} />
        <MetricCard title="Purchase Vouchers" value={formatPaise(purchaseTotal)} icon={CheckCircle2} />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice number, party, GSTIN, or Job ID..."
        primaryFilters={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              aria-label="Direction Filter"
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              options={[
                { label: "All Directions", value: "All" },
                { label: "Sales Invoices", value: "Sales" },
                { label: "Purchase Vouchers", value: "Purchase" },
              ]}
            />
            <Select
              aria-label="Status Filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "All" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Approval", value: "Pending Approval" },
                { label: "Approved", value: "Approved" },
                { label: "Issued", value: "Issued" },
                { label: "Partially Paid", value: "Partially Paid" },
                { label: "Paid", value: "Paid" },
                { label: "Cancelled", value: "Cancelled" },
              ]}
            />
          </div>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        pageSize={10}
        hideToolbar
        emptyMessage="No invoices match your filters. Create a Sales Invoice, generate one from an active Job, or record a Purchase Bill."
      />
    </PageContainer>
  );
}
