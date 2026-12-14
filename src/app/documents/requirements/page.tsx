"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { DocumentRequirement } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { DocumentUploadModal } from "@/components/documents/document-upload-modal";
import {
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Plus,
  ArrowLeft,
} from "lucide-react";

export default function DocumentRequirementsPage() {
  const { requirements, isUploadModalOpen, openUploadModal, closeUploadModal } =
    useDocumentStore();

  const [selectedJobId, setSelectedJobId] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const missingCount = requirements.filter((r) => r.status === "Missing").length;
  const verifiedCount = requirements.filter((r) => r.status === "Verified").length;

  const filteredReqs = useMemo(() => {
    return requirements.filter((req) => {
      if (statusFilter !== "ALL" && req.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${req.documentType} ${req.category} ${req.jobNumber || ""} ${
          req.shipmentNumber || ""
        } ${req.customerName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requirements, search, statusFilter]);

  const activeFilterCount = [search.trim() !== "", statusFilter !== "ALL"].filter(Boolean).length;

  const columns: TableColumn<DocumentRequirement>[] = [
    {
      key: "documentType",
      header: "Required Document",
      sortable: true,
      render: (req) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {req.documentType}
          </p>
          <span className="text-[12px] text-[#64748B]">
            {req.category} • {req.isRequired ? "Mandatory" : "Optional"}
          </span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Job & Customer",
      render: (req) => (
        <div className="space-y-0.5 text-[12px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">
            {req.customerName || "General"}
          </p>
          {req.jobNumber && (
            <Link
              href={`/operations/jobs/${req.jobId || req.jobNumber}`}
              className="font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
            >
              {req.jobNumber}
            </Link>
          )}
        </div>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      render: (req) => (
        <span className="font-mono text-[12px] text-[#64748B]">
          {req.dueDate || "Before filing"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Readiness",
      sortable: true,
      render: (req) => <StatusBadge status={req.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (req) =>
        req.status === "Missing" ? (
          <Button
            variant="primary"
            size="xs"
            icon={Upload}
            onClick={() => {
              setSelectedJobId(req.jobId);
              openUploadModal();
            }}
          >
            Upload Missing
          </Button>
        ) : (
          <Badge variant={req.status === "Verified" ? "success" : "info"}>
            {req.status === "Verified" ? "Fulfilled" : "Submitted"}
          </Badge>
        ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Document Requirements"
        subtitle="Track mandatory export and import compliance checklists across active logistics jobs."
        breadcrumbs={[
          { label: "Documents", href: "/documents/center" },
          { label: "Requirements" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/documents/center">
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Document Center
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setSelectedJobId(undefined);
                openUploadModal();
              }}
            >
              Upload Document
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard title="Total Requirements" value={requirements.length} icon={FileCheck} />
        <MetricCard title="Missing Documents" value={missingCount} icon={AlertTriangle} />
        <MetricCard title="Fulfilled & Verified" value={verifiedCount} icon={CheckCircle2} />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search required document, category, job #, or customer..."
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearch("");
          setStatusFilter("ALL");
        }}
        primaryFilters={
          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All States", value: "ALL" },
                { label: "Missing", value: "Missing" },
                { label: "Pending Verification", value: "Pending Verification" },
                { label: "Verified", value: "Verified" },
              ]}
            />
          </div>
        }
      />

      {filteredReqs.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No document requirements match"
            description="Clear filters to inspect all job compliance requirements."
            actionLabel="Clear filters"
            onAction={() => {
              setSearch("");
              setStatusFilter("ALL");
            }}
          />
        </Card>
      ) : (
        <DataTable data={filteredReqs} columns={columns} hideToolbar />
      )}

      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={closeUploadModal}
        defaultJobId={selectedJobId}
      />
    </PageContainer>
  );
}
