"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TableColumn } from "@/types/common";
import { Quotation } from "@/types/quotation";
import { useQuotationStore } from "@/store/use-quotation-store";
import { formatCurrency } from "@/lib/utils";
import { FileText, Plus, ArrowRight, DollarSign, TrendingUp, Percent } from "lucide-react";

export default function QuotationsDashboardAndListPage() {
  const { quotations } = useQuotationStore();

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [ownerFilter, setOwnerFilter] = useState<string>("ALL");

  const totalQuotations = quotations.length;
  const acceptedCount = quotations.filter((q) => q.status === "Accepted").length;
  const totalQuotedValue = quotations.reduce((sum, q) => sum + q.grandTotal, 0);
  const acceptedRevenueValue = quotations
    .filter((q) => q.status === "Accepted")
    .reduce((sum, q) => sum + q.grandTotal, 0);
  const winRatePercentage =
    totalQuotations > 0 ? ((acceptedCount / totalQuotations) * 100).toFixed(1) : "0";

  const filteredQuotations = quotations.filter((q) => {
    if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
    if (ownerFilter !== "ALL" && q.createdBy !== ownerFilter) return false;
    return true;
  });

  const columns: TableColumn<Quotation>[] = [
    {
      key: "quotationNumber",
      header: "Quotation",
      sortable: true,
      accessor: (q) => (
        <div>
          <Link
            href={`/sales/quotations/${q.id}`}
            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {q.quotationNumber} <span className="text-[#64748B] dark:text-slate-400 font-normal">(Rev {q.revisionNumber})</span>
          </Link>
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">{q.customerName}</span>
        </div>
      ),
    },
    {
      key: "enquiryNumber",
      header: "Enquiry",
      accessor: (q) => (
        <Link
          href={`/sales/enquiries/${q.enquiryId}`}
          className="font-mono text-[12px] text-[#64748B] hover:text-[#2563EB] hover:underline"
        >
          {q.enquiryNumber}
        </Link>
      ),
    },
    {
      key: "route",
      header: "Route & Mode",
      accessor: (q) => (
        <div>
          <div className="flex items-center gap-1 text-[#172033] dark:text-slate-200">
            <span>{q.origin.split(" ")[0]}</span>
            <ArrowRight className="w-3 h-3 text-[#94A3B8] shrink-0" />
            <span>{q.destination.split(" ")[0]}</span>
          </div>
          <span className="text-[12px] text-[#64748B]">{q.transportMode}</span>
        </div>
      ),
    },
    {
      key: "grandTotal",
      header: "Quoted Total",
      sortable: true,
      accessor: (q) => (
        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
          {formatCurrency(q.grandTotal)}
        </span>
      ),
    },
    {
      key: "validUntil",
      header: "Valid Until",
      sortable: true,
      accessor: (q) => (
        <span className="font-mono text-[12px] text-[#64748B]">{q.validUntil}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (q) => <StatusBadge status={q.status} />,
    },
    {
      key: "action",
      header: "Action",
      accessor: (q) => (
        <Link href={`/sales/quotations/${q.id}`}>
          <Button variant="ghost" size="xs" icon={ArrowRight} iconPosition="right">
            Open
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Quotations"
        subtitle="Create customer quotations, manage revisions, and track contract approvals."
        actions={
          <Link href="/sales/quotations/builder">
            <Button variant="primary" size="sm" icon={Plus}>
              Create Quotation
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Total Quotations" value={totalQuotations} subtitle="All revisions" icon={FileText} />
        <MetricCard title="Quoted Pipeline" value={formatCurrency(totalQuotedValue)} subtitle="Gross quoted value" icon={DollarSign} />
        <MetricCard title="Accepted Revenue" value={formatCurrency(acceptedRevenueValue)} subtitle={`${acceptedCount} won quotes`} icon={TrendingUp} />
        <MetricCard title="Win Rate" value={`${winRatePercentage}%`} subtitle="Quote acceptance" icon={Percent} />
      </div>

      <DataTable
        data={filteredQuotations}
        columns={columns}
        searchPlaceholder="Search quotations by ID, customer, enquiry, or route..."
        searchKey={(q) => `${q.quotationNumber} ${q.customerName} ${q.enquiryNumber} ${q.origin} ${q.destination}`}
        emptyMessage="No quotations found."
        filters={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "ALL" },
                { label: "Draft", value: "Draft" },
                { label: "Pending Approval", value: "Pending Approval" },
                { label: "Sent", value: "Sent" },
                { label: "Viewed", value: "Viewed" },
                { label: "Negotiation", value: "Negotiation" },
                { label: "Accepted", value: "Accepted" },
                { label: "Rejected", value: "Rejected" },
              ]}
            />
            <Select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              options={[
                { label: "All Owners", value: "ALL" },
                { label: "Dakhani Usman", value: "Dakhani Usman" },
                { label: "Priya Nair", value: "Priya Nair" },
                { label: "Rohan Varma", value: "Rohan Varma" },
              ]}
            />
          </div>
        }
      />
    </PageContainer>
  );
}
