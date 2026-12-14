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
import { useDeliveryStore } from "@/store/use-delivery-store";
import { useJobStore } from "@/store/use-job-store";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { useTransportStore } from "@/store/use-transport-store";
import { DeliveryPriority } from "@/types/delivery";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";

export default function CreateDeliveryPage() {
  const router = useRouter();
  const { createDelivery } = useDeliveryStore();
  const { jobs } = useJobStore();
  const { dispatches } = useWarehouseStore();
  const { trips } = useTransportStore();

  const [dispatchId, setDispatchId] = useState("");
  const [jobId, setJobId] = useState("");
  const [tripId, setTripId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [scheduledTimeWindow, setScheduledTimeWindow] = useState(
    "Morning (10:00 AM - 12:00 PM)"
  );
  const [deliveryContactPerson, setDeliveryContactPerson] = useState("");
  const [deliveryContactPhone, setDeliveryContactPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("Mumbai");
  const [deliveryState, setDeliveryState] = useState("Maharashtra");
  const [priority, setPriority] = useState<DeliveryPriority>("Normal");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDispatchChange = (id: string) => {
    setDispatchId(id);
    const d = dispatches.find((item) => item.id === id);
    if (d) {
      setJobId(d.jobId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId || !deliveryContactPerson.trim() || !deliveryAddress.trim()) {
      toast.error("Please enter job reference, recipient contact, and delivery address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedJob = jobs.find((j) => j.id.toLowerCase() === jobId.toLowerCase());
      const matchedDispatch = dispatches.find((d) => d.id === dispatchId);
      const matchedTrip = trips.find((t) => t.id === tripId);

      const created = await createDelivery({
        jobId,
        jobNumber: matchedJob?.jobNumber || jobId,
        shipmentId: matchedDispatch?.shipmentId || "SHP-2026-00125",
        shipmentNumber: matchedDispatch?.shipmentNumber || "SHP-2026-00125",
        dispatchId: dispatchId || undefined,
        dispatchNumber: matchedDispatch?.dispatchNumber,
        tripId: tripId || undefined,
        vehicleNumber: matchedTrip?.vehicleNumber,
        driverName: matchedTrip?.driverName,
        driverPhone: matchedTrip?.driverPhone,
        customerId: matchedJob?.customerId || "CUS-2026-001",
        customerName: matchedJob?.customerName || "Customer Account",
        warehouseId: matchedDispatch?.warehouseId,
        warehouseName: matchedDispatch?.warehouseName,
        deliveryAddress,
        deliveryCity,
        deliveryState,
        deliveryContactPerson,
        deliveryContactPhone,
        scheduledDate,
        scheduledTimeWindow,
        priority,
        deliveryInstructions: deliveryInstructions || undefined,
      });

      toast.success(`Delivery ${created.deliveryNumber} scheduled`);
      router.push(`/operations/delivery/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Schedule Delivery"
        subtitle="Create a customer delivery order linked to warehouse dispatch and last-mile transport."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Delivery & POD", href: "/operations/delivery" },
          { label: "Schedule Delivery" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => router.push("/operations/delivery")}
          >
            Back to Deliveries
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <FormSection
            title="1. Operational & Dispatch Reference"
            description="Link the delivery to a job, warehouse dispatch, and driver trip."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Warehouse Dispatch"
                value={dispatchId}
                onChange={(e) => handleDispatchChange(e.target.value)}
                options={[
                  { label: "Optional Dispatch Reference...", value: "" },
                  ...dispatches.map((d) => ({
                    label: `${d.dispatchNumber} — ${d.customerName}`,
                    value: d.id,
                  })),
                ]}
              />
              <Select
                label="Operational Job *"
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                options={[
                  { label: "Select Operational Job...", value: "" },
                  ...jobs.map((j) => ({
                    label: `${j.jobNumber || j.id} — ${j.customerName}`,
                    value: j.id,
                  })),
                ]}
              />
              <Select
                label="Assigned Vehicle / Trip"
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                options={[
                  { label: "Select Active Trip (Optional)...", value: "" },
                  ...trips.map((t) => ({
                    label: `${t.tripNumber} — ${t.vehicleNumber} (${t.driverName})`,
                    value: t.id,
                  })),
                ]}
              />
              <Select
                label="Delivery Priority *"
                value={priority}
                onChange={(e) => setPriority(e.target.value as DeliveryPriority)}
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
            title="2. Recipient & Delivery Schedule"
            description="Consignee drop address, recipient phone, and preferred delivery window."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Recipient Contact Person *"
                value={deliveryContactPerson}
                onChange={(e) => setDeliveryContactPerson(e.target.value)}
                placeholder="e.g. Ahmed Khan"
                required
              />
              <Input
                label="Recipient Phone *"
                value={deliveryContactPhone}
                onChange={(e) => setDeliveryContactPhone(e.target.value)}
                placeholder="+91 98211 44556"
                required
              />
              <Input
                label="Street Address *"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Plot 42, MIDC Industrial Zone Phase 2"
                containerClassName="md:col-span-2"
                required
              />
              <Input
                label="City *"
                value={deliveryCity}
                onChange={(e) => setDeliveryCity(e.target.value)}
                required
              />
              <Input
                label="State *"
                value={deliveryState}
                onChange={(e) => setDeliveryState(e.target.value)}
                required
              />
              <Input
                type="date"
                label="Scheduled Date *"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
              />
              <Select
                label="Time Window *"
                value={scheduledTimeWindow}
                onChange={(e) => setScheduledTimeWindow(e.target.value)}
                options={[
                  { label: "Morning (10:00 AM - 12:00 PM)", value: "Morning (10:00 AM - 12:00 PM)" },
                  { label: "Afternoon (01:00 PM - 04:00 PM)", value: "Afternoon (01:00 PM - 04:00 PM)" },
                  { label: "Evening (05:00 PM - 08:00 PM)", value: "Evening (05:00 PM - 08:00 PM)" },
                ]}
              />
            </div>
            <Textarea
              label="Delivery Instructions"
              value={deliveryInstructions}
              onChange={(e) => setDeliveryInstructions(e.target.value)}
              placeholder="Gate entry instructions, dock hours, or contact call notes..."
            />
          </FormSection>
        </div>

        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Delivery Summary
            </h3>
            <div className="space-y-2.5 text-[13px] border-t border-b border-[#E2E8F0] dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Date</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {scheduledDate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Destination</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {deliveryCity}, {deliveryState}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Initial Status</span>
                <span className="font-medium text-[#2563EB]">Scheduled</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Drivers can capture recipient e-signatures and upload delivery photos on mobile once
                cargo reaches the destination.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button type="submit" variant="primary" isLoading={isSubmitting} icon={CheckCircle2}>
                Schedule Delivery Order
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/operations/delivery")}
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
