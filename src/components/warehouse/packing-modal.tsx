"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PackingOperation } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { CheckCircle2 } from "lucide-react";

interface PackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  packing: PackingOperation | null;
}

export function PackingModal({ isOpen, onClose, packing: pack }: PackingModalProps) {
  const { completePacking } = useWarehouseStore();

  const [packageType, setPackageType] = useState("Pallet");
  const [packageCount, setPackageCount] = useState(1);
  const [totalWeightKg, setTotalWeightKg] = useState(480);
  const [packedBy, setPackedBy] = useState("Suresh Pujari");

  if (!pack) return null;

  const handlePackingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completePacking(pack.id);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Packing Operation: ${pack.packingNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handlePackingSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            Pick Ref: {pack.pickNumber} • Job {pack.jobNumber}
          </p>
          <p className="text-[12px] text-[#64748B]">Shipment: {pack.shipmentNumber}</p>
        </div>

        <Select
          label="Package Structure *"
          value={packageType}
          onChange={(e) => setPackageType(e.target.value)}
          options={[
            { label: "Palletizing (Heavy Pallet)", value: "Pallet" },
            { label: "Standard Corrugated Carton", value: "Carton" },
            { label: "Wooden Crate Packing", value: "Crate" },
          ]}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            label="Package Count *"
            value={packageCount}
            onChange={(e) => setPackageCount(Number(e.target.value))}
          />
          <Input
            type="number"
            label="Gross Weight (kg) *"
            value={totalWeightKg}
            onChange={(e) => setTotalWeightKg(Number(e.target.value))}
          />
        </div>

        <Input
          label="Packed By *"
          value={packedBy}
          onChange={(e) => setPackedBy(e.target.value)}
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          {pack.status !== "Ready for Dispatch" && (
            <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
              Mark Ready for Dispatch
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
