"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Timeline } from "@/components/ui/timeline";
import { LoadingState } from "@/components/ui/loading-state";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirmation-dialog";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { DocumentPreviewModal } from "@/components/documents/document-preview-modal";
import { DocumentVerificationModal } from "@/components/documents/document-verification-modal";
import { DocumentReplaceModal } from "@/components/documents/document-replace-modal";
import {
  ArrowLeft,
  Download,
  ShieldCheck,
  History,
  Archive,
  FileText,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const docId = params.id as string;

  const {
    documents,
    getDocumentById,
    archiveDocument,
    isPreviewModalOpen,
    openPreviewModal,
    closePreviewModal,
    isVerificationModalOpen,
    openVerificationModal,
    closeVerificationModal,
    isReplaceModalOpen,
    openReplaceModal,
    closeReplaceModal,
  } = useDocumentStore();

  const [document, setDocument] = useState<Document | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = useState(false);

  useEffect(() => {
    const loadDoc = async () => {
      const found = await getDocumentById(docId);
      setDocument(found);
      setIsLoaded(true);
    };
    loadDoc();
  }, [docId, documents, getDocumentById]);

  if (!isLoaded) {
    return (
      <PageContainer>
        <LoadingState message="Loading document..." />
      </PageContainer>
    );
  }

  if (!document) {
    return (
      <PageContainer>
        <EmptyState
          title="Document not found"
          description={`Document "${docId}" does not exist or has been archived.`}
          actionLabel="Back to Document Center"
          onAction={() => router.push("/documents/center")}
        />
      </PageContainer>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDownload = () => {
    toast.success(`Downloading ${document.fileName}...`);
  };

  return (
    <PageContainer>
      <PageHeader
        title={`${document.documentNumber} • ${document.title}`}
        subtitle={`${document.documentType} (${document.category}) • ${document.fileName} (v${document.version})`}
        statusBadge={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={document.status} />
            <StatusBadge
              status={
                document.verificationStatus === "Verified"
                  ? "Verified"
                  : document.verificationStatus === "Rejected"
                  ? "Rejected"
                  : "Pending"
              }
            />
            {document.isConfidential && (
              <Badge variant="danger" className="gap-1">
                <Lock className="w-3 h-3" />
                Confidential
              </Badge>
            )}
          </div>
        }
        breadcrumbs={[
          { label: "Documents", href: "/documents/center" },
          { label: document.documentNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/documents/center")}
            >
              Back
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => openPreviewModal(document)}
            >
              Preview
            </Button>
            <Button variant="outline" size="sm" icon={Download} onClick={handleDownload}>
              Download
            </Button>
            {document.verificationStatus !== "Verified" && (
              <Button
                variant="primary"
                size="sm"
                icon={ShieldCheck}
                onClick={() => openVerificationModal(document)}
              >
                Verify
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              icon={History}
              onClick={() => openReplaceModal(document)}
            >
              Replace
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Archive}
              onClick={() => setIsArchiveConfirmOpen(true)}
            >
              Archive
            </Button>
          </div>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview", icon: FileText },
          {
            id: "versions",
            label: "Version History",
            count: document.versions.length,
            icon: History,
          },
          {
            id: "audit",
            label: "Activity History",
            count: document.activities.length,
            icon: ShieldCheck,
          },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                File Metadata
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">File Name</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100 break-all">
                    {document.fileName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Format / Size</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {document.fileType} • {formatBytes(document.fileSize)}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Version</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    v{document.version}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Uploaded By</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {document.uploadedBy}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Uploaded Date</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {document.uploadedAt}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Mandatory Requirement</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {document.isRequired ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Verification & Validity
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Verification Status</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {document.verificationStatus}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Issue Date</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {document.issueDate || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Expiry Date</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {document.expiryDate || "No expiry"}
                  </span>
                </div>
              </div>
              {document.verifiedBy && (
                <p className="text-[12px] text-[#15803D] dark:text-emerald-400">
                  Verified by {document.verifiedBy} on {document.verifiedAt}
                </p>
              )}
              {document.rejectedBy && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 text-[13px] text-[#B91C1C] dark:text-red-300">
                  <strong>Rejected by {document.rejectedBy}:</strong> {document.rejectionReason}
                </div>
              )}
              {document.description && (
                <p className="text-[13px] text-[#64748B] pt-1">{document.description}</p>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Linked Entities
              </h2>
              <div className="space-y-3 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customer</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {document.customerName || "General"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Job Reference</span>
                  {document.jobNumber ? (
                    <Link
                      href={`/operations/jobs/${document.jobId || document.jobNumber}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {document.jobNumber}
                    </Link>
                  ) : (
                    <span className="text-[#64748B]">Unlinked</span>
                  )}
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Shipment & Booking</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {document.shipmentNumber || "N/A"} / {document.bookingNumber || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Container</span>
                  {document.containerNumber ? (
                    <Link
                      href={`/operations/containers/${
                        document.containerId || document.containerNumber
                      }`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {document.containerNumber}
                    </Link>
                  ) : (
                    <span className="text-[#64748B]">N/A</span>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <Card className="p-5 space-y-3">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Version History
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {document.versions.map((ver) => (
              <div
                key={ver.version}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-[13px]"
              >
                <div>
                  <p className="font-medium text-[#172033] dark:text-slate-100">
                    v{ver.version} — {ver.fileName}
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    Uploaded by {ver.uploadedBy} on {ver.uploadedAt} • {formatBytes(ver.fileSize)}
                  </p>
                  {ver.changeNote && (
                    <p className="text-[12px] text-[#64748B] mt-0.5">{ver.changeNote}</p>
                  )}
                </div>
                <Button variant="outline" size="xs" icon={Download} onClick={handleDownload}>
                  Download v{ver.version}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === "audit" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Activity History
          </h2>
          <Timeline
            events={document.activities.map((act) => ({
              id: act.id,
              title: act.title,
              description: `${act.description} (by ${act.performedBy})`,
              timestamp: act.timestamp,
              completed: true,
            }))}
          />
        </Card>
      )}

      <ConfirmDialog
        isOpen={isArchiveConfirmOpen}
        onClose={() => setIsArchiveConfirmOpen(false)}
        onConfirm={async () => {
          await archiveDocument(document.id);
          setIsArchiveConfirmOpen(false);
          router.push("/documents/center");
        }}
        title="Archive Document"
        description={`Move "${document.title}" (${document.documentNumber}) to archived storage?`}
        confirmText="Archive Document"
      />

      <DocumentPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={closePreviewModal}
        document={document}
      />
      <DocumentVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={closeVerificationModal}
        document={document}
      />
      <DocumentReplaceModal
        isOpen={isReplaceModalOpen}
        onClose={closeReplaceModal}
        document={document}
      />
    </PageContainer>
  );
}
