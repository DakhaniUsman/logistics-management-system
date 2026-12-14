"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Trip } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { AlertTriangle } from "lucide-react";

interface TransportDelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip | null;
}

export function TransportDelayModal({ isOpen, onClose, trip }: TransportDelayModalProps) {
  const { markDelayed } = useTransportStore();

  const [reasonCategory, setReasonCategory] = useState("Highway Traffic Congestion");
  const [remarks, setRemarks] = useState("");

  if (!trip) return null;

  const handleDelaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullReason = remarks ? `${reasonCategory} — ${remarks}` : reasonCategory;
    await markDelayed(trip.id, fullReason);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Flag Trip Delay: ${trip.tripNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleDelaySubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Operational Delay Exception</span>
          </div>
          <p className="text-[12px]">
            Vehicle: <strong>{trip.vehicleNumber}</strong> • Driver:{" "}
            <strong>{trip.driverName}</strong>
          </p>
        </div>

        <Select
          label="Delay Reason Category *"
          value={reasonCategory}
          onChange={(e) => setReasonCategory(e.target.value)}
          options={[
            { label: "Highway Traffic Congestion / Accident", value: "Highway Traffic Congestion" },
            { label: "Vehicle Mechanical Breakdown", value: "Vehicle Mechanical Breakdown" },
            { label: "Adverse Weather / Heavy Rainfall", value: "Adverse Weather" },
            { label: "Customs Hold / Port Gate Delay", value: "Customs Hold" },
            { label: "Warehouse Loading Bay Delay", value: "Warehouse Loading Bay Delay" },
            { label: "Driver Duty Hours Limit", value: "Driver Duty Hours Limit" },
          ]}
        />

        <Input
          label="Detailed Remarks & Recovery Estimate"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. 2-hour delay at highway toll plaza..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={AlertTriangle}>
            Confirm Delay Flag
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
