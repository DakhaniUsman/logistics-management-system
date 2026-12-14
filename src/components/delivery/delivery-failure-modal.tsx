"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Delivery } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { AlertOctagon, Calendar } from "lucide-react";

interface DeliveryFailureModalProps {
  isOpen: boolean;
  onClose: () => void;
  delivery: Delivery | null;
}

export function DeliveryFailureModal({
  isOpen,
  onClose,
  delivery: del,
}: DeliveryFailureModalProps) {
  const { markFailed, rescheduleDelivery } = useDeliveryStore();

  const [mode, setMode] = useState<"fail" | "reschedule">("fail");
  const [reasonCategory, setReasonCategory] = useState("Recipient Unavailable");
  const [remarks, setRemarks] = useState("");
  const [newDate, setNewDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [newWindow, setNewWindow] = useState("Morning (10:00 AM - 12:00 PM)");

  if (!del) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullReason = remarks ? `${reasonCategory} — ${remarks}` : reasonCategory;

    if (mode === "fail") {
      await markFailed(del.id, fullReason);
    } else {
      await rescheduleDelivery(del.id, newDate, newWindow, fullReason);
    }
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        mode === "fail"
          ? `Record Delivery Failure: ${del.deliveryNumber}`
          : `Reschedule Delivery: ${del.deliveryNumber}`
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>Delivery Attempt #{del.attemptNumber} Exception</span>
          </div>
          <p className="text-[12px]">
            Customer: <strong>{del.customerName}</strong> • Recipient:{" "}
            <strong>{del.deliveryContactPerson}</strong>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
          <Button
            type="button"
            variant={mode === "fail" ? "primary" : "ghost"}
            size="xs"
            onClick={() => setMode("fail")}
          >
            Record Failed Attempt
          </Button>
          <Button
            type="button"
            variant={mode === "reschedule" ? "primary" : "ghost"}
            size="xs"
            onClick={() => setMode("reschedule")}
          >
            Reschedule Attempt
          </Button>
        </div>

        <Select
          label="Reason *"
          value={reasonCategory}
          onChange={(e) => setReasonCategory(e.target.value)}
          options={[
            { label: "Recipient Unavailable / Unresponsive", value: "Recipient Unavailable" },
            { label: "Customer Warehouse Closed", value: "Customer Warehouse Closed" },
            { label: "Customer Rejected Delivery", value: "Customer Rejected Delivery" },
            { label: "Incorrect Delivery Address", value: "Incorrect Address" },
            { label: "Documentation Discrepancy", value: "Documentation Issue" },
          ]}
        />

        {mode === "reschedule" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="date"
              label="New Delivery Date *"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
            <Select
              label="Time Window *"
              value={newWindow}
              onChange={(e) => setNewWindow(e.target.value)}
              options={[
                { label: "Morning (10:00 AM - 12:00 PM)", value: "Morning (10:00 AM - 12:00 PM)" },
                { label: "Afternoon (01:00 PM - 04:00 PM)", value: "Afternoon (01:00 PM - 04:00 PM)" },
                { label: "Evening (05:00 PM - 08:00 PM)", value: "Evening (05:00 PM - 08:00 PM)" },
              ]}
            />
          </div>
        )}

        <Input
          label="Driver & Dispatcher Remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. Warehouse closed for regional holiday"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={mode === "fail" ? "destructive" : "primary"}
            size="sm"
            type="submit"
            icon={mode === "fail" ? AlertOctagon : Calendar}
          >
            {mode === "fail" ? "Mark Attempt Failed" : "Confirm Reschedule"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
