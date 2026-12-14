"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CustomsDeclaration } from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { useDocumentStore } from "@/store/use-document-store";
import { CheckCircle2, AlertTriangle, Send } from "lucide-react";

interface CustomsFilingModalProps {
  isOpen: boolean;
  onClose: () => void;
  declaration: CustomsDeclaration | null;
}

export function CustomsFilingModal({
  isOpen,
  onClose,
  declaration: dec,
}: CustomsFilingModalProps) {
  const { fileDeclaration } = useCustomsStore();
  const { getJobCompleteness } = useDocumentStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!dec) return null;

  const completeness = getJobCompleteness(dec.jobId);
  const allReady = completeness.missing === 0;

  const handleFilingSubmit = async () => {
    setIsSubmitting(true);
    try {
      await fileDeclaration(dec.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Submit Customs Filing: ${dec.declarationNumber}`}
      maxWidth="md"
    >
      <div className="space-y-4 text-[13px] pt-1">
        <div
          className={`p-3.5 rounded-lg border space-y-1.5 ${
            allReady
              ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
              : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {allReady ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Mandatory Trade Documents Verified</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {completeness.missing} Mandatory Document(s) Missing
                </span>
              </>
            )}
          </div>
          <p className="text-[12px] opacity-90">
            Document Completeness: {completeness.percentage}% ({completeness.verified}/
            {completeness.totalRequired} required verified)
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1.5">
          <p className="text-[#172033] dark:text-slate-200">
            <span className="text-[#64748B]">Customs Type:</span> {dec.customsType} (
            {dec.direction})
          </p>
          <p className="text-[#172033] dark:text-slate-200">
            <span className="text-[#64748B]">Customs Office:</span> {dec.customsOffice}
          </p>
          <p className="text-[#172033] dark:text-slate-200">
            <span className="text-[#64748B]">Assigned Broker:</span> {dec.brokerName}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Send}
            disabled={!allReady}
            isLoading={isSubmitting}
            onClick={handleFilingSubmit}
          >
            Submit Declaration
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
