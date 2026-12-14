"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { DocumentVerificationModal } from "@/components/documents/document-verification-modal";
import { DocumentPreviewModal } from "@/components/documents/document-preview-modal";
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  Eye,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";

export default function DocumentVerificationQueuePage() {
  const {
    documents,
    isLoading,
    fetchDocuments,
    isVerificationModalOpen,
    openVerificationModal,
    closeVerificationModal,
    isPreviewModalOpen,
    openPreviewModal,
    closePreviewModal,
    selectedDocument,
  } = useDocumentStore();

  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const pendingDocs = useMemo(() => {
    return documents.filter((d) => {
      const isPending =
        d.verificationStatus === "Under Review" ||
        d.verificationStatus === "Not Reviewed";
      if (!isPending) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${d.documentNumber} ${d.title} ${d.documentType} ${d.jobNumber || ""} ${
        d.customerName || ""
      }`
        .toLowerCase()
        .includes(q);
    });
  }, [documents, search]);

  const verifiedCount = documents.filter((d) => d.verificationStatus === "Verified").length;

  const columns: TableColumn<Document>[] = [
    {
      key: "documentNumber",
      header: "Document",
      sortable: true,
      render: (doc) => (
        <div className="space-y-0.5">
          <Link
            href={`/documents/${doc.id}`}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {doc.documentNumber}
          </Link>
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {doc.title}
          </p>
          <span className="text-[12px] text-[#64748B]">
            {doc.documentType} • v{doc.version}
          </span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Customer & Job",
      render: (doc) => (
        <div className="space-y-0.5 text-[12px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">
            {doc.customerName || "General"}
          </p>
          {doc.jobNumber && (
            <Link
              href={`/operations/jobs/${doc.jobId || doc.jobNumber}`}
              className="font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
            >
              {doc.jobNumber}
            </Link>
          )}
        </div>
      ),
    },
    {
      key: "uploadedAt",
      header: "Uploaded By",
      render: (doc) => (
        <div className="text-[12px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">{doc.uploadedBy}</p>
          <p className="font-mono text-[#64748B]">{doc.uploadedAt}</p>
        </div>
      ),
    },
    {
      key: "verificationStatus",
      header: "Status",
      render: () => <StatusBadge status="Under Review" />,
    },
    {
      key: "actions",
      header: "Action",
      render: (doc) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="xs"
            icon={Eye}
            onClick={() => openPreviewModal(doc)}
          >
            Preview
          </Button>
          <Button
            variant="primary"
            size="xs"
            icon={ShieldCheck}
            onClick={() => openVerificationModal(doc)}
          >
            Review & Decision
          </Button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Document Verification"
        subtitle="Audit uploaded shipping, customs, and compliance documents before clearance."
        breadcrumbs={[
          { label: "Documents", href: "/documents/center" },
          { label: "Verification" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/documents/center">
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Document Center
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchDocuments()}
            >
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MetricCard
          title="Pending Review"
          value={pendingDocs.length}
          subtitle="Awaiting compliance approval"
          icon={Clock}
        />
        <MetricCard
          title="Verified Documents"
          value={verifiedCount}
          subtitle="Approved in current workspace"
          icon={CheckCircle2}
        />
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search verification queue by doc #, title, customer, or job #..."
      />

      {pendingDocs.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="Verification queue is clear"
            description="All uploaded documents have been reviewed."
            actionLabel="View All Documents"
            onAction={() => (window.location.href = "/documents/center")}
          />
        </Card>
      ) : (
        <DataTable data={pendingDocs} columns={columns} isLoading={isLoading} hideToolbar />
      )}

      <DocumentVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={closeVerificationModal}
        document={selectedDocument}
      />
      <DocumentPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={closePreviewModal}
        document={selectedDocument}
      />
    </PageContainer>
  );
}
