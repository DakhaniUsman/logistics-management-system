"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { Select } from "@/components/ui/select";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { GSTAuditLog } from "@/types/gst";
import { TableColumn } from "@/types/common";

export default function GSTAuditTrailPage() {
  const { activeOrgId, auditLogs } = useGSTStore();
  const [entityFilter, setEntityFilter] = useState("All");
  const [search, setSearch] = useState("");

  const orgLogs = auditLogs.filter((l) => l.organizationId === activeOrgId);
  const filtered = orgLogs.filter((l) => {
    if (entityFilter !== "All" && l.entityType !== entityFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const columns: TableColumn<GSTAuditLog>[] = [
    {
      key: "timestamp",
      header: "Timestamp",
      accessor: (l) => <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">{l.timestamp}</span>,
    },
    {
      key: "entityType",
      header: "Domain",
      accessor: (l) => <Badge variant="info">{l.entityType}</Badge>,
    },
    {
      key: "action",
      header: "Action",
      accessor: (l) => <span className="font-mono text-[12px] font-semibold">{l.action}</span>,
    },
    {
      key: "description",
      header: "Audit Details",
      accessor: (l) => <span className="text-[12px]">{l.description}</span>,
    },
    {
      key: "actorName",
      header: "Actor & Role",
      accessor: (l) => (
        <div className="text-[12px]">
          <span className="font-medium block">{l.actorName}</span>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">{l.actorRole}</span>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Immutable GST Compliance Audit Trail"
        subtitle="Chronological security and financial event log isolated by organization."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "Audit Trail" }]}
      />

      <GSTContextBanner />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search actions, invoice numbers, or users..."
        primaryFilters={
          <Select
            aria-label="Entity Type Filter"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            options={[
              { label: "All Domains", value: "All" },
              { label: "Invoice", value: "Invoice" },
              { label: "CreditDebitNote", value: "CreditDebitNote" },
              { label: "EInvoice", value: "EInvoice" },
              { label: "EWayBill", value: "EWayBill" },
              { label: "Import", value: "Import" },
              { label: "Reconciliation", value: "Reconciliation" },
              { label: "Return", value: "Return" },
              { label: "TaxPayment", value: "TaxPayment" },
              { label: "GSTRegistration", value: "GSTRegistration" },
            ]}
          />
        }
      />

      <DataTable data={filtered} columns={columns} pageSize={15} hideToolbar />
    </PageContainer>
  );
}
