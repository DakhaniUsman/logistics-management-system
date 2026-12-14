"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { GoodsReceipt } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { useJobStore } from "@/store/use-job-store";
import { useTransportStore } from "@/store/use-transport-store";
import { MOCK_SHIPMENTS } from "@/data/mock/shipment-data";
import { MOCK_CONTAINERS } from "@/data/mock/container-data";
import { AlertTriangle, CheckCircle2, FileCheck } from "lucide-react";

const grnSchema = z.object({
  warehouseId: z.string().min(1, "Warehouse is required"),
  jobId: z.string().min(1, "Job is required"),
  shipmentId: z.string().min(1, "Shipment is required"),
  containerId: z.string().optional(),
  transportTripId: z.string().optional(),
  expectedQuantity: z.number().min(1, "Expected quantity required"),
  receivedQuantity: z.number().min(0, "Received quantity required"),
  damagedQuantity: z.number().min(0, "Damaged quantity required"),
  shortQuantity: z.number().min(0, "Short quantity required"),
  excessQuantity: z.number().min(0, "Excess quantity required"),
  receivedBy: z.string().min(1, "Receiver name required"),
  discrepancyReason: z.string().optional(),
  remarks: z.string().optional(),
});

type GRNFormData = z.infer<typeof grnSchema>;

interface GRNFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  grn?: GoodsReceipt | null;
}

export function GrnFormModal({ isOpen, onClose, grn }: GRNFormModalProps) {
  const { warehouses, createGRN } = useWarehouseStore();
  const { jobs } = useJobStore();
  const { trips } = useTransportStore();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GRNFormData>({
    resolver: zodResolver(grnSchema),
    defaultValues: {
      warehouseId: "WH-BHW-001",
      expectedQuantity: 1000,
      receivedQuantity: 995,
      damagedQuantity: 2,
      shortQuantity: 5,
      excessQuantity: 0,
      receivedBy: "Ramesh Kumar (Receiver)",
    },
  });

  useEffect(() => {
    if (grn) {
      setValue("warehouseId", grn.warehouseId);
      setValue("jobId", grn.jobId);
      setValue("shipmentId", grn.shipmentId);
      setValue("containerId", grn.containerIds[0] || "");
      setValue("transportTripId", grn.transportTripId || "");
      setValue("expectedQuantity", grn.expectedQuantity);
      setValue("receivedQuantity", grn.receivedQuantity);
      setValue("damagedQuantity", grn.damagedQuantity);
      setValue("shortQuantity", grn.shortQuantity);
      setValue("excessQuantity", grn.excessQuantity);
      setValue("receivedBy", grn.receivedBy);
      setValue("discrepancyReason", grn.discrepancyReason || "");
      setValue("remarks", grn.remarks || "");
    }
  }, [grn, setValue]);

  const selectedJobId = watch("jobId");
  const expQty = watch("expectedQuantity") || 0;
  const recQty = watch("receivedQuantity") || 0;
  const damQty = watch("damagedQuantity") || 0;
  const srtQty = watch("shortQuantity") || 0;
  const excQty = watch("excessQuantity") || 0;

  const netAccepted = recQty - damQty;
  const hasDiscrepancy = damQty > 0 || srtQty > 0 || excQty > 0;

  const availableShipments = selectedJobId
    ? MOCK_SHIPMENTS.filter((s) => s.jobId.toLowerCase() === selectedJobId.toLowerCase())
    : MOCK_SHIPMENTS;

  const onSubmit = async (data: GRNFormData) => {
    try {
      const matchedJob = jobs.find((j) => j.id.toLowerCase() === data.jobId.toLowerCase());
      const matchedShipment = MOCK_SHIPMENTS.find((s) => s.id.toLowerCase() === data.shipmentId.toLowerCase());
      const matchedWH = warehouses.find((w) => w.id === data.warehouseId);
      const matchedTrip = trips.find((t) => t.id === data.transportTripId);
      const matchedContainer = MOCK_CONTAINERS.find(
        (c) => c.id.toLowerCase() === data.containerId?.toLowerCase() || c.containerNumber === data.containerId
      );

      await createGRN({
        warehouseId: data.warehouseId,
        warehouseName: matchedWH?.name || "Bhiwandi Central Logistics Warehouse",
        jobId: data.jobId,
        jobNumber: matchedJob?.jobNumber || data.jobId,
        shipmentId: data.shipmentId,
        shipmentNumber: matchedShipment?.shipmentNumber || data.shipmentId,
        containerIds: matchedContainer ? [matchedContainer.id] : ["CON-2026-00001"],
        containerNumbers: matchedContainer ? [matchedContainer.containerNumber] : ["MSCU1234567"],
        transportTripId: data.transportTripId,
        vehicleNumber: matchedTrip?.vehicleNumber,
        customerId: matchedJob?.customerId || "CUS-2026-001",
        customerName: matchedJob?.customerName || "ABC Electronics Pvt Ltd",
        receivedBy: data.receivedBy,
        expectedQuantity: Number(data.expectedQuantity),
        receivedQuantity: Number(data.receivedQuantity),
        damagedQuantity: Number(data.damagedQuantity),
        shortQuantity: Number(data.shortQuantity),
        excessQuantity: Number(data.excessQuantity),
        discrepancyReason: data.discrepancyReason,
        remarks: data.remarks,
      });

      reset();
      onClose();
    } catch (err) {
      console.error("Failed to submit GRN:", err);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={grn ? `Edit GRN: ${grn.grnNumber}` : "Create Goods Receipt Note (GRN)"}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-[13px] pt-1">
        <div
          className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
            hasDiscrepancy
              ? "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309] dark:bg-amber-950/30 dark:border-amber-900 dark:text-amber-300"
              : "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D] dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {hasDiscrepancy ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <div>
              <span className="font-semibold block">
                {hasDiscrepancy ? "Receiving Discrepancy Detected" : "Quantities Verified"}
              </span>
              <span className="text-[12px] opacity-90 block">
                Expected {expQty} • Received {recQty} • Damaged {damQty} • Short {srtQty}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[11px] block opacity-80">Net Accepted</span>
            <span className="font-mono text-[15px] font-semibold">{netAccepted} Units</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select
            label="Receiving Warehouse *"
            value={watch("warehouseId")}
            onChange={(e) => setValue("warehouseId", e.target.value)}
            options={warehouses.map((w) => ({ label: `${w.code} - ${w.name}`, value: w.id }))}
          />

          <Input
            label="Received By *"
            {...register("receivedBy")}
            placeholder="Ramesh Kumar (Receiver)"
          />

          <Select
            label="Operational Job *"
            value={watch("jobId") || ""}
            onChange={(e) => {
              setValue("jobId", e.target.value);
              setValue("shipmentId", "");
            }}
            error={errors.jobId?.message}
            options={[
              { label: "Select Operational Job", value: "" },
              ...jobs.map((j) => ({ label: `${j.jobNumber || j.id} - ${j.customerName}`, value: j.id })),
            ]}
          />

          <Select
            label="Shipment *"
            value={watch("shipmentId") || ""}
            onChange={(e) => setValue("shipmentId", e.target.value)}
            error={errors.shipmentId?.message}
            options={[
              { label: "Select Shipment", value: "" },
              ...availableShipments.map((s) => ({
                label: `${s.shipmentNumber} (${s.origin} → ${s.destination})`,
                value: s.id,
              })),
            ]}
          />

          <Select
            label="Transport Trip Handoff"
            value={watch("transportTripId") || ""}
            onChange={(e) => setValue("transportTripId", e.target.value)}
            options={[
              { label: "None / Direct Delivery", value: "" },
              ...trips.map((t) => ({ label: `${t.tripNumber} (${t.vehicleNumber} - ${t.driverName})`, value: t.id })),
            ]}
          />

          <Input label="Container Number" {...register("containerId")} placeholder="e.g. MSCU1234567" />

          <Input
            type="number"
            label="Expected Quantity *"
            {...register("expectedQuantity", { valueAsNumber: true })}
            placeholder="1000"
          />

          <Input
            type="number"
            label="Actual Received Qty *"
            {...register("receivedQuantity", { valueAsNumber: true })}
            placeholder="995"
          />

          <Input
            type="number"
            label="Damaged Units"
            {...register("damagedQuantity", { valueAsNumber: true })}
            placeholder="0"
          />

          <Input
            type="number"
            label="Shortage Units"
            {...register("shortQuantity", { valueAsNumber: true })}
            placeholder="0"
          />
        </div>

        {hasDiscrepancy && (
          <Input
            label="Discrepancy / Damage Reason *"
            {...register("discrepancyReason")}
            placeholder="e.g. 5 units short received from transport challan"
          />
        )}

        <Input
          label="Receiving & Inspection Remarks"
          {...register("remarks")}
          placeholder="Container seal condition and packaging notes..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" isLoading={isSubmitting} icon={FileCheck}>
            {grn ? "Update GRN" : "Generate GRN"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
