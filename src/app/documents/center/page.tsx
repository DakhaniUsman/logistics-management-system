"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import {
  Document,
  DocumentCategory,
  DocumentType,
  VerificationStatus,
  DOCUMENT_CATEGORIES,
  DOCUMENT_TYPES,
} from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { DocumentUploadModal } from "@/components/documents/document-upload-modal";
import { DocumentPreviewModal } from "@/components/documents/document-preview-modal";
import { DocumentVerificationModal } from "@/components/documents/document-verification-modal";
import { DocumentReplaceModal } from "@/components/documents/document-replace-modal";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileCheck,
  Plus,
  RefreshCw,
  Eye,
  History,
} from "lucide-react";

export default function DocumentCenterPage() {
  const router = useRouter();
  const {
    documents,
    filters,
    isLoading,
    fetchDocuments,
    setFilters,
    clearFilters,
    getDashboardKPIs,
    isUploadModalOpen,
    openUploadModal,
    closeUploadModal,
    isPreviewModalOpen,
    openPreviewModal,
    closePreviewModal,
    isVerificationModalOpen,
    openVerificationModal,
    closeVerificationModal,
    isReplaceModalOpen,
    openReplaceModal,
    closeReplaceModal,
    selectedDocument,
  } = useDocumentStore();

  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const kpis = getDashboardKPIs();

  const filteredDocuments = useMemo(() => {
    const now = Date.now();
    return documents.filter((doc) => {
      if (
        activeTab === "pending" &&
        doc.verificationStatus !== "Not Reviewed" &&
        doc.verificationStatus !== "Under Review"
      ) {
        return false;
      }
      if (activeTab === "verified" && doc.verificationStatus !== "Verified") return false;
      if (
        activeTab === "attention" &&
        doc.verificationStatus !== "Rejected" &&
        doc.status !== "Missing" &&
        (!doc.expiryDate ||
          (new Date(doc.expiryDate).getTime() - now) / (1000 * 3600 * 24) > 14)
      ) {
        return false;
      }

      if (filters.documentType && filters.documentType !== "ALL" && doc.documentType !== filters.documentType) {
        return false;
      }
      if (filters.category && filters.category !== "ALL" && doc.category !== filters.category) {
        return false;
      }
      if (
        filters.verificationStatus &&
        filters.verificationStatus !== "ALL" &&
        doc.verificationStatus !== filters.verificationStatus
      ) {
        return false;
      }
      if (filters.expiryStatus && filters.expiryStatus !== "ALL") {
        if (!doc.expiryDate) return false;
        const days = Math.ceil((new Date(doc.expiryDate).getTime() - now) / (1000 * 3600 * 24));
        if (filters.expiryStatus === "Expired" && days >= 0) return false;
        if (filters.expiryStatus === "Expiring Soon" && (days < 0 || days > 14)) return false;
        if (filters.expiryStatus === "Valid" && days <= 14) return false;
      }
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${doc.documentNumber} ${doc.title} ${doc.fileName} ${
          doc.documentType
        } ${doc.category} ${doc.customerName || ""} ${doc.jobNumber || ""} ${
          doc.shipmentNumber || ""
        } ${doc.containerNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, activeTab, filters]);

  const activeFilterCount = [
    Boolean(filters.search?.trim()),
    Boolean(filters.documentType && filters.documentType !== "ALL"),
    Boolean(filters.category && filters.category !== "ALL"),
    Boolean(filters.verificationStatus && filters.verificationStatus !== "ALL"),
    Boolean(filters.expiryStatus && filters.expiryStatus !== "ALL"),
  ].filter(Boolean).length;

  const columns: TableColumn<Document>[] = [
    {
      key: "documentNumber",
      header: "Document",
      sortable: true,
      render: (doc) => (
        <div className="space-y-0.5">
          <Link
            href={`/documents/${doc.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {doc.documentNumber}
          </Link>
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100 truncate max-w-[220px]">
            {doc.title}
          </p>
          <span className="text-[12px] text-[#64748B] block">
            {doc.documentType} • v{doc.version}
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      render: (doc) => <Badge variant="default">{doc.category}</Badge>,
    },
    {
      key: "jobNumber",
      header: "Linked Entity",
      render: (doc) => (
        <div className="space-y-0.5 text-[12px]">
          {doc.jobNumber ? (
            <Link
              href={`/operations/jobs/${doc.jobId || doc.jobNumber}`}
              onClick={(e) => e.stopPropagation()}
              className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline block"
            >
              {doc.jobNumber}
            </Link>
          ) : (
            <span className="text-[#64748B] block">{doc.customerName || "General"}</span>
          )}
          {doc.shipmentNumber && (
            <span className="font-mono text-[#64748B] block">{doc.shipmentNumber}</span>
          )}
        </div>
      ),
    },
    {
      key: "uploadedAt",
      header: "Uploaded",
      render: (doc) => (
        <div className="text-[12px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">{doc.uploadedBy}</p>
          <p className="text-[#64748B] font-mono">{doc.uploadedAt}</p>
        </div>
      ),
    },
    {
      key: "verificationStatus",
      header: "Verification",
      sortable: true,
      render: (doc) => (
        <StatusBadge
          status={
            doc.verificationStatus === "Verified"
              ? "Verified"
              : doc.verificationStatus === "Rejected"
              ? "Rejected"
              : "Pending"
          }
        />
      ),
    },
    {
      key: "expiryDate",
      header: "Expiry",
      render: (doc) => {
        if (!doc.expiryDate) return <span className="text-[12px] text-[#94A3B8]">—</span>;
        const days = Math.ceil(
          (new Date(doc.expiryDate).getTime() - Date.now()) / (1000 * 3600 * 24)
        );
        return (
          <Badge variant={days < 0 ? "danger" : days <= 14 ? "warning" : "default"}>
            {doc.expiryDate}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (doc) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="xs"
            icon={Eye}
            onClick={(e) => {
              e.stopPropagation();
              openPreviewModal(doc);
            }}
          >
            Preview
          </Button>
          {doc.verificationStatus !== "Verified" && (
            <Button
              variant="primary"
              size="xs"
              icon={ShieldCheck}
              onClick={(e) => {
                e.stopPropagation();
                openVerificationModal(doc);
              }}
            >
              Verify
            </Button>
          )}
          <Button
            variant="outline"
            size="xs"
            icon={History}
            onClick={(e) => {
              e.stopPropagation();
              openReplaceModal(doc);
            }}
          >
            Replace
          </Button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Document Center"
        subtitle="Manage shipping documents, compliance verification, version history, and expiry dates."
        breadcrumbs={[
          { label: "Documents", href: "/documents/center" },
          { label: "Document Center" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchDocuments()}
            >
              Refresh
            </Button>
            <Link href="/documents/verification">
              <Button variant="outline" size="sm" icon={ShieldCheck}>
                Verification ({kpis.pendingVerification})
              </Button>
            </Link>
            <Link href="/documents/requirements">
              <Button variant="outline" size="sm" icon={FileCheck}>
                Requirements
              </Button>
            </Link>
            <Button variant="primary" size="sm" icon={Plus} onClick={openUploadModal}>
              Upload Document
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Documents"
          value={kpis.total}
          subtitle={`${kpis.uploadedToday} uploaded today`}
          icon={FileText}
          onClick={() => setActiveTab("all")}
        />
        <MetricCard
          title="Pending Verification"
          value={kpis.pendingVerification}
          subtitle="Awaiting compliance review"
          icon={Clock}
          onClick={() => setActiveTab("pending")}
        />
        <MetricCard
          title="Approved & Verified"
          value={kpis.verified}
          subtitle="Cleared for customs & shipping"
          icon={CheckCircle2}
          onClick={() => setActiveTab("verified")}
        />
        <MetricCard
          title="Requires Attention"
          value={kpis.rejected + kpis.missing + kpis.expired + kpis.expiringSoon}
          subtitle="Rejected, missing, or expiring"
          icon={AlertTriangle}
          onClick={() => setActiveTab("attention")}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Documents", count: documents.length },
          { id: "pending", label: "Pending Verification", count: kpis.pendingVerification },
          { id: "verified", label: "Approved", count: kpis.verified },
          {
            id: "attention",
            label: "Attention Required",
            count: kpis.rejected + kpis.expiringSoon + kpis.expired,
          },
        ]}
      />

      <div className="space-y-4">
        <FilterBar
          searchValue={filters.search || ""}
          onSearchChange={(val) => setFilters({ search: val })}
          searchPlaceholder="Search doc #, title, file name, customer, job #, or container..."
          activeFilterCount={activeFilterCount}
          onResetFilters={clearFilters}
          primaryFilters={
            <>
              <div className="w-full sm:w-40">
                <Select
                  value={filters.category || "ALL"}
                  onChange={(e) =>
                    setFilters({ category: e.target.value as DocumentCategory | "ALL" })
                  }
                  options={[
                    { label: "All Categories", value: "ALL" },
                    ...DOCUMENT_CATEGORIES.map((c) => ({ label: c, value: c })),
                  ]}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  value={filters.verificationStatus || "ALL"}
                  onChange={(e) =>
                    setFilters({
                      verificationStatus: e.target.value as VerificationStatus | "ALL",
                    })
                  }
                  options={[
                    { label: "All Verification", value: "ALL" },
                    { label: "Verified", value: "Verified" },
                    { label: "Under Review", value: "Under Review" },
                    { label: "Rejected", value: "Rejected" },
                  ]}
                />
              </div>
            </>
          }
          advancedFilters={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Document Type"
                value={filters.documentType || "ALL"}
                onChange={(e) =>
                  setFilters({ documentType: e.target.value as DocumentType | "ALL" })
                }
                options={[
                  { label: "All Types", value: "ALL" },
                  ...DOCUMENT_TYPES.map((dt) => ({ label: dt.type, value: dt.type })),
                ]}
              />
              <Select
                label="Expiry Window"
                value={filters.expiryStatus || "ALL"}
                onChange={(e) =>
                  setFilters({
                    expiryStatus: e.target.value as
                      | "ALL"
                      | "Valid"
                      | "Expiring Soon"
                      | "Expired",
                  })
                }
                options={[
                  { label: "All Expiry States", value: "ALL" },
                  { label: "Valid", value: "Valid" },
                  { label: "Expiring Soon", value: "Expiring Soon" },
                  { label: "Expired", value: "Expired" },
                ]}
              />
            </div>
          }
        />

        {filteredDocuments.length === 0 && !isLoading ? (
          <Card className="p-8">
            <EmptyState
              title="No documents found"
              description={
                activeFilterCount > 0 || activeTab !== "all"
                  ? "Try clearing your filters or switching tabs."
                  : "Upload your first shipping, customs, or compliance document."
              }
              actionLabel={activeFilterCount > 0 ? "Clear filters" : "Upload Document"}
              onAction={activeFilterCount > 0 ? clearFilters : openUploadModal}
            />
          </Card>
        ) : (
          <DataTable
            data={filteredDocuments}
            columns={columns}
            isLoading={isLoading}
            hideToolbar
            onRowClick={(doc) => router.push(`/documents/${doc.id}`)}
          />
        )}
      </div>

      <DocumentUploadModal isOpen={isUploadModalOpen} onClose={closeUploadModal} />
      <DocumentPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={closePreviewModal}
        document={selectedDocument}
      />
      <DocumentVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={closeVerificationModal}
        document={selectedDocument}
      />
      <DocumentReplaceModal
        isOpen={isReplaceModalOpen}
        onClose={closeReplaceModal}
        document={selectedDocument}
      />
    </PageContainer>
  );
}
