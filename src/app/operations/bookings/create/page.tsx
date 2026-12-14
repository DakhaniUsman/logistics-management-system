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
import { useBookingStore } from "@/store/use-booking-store";
import { bookingSchema, BookingFormValues } from "@/lib/validations/booking";
import { MOCK_SHIPMENTS } from "@/data/mock/shipment-data";
import { MOCK_CARRIERS } from "@/data/mock/booking-data";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";

function CreateBookingFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialShipmentId = searchParams.get("shipmentId") || "";

  const { createBooking } = useBookingStore();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      shipmentId: initialShipmentId,
      jobId: "",
      customerId: "",
      customerName: "",
      carrierId: "",
      carrierName: "",
      bookingReference: "",
      transportMode: "Sea",
      serviceType: "Port-to-Port",
      origin: "",
      destination: "",
      originPort: "",
      destinationPort: "",
      originAirport: "",
      destinationAirport: "",
      originStation: "",
      destinationStation: "",
      pickupLocation: "",
      deliveryLocation: "",
      vesselName: "",
      voyageNumber: "",
      flightNumber: "",
      vehicleNumber: "",
      vehicleType: "Closed Container Truck",
      railOperator: "",
      trainNumber: "",
      requestedDate: new Date().toISOString().split("T")[0],
      etd: "",
      eta: "",
      cargoDescription: "",
      cargoType: "General Cargo",
      quantity: 1,
      quantityUnit: "Containers",
      weight: 1000,
      weightUnit: "KG",
      volume: 10,
      volumeUnit: "CBM",
      containerType: "40FT HC",
      containerQuantity: 1,
      specialRequirements: "",
      notes: "",
      assignedTo: "Priya Nair",
    },
  });

  const selectedShipmentId = watch("shipmentId");
  const selectedCarrierId = watch("carrierId");
  const transportMode = watch("transportMode");

  useEffect(() => {
    if (selectedShipmentId) {
      const shipment = MOCK_SHIPMENTS.find((s) => s.id === selectedShipmentId);
      if (shipment) {
        setValue("jobId", shipment.jobId);
        setValue("customerId", shipment.customerId);
        setValue("customerName", shipment.customerName);
        setValue("transportMode", shipment.transportMode);
        setValue("serviceType", shipment.serviceType || "Port-to-Port");
        setValue("origin", shipment.origin);
        setValue("destination", shipment.destination);
        setValue("originPort", shipment.originPort || "");
        setValue("destinationPort", shipment.destinationPort || "");
        setValue("originAirport", shipment.originAirport || "");
        setValue("destinationAirport", shipment.destinationAirport || "");
        setValue("pickupLocation", shipment.pickupLocation || "");
        setValue("deliveryLocation", shipment.deliveryLocation || "");
        setValue("vesselName", shipment.vesselName || "");
        setValue("voyageNumber", shipment.voyageNumber || "");
        setValue("flightNumber", shipment.flightNumber || "");
        setValue("etd", shipment.etd || "");
        setValue("eta", shipment.eta || "");
        setValue("cargoDescription", shipment.cargoDescription);
        setValue("quantity", shipment.quantity || 1);
        setValue("quantityUnit", shipment.quantityUnit || "Containers");
        setValue("weight", shipment.weight || 1000);
        setValue("weightUnit", shipment.weightUnit || "KG");
        setValue("volume", shipment.volume || 10);
        setValue("volumeUnit", shipment.volumeUnit || "CBM");

        const matchingCarrier = MOCK_CARRIERS.find(
          (c) => c.name.toLowerCase() === shipment.carrierName?.toLowerCase()
        );
        if (matchingCarrier) {
          setValue("carrierId", matchingCarrier.id);
          setValue("carrierName", matchingCarrier.name);
        }
      }
    }
  }, [selectedShipmentId, setValue]);

  useEffect(() => {
    if (selectedCarrierId) {
      const carrier = MOCK_CARRIERS.find((c) => c.id === selectedCarrierId);
      if (carrier) {
        setValue("carrierName", carrier.name);
      }
    }
  }, [selectedCarrierId, setValue]);

  const onSubmit: SubmitHandler<BookingFormValues> = async (data) => {
    try {
      const created = createBooking({
        ...data,
        status: "Requested",
        createdBy: data.assignedTo || "Operations Manager",
      });
      toast.success(`Booking ${created.bookingNumber} created and space requested`);
      router.push(`/operations/bookings/${created.id}`);
    } catch {
      toast.error("Failed to create carrier booking.");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Create Carrier Booking"
        subtitle="Reserve vessel, air, road, or rail space against an operational shipment."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Bookings", href: "/operations/bookings" },
          { label: "Create Booking" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => router.push("/operations/bookings")}
          >
            Back to Bookings
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <FormSection
            title="1. Shipment & Carrier Allocation"
            description="Link the parent shipment and choose a carrier partner."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Parent Shipment *"
                {...register("shipmentId")}
                error={errors.shipmentId?.message}
                options={[
                  { label: "Select a Shipment...", value: "" },
                  ...MOCK_SHIPMENTS.map((s) => ({
                    label: `${s.shipmentNumber} — ${s.customerName}`,
                    value: s.id,
                  })),
                ]}
              />

              <Input
                label="Parent Job Reference *"
                {...register("jobId")}
                placeholder="Auto-filled from shipment"
                error={errors.jobId?.message}
                readOnly={!!selectedShipmentId}
              />

              <Input
                label="Customer Account *"
                {...register("customerName")}
                placeholder="Auto-filled from shipment"
                error={errors.customerName?.message}
                readOnly={!!selectedShipmentId}
              />

              <Select
                label="Carrier Partner *"
                {...register("carrierId")}
                error={errors.carrierId?.message}
                options={[
                  { label: "Select Carrier Line...", value: "" },
                  ...MOCK_CARRIERS.map((c) => ({
                    label: `${c.name} (${c.mode})`,
                    value: c.id,
                  })),
                ]}
              />

              <Input
                label="Carrier Booking Reference"
                {...register("bookingReference")}
                placeholder="e.g. MSC-BKG-892041"
              />

              <Select
                label="Transport Mode *"
                {...register("transportMode")}
                error={errors.transportMode?.message}
                options={[
                  { label: "Ocean / Sea Freight", value: "Sea" },
                  { label: "Air Freight", value: "Air" },
                  { label: "Road Transport", value: "Road" },
                  { label: "Rail Transport", value: "Rail" },
                  { label: "Multimodal", value: "Multimodal" },
                ]}
              />

              <Select
                label="Service Type *"
                {...register("serviceType")}
                error={errors.serviceType?.message}
                options={[
                  { label: "Port-to-Port", value: "Port-to-Port" },
                  { label: "Door-to-Door", value: "Door-to-Door" },
                  { label: "Airport-to-Airport", value: "Airport-to-Airport" },
                  { label: "Terminal-to-Terminal", value: "Terminal-to-Terminal" },
                ]}
              />

              <Input
                label="Assigned Coordinator *"
                {...register("assignedTo")}
                error={errors.assignedTo?.message}
              />
            </div>
          </FormSection>

          <FormSection
            title="2. Route, Mode Details & Schedule"
            description={`Execution parameters for ${transportMode} freight.`}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Origin *"
                {...register("origin")}
                placeholder="Origin city / hub"
                error={errors.origin?.message}
              />
              <Input
                label="Destination *"
                {...register("destination")}
                placeholder="Destination city / hub"
                error={errors.destination?.message}
              />
            </div>

            {transportMode === "Sea" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <Input
                  label="Vessel Name *"
                  {...register("vesselName")}
                  placeholder="e.g. MSC ANNA"
                  error={errors.vesselName?.message}
                />
                <Input
                  label="Voyage Number *"
                  {...register("voyageNumber")}
                  placeholder="e.g. 024W"
                  error={errors.voyageNumber?.message}
                />
                <Input
                  label="Port of Loading (POL) *"
                  {...register("originPort")}
                  placeholder="e.g. JNPT Mumbai"
                  error={errors.originPort?.message}
                />
                <Input
                  label="Port of Discharge (POD) *"
                  {...register("destinationPort")}
                  placeholder="e.g. Jebel Ali Port"
                  error={errors.destinationPort?.message}
                />
              </div>
            )}

            {transportMode === "Air" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <Input
                  label="Flight Number *"
                  {...register("flightNumber")}
                  placeholder="e.g. EK-0501"
                  error={errors.flightNumber?.message}
                />
                <Input
                  label="Origin Airport *"
                  {...register("originAirport")}
                  placeholder="e.g. BOM Mumbai"
                  error={errors.originAirport?.message}
                />
                <Input
                  label="Destination Airport *"
                  {...register("destinationAirport")}
                  placeholder="e.g. FRA Frankfurt"
                  error={errors.destinationAirport?.message}
                />
              </div>
            )}

            {transportMode === "Road" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <Input
                  label="Pickup Location *"
                  {...register("pickupLocation")}
                  placeholder="e.g. Chakan MIDC Pune"
                  error={errors.pickupLocation?.message}
                />
                <Input
                  label="Delivery Location *"
                  {...register("deliveryLocation")}
                  placeholder="e.g. Sriperumbudur Chennai"
                  error={errors.deliveryLocation?.message}
                />
                <Input label="Vehicle Number" {...register("vehicleNumber")} placeholder="Optional" />
                <Input label="Vehicle Type" {...register("vehicleType")} />
              </div>
            )}

            {transportMode === "Rail" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <Input label="Rail Operator" {...register("railOperator")} placeholder="CONCOR India" />
                <Input label="Train / Wagon #" {...register("trainNumber")} placeholder="TR-8821" />
                <Input label="Origin Station" {...register("originStation")} placeholder="TKD ICD" />
                <Input
                  label="Destination Station"
                  {...register("destinationStation")}
                  placeholder="Mundra Rail Siding"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <Input
                type="date"
                label="Requested Date *"
                {...register("requestedDate")}
                error={errors.requestedDate?.message}
              />
              <Input
                type="date"
                label="Estimated Departure (ETD) *"
                {...register("etd")}
                error={errors.etd?.message}
              />
              <Input
                type="date"
                label="Estimated Arrival (ETA) *"
                {...register("eta")}
                error={errors.eta?.message}
              />
            </div>
          </FormSection>

          <FormSection
            title="3. Cargo & Equipment Allocation"
            description="Dimensions, commodity summary, and requested container or equipment units."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Cargo Description *"
                {...register("cargoDescription")}
                error={errors.cargoDescription?.message}
                containerClassName="md:col-span-2"
              />
              <Input label="Cargo Type" {...register("cargoType")} />
              <Input label="Equipment / Container Type" {...register("containerType")} />
              <Input
                type="number"
                label="Quantity *"
                {...register("quantity", { valueAsNumber: true })}
                error={errors.quantity?.message}
              />
              <Input
                label="Quantity Unit *"
                {...register("quantityUnit")}
                error={errors.quantityUnit?.message}
              />
              <Input
                type="number"
                step="0.01"
                label="Gross Weight *"
                {...register("weight", { valueAsNumber: true })}
                error={errors.weight?.message}
              />
              <Input
                label="Weight Unit *"
                {...register("weightUnit")}
                error={errors.weightUnit?.message}
              />
              <Input
                type="number"
                step="0.01"
                label="Volume *"
                {...register("volume", { valueAsNumber: true })}
                error={errors.volume?.message}
              />
              <Input
                label="Volume Unit *"
                {...register("volumeUnit")}
                error={errors.volumeUnit?.message}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="Special Handling Requirements"
                {...register("specialRequirements")}
                placeholder="Temperature settings, DG class, priority stowage..."
              />
              <Textarea
                label="Operations Desk Notes"
                {...register("notes")}
                placeholder="Internal instructions for booking confirmation..."
              />
            </div>
          </FormSection>
        </div>

        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Booking Summary
            </h3>
            <div className="space-y-2.5 text-[13px] border-t border-b border-[#E2E8F0] dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Shipment</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-200">
                  {selectedShipmentId || "Not selected"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Mode</span>
                <span className="font-medium text-[#172033] dark:text-slate-200">
                  {transportMode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Carrier</span>
                <span className="font-medium text-[#172033] dark:text-slate-200">
                  {watch("carrierName") || "Not selected"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Initial Status</span>
                <span className="font-medium text-[#2563EB]">Requested</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Submitting creates a carrier space request. You can log confirmation references,
                vessel changes, or amendments on the booking detail page.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button type="submit" variant="primary" isLoading={isSubmitting} icon={CheckCircle2}>
                Submit Booking Request
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/operations/bookings")}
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

export default function CreateBookingPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading booking form..." />}>
      <CreateBookingFormContent />
    </Suspense>
  );
}
