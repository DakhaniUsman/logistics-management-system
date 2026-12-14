"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TransportRequest } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { Truck, UserCheck, Building2, CheckCircle2, AlertTriangle, Calendar } from "lucide-react";
import { toast } from "sonner";

interface AssignTransportModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: TransportRequest | null;
}

export function AssignTransportModal({ isOpen, onClose, request: req }: AssignTransportModalProps) {
  const { vehicles, drivers, vendors, assignVehicleAndDriver } = useTransportStore();

  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [selectedVendorId, setSelectedVendorId] = useState("VND-TRP-001");
  const [scheduledPickup, setScheduledPickup] = useState(
    `${new Date().toISOString().split("T")[0]} 10:00`
  );

  if (!req) return null;

  const availableVehicles = vehicles.filter((v) => v.status === "Available" || v.status === "Assigned");
  const availableDrivers = drivers.filter((d) => d.status === "Available" || d.status === "Assigned");

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const selectedDriver = drivers.find((d) => d.id === selectedDriverId);

  // Validation warnings
  let capacityWarning = "";
  if (selectedVehicle && selectedVehicle.capacityTonnes < req.requiredCapacityTonnes) {
    capacityWarning = `Vehicle capacity (${selectedVehicle.capacityTonnes}T) is below required ${req.requiredCapacityTonnes}T capacity!`;
  }

  let driverWarning = "";
  if (selectedDriver && new Date(selectedDriver.licenseExpiry) < new Date()) {
    driverWarning = `Selected driver license EXPIRED on ${selectedDriver.licenseExpiry}!`;
  }

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedVehicleId) {
      toast.error("Please select a vehicle.");
      return;
    }
    if (!selectedDriverId) {
      toast.error("Please select a driver.");
      return;
    }
    if (driverWarning) {
      toast.error("Cannot assign driver with an expired license.");
      return;
    }

    const success = await assignVehicleAndDriver(req.id, {
      vehicleId: selectedVehicleId,
      driverId: selectedDriverId,
      vendorId: selectedVendorId,
      scheduledPickup,
    });

    if (success) onClose();
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={`Assign Vehicle & Driver: ${req.requestNumber}`} maxWidth="lg">
      <form onSubmit={handleAssignmentSubmit} className="space-y-4 text-xs pt-1">
        {/* Request Context Summary */}
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 space-y-1 text-[#172033] dark:text-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
            <span>Route: {req.pickupLocation} → {req.destinationLocation}</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
              {req.requiredVehicleType} ({req.requiredCapacityTonnes}T)
            </span>
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            Customer: {req.customerName} • Cargo Weight: {req.cargoWeightKg.toLocaleString()} KG
          </p>
        </div>

        {/* Validation Warnings */}
        {(capacityWarning || driverWarning) && (
          <div className="p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-[13px]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Assignment Compatibility Warning</span>
            </div>
            {capacityWarning && <p className="text-[12px]">{capacityWarning}</p>}
            {driverWarning && <p className="text-[12px]">{driverWarning}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="md:col-span-2">
            <Select
              label="Transport Vendor / Carrier *"
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              options={vendors.map((v) => ({ label: `${v.name} (${v.contactPerson})`, value: v.id }))}
            />
          </div>

          <Select
            label="Fleet Vehicle *"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            options={[
              { label: "Select Available Vehicle", value: "" },
              ...availableVehicles.map((v) => ({
                label: `${v.vehicleNumber} - ${v.vehicleType} (${v.capacityTonnes}T) [${v.status}]`,
                value: v.id,
              })),
            ]}
          />

          <Select
            label="Commercial Driver *"
            value={selectedDriverId}
            onChange={(e) => setSelectedDriverId(e.target.value)}
            options={[
              { label: "Select Available Driver", value: "" },
              ...availableDrivers.map((d) => ({
                label: `${d.name} (${d.licenseType} - Exp: ${d.licenseExpiry})`,
                value: d.id,
              })),
            ]}
          />

          <div className="md:col-span-2">
            <Input
              type="text"
              label="Scheduled Dispatch Pickup Time *"
              value={scheduledPickup}
              onChange={(e) => setScheduledPickup(e.target.value)}
              placeholder="YYYY-MM-DD HH:MM"
            />
          </div>
        </div>

        {selectedVehicle && selectedDriver && (
          <div className="p-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-[13px]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Ready to Dispatch</span>
            </div>
            <p className="text-[12px]">
              Vehicle: <strong>{selectedVehicle.vehicleNumber}</strong> ({selectedVehicle.vehicleType}) • Driver:{" "}
              <strong>{selectedDriver.name}</strong> ({selectedDriver.phone})
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>

          <Button
            variant="primary"
            size="sm"
            type="submit"
            icon={Truck}
            disabled={!!driverWarning || !selectedVehicleId || !selectedDriverId}
          >
            Confirm & Dispatch Trip
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
