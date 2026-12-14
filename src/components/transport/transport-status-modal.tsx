"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Trip, TransportRequestStatus } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { CheckCircle2 } from "lucide-react";

interface TransportStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip | null;
}

export function TransportStatusModal({ isOpen, onClose, trip }: TransportStatusModalProps) {
  const { updateTripStatus } = useTransportStore();

  const [targetStatus, setTargetStatus] = useState<TransportRequestStatus>("In Transit");
  const [notes, setNotes] = useState("");

  if (!trip) return null;

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTripStatus(trip.id, targetStatus, notes);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Update Trip Status: ${trip.tripNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleStatusSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            Vehicle: {trip.vehicleNumber} • Driver: {trip.driverName}
          </p>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Route: {trip.originLocation} → {trip.destinationLocation}
          </p>
        </div>

        <Select
          label="New Trip Milestone Status *"
          value={targetStatus}
          onChange={(e) => setTargetStatus(e.target.value as TransportRequestStatus)}
          options={[
            { label: "Picked Up — Cargo received at origin", value: "Picked Up" },
            { label: "Loaded — Container sealed & secured", value: "Loaded" },
            { label: "Departed — Departed origin gate", value: "Departed" },
            { label: "In Transit — En route on highway", value: "In Transit" },
            { label: "Arrived — Arrived at destination warehouse", value: "Arrived" },
            { label: "Completed — Trip finished & vehicle released", value: "Completed" },
          ]}
        />

        <Input
          label="Operational Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gate exit time, odometer reading, or road notes..."
        />

        <p className="text-[12px] text-[#64748B] dark:text-slate-400">
          Updating status logs a milestone timestamp and updates vehicle availability.
        </p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
            Confirm Update
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
