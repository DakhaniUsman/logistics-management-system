"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { CheckCircle2 } from "lucide-react";

interface PutAwayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PutAwayModal({ isOpen, onClose }: PutAwayModalProps) {
  const { putAways, locations, operators, completePutAway } = useWarehouseStore();

  const pendingPutAway =
    putAways.find((p) => p.status === "Pending" || p.status === "In Progress") ||
    putAways[0];

  const [selectedLocationCode, setSelectedLocationCode] = useState(
    pendingPutAway?.locationCode || "A-01-03-02"
  );
  const [operatorName, setOperatorName] = useState("Ramesh Kumar");

  if (!pendingPutAway) return null;

  const handlePutAwaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completePutAway(pendingPutAway.id, selectedLocationCode);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Put-Away Allocation: ${pendingPutAway.putAwayNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handlePutAwaySubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            GRN Reference: {pendingPutAway.grnNumber}
          </p>
          <p className="text-[12px] text-[#64748B]">
            Accepted Quantity: <strong>{pendingPutAway.quantity} Units</strong>
          </p>
        </div>

        <Select
          label="Target Storage Location *"
          value={selectedLocationCode}
          onChange={(e) => setSelectedLocationCode(e.target.value)}
          options={locations.map((loc) => ({
            label: `${loc.locationCode} - ${loc.zoneName} (${
              loc.capacityUnits - loc.occupiedUnits
            } available)`,
            value: loc.locationCode,
          }))}
        />

        <Select
          label="Warehouse Operator *"
          value={operatorName}
          onChange={(e) => setOperatorName(e.target.value)}
          options={operators.map((op) => ({
            label: `${op.name} (${op.role})`,
            value: op.name,
          }))}
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
            Complete Put-Away
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
