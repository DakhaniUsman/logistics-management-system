"use client";

import React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProofOfDelivery } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

interface PodVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  pod: ProofOfDelivery | null;
}

export function PodVerifyModal({ isOpen, onClose, pod }: PodVerifyModalProps) {
  const { verifyPOD } = useDeliveryStore();

  if (!pod) return null;

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyPOD(pod.id);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Verify Proof of Delivery: ${pod.podNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleVerifySubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>POD Verification & Sign-Off</span>
          </div>
          <p className="text-[12px] opacity-90">
            Recipient: <strong>{pod.recipientName}</strong> ({pod.recipientDesignation}) •{" "}
            {pod.receivedDate} {pod.receivedTime}
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Cargo Condition</span>
            <span className="font-semibold text-[#172033] dark:text-slate-100">
              {pod.condition}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Delivered Quantity</span>
            <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
              {pod.deliveredQuantity.toLocaleString()} / {pod.expectedQuantity.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Digital Signature</span>
            <span className="font-medium text-[#15803D] dark:text-emerald-400">
              Captured & Validated
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Document Ref</span>
            <span className="font-mono text-[#172033] dark:text-slate-100">
              {pod.documentNumber || `${pod.podNumber}.pdf`}
            </span>
          </div>
        </div>

        <p className="text-[12px] text-[#64748B] dark:text-slate-400">
          Approving POD finalizes delivery and marks the delivery order as Completed.
        </p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
            Approve & Complete Delivery
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
