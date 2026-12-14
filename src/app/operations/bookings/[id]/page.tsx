"use client";

import React, { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Timeline } from "@/components/ui/timeline";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressIndicator, ProgressStep } from "@/components/ui/progress-indicator";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import { useBookingStore } from "@/store/use-booking-store";
import { useContainers } from "@/hooks/use-containers";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Edit,
  AlertTriangle,
  Ship,
  Plane,
  Truck,
  Train,
  Globe,
  Calendar,
  FileText,
  Package,
  Compass,
  History,
  Archive,
  Plus,
} from "lucide-react";
import { toast } from "sonner";

export default function BookingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.id as string;

  const {
    bookings,
    confirmBooking,
    rejectBooking,
    requestAmendment,
    createAmendment,
    cancelBooking,
    completeBooking,
  } = useBookingStore();

  const booking = bookings.find((b) => b.id === bookingId || b.bookingNumber === bookingId);
  const { data: bookingContainers = [], isLoading: isContainersLoading } = useContainers({
    bookingId: booking?.id,
  });

  const [activeTab, setActiveTab] = useState("overview");

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [confirmRef, setConfirmRef] = useState(booking?.bookingReference || "");
  const [confirmVessel, setConfirmVessel] = useState(booking?.vesselName || "");
  const [confirmVoyage, setConfirmVoyage] = useState(booking?.voyageNumber || "");
  const [confirmFlight, setConfirmFlight] = useState(booking?.flightNumber || "");
  const [confirmVehicle, setConfirmVehicle] = useState(booking?.vehicleNumber || "");
  const [confirmEtd, setConfirmEtd] = useState(booking?.etd || "");
  const [confirmEta, setConfirmEta] = useState(booking?.eta || "");

  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState(
    "Space limit exceeded on requested sailing / flight"
  );

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(
    "Customer postponed readiness schedule"
  );

  const [isRequestAmendOpen, setIsRequestAmendOpen] = useState(false);
  const [reqAmendField, setReqAmendField] = useState("ETD Schedule");
  const [reqAmendVal, setReqAmendVal] = useState("");
  const [reqAmendReason, setReqAmendReason] = useState(
    "Cargo readiness delayed by customs"
  );

  const [isAmendOpen, setIsAmendOpen] = useState(false);
  const [amendField, setAmendField] = useState("ETD");
  const [amendOldValue, setAmendOldValue] = useState("");
  const [amendNewValue, setAmendNewValue] = useState("");
  const [amendReason, setAmendReason] = useState("");

  const progressSteps: ProgressStep[] = useMemo(() => {
    const status = booking?.status || "Draft";
    const isCancelledOrRejected = status === "Cancelled" || status === "Rejected";
    const confirmed = ["Confirmed", "Amendment Requested", "Amended", "Completed"].includes(status);
    const completed = status === "Completed";
    return [
      {
        id: "requested",
        label: "Requested",
        status: status === "Draft" ? ("current" as const) : ("completed" as const),
      },
      {
        id: "carrier-review",
        label: isCancelledOrRejected ? status : "Carrier Review",
        status: isCancelledOrRejected
          ? ("current" as const)
          : confirmed
          ? ("completed" as const)
          : ("current" as const),
      },
      {
        id: "confirmed",
        label: "Space Confirmed",
        status: completed
          ? ("completed" as const)
          : confirmed
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "completed",
        label: "Completed",
        status: completed ? ("completed" as const) : ("upcoming" as const),
      },
    ];
  }, [booking?.status]);

  if (!booking) {
    return (
      <PageContainer>
        <EmptyState
          title="Booking not found"
          description={`Booking ID "${bookingId}" does not exist or may have been removed.`}
          actionLabel="Back to Bookings"
          onAction={() => router.push("/operations/bookings")}
        />
      </PageContainer>
    );
  }

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case "Sea":
        return <Ship className="w-4 h-4 text-[#2563EB]" />;
      case "Air":
        return <Plane className="w-4 h-4 text-[#2563EB]" />;
      case "Road":
        return <Truck className="w-4 h-4 text-[#2563EB]" />;
      case "Rail":
        return <Train className="w-4 h-4 text-[#2563EB]" />;
      default:
        return <Globe className="w-4 h-4 text-[#2563EB]" />;
    }
  };

  const openConfirmModal = () => {
    setConfirmRef(
      booking.bookingReference ||
        `CAR-BKG-${Math.floor(100000 + Math.random() * 900000)}`
    );
    setConfirmVessel(booking.vesselName || "");
    setConfirmVoyage(booking.voyageNumber || "");
    setConfirmFlight(booking.flightNumber || "");
    setConfirmVehicle(booking.vehicleNumber || "");
    setConfirmEtd(booking.etd);
    setConfirmEta(booking.eta);
    setIsConfirmOpen(true);
  };

  const handleConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmRef.trim()) {
      toast.error("Carrier Booking Reference is required to confirm booking.");
      return;
    }
    confirmBooking(booking.id, {
      bookingReference: confirmRef,
      vesselName: confirmVessel,
      voyageNumber: confirmVoyage,
      flightNumber: confirmFlight,
      vehicleNumber: confirmVehicle,
      etd: confirmEtd,
      eta: confirmEta,
    });
    toast.success(`Booking ${booking.bookingNumber} confirmed`);
    setIsConfirmOpen(false);
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      toast.error("Please provide a reason for carrier rejection.");
      return;
    }
    rejectBooking(booking.id, rejectReason);
    toast.error(`Booking ${booking.bookingNumber} marked as Rejected`);
    setIsRejectOpen(false);
  };

  const handleCancelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      toast.error("Cancellation reason is required.");
      return;
    }
    cancelBooking(booking.id, cancelReason);
    toast.warning(`Booking ${booking.bookingNumber} cancelled`);
    setIsCancelOpen(false);
  };

  const handleRequestAmendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqAmendVal.trim() || !reqAmendReason.trim()) {
      toast.error("Proposed new value and reason are required.");
      return;
    }
    requestAmendment(booking.id, reqAmendField, reqAmendVal, reqAmendReason);
    toast.info(`Amendment requested for ${booking.bookingNumber}`);
    setIsRequestAmendOpen(false);
  };

  const handleAmendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendNewValue.trim() || !amendReason.trim()) {
      toast.error("New value and reason are required.");
      return;
    }
    createAmendment(booking.id, {
      fieldName: amendField,
      oldValue: amendOldValue,
      newValue: amendNewValue,
      changedBy: "Operations Manager",
      reason: amendReason,
    });
    toast.success(`Amendment applied to ${booking.bookingNumber}`);
    setIsAmendOpen(false);
  };

  const handleCompleteBooking = () => {
    completeBooking(booking.id);
    toast.success(`Booking ${booking.bookingNumber} marked Completed`);
  };

  return (
    <PageContainer>
      <PageHeader
        title={booking.bookingNumber}
        subtitle={`${booking.carrierName} • ${booking.origin} → ${booking.destination}`}
        statusBadge={<StatusBadge status={booking.status} />}
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Bookings", href: "/operations/bookings" },
          { label: booking.bookingNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/bookings")}
            >
              Back
            </Button>

            {["Draft", "Requested", "Pending Confirmation"].includes(booking.status) && (
              <>
                <Button variant="primary" size="sm" icon={CheckCircle2} onClick={openConfirmModal}>
                  Confirm Space
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={XCircle}
                  onClick={() => setIsRejectOpen(true)}
                >
                  Mark Rejected
                </Button>
              </>
            )}

            {booking.status === "Confirmed" && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Edit}
                  onClick={() => setIsRequestAmendOpen(true)}
                >
                  Request Amendment
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Archive}
                  onClick={handleCompleteBooking}
                >
                  Mark Completed
                </Button>
              </>
            )}

            {booking.status === "Amendment Requested" && (
              <Button
                variant="primary"
                size="sm"
                icon={Edit}
                onClick={() => {
                  setAmendField("ETD");
                  setAmendOldValue(booking.etd);
                  setAmendNewValue("");
                  setAmendReason("Confirmed amended schedule from carrier");
                  setIsAmendOpen(true);
                }}
              >
                Process Amendment
              </Button>
            )}

            {["Amended", "Rejected"].includes(booking.status) && (
              <Button variant="primary" size="sm" icon={CheckCircle2} onClick={openConfirmModal}>
                Confirm / Re-confirm
              </Button>
            )}

            {booking.status !== "Cancelled" && booking.status !== "Completed" && (
              <Button
                variant="outline"
                size="sm"
                icon={AlertTriangle}
                onClick={() => setIsCancelOpen(true)}
              >
                Cancel
              </Button>
            )}
          </div>
        }
      />

      <Card className="p-4">
        <ProgressIndicator steps={progressSteps} />
      </Card>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview", icon: Compass },
          { id: "transport", label: "Transport & Schedule", icon: Ship },
          { id: "containers", label: "Containers", count: bookingContainers.length, icon: Package },
          { id: "documents", label: "Documents", icon: FileText },
          { id: "timeline", label: "Timeline", count: booking.activities?.length || 0, icon: History },
          { id: "amendments", label: "Amendments", count: booking.amendments?.length || 0, icon: Edit },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Booking & Route Summary
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Carrier Partner</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">
                    {booking.carrierName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Booking Reference</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {booking.bookingReference || "Pending confirmation"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Mode & Service</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#172033] dark:text-slate-100">
                    {getModeIcon(booking.transportMode)}
                    {booking.transportMode} • {booking.serviceType}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Origin</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.origin}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Destination</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.destination}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">ETD → ETA</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {booking.etd} → {booking.eta}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Cargo & Capacity Specifications
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Cargo Description</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.cargoDescription}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Cargo Type</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.cargoType || "General Cargo"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Weight & Volume</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.weight.toLocaleString()} {booking.weightUnit} •{" "}
                    {booking.volume.toLocaleString()} {booking.volumeUnit}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Quantity</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.quantity} {booking.quantityUnit}
                  </span>
                </div>
              </div>

              {(booking.containerType || booking.equipmentType) && (
                <div className="p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="text-[#1D4ED8] dark:text-blue-300 font-medium">
                    Allocated Equipment: {booking.containerType || booking.equipmentType}
                  </span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">
                    {booking.containerQuantity || booking.equipmentQuantity || 1} unit(s)
                  </span>
                </div>
              )}

              {booking.specialRequirements && (
                <div className="p-3 rounded-lg bg-[#FFFBEB] dark:bg-amber-950/20 border border-[#FDE68A] dark:border-amber-900 text-[13px]">
                  <span className="font-semibold text-[#B45309] dark:text-amber-300 block mb-0.5">
                    Special Handling Requirements
                  </span>
                  <p className="text-[#172033] dark:text-slate-200">
                    {booking.specialRequirements}
                  </p>
                </div>
              )}

              {booking.notes && (
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 text-[13px]">
                  <span className="font-medium text-[#64748B] block mb-0.5">
                    Operations Notes
                  </span>
                  <p className="text-[#172033] dark:text-slate-300 whitespace-pre-wrap">
                    {booking.notes}
                  </p>
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Linked Entities
              </h2>
              <div className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Shipment</span>
                    <Link
                      href={`/operations/shipments/${booking.shipmentId}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {booking.shipmentId}
                    </Link>
                  </div>
                  <Link href={`/operations/shipments/${booking.shipmentId}`}>
                    <Button variant="outline" size="xs">
                      Open
                    </Button>
                  </Link>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Operational Job</span>
                    <Link
                      href={`/operations/jobs/${booking.jobId}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {booking.jobId}
                    </Link>
                  </div>
                  <Link href={`/operations/jobs/${booking.jobId}`}>
                    <Button variant="outline" size="xs">
                      Open
                    </Button>
                  </Link>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customer</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Assigned Agent</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {booking.assignedTo}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "transport" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-slate-800">
              <Compass className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Leg Execution ({booking.transportMode})
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-[13px]">
              {booking.transportMode === "Sea" && (
                <>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Vessel Name</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.vesselName || "Pending Allocation"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Voyage Number</span>
                    <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                      {booking.voyageNumber || "Pending Allocation"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Origin Port</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.originPort || booking.origin}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Destination Port</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.destinationPort || booking.destination}
                    </span>
                  </div>
                </>
              )}
              {booking.transportMode === "Air" && (
                <>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Flight Number</span>
                    <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                      {booking.flightNumber || "Pending Allocation"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Origin Airport</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.originAirport || booking.origin}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Destination Airport</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.destinationAirport || booking.destination}
                    </span>
                  </div>
                </>
              )}
              {booking.transportMode === "Road" && (
                <>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Vehicle Allocation</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.vehicleNumber || "Pending Vehicle"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Vehicle Type</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.vehicleType || "Closed container truck"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Pickup Location</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.pickupLocation || booking.origin}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Delivery Location</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.deliveryLocation || booking.destination}
                    </span>
                  </div>
                </>
              )}
              {booking.transportMode === "Rail" && (
                <>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Rail Operator</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.railOperator || "CONCOR India"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Train / Wagon</span>
                    <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                      {booking.trainNumber || "TR-8821"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Origin Station</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.originStation || booking.origin}
                    </span>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <span className="text-[#64748B]">Destination Station</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {booking.destinationStation || booking.destination}
                    </span>
                  </div>
                </>
              )}
              {booking.transportMode === "Multimodal" && (
                <p className="py-3 text-[#64748B]">
                  Multimodal booking incorporates multiple transit legs managed under linked execution orders.
                </p>
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8F0] dark:border-slate-800">
              <Calendar className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Schedule Dates
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-[13px]">
              <div className="flex justify-between py-2.5">
                <span className="text-[#64748B]">Requested Date</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {booking.requestedDate}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#64748B]">Confirmation Date</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {booking.confirmationDate || "Pending"}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#64748B]">Estimated Departure (ETD)</span>
                <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">
                  {booking.etd}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-[#64748B]">Estimated Arrival (ETA)</span>
                <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                  {booking.eta}
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "containers" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Allocated Equipment & Containers ({bookingContainers.length})
              </h2>
              <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                Physical container units tied to this booking
              </p>
            </div>
            <Link href={`/operations/containers/create?bookingId=${booking.id}`}>
              <Button variant="primary" size="sm" icon={Plus}>
                Register Container
              </Button>
            </Link>
          </div>

          {isContainersLoading ? (
            <p className="text-[13px] text-[#64748B] py-8 text-center">Loading containers...</p>
          ) : bookingContainers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookingContainers.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 space-y-2.5 text-[13px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/operations/containers/${c.id}`}
                        className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
                      >
                        {c.containerNumber}
                      </Link>
                      <span className="text-[12px] text-[#64748B]">
                        {c.containerSize} • {c.containerType} ({c.isoCode})
                      </span>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-[12px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Seal #</span>
                      <span className="font-mono text-[#172033] dark:text-slate-200">
                        {c.sealNumber || "Unsealed"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Condition</span>
                      <span className="font-medium text-[#172033] dark:text-slate-200">
                        {c.condition}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Gross Weight</span>
                      <span className="font-mono text-[#172033] dark:text-slate-200">
                        {(c.tareWeight + c.cargoWeight).toLocaleString()} kg
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No containers allocated"
              description="Register physical container numbers and seal references for this booking."
              actionLabel="Register Container"
              onAction={() => router.push(`/operations/containers/create?bookingId=${booking.id}`)}
            />
          )}
        </Card>
      )}

      {activeTab === "documents" && (
        <DocumentCompletenessWidget bookingId={booking.id} />
      )}

      {activeTab === "timeline" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Booking Activity Timeline
          </h2>
          {booking.activities && booking.activities.length > 0 ? (
            <Timeline
              events={booking.activities.map((act) => ({
                id: act.id,
                title: act.title,
                description: `${act.description} (by ${act.performedBy})`,
                timestamp: act.timestamp,
                completed: act.type === "Confirmed" || act.type === "Completed",
                isCurrent:
                  act.type !== "Confirmed" &&
                  act.type !== "Completed" &&
                  act.type !== "Cancelled" &&
                  act.type !== "Rejected",
              }))}
            />
          ) : (
            <EmptyState
              title="No activity recorded"
              description="Booking status changes and updates will appear here."
            />
          )}
        </Card>
      )}

      {activeTab === "amendments" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Amendment History
            </h2>
            <Badge variant="default">{booking.amendments?.length || 0} records</Badge>
          </div>
          {booking.amendments && booking.amendments.length > 0 ? (
            <div className="space-y-3">
              {booking.amendments.map((amd) => (
                <div
                  key={amd.id}
                  className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 text-[13px] space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                      {amd.id}
                    </span>
                    <span className="text-[12px] text-[#64748B]">
                      {new Date(amd.changedAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Field Changed</span>
                      <span className="font-medium text-[#172033] dark:text-slate-100">
                        {amd.fieldName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Original Value</span>
                      <span className="line-through text-[#64748B] font-mono">
                        {amd.oldValue || "None"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Confirmed New Value</span>
                      <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">
                        {amd.newValue}
                      </span>
                    </div>
                  </div>
                  <p className="text-[12px] text-[#64748B] pt-1">Reason: {amd.reason}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No amendments logged"
              description="Schedule, vessel, or quantity amendments will be tracked here."
            />
          )}
        </Card>
      )}

      {/* Confirmation Dialog */}
      <Dialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Confirm Carrier Space Allocation"
      >
        <form onSubmit={handleConfirmSubmit} className="space-y-4">
          <Input
            label="Carrier Booking Reference *"
            value={confirmRef}
            onChange={(e) => setConfirmRef(e.target.value)}
            placeholder="e.g. MSC-BKG-849302"
            required
          />
          {booking.transportMode === "Sea" && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Vessel Name"
                value={confirmVessel}
                onChange={(e) => setConfirmVessel(e.target.value)}
              />
              <Input
                label="Voyage Number"
                value={confirmVoyage}
                onChange={(e) => setConfirmVoyage(e.target.value)}
              />
            </div>
          )}
          {booking.transportMode === "Air" && (
            <Input
              label="Flight Number"
              value={confirmFlight}
              onChange={(e) => setConfirmFlight(e.target.value)}
            />
          )}
          {booking.transportMode === "Road" && (
            <Input
              label="Vehicle Number"
              value={confirmVehicle}
              onChange={(e) => setConfirmVehicle(e.target.value)}
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              label="Confirmed ETD"
              value={confirmEtd}
              onChange={(e) => setConfirmEtd(e.target.value)}
            />
            <Input
              type="date"
              label="Confirmed ETA"
              value={confirmEta}
              onChange={(e) => setConfirmEta(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Confirm Space
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Mark Booking Rejected"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label="Carrier Rejection Reason *"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsRejectOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" type="submit">
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        title="Cancel Booking"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <Textarea
            label="Cancellation Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCancelOpen(false)}>
              Keep Booking
            </Button>
            <Button variant="destructive" size="sm" type="submit">
              Cancel Booking
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Request Amendment Dialog */}
      <Dialog
        isOpen={isRequestAmendOpen}
        onClose={() => setIsRequestAmendOpen(false)}
        title="Request Booking Amendment"
      >
        <form onSubmit={handleRequestAmendSubmit} className="space-y-4">
          <Select
            label="Field to Amend"
            value={reqAmendField}
            onChange={(e) => setReqAmendField(e.target.value)}
            options={[
              { label: "ETD Schedule", value: "ETD Schedule" },
              { label: "Vessel / Flight", value: "Vessel / Flight" },
              { label: "Container Quantity", value: "Container Quantity" },
              { label: "Cargo Weight / Volume", value: "Cargo Weight / Volume" },
            ]}
          />
          <Input
            label="Requested New Value *"
            value={reqAmendVal}
            onChange={(e) => setReqAmendVal(e.target.value)}
            placeholder="e.g. 2026-09-12 or 2x 40FT HC"
            required
          />
          <Textarea
            label="Reason *"
            value={reqAmendReason}
            onChange={(e) => setReqAmendReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setIsRequestAmendOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Submit Request
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Process Amendment Dialog */}
      <Dialog
        isOpen={isAmendOpen}
        onClose={() => setIsAmendOpen(false)}
        title="Process & Confirm Amendment"
      >
        <form onSubmit={handleAmendSubmit} className="space-y-4">
          <Input
            label="Parameter Amended"
            value={amendField}
            onChange={(e) => setAmendField(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Previous Value"
              value={amendOldValue}
              onChange={(e) => setAmendOldValue(e.target.value)}
            />
            <Input
              label="New Confirmed Value *"
              value={amendNewValue}
              onChange={(e) => setAmendNewValue(e.target.value)}
              required
            />
          </div>
          <Textarea
            label="Carrier Confirmation Notes *"
            value={amendReason}
            onChange={(e) => setAmendReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAmendOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Amendment
            </Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
