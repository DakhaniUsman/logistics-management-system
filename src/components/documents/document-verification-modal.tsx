"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, FileText } from "lucide-react";
import { toast } from "sonner";

interface DocumentVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
}

export function DocumentVerificationModal({
  isOpen,
  onClose,
  document: doc,
}: DocumentVerificationModalProps) {
  const { verifyDocument, rejectDocument } = useDocumentStore();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  if (!doc) return null;

  const handleApprove = async () => {
    await verifyDocument(doc.id, "Dakhani Usman");
    setShowRejectForm(false);
    setRejectionReason("");
    onClose();
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    await rejectDocument(doc.id, rejectionReason.trim(), "Dakhani Usman");
    setShowRejectForm(false);
    setRejectionReason("");
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Verify Document: ${doc.documentNumber}`}
      maxWidth="md"
    >
      <div className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-[#172033] dark:text-slate-100 truncate">
                  {doc.title}
                </p>
                <p className="text-[12px] text-[#64748B] truncate">
                  {doc.documentType} • {doc.fileName} (v{doc.version})
                </p>
              </div>
            </div>
            <StatusBadge status={doc.verificationStatus === "Verified" ? "Verified" : "Pending"} />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-[12px]">
            <div>
              <span className="text-[#64748B] block">Customer</span>
              <span className="font-medium text-[#172033] dark:text-slate-100">
                {doc.customerName || "General"}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block">Job Reference</span>
              <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                {doc.jobNumber || "N/A"}
              </span>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5 text-[12px] text-[#64748B] dark:text-slate-300">
          <div className="flex items-center gap-1.5 font-semibold text-[#172033] dark:text-slate-100">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            <span>Compliance Checklist</span>
          </div>
          <p>• Confirm consignee, HS codes, and container references match the job record.</p>
          <p>• Verify official stamp, signature, and document validity dates.</p>
        </div>

        {showRejectForm ? (
          <div className="p-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Provide Mandatory Rejection Reason</span>
            </div>

            <Input
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Container number mismatch or missing official stamp..."
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" onClick={() => setShowRejectForm(false)}>
                Cancel
              </Button>
              <Button variant="destructive" size="xs" onClick={handleReject}>
                Confirm Rejection
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-[#172033] dark:text-slate-100 block text-[13px]">
                Verification Decision
              </span>
              <span className="text-[12px] text-[#64748B] block">
                Approve document authenticity or reject with compliance notes.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={XCircle}
                onClick={() => setShowRejectForm(true)}
              >
                Reject
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={CheckCircle2}
                onClick={handleApprove}
              >
                Approve & Verify
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
