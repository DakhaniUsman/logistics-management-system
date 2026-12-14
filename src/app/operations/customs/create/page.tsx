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
import { useCustomsStore } from "@/store/use-customs-store";
import { useJobStore } from "@/store/use-job-store";
import { useBookingStore } from "@/store/use-booking-store";
import { MOCK_SHIPMENTS } from "@/data/mock/shipment-data";
import { MOCK_CONTAINERS } from "@/data/mock/container-data";
import {
  CustomsType,
  CustomsDirection,
  CUSTOMS_TYPES,
  CUSTOMS_CURRENCIES,
  MOCK_BROKERS,
  MOCK_CUSTOMS_OFFICES,
} from "@/types/customs";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";

export default function CreateCustomsDeclarationPage() {
  const router = useRouter();
  const { createDeclaration } = useCustomsStore();
  const { jobs } = useJobStore();
  const { bookings } = useBookingStore();

  const [customsType, setCustomsType] = useState<CustomsType>("Import");
  const [direction, setDirection] = useState<CustomsDirection>("Inbound");
  const [jobId, setJobId] = useState("");
  const [shipmentId, setShipmentId] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [containerId, setContainerId] = useState("");
  const [customsOffice, setCustomsOffice] = useState(MOCK_CUSTOMS_OFFICES[0]);
  const [brokerId, setBrokerId] = useState(MOCK_BROKERS[0].id);
  const [portOfEntry, setPortOfEntry] = useState("JNPT Port, Mumbai");
  const [portOfExit, setPortOfExit] = useState("Jebel Ali Port, Dubai");
  const [countryOfOrigin, setCountryOfOrigin] = useState("UAE");
  const [countryOfDestination, setCountryOfDestination] = useState("India");
  const [currency, setCurrency] = useState("INR");
  const [invoiceValue, setInvoiceValue] = useState(1000000);
  const [freightValue, setFreightValue] = useState(50000);
  const [insuranceValue, setInsuranceValue] = useState(5000);
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableShipments = jobId
    ? MOCK_SHIPMENTS.filter((s) => s.jobId.toLowerCase() === jobId.toLowerCase())
    : MOCK_SHIPMENTS;

  const availableBookings = shipmentId
    ? bookings.filter((b) => b.shipmentId?.toLowerCase() === shipmentId.toLowerCase())
    : bookings;

  const availableContainers = bookingId
    ? MOCK_CONTAINERS.filter((c) => c.bookingId?.toLowerCase() === bookingId.toLowerCase())
    : MOCK_CONTAINERS;

  const cifValue = Number(invoiceValue || 0) + Number(freightValue || 0) + Number(insuranceValue || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId || !shipmentId) {
      toast.error("Please select an Operational Job and Shipment.");
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedJob = jobs.find((j) => j.id.toLowerCase() === jobId.toLowerCase());
      const matchedShipment = MOCK_SHIPMENTS.find(
        (s) => s.id.toLowerCase() === shipmentId.toLowerCase()
      );
      const matchedBooking = bookings.find(
        (b) => b.id.toLowerCase() === bookingId.toLowerCase()
      );
      const matchedContainer = MOCK_CONTAINERS.find(
        (c) => c.id.toLowerCase() === containerId.toLowerCase()
      );
      const matchedBroker = MOCK_BROKERS.find((b) => b.id === brokerId);

      const created = await createDeclaration({
        customsType,
        direction,
        jobId,
        jobNumber: matchedJob?.jobNumber || jobId,
        shipmentId,
        shipmentNumber: matchedShipment?.shipmentNumber || shipmentId,
        bookingId: bookingId || undefined,
        bookingNumber: matchedBooking?.bookingNumber,
        containerIds: matchedContainer ? [matchedContainer.id] : [],
        containerNumbers: matchedContainer ? [matchedContainer.containerNumber] : [],
        customerId: matchedJob?.customerId || matchedShipment?.customerId || "CUS-2026-001",
        customerName:
          matchedJob?.customerName || matchedShipment?.customerName || "Customer Account",
        brokerId,
        brokerName: matchedBroker?.name || MOCK_BROKERS[0].name,
        customsOffice,
        portOfEntry,
        portOfExit,
        countryOfOrigin,
        countryOfDestination,
        currency,
        invoiceValue: Number(invoiceValue),
        freightValue: Number(freightValue),
        insuranceValue: Number(insuranceValue),
        remarks: remarks || undefined,
      });

      toast.success(`Customs declaration ${created.declarationNumber} created`);
      router.push(`/operations/customs/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Create Customs Declaration"
        subtitle="Prepare import, export, or transit filing records and link mandatory cargo references."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Customs", href: "/operations/customs" },
          { label: "Create Declaration" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => router.push("/operations/customs")}
          >
            Back to Customs
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <FormSection
            title="1. Declaration Type & Job Linkage"
            description="Select clearance direction and associate parent job and shipment."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Declaration Type *"
                value={customsType}
                onChange={(e) => {
                  const val = e.target.value as CustomsType;
                  setCustomsType(val);
                  setDirection(val === "Export" ? "Outbound" : "Inbound");
                }}
                options={CUSTOMS_TYPES.map((t) => ({ label: `${t} Declaration`, value: t }))}
              />
              <Select
                label="Trade Direction *"
                value={direction}
                onChange={(e) => setDirection(e.target.value as CustomsDirection)}
                options={[
                  { label: "Inbound (Import)", value: "Inbound" },
                  { label: "Outbound (Export)", value: "Outbound" },
                ]}
              />
              <Select
                label="Operational Job *"
                value={jobId}
                onChange={(e) => {
                  setJobId(e.target.value);
                  setShipmentId("");
                  setBookingId("");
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
                label="Shipment *"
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
                label="Carrier Booking"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                options={[
                  { label: "Optional Booking...", value: "" },
                  ...availableBookings.map((b) => ({
                    label: `${b.bookingNumber} (${b.carrierName})`,
                    value: b.id,
                  })),
                ]}
              />
              <Select
                label="Primary Container"
                value={containerId}
                onChange={(e) => setContainerId(e.target.value)}
                options={[
                  { label: "None / Air Freight", value: "" },
                  ...availableContainers.map((c) => ({
                    label: `${c.containerNumber} (${c.containerSize})`,
                    value: c.id,
                  })),
                ]}
              />
            </div>
          </FormSection>

          <FormSection
            title="2. Customs Port & Broker"
            description="Authority office, port of entry/exit, and licensed clearing agent."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Customs Office *"
                value={customsOffice}
                onChange={(e) => setCustomsOffice(e.target.value)}
                options={MOCK_CUSTOMS_OFFICES.map((o) => ({ label: o, value: o }))}
              />
              <Select
                label="Clearing Broker *"
                value={brokerId}
                onChange={(e) => setBrokerId(e.target.value)}
                options={MOCK_BROKERS.map((b) => ({
                  label: `${b.name} (${b.contactPerson})`,
                  value: b.id,
                }))}
              />
              <Input
                label="Port of Entry *"
                value={portOfEntry}
                onChange={(e) => setPortOfEntry(e.target.value)}
                required
              />
              <Input
                label="Port of Exit *"
                value={portOfExit}
                onChange={(e) => setPortOfExit(e.target.value)}
                required
              />
              <Input
                label="Country of Origin *"
                value={countryOfOrigin}
                onChange={(e) => setCountryOfOrigin(e.target.value)}
                required
              />
              <Input
                label="Country of Destination *"
                value={countryOfDestination}
                onChange={(e) => setCountryOfDestination(e.target.value)}
                required
              />
            </div>
          </FormSection>

          <FormSection
            title="3. Financial Valuation"
            description="Invoice, freight, and insurance amounts used for duty assessment."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Filing Currency *"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={CUSTOMS_CURRENCIES.map((c) => ({ label: c, value: c }))}
              />
              <Input
                type="number"
                label="Commercial Invoice Value *"
                value={invoiceValue}
                onChange={(e) => setInvoiceValue(Number(e.target.value))}
                required
              />
              <Input
                type="number"
                label="Freight Value"
                value={freightValue}
                onChange={(e) => setFreightValue(Number(e.target.value))}
              />
              <Input
                type="number"
                label="Insurance Value"
                value={insuranceValue}
                onChange={(e) => setInsuranceValue(Number(e.target.value))}
              />
            </div>
            <Textarea
              label="HS Code & Filing Remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Tariff classification notes, exemption notifications, COO details..."
            />
          </FormSection>
        </div>

        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Declaration Summary
            </h3>
            <div className="space-y-2.5 text-[13px] border-t border-b border-[#E2E8F0] dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Type</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {customsType} ({direction})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Assessable Value (CIF)</span>
                <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                  {currency} {cifValue.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Initial Status</span>
                <span className="font-medium text-[#2563EB]">Documents Pending</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Verify mandatory documents (Invoice, Packing List, B/L or AWB) before submitting
                the declaration on the detail page.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button type="submit" variant="primary" isLoading={isSubmitting} icon={CheckCircle2}>
                Create Declaration
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/operations/customs")}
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
