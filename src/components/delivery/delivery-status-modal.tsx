"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Delivery, DeliveryStatus } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { CheckCircle2 } from "lucide-react";

interface DeliveryStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  delivery: Delivery | null;
}

export function DeliveryStatusModal({
  isOpen,
  onClose,
  delivery: del,
}: DeliveryStatusModalProps) {
  const { markOutForDelivery, markArrived, startUnloading, markDelivered } =
    useDeliveryStore();

  const [targetStatus, setTargetStatus] = useState<DeliveryStatus>("Out for Delivery");
  const [notes, setNotes] = useState("");

  if (!del) return null;

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetStatus === "Out for Delivery") {
      await markOutForDelivery(del.id, notes);
    } else if (targetStatus === "Arrived") {
      await markArrived(del.id, notes);
    } else if (targetStatus === "Unloading") {
      await startUnloading(del.id);
    } else if (targetStatus === "Delivered") {
      await markDelivered(del.id);
    }
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Update Delivery Status: ${del.deliveryNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleStatusSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            {del.customerName} • Job {del.jobNumber}
          </p>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            {del.deliveryCity}, {del.deliveryState} • Vehicle {del.vehicleNumber || "Assigned"} (
            {del.driverName || "Driver"})
          </p>
        </div>

        <Select
          label="Delivery Stage *"
          value={targetStatus}
          onChange={(e) => setTargetStatus(e.target.value as DeliveryStatus)}
          options={[
            { label: "Out for Delivery — Departed hub", value: "Out for Delivery" },
            { label: "Arrived — At customer dock gate", value: "Arrived" },
            { label: "Unloading — Cargo unloading in progress", value: "Unloading" },
            { label: "Delivered — Handed over to recipient", value: "Delivered" },
          ]}
        />

        <Input
          label="Operational Remarks"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gate arrival time, unloading bay #, or driver notes..."
        />

        <p className="text-[12px] text-[#64748B] dark:text-slate-400">
          Marking Delivered transitions the order to POD Pending until recipient Proof of Delivery
          is verified.
        </p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
            Save Status
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
