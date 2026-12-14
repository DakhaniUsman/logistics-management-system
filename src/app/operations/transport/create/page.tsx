"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormSection, Textarea } from "@/components/ui/form";
import { useTransportStore } from "@/store/use-transport-store";
import { useJobStore } from "@/store/use-job-store";
import { useCustomsStore } from "@/store/use-customs-store";
import { MOCK_SHIPMENTS } from "@/data/mock/shipment-data";
import { MOCK_CONTAINERS } from "@/data/mock/container-data";
import { VEHICLE_TYPES, TransportPriority, VehicleType } from "@/types/transport";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";

export default function CreateTransportPage() {
  const router = useRouter();
  const { createTransportRequest } = useTransportStore();
  const { jobs } = useJobStore();
  const { declarations } = useCustomsStore();

  const [priority, setPriority] = useState<TransportPriority>("Normal");
  const [jobId, setJobId] = useState("");
  const [shipmentId, setShipmentId] = useState("");
  const [customsId, setCustomsId] = useState("");
  const [containerId, setContainerId] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupContactPerson, setPickupContactPerson] = useState("");
  const [destinationLocation, setDestinationLocation] = useState("");
  const [destinationContactPerson, setDestinationContactPerson] = useState("");
  const [requiredVehicleType, setRequiredVehicleType] = useState<VehicleType>(
    "40 FT Container Truck"
  );
  const [requiredCapacityTonnes, setRequiredCapacityTonnes] = useState(25);
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().split("T")[0]);
  const [pickupTime, setPickupTime] = useState("09:00");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [cargoDescription, setCargoDescription] = useState("");
  const [cargoWeightKg, setCargoWeightKg] = useState(18500);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableShipments = jobId
    ? MOCK_SHIPMENTS.filter((s) => s.jobId.toLowerCase() === jobId.toLowerCase())
    : MOCK_SHIPMENTS;

  const availableCustoms = jobId
    ? declarations.filter((d) => d.jobId.toLowerCase() === jobId.toLowerCase())
    : declarations;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId || !shipmentId || !pickupLocation.trim() || !destinationLocation.trim() || !cargoDescription.trim()) {
      toast.error("Please fill all required operational, route, and cargo fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedJob = jobs.find((j) => j.id.toLowerCase() === jobId.toLowerCase());
      const matchedShipment = MOCK_SHIPMENTS.find(
        (s) => s.id.toLowerCase() === shipmentId.toLowerCase()
      );
      const matchedContainer = MOCK_CONTAINERS.find(
        (c) => c.id.toLowerCase() === containerId.toLowerCase()
      );
      const matchedCustoms = declarations.find(
        (d) => d.id.toLowerCase() === customsId.toLowerCase()
      );

      const created = await createTransportRequest({
        priority,
        jobId,
        jobNumber: matchedJob?.jobNumber || jobId,
        shipmentId,
        shipmentNumber: matchedShipment?.shipmentNumber || shipmentId,
        containerIds: matchedContainer ? [matchedContainer.id] : [],
        containerNumbers: matchedContainer ? [matchedContainer.containerNumber] : [],
        customsId: customsId || undefined,
        customsNumber: matchedCustoms?.declarationNumber,
        customsStatus: matchedCustoms?.status,
        customerId: matchedJob?.customerId || "CUS-2026-001",
        customerName: matchedJob?.customerName || "Customer Account",
        pickupLocation,
        pickupContactPerson: pickupContactPerson || undefined,
        destinationLocation,
        destinationContactPerson: destinationContactPerson || undefined,
        cargoDescription,
        cargoWeightKg: Number(cargoWeightKg),
        requiredVehicleType,
        requiredCapacityTonnes: Number(requiredCapacityTonnes),
        pickupDate,
        pickupTime,
        expectedDeliveryDate: expectedDeliveryDate || pickupDate,
        specialInstructions: specialInstructions || undefined,
      });

      toast.success(`Transport request ${created.requestNumber} created`);
      router.push(`/operations/transport/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Create Transport Request"
        subtitle="Schedule inland container drayage or road dispatch and assign fleet requirements."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Transport", href: "/operations/transport" },
          { label: "Create Request" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => router.push("/operations/transport")}
          >
            Back to Transport
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <FormSection
            title="1. Operational Linkage"
            description="Associate this haulage order with an active job, shipment, and customs release."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Operational Job *"
                value={jobId}
                onChange={(e) => {
                  setJobId(e.target.value);
                  setShipmentId("");
                }}
                options={[
                  { label: "Select Operational Job...", value: "" },
                  ...jobs.map((j) => ({
                    label: `${j.jobNumber || j.id} — ${j.customerName}`,
                    value: j.id,
                  })),
                ]}
              />
              <Select
                label="Shipment Reference *"
                value={shipmentId}
                onChange={(e) => setShipmentId(e.target.value)}
                options={[
                  { label: "Select Shipment...", value: "" },
                  ...availableShipments.map((s) => ({
                    label: `${s.shipmentNumber} (${s.origin} → ${s.destination})`,
                    value: s.id,
                  })),
                ]}
              />
              <Select
                label="Customs Clearance"
                value={customsId}
                onChange={(e) => setCustomsId(e.target.value)}
                options={[
                  { label: "None / Direct Transport", value: "" },
                  ...availableCustoms.map((c) => ({
                    label: `${c.declarationNumber} (${c.status})`,
                    value: c.id,
                  })),
                ]}
              />
              <Select
                label="Container Unit"
                value={containerId}
                onChange={(e) => setContainerId(e.target.value)}
                options={[
                  { label: "Optional Container...", value: "" },
                  ...MOCK_CONTAINERS.map((c) => ({
                    label: `${c.containerNumber} (${c.containerSize})`,
                    value: c.id,
                  })),
                ]}
              />
              <Select
                label="Request Priority *"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TransportPriority)}
                options={[
                  { label: "Normal", value: "Normal" },
                  { label: "High", value: "High" },
                  { label: "Urgent", value: "Urgent" },
                  { label: "Critical", value: "Critical" },
                ]}
              />
            </div>
          </FormSection>

          <FormSection
            title="2. Pickup, Destination & Schedule"
            description="Origin terminal, consignee drop location, and target pickup window."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Pickup Location *"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="e.g. Chennai Port Container Gate 2"
                required
              />
              <Input
                label="Pickup Contact Person"
                value={pickupContactPerson}
                onChange={(e) => setPickupContactPerson(e.target.value)}
                placeholder="e.g. Terminal Coordinator"
              />
              <Input
                label="Destination Location *"
                value={destinationLocation}
                onChange={(e) => setDestinationLocation(e.target.value)}
                placeholder="e.g. Sriperumbudur Warehouse"
                required
              />
              <Input
                label="Destination Contact Person"
                value={destinationContactPerson}
                onChange={(e) => setDestinationContactPerson(e.target.value)}
                placeholder="e.g. Receiving Supervisor"
              />
              <Input
                type="date"
                label="Pickup Date *"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
              />
              <Input
                type="time"
                label="Pickup Time *"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                required
              />
              <Input
                type="date"
                label="Expected Delivery Date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </div>
          </FormSection>

          <FormSection
            title="3. Fleet Requirement & Cargo"
            description="Specify required truck class, tonnage capacity, and cargo payload."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Required Vehicle Type *"
                value={requiredVehicleType}
                onChange={(e) => setRequiredVehicleType(e.target.value as VehicleType)}
                options={VEHICLE_TYPES.map((v) => ({ label: v, value: v }))}
              />
              <Input
                type="number"
                label="Required Capacity (Tonnes) *"
                value={requiredCapacityTonnes}
                onChange={(e) => setRequiredCapacityTonnes(Number(e.target.value))}
                required
              />
              <Input
                label="Cargo Description *"
                value={cargoDescription}
                onChange={(e) => setCargoDescription(e.target.value)}
                placeholder="e.g. Industrial Machined Components"
                required
              />
              <Input
                type="number"
                label="Cargo Weight (kg) *"
                value={cargoWeightKg}
                onChange={(e) => setCargoWeightKg(Number(e.target.value))}
                required
              />
            </div>
            <Textarea
              label="Dispatch Instructions"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Gate pass instructions, seal check, escort requirement..."
            />
          </FormSection>
        </div>

        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Dispatch Summary
            </h3>
            <div className="space-y-2.5 text-[13px] border-t border-b border-[#E2E8F0] dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Vehicle Class</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {requiredVehicleType}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Payload Weight</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {cargoWeightKg.toLocaleString()} kg
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Priority</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {priority}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Initial Status</span>
                <span className="font-medium text-[#B45309]">Pending Assignment</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Once created, you can assign an available fleet vehicle and driver directly from
                the Transport request detail page.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button type="submit" variant="primary" isLoading={isSubmitting} icon={CheckCircle2}>
                Create Transport Request
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/operations/transport")}
              >
                Cancel
              </Button>
            </div>
          </Card>
        </div>
      </form>
    </PageContainer>
  );
}
