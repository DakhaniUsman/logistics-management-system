"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Dispatch } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { useTransportStore } from "@/store/use-transport-store";
import { Truck } from "lucide-react";

interface DispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: Dispatch | null;
}

export function DispatchModal({ isOpen, onClose, dispatch: dsp }: DispatchModalProps) {
  const { confirmDispatch } = useWarehouseStore();
  const { trips } = useTransportStore();

  const [selectedTripId, setSelectedTripId] = useState(dsp?.transportTripId || "");

  if (!dsp) return null;

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await confirmDispatch(dsp.id);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Confirm Dispatch: ${dsp.dispatchNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleDispatchSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            Packing Ref: {dsp.packingNumber} • Job {dsp.jobNumber}
          </p>
          <p className="text-[12px] text-[#64748B]">Customer: {dsp.customerName}</p>
        </div>

        <Select
          label="Assigned Transport Trip & Truck *"
          value={selectedTripId}
          onChange={(e) => setSelectedTripId(e.target.value)}
          options={[
            { label: "MH 04 AB 1234 (Rahul Shaikh) - TRIP-2026-00125", value: "TRIP-2026-00125" },
            ...trips.map((t) => ({
              label: `${t.tripNumber} - ${t.vehicleNumber} (${t.driverName})`,
              value: t.id,
            })),
          ]}
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={Truck}>
            Confirm Dispatch
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
