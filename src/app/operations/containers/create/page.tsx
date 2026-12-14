"use client";

import React, { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormSection, Textarea } from "@/components/ui/form";
import { LoadingState } from "@/components/ui/loading-state";
import { containerSchema, ContainerFormValues } from "@/lib/validations/container";
import { useCreateContainer } from "@/hooks/use-containers";
import { useBookingStore } from "@/store/use-booking-store";
import { ArrowLeft, CheckCircle2, Scale, Info } from "lucide-react";
import { toast } from "sonner";

const ISO_CODES: Record<string, Record<string, string>> = {
  "20FT": { "Dry Van": "22G1", Reefer: "22R1", "Open Top": "22U1", "Flat Rack": "22P1", Tank: "22T1", "High Cube": "25G1" },
  "40FT": { "Dry Van": "42G1", Reefer: "42R1", "Open Top": "42U1", "Flat Rack": "42P1", Tank: "42T1", "High Cube": "45G1" },
  "40FT HC": { "Dry Van": "45G1", Reefer: "45R1", "Open Top": "45U1", "Flat Rack": "45P1", Tank: "45T1", "High Cube": "45G1" },
  "45FT": { "Dry Van": "L5G1", Reefer: "L5R1", "Open Top": "L5U1", "Flat Rack": "L5P1", Tank: "L5T1", "High Cube": "L5G1" },
};

function CreateContainerFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialBookingId = searchParams.get("bookingId") || "";

  const { bookings } = useBookingStore();
  const createContainerMutation = useCreateContainer();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContainerFormValues>({
    resolver: zodResolver(containerSchema),
    defaultValues: {
      containerNumber: "",
      containerType: "Dry Van",
      containerSize: "40FT HC",
      isoCode: "45G1",
      sealNumber: "",
      tareWeight: 3900,
      cargoWeight: 18500,
      maxGrossWeight: 32500,
      bookingId: initialBookingId,
      shipmentId: "",
      jobId: "",
      customerId: "",
      customerName: "",
      currentLocation: "",
      currentCountry: "India",
      origin: "",
      destination: "",
      assignedTo: "Operations Manager",
      notes: "",
    },
  });

  const selectedBookingId = watch("bookingId");
  const containerSize = watch("containerSize");
  const containerType = watch("containerType");
  const tareWeight = watch("tareWeight") || 0;
  const cargoWeight = watch("cargoWeight") || 0;
  const maxGrossWeight = watch("maxGrossWeight") || 32500;
  const currentGrossWeight = tareWeight + cargoWeight;
  const payloadPercentage = Math.min(100, Math.round((currentGrossWeight / maxGrossWeight) * 100));

  useEffect(() => {
    const code = ISO_CODES[containerSize]?.[containerType] || "42G1";
    setValue("isoCode", code);

    if (containerSize === "20FT") {
      setValue("tareWeight", 2200);
      setValue("maxGrossWeight", 30480);
    } else if (containerSize === "40FT") {
      setValue("tareWeight", 3700);
      setValue("maxGrossWeight", 32500);
    } else if (containerSize === "40FT HC") {
      setValue("tareWeight", 3900);
      setValue("maxGrossWeight", 32500);
    } else if (containerSize === "45FT") {
      setValue("tareWeight", 4800);
      setValue("maxGrossWeight", 32500);
    }
  }, [containerSize, containerType, setValue]);

  useEffect(() => {
    if (selectedBookingId) {
      const bkg = bookings.find(
        (b) => b.id === selectedBookingId || b.bookingNumber === selectedBookingId
      );
      if (bkg) {
        setValue("shipmentId", bkg.shipmentId);
        setValue("jobId", bkg.jobId);
        setValue("customerId", bkg.customerId);
        setValue("customerName", bkg.customerName);
        setValue("origin", bkg.origin);
        setValue("destination", bkg.destination);
        setValue("currentLocation", bkg.originPort || bkg.origin);
      }
    }
  }, [selectedBookingId, bookings, setValue]);

  const onSubmit: SubmitHandler<ContainerFormValues> = async (data) => {
    try {
      const created = await createContainerMutation.mutateAsync({
        ...data,
        containerNumber: data.containerNumber.toUpperCase(),
        isoCode: data.isoCode.toUpperCase(),
        volume: 67.5,
        status: data.bookingId ? "Assigned" : "Available",
        sealStatus: data.sealNumber ? "Assigned" : "Not Assigned",
        condition: "Good",
      });
      toast.success(`Container ${created.containerNumber} registered`);
      router.push(`/operations/containers/${created.id}`);
    } catch {
      toast.error("Failed to register container unit.");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Register Container"
        subtitle="Add physical equipment to the registry, link a booking, and validate payload weights."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Containers", href: "/operations/containers" },
          { label: "Register Container" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => router.push("/operations/containers")}
          >
            Back to Containers
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <FormSection
            title="1. Equipment Identity"
            description="Standard 11-character BIC container number and ISO class."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Container Number *"
                {...register("containerNumber")}
                placeholder="e.g. MSCU1234567"
                className="uppercase font-mono"
                error={errors.containerNumber?.message}
              />
              <Input
                label="Seal Number"
                {...register("sealNumber")}
                placeholder="e.g. SL-882910 (optional)"
                className="font-mono"
              />
              <Select
                label="Container Size *"
                {...register("containerSize")}
                error={errors.containerSize?.message}
                options={[
                  { label: "20FT Standard", value: "20FT" },
                  { label: "40FT Standard", value: "40FT" },
                  { label: "40FT High Cube", value: "40FT HC" },
                  { label: "45FT High Cube", value: "45FT" },
                ]}
              />
              <Select
                label="Container Type *"
                {...register("containerType")}
                error={errors.containerType?.message}
                options={[
                  { label: "Dry Van", value: "Dry Van" },
                  { label: "Reefer", value: "Reefer" },
                  { label: "Open Top", value: "Open Top" },
                  { label: "Flat Rack", value: "Flat Rack" },
                  { label: "Tank", value: "Tank" },
                  { label: "High Cube", value: "High Cube" },
                ]}
              />
              <Input
                label="ISO Equipment Code *"
                {...register("isoCode")}
                className="uppercase font-mono"
                error={errors.isoCode?.message}
              />
              <Input
                label="Assigned Inspector / Coordinator *"
                {...register("assignedTo")}
                error={errors.assignedTo?.message}
              />
            </div>
          </FormSection>

          <FormSection
            title="2. Weight & Payload Envelope"
            description="Tare, cargo payload, and certified maximum gross weight in kg."
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                type="number"
                label="Tare Weight (kg) *"
                {...register("tareWeight", { valueAsNumber: true })}
                error={errors.tareWeight?.message}
              />
              <Input
                type="number"
                label="Cargo Weight (kg) *"
                {...register("cargoWeight", { valueAsNumber: true })}
                error={errors.cargoWeight?.message}
              />
              <Input
                type="number"
                label="Max Gross Weight (kg) *"
                {...register("maxGrossWeight", { valueAsNumber: true })}
                error={errors.maxGrossWeight?.message}
              />
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Scale className="w-3.5 h-3.5" />
                  Gross Weight Utilization ({currentGrossWeight.toLocaleString()} /{" "}
                  {maxGrossWeight.toLocaleString()} kg)
                </span>
                <span
                  className={
                    currentGrossWeight > maxGrossWeight
                      ? "font-semibold text-[#B91C1C]"
                      : "font-semibold text-[#172033] dark:text-slate-100"
                  }
                >
                  {payloadPercentage}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden">
                <div
                  className={
                    currentGrossWeight > maxGrossWeight
                      ? "h-full bg-[#B91C1C]"
                      : payloadPercentage > 90
                      ? "h-full bg-[#B45309]"
                      : "h-full bg-[#2563EB]"
                  }
                  style={{ width: `${Math.min(100, payloadPercentage)}%` }}
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            title="3. Booking Assignment & Routing"
            description="Associate with an active booking and specify yard or port coordinates."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Booking Reference *"
                {...register("bookingId")}
                error={errors.bookingId?.message}
                options={[
                  { label: "Select Carrier Booking...", value: "" },
                  ...bookings.map((b) => ({
                    label: `${b.bookingNumber} — ${b.customerName} (${b.transportMode})`,
                    value: b.id,
                  })),
                ]}
              />
              <Input
                label="Shipment ID *"
                {...register("shipmentId")}
                error={errors.shipmentId?.message}
              />
              <Input label="Job ID *" {...register("jobId")} error={errors.jobId?.message} />
              <Input
                label="Customer Name *"
                {...register("customerName")}
                error={errors.customerName?.message}
              />
              <Input
                label="Current Yard / Port Location *"
                {...register("currentLocation")}
                placeholder="e.g. JNPT Container Terminal"
                error={errors.currentLocation?.message}
              />
              <Input
                label="Current Country *"
                {...register("currentCountry")}
                error={errors.currentCountry?.message}
              />
              <Input label="Origin *" {...register("origin")} error={errors.origin?.message} />
              <Input
                label="Destination *"
                {...register("destination")}
                error={errors.destination?.message}
              />
            </div>

            <Textarea
              label="Inspection & Equipment Notes"
              {...register("notes")}
              placeholder="Pre-trip inspection comments, reefer temp setpoint, seal remarks..."
            />
          </FormSection>
        </div>

        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Registration Summary
            </h3>
            <div className="space-y-2.5 text-[13px] border-t border-b border-[#E2E8F0] dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Container #</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {(watch("containerNumber") || "Pending").toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Class</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {containerSize} • {containerType}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">ISO Code</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {watch("isoCode")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Gross Weight</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {currentGrossWeight.toLocaleString()} kg
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Container numbers must match BIC 4-letter + 7-digit format (e.g. MSCU1234567) and
                remain within maximum gross payload limits.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting || createContainerMutation.isPending}
                icon={CheckCircle2}
              >
                Register Container
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/operations/containers")}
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

export default function CreateContainerPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading container form..." />}>
      <CreateContainerFormContent />
    </Suspense>
  );
}
