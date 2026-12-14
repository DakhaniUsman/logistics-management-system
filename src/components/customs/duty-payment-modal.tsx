"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomsDeclaration } from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";

interface DutyPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  declaration: CustomsDeclaration | null;
}

export function DutyPaymentModal({
  isOpen,
  onClose,
  declaration: dec,
}: DutyPaymentModalProps) {
  const { markDutyPaid } = useCustomsStore();

  const [paymentRef, setPaymentRef] = useState(
    `ICEGATE-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [paidBy, setPaidBy] = useState("Finance / Customs Team");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!dec) return null;

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentRef.trim()) {
      toast.error("Challan / Payment Reference is required.");
      return;
    }
    setIsSubmitting(true);
    try {
      await markDutyPaid(dec.id, paymentRef, paidBy);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Record Duty Payment: ${dec.declarationNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handlePaymentSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Customs Duty</span>
            <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
              {dec.currency} {dec.dutyAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">IGST / Tax</span>
            <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
              {dec.currency} {dec.taxAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-[#E2E8F0] dark:border-slate-800 font-semibold">
            <span className="text-[#172033] dark:text-slate-100">Total Payable</span>
            <span className="font-mono text-[#15803D] dark:text-emerald-400">
              {dec.currency} {dec.totalPayable.toLocaleString()}
            </span>
          </div>
        </div>

        <Input
          label="Challan / Transaction Reference *"
          value={paymentRef}
          onChange={(e) => setPaymentRef(e.target.value)}
          placeholder="e.g. ICEGATE-849302"
          required
        />

        <Input
          label="Paid By *"
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          required
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            icon={CreditCard}
            isLoading={isSubmitting}
          >
            Confirm Duty Paid
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
