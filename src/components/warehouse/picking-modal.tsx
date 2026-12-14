"use client";

import React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PickList } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { CheckCircle2 } from "lucide-react";

interface PickingModalProps {
  isOpen: boolean;
  onClose: () => void;
  pickList: PickList | null;
}

export function PickingModal({ isOpen, onClose, pickList: pick }: PickingModalProps) {
  const { completePicking } = useWarehouseStore();

  if (!pick) return null;

  const handlePickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completePicking(pick.id);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Execute Pick List: ${pick.pickNumber}`}
      maxWidth="lg"
    >
      <form onSubmit={handlePickSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            {pick.customerName} • Job {pick.jobNumber}
          </p>
          <p className="text-[12px] text-[#64748B]">Shipment: {pick.shipmentNumber}</p>
        </div>

        <div className="space-y-2">
          <h5 className="text-[12px] font-semibold text-[#64748B]">
            Pick List Items & Locations
          </h5>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {pick.items.map((item) => (
              <div
                key={item.id}
                className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
              >
                <div>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100 block">
                    {item.itemCode}: {item.description}
                  </span>
                  <span className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400">
                    Location: {item.locationCode}
                  </span>
                </div>
                <div className="text-right font-mono text-[12px]">
                  <span className="text-[#64748B] block">
                    Requested: {item.requestedQuantity}
                  </span>
                  <span className="font-semibold text-[#15803D] dark:text-emerald-400">
                    Pick: {item.requestedQuantity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          {pick.status !== "Picked" && (
            <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
              Complete Picking
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
