"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { FormSection } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useJobStore } from "@/store/use-job-store";
import { TransportMode, ShipmentStatus } from "@/types/shipment";
import { JobPriority } from "@/types/job";
import { CheckCircle2 } from "lucide-react";

function CreateShipmentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const defaultJobId = searchParams.get("jobId") || "";

  const { addShipment } = useShipmentStore();
  const { jobs } = useJobStore();

  const [selectedJobId, setSelectedJobId] = useState(defaultJobId || jobs[0]?.id || "");
  const [transportMode, setTransportMode] = useState<TransportMode>("Sea");
  const [serviceType, setServiceType] = useState("Port-to-Port");
  const [status, setStatus] = useState<ShipmentStatus>("Scheduled");
  const [priority, setPriority] = useState<JobPriority>("High");

  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [contactName, setContactName] = useState("Operations Desk");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [origin, setOrigin] = useState("Mumbai Port (JNPT)");
  const [destination, setDestination] = useState("Jebel Ali Port");
  const [originCountry, setOriginCountry] = useState("India");
  const [destinationCountry, setDestinationCountry] = useState("UAE");
  const [originPort] = useState("JNPT Terminal 3");
  const [destinationPort] = useState("Jebel Ali Terminal 2");

  const [carrierName, setCarrierName] = useState("MSC Shipping Line");
  const [vesselName, setVesselName] = useState("MSC ANNA");
  const [voyageNumber, setVoyageNumber] = useState("024W");
  const [flightNumber, setFlightNumber] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];
  const nextWeekStr = new Date(Date.now() + 86400000 * 8).toISOString().split("T")[0];

  const [etd, setEtd] = useState(todayStr);
  const [eta, setEta] = useState(nextWeekStr);
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState(
    new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0]
  );

  const [cargoDescription, setCargoDescription] = useState("Consumer Electronics & High Tech Components");
  const [cargoType, setCargoType] = useState("High Value");
  const [quantity, setQuantity] = useState(450);
  const [quantityUnit, setQuantityUnit] = useState("Cartons");
  const [weight, setWeight] = useState(14500);
  const [weightUnit, setWeightUnit] = useState("KG");
  const [volume, setVolume] = useState(38);
  const [volumeUnit] = useState("CBM");
  const [containerType, setContainerType] = useState("40FT High Cube");
  const [containerQuantity] = useState(1);

  const [estimatedRevenue, setEstimatedRevenue] = useState(185000);
  const [estimatedCost, setEstimatedCost] = useState(130000);
  const [currency] = useState("INR");

  const [assignedTo, setAssignedTo] = useState("Vikram Mehta");
  const [assignedDepartment] = useState("Ocean Export Operations");
  const [specialRequirements, setSpecialRequirements] = useState(
    "Maintain tamper-evident security seal."
  );

  useEffect(() => {
    if (selectedJobId) {
      const foundJob = jobs.find(
        (j) =>
          j.id.toLowerCase() === selectedJobId.toLowerCase() ||
          j.jobNumber?.toLowerCase() === selectedJobId.toLowerCase()
      );
      if (foundJob) {
        setCustomerName(foundJob.customerName || "");
        setCustomerId(foundJob.customerId || "CUS-001");
        setContactName(foundJob.contactName || "Operations Desk");
        setContactEmail(foundJob.contactEmail || "");
        setContactPhone(foundJob.contactPhone || "");
        setOrigin(foundJob.origin || "Mumbai");
        setDestination(foundJob.destination || "Dubai");
        setOriginCountry(foundJob.originCountry || "India");
        setDestinationCountry(foundJob.destinationCountry || "UAE");
        if (foundJob.transportMode === "Air" || foundJob.transportMode === "Air Freight") {
          setTransportMode("Air");
          setCarrierName("Emirates SkyCargo");
          setFlightNumber("EK-501");
          setServiceType("Airport-to-Airport");
        } else if (foundJob.transportMode === "Road" || foundJob.transportMode === "Road Transport") {
          setTransportMode("Road");
          setCarrierName("TCI Logistics");
          setVehicleNumber("MH-04-AB-9821");
          setServiceType("Door-to-Door");
        } else {
          setTransportMode("Sea");
          setCarrierName("MSC Shipping Line");
          setVesselName("MSC AURORA");
          setVoyageNumber("042E");
          setServiceType("Port-to-Port");
        }
        if (foundJob.cargoDescription) setCargoDescription(foundJob.cargoDescription);
        if (foundJob.estimatedRevenue) setEstimatedRevenue(foundJob.estimatedRevenue);
        if (foundJob.estimatedCost) setEstimatedCost(foundJob.estimatedCost);
        if (foundJob.assignedTo) setAssignedTo(foundJob.assignedTo);
      }
    }
  }, [selectedJobId, jobs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedJob = jobs.find((j) => j.id.toLowerCase() === selectedJobId.toLowerCase());
    const jobNumber = selectedJob?.jobNumber || selectedJobId || "JOB-2026-00001";

    const newShipment = addShipment({
      jobId: selectedJobId || "JOB-2026-00001",
      jobNumber,
      customerId: customerId || "CUS-2026-001",
      customerName: customerName || "Enterprise Client",
      contactName,
      contactEmail,
      contactPhone,
      status,
      priority,
      transportMode,
      serviceType,
      origin,
      destination,
      originCountry,
      destinationCountry,
      originPort: transportMode === "Sea" ? originPort : undefined,
      destinationPort: transportMode === "Sea" ? destinationPort : undefined,
      carrierName,
      vesselName: transportMode === "Sea" ? vesselName : undefined,
      voyageNumber: transportMode === "Sea" ? voyageNumber : undefined,
      flightNumber: transportMode === "Air" ? flightNumber : undefined,
      vehicleNumber: transportMode === "Road" ? vehicleNumber : undefined,
      driverName: transportMode === "Road" ? driverName : undefined,
      driverPhone: transportMode === "Road" ? driverPhone : undefined,
      etd,
      eta,
      pickupDate,
      requiredDeliveryDate,
      cargoDescription,
      cargoType,
      quantity,
      quantityUnit,
      weight,
      weightUnit,
      volume,
      volumeUnit,
      containerType: transportMode === "Sea" ? containerType : undefined,
      containerQuantity: transportMode === "Sea" ? containerQuantity : undefined,
      estimatedRevenue,
      estimatedCost,
      currency,
      assignedTo,
      assignedDepartment,
      specialRequirements,
      createdBy: "Dakhani Usman",
    });

    router.push(`/operations/shipments/${newShipment.id}`);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Create Shipment"
        subtitle="Create a freight shipment linked to an operational job."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Shipments", href: "/operations/shipments" },
          { label: "Create Shipment" },
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl">
        <FormSection title="1. Job & Customer">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Operational Job"
              required
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              options={jobs.map((j) => ({
                value: j.id,
                label: `${j.jobNumber} — ${j.customerName}`,
              }))}
            />
            <Input
              label="Customer"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <Input
              label="Contact"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
          </div>
        </FormSection>

        <FormSection title="2. Mode, Route & Carrier">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Transport Mode"
              value={transportMode}
              onChange={(e) => setTransportMode(e.target.value as TransportMode)}
              options={[
                { value: "Sea", label: "Ocean Freight (Sea)" },
                { value: "Air", label: "Air Cargo" },
                { value: "Road", label: "Road Freight" },
                { value: "Rail", label: "Rail" },
                { value: "Multimodal", label: "Multimodal" },
              ]}
            />
            <Select
              label="Service Scope"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              options={[
                { value: "Port-to-Port", label: "Port-to-Port" },
                { value: "Door-to-Door", label: "Door-to-Door" },
                { value: "Airport-to-Airport", label: "Airport-to-Airport" },
                { value: "Door-to-Port", label: "Door-to-Port" },
                { value: "Port-to-Door", label: "Port-to-Door" },
              ]}
            />
            <Select
              label="Initial Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
              options={[
                { value: "Scheduled", label: "Scheduled" },
                { value: "Booking Pending", label: "Booking Pending" },
                { value: "Booked", label: "Booked" },
                { value: "Cargo Ready", label: "Cargo Ready" },
                { value: "Picked Up", label: "Picked Up" },
                { value: "In Transit", label: "In Transit" },
              ]}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as JobPriority)}
              options={[
                { value: "Medium", label: "Medium" },
                { value: "High", label: "High" },
                { value: "Urgent", label: "Urgent" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Origin"
              required
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
            />
            <Input
              label="Origin Country"
              value={originCountry}
              onChange={(e) => setOriginCountry(e.target.value)}
            />
            <Input
              label="Destination"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            <Input
              label="Destination Country"
              value={destinationCountry}
              onChange={(e) => setDestinationCountry(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Carrier Name"
              value={carrierName}
              onChange={(e) => setCarrierName(e.target.value)}
            />
            {transportMode === "Sea" && (
              <>
                <Input
                  label="Vessel Name"
                  value={vesselName}
                  onChange={(e) => setVesselName(e.target.value)}
                />
                <Input
                  label="Voyage Number"
                  value={voyageNumber}
                  onChange={(e) => setVoyageNumber(e.target.value)}
                />
              </>
            )}
            {transportMode === "Air" && (
              <Input
                label="Flight Number"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
              />
            )}
            {transportMode === "Road" && (
              <>
                <Input
                  label="Vehicle Number"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                />
                <Input
                  label="Driver Name"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input label="ETD" type="date" required value={etd} onChange={(e) => setEtd(e.target.value)} />
            <Input label="ETA" type="date" required value={eta} onChange={(e) => setEta(e.target.value)} />
            <Input label="Pickup Date" type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
            <Input
              label="Target Delivery"
              type="date"
              value={requiredDeliveryDate}
              onChange={(e) => setRequiredDeliveryDate(e.target.value)}
            />
          </div>
        </FormSection>

        <FormSection title="3. Cargo & Equipment">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Cargo Description"
                required
                value={cargoDescription}
                onChange={(e) => setCargoDescription(e.target.value)}
              />
            </div>
            <Select
              label="Cargo Type"
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value)}
              options={[
                { value: "General", label: "General" },
                { value: "High Value", label: "High Value" },
                { value: "GDP Pharma", label: "GDP Pharma" },
                { value: "Perishable", label: "Perishable" },
                { value: "Hazardous", label: "Hazardous" },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Input
              label="Quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)}
            />
            <Select
              label="Unit"
              value={quantityUnit}
              onChange={(e) => setQuantityUnit(e.target.value)}
              options={[
                { value: "Cartons", label: "Cartons" },
                { value: "Pallets", label: "Pallets" },
                { value: "Boxes", label: "Boxes" },
                { value: "Containers", label: "Containers" },
                { value: "Crates", label: "Crates" },
              ]}
            />
            <Input
              label="Weight"
              type="number"
              value={weight}
              onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
            />
            <Select
              label="Weight Unit"
              value={weightUnit}
              onChange={(e) => setWeightUnit(e.target.value)}
              options={[
                { value: "KG", label: "KG" },
                { value: "MT", label: "MT" },
              ]}
            />
            <Input
              label="Volume (CBM)"
              type="number"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value) || 0)}
            />
            {transportMode === "Sea" ? (
              <Select
                label="Container Type"
                value={containerType}
                onChange={(e) => setContainerType(e.target.value)}
                options={[
                  { value: "40FT High Cube", label: "40FT HC" },
                  { value: "20FT Standard", label: "20FT Std" },
                  { value: "40FT Reefer", label: "40FT Reefer" },
                  { value: "20FT Flat Rack", label: "20FT Flat Rack" },
                ]}
              />
            ) : (
              <Input
                label="Operator"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              />
            )}
          </div>

          <Input
            label="Special Handling Instructions"
            value={specialRequirements}
            onChange={(e) => setSpecialRequirements(e.target.value)}
          />
        </FormSection>

        <div className="flex items-center justify-end gap-2.5">
          <Link href="/operations/shipments">
            <Button variant="outline" size="sm" type="button">
              Cancel
            </Button>
          </Link>
          <Button type="submit" variant="primary" size="sm" icon={CheckCircle2}>
            Create Shipment
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}

export default function CreateShipmentPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-[13px] text-[#64748B]">Loading shipment form...</div>
      }
    >
      <CreateShipmentContent />
    </Suspense>
  );
}
