"use client";

import React, { useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Delivery, CargoCondition } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { FileCheck, PenTool, Camera, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface PodCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  delivery: Delivery | null;
}

export function PodCaptureModal({
  isOpen,
  onClose,
  delivery: del,
}: PodCaptureModalProps) {
  const { capturePOD } = useDeliveryStore();

  const [recipientName, setRecipientName] = useState("");
  const [recipientDesignation, setRecipientDesignation] = useState("Warehouse Receiver");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [condition, setCondition] = useState<CargoCondition>("Good Condition");
  const [expectedQty, setExpectedQty] = useState(0);
  const [deliveredQty, setDeliveredQty] = useState(0);
  const [shortQty, setShortQty] = useState(0);
  const [damagedQty, setDamagedQty] = useState(0);
  const [remarks, setRemarks] = useState("");
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (del) {
      setRecipientName(del.deliveryContactPerson || "");
      setRecipientPhone(del.deliveryContactPhone || "");
      setExpectedQty(del.packageCount || 1);
      setDeliveredQty(del.packageCount || 1);
      setShortQty(0);
      setDamagedQty(0);
      setPhotoNames([]);
    }
  }, [del]);

  if (!del) return null;

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setPhotoNames((prev) => [...prev, ...files.map((f) => f.name)]);
    }
  };

  const handlePodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) {
      toast.error("Recipient name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await capturePOD(del.id, {
        recipientName,
        recipientDesignation,
        recipientPhone,
        condition,
        expectedQuantity: Number(expectedQty),
        deliveredQuantity: Number(deliveredQty),
        shortQuantity: Number(shortQty),
        damagedQuantity: Number(damagedQty),
        signatureCaptured: true,
        photoEvidenceUrls: photoNames,
        remarks,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Capture Proof of Delivery: ${del.deliveryNumber}`}
      maxWidth="lg"
    >
      <form onSubmit={handlePodSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            {del.customerName}
          </p>
          <p className="text-[12px] text-[#64748B]">
            {del.deliveryAddress}, {del.deliveryCity}
          </p>
        </div>

        {/* Recipient details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Recipient Full Name *"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Name of receiver"
            required
          />
          <Input
            label="Designation / Role *"
            value={recipientDesignation}
            onChange={(e) => setRecipientDesignation(e.target.value)}
            required
          />
          <Input
            label="Recipient Phone *"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="+91 98211 44556"
          />
          <Select
            label="Cargo Condition *"
            value={condition}
            onChange={(e) => setCondition(e.target.value as CargoCondition)}
            options={[
              { label: "Good Condition (Clean Handover)", value: "Good Condition" },
              { label: "Damaged Cargo", value: "Damaged" },
              { label: "Partially Damaged", value: "Partially Damaged" },
              { label: "Packaging Damaged", value: "Packaging Damaged" },
              { label: "Rejected by Customer", value: "Rejected" },
            ]}
          />
        </div>

        {/* Quantities & Shortages / Damage */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Input
            type="number"
            label="Expected Qty *"
            value={expectedQty}
            onChange={(e) => setExpectedQty(Number(e.target.value))}
          />
          <Input
            type="number"
            label="Delivered Qty *"
            value={deliveredQty}
            onChange={(e) => setDeliveredQty(Number(e.target.value))}
          />
          <Input
            type="number"
            label="Shortages"
            value={shortQty}
            onChange={(e) => setShortQty(Number(e.target.value))}
          />
          <Input
            type="number"
            label="Damaged Qty"
            value={damagedQty}
            onChange={(e) => setDamagedQty(Number(e.target.value))}
          />
        </div>

        {/* Signature Capture */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#172033] dark:text-slate-200">
              <PenTool className="w-3.5 h-3.5 text-[#2563EB]" />
              Recipient E-Signature *
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803D] dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Captured
            </span>
          </div>
          <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 flex flex-col items-center justify-center h-24">
            <svg xmlns="http://www.w3.org/2000/svg" width="200" height="44" className="w-44 h-10">
              <path
                d="M10 32 Q 40 8 70 32 T 150 32 T 190 18"
                stroke="#2563EB"
                fill="none"
                strokeWidth="2.5"
              />
            </svg>
            <span className="text-[11px] font-mono text-[#64748B]">
              Signed by {recipientName || "Recipient"}
            </span>
          </div>
        </div>

        {/* Photo Upload */}
        <div className="space-y-1.5">
          <label className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#172033] dark:text-slate-200">
            <Camera className="w-3.5 h-3.5 text-[#64748B]" />
            Delivery Photo Evidence (Optional)
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoSelect}
            className="block w-full text-[12px] text-[#64748B] dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#E2E8F0] dark:file:border-slate-700 file:bg-white dark:file:bg-slate-800 file:text-[12px] file:font-medium file:text-[#172033] dark:file:text-slate-100 hover:file:bg-[#F8FAFC] dark:hover:file:bg-slate-700 cursor-pointer"
          />
          {photoNames.length > 0 && (
            <p className="text-[12px] text-[#64748B]">{photoNames.join(", ")}</p>
          )}
        </div>

        <Input
          label="Delivery Notes"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Cargo received in good condition."
        />

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            icon={FileCheck}
            isLoading={isSubmitting}
          >
            Submit POD
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
