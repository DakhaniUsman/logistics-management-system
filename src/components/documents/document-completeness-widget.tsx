"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import {
  FileCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Upload,
  Eye,
  Plus,
} from "lucide-react";

interface DocumentCompletenessWidgetProps {
  jobId?: string;
  shipmentId?: string;
  bookingId?: string;
  containerId?: string;
  onUploadClick?: () => void;
  onPreviewClick?: (doc: Document) => void;
}

export function DocumentCompletenessWidget({
  jobId,
  shipmentId,
  bookingId,
  containerId,
  onUploadClick,
  onPreviewClick,
}: DocumentCompletenessWidgetProps) {
  const {
    getJobDocuments,
    getShipmentDocuments,
    getBookingDocuments,
    getContainerDocuments,
    openUploadModal,
    openPreviewModal,
  } = useDocumentStore();

  let docs: Document[] = [];
  if (jobId) docs = getJobDocuments(jobId);
  else if (shipmentId) docs = getShipmentDocuments(shipmentId);
  else if (bookingId) docs = getBookingDocuments(bookingId);
  else if (containerId) docs = getContainerDocuments(containerId);

  const total = docs.length + (jobId ? 1 : 0);
  const verified = docs.filter((d) => d.verificationStatus === "Verified").length;
  const pending = docs.filter(
    (d) =>
      d.verificationStatus === "Not Reviewed" ||
      d.verificationStatus === "Under Review"
  ).length;
  const missing = jobId ? 1 : 0;

  const percentage = total > 0 ? Math.round((verified / total) * 100) : 100;
  const status =
    percentage === 100
      ? "Complete"
      : percentage > 50
      ? "Partially Complete"
      : "Incomplete";

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <FileCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                Document Completeness
              </h3>
              <Badge
                variant={
                  status === "Complete"
                    ? "success"
                    : status === "Partially Complete"
                    ? "warning"
                    : "danger"
                }
              >
                {status}
              </Badge>
            </div>
            <p className="text-[12px] text-[#64748B]">
              {verified} of {total} required documents verified
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="xs"
          icon={Plus}
          onClick={onUploadClick || openUploadModal}
        >
          Upload Document
        </Button>
      </div>

      {/* Readiness bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px]">
          <span className="text-[#64748B]">Overall Readiness</span>
          <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
            {percentage}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              percentage === 100
                ? "bg-[#15803D]"
                : percentage > 50
                ? "bg-[#2563EB]"
                : "bg-[#B45309]"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/50 border border-[#E2E8F0] dark:border-slate-800 text-center">
            <span className="text-[11px] text-[#64748B] block">Required</span>
            <span className="text-[15px] font-mono font-semibold text-[#172033] dark:text-slate-100">
              {total}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/30 border border-[#BBF7D0] dark:border-emerald-900 text-center">
            <span className="text-[11px] text-[#15803D] dark:text-emerald-400 block">
              Verified
            </span>
            <span className="text-[15px] font-mono font-semibold text-[#15803D] dark:text-emerald-400">
              {verified}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-900 text-center">
            <span className="text-[11px] text-[#B45309] dark:text-amber-400 block">
              Pending
            </span>
            <span className="text-[15px] font-mono font-semibold text-[#B45309] dark:text-amber-400">
              {pending}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 text-center">
            <span className="text-[11px] text-[#B91C1C] dark:text-red-400 block">
              Missing
            </span>
            <span className="text-[15px] font-mono font-semibold text-[#B91C1C] dark:text-red-400">
              {missing}
            </span>
          </div>
        </div>
      </div>

      {/* Checklist */}
      <div className="space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
        <h4 className="text-[13px] font-medium text-[#64748B]">Document Checklist</h4>

        {docs.length === 0 ? (
          <p className="text-[13px] text-[#64748B] py-2">No documents attached yet.</p>
        ) : (
          <div className="space-y-2">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-3 text-[13px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {doc.verificationStatus === "Verified" ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                  ) : doc.verificationStatus === "Rejected" ? (
                    <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#B45309] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="font-medium text-[#172033] dark:text-slate-100 block truncate">
                      {doc.documentType}
                    </span>
                    <span className="text-[12px] text-[#64748B] block truncate">
                      {doc.fileName} • v{doc.version}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge
                    status={
                      doc.verificationStatus === "Verified"
                        ? "Verified"
                        : doc.verificationStatus === "Rejected"
                        ? "Rejected"
                        : "Pending"
                    }
                  />
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Eye}
                    onClick={() =>
                      onPreviewClick ? onPreviewClick(doc) : openPreviewModal(doc)
                    }
                  >
                    Preview
                  </Button>
                </div>
              </div>
            ))}

            {jobId && (
              <div className="p-3 rounded-lg border border-dashed border-[#FECACA] bg-[#FEF2F2] dark:border-red-900 dark:bg-red-950/20 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                  <div>
                    <span className="font-medium text-[#B91C1C] dark:text-red-300 block">
                      Customs Clearance Certificate
                    </span>
                    <span className="text-[12px] text-[#B91C1C]/80 dark:text-red-400 block">
                      Missing — Required for destination import clearance
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  icon={Upload}
                  onClick={onUploadClick || openUploadModal}
                >
                  Upload Now
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
