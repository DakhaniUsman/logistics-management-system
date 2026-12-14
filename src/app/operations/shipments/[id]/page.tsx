"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useBookingStore } from "@/store/use-booking-store";
import { useContainers } from "@/hooks/use-containers";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import { ShipmentStatus } from "@/types/shipment";
import {
  Ship,
  Plane,
  Truck,
  Train,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Anchor,
  Calendar,
  MapPin,
} from "lucide-react";

export default function ShipmentDetailPage() {
  const params = useParams();
  const shipmentId = (params.id as string) || "SHP-2026-00125";

  const {
    shipments,
    updateShipmentStatus,
    markShipmentDelayed,
    clearShipmentDelay,
    addShipmentMilestone,
    updateMilestoneStatus,
    addShipmentActivity,
  } = useShipmentStore();

  const shipment =
    shipments.find(
      (s) =>
        s.id.toLowerCase() === shipmentId.toLowerCase() ||
        s.shipmentNumber?.toLowerCase() === shipmentId.toLowerCase()
    ) || shipments[0];

  const { bookings } = useBookingStore();
  const linkedBookings = bookings.filter(
    (b) =>
      b.shipmentId?.toLowerCase() === shipment?.id?.toLowerCase() ||
      (b.jobId && b.jobId.toLowerCase() === shipment?.jobId?.toLowerCase())
  );

  const { data: allContainers = [] } = useContainers({});
  const linkedContainers = allContainers.filter(
    (c) =>
      c.shipmentId?.toLowerCase() === shipment?.id?.toLowerCase() ||
      linkedBookings.some((b) => b.id === c.bookingId)
  );

  const [activeTab, setActiveTab] = useState("overview");
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<ShipmentStatus>(shipment?.status || "In Transit");
  const [statusNotes, setStatusNotes] = useState("");
  const [isDelayModalOpen, setIsDelayModalOpen] = useState(false);
  const [delayDays, setDelayDays] = useState(shipment?.delayDays || 2);
  const [delayReason, setDelayReason] = useState(
    shipment?.delayReason || "Port berthing delay / feeder reschedule"
  );
  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    type: "Transit",
    location: shipment?.destination || "",
    plannedDate: shipment?.eta || new Date().toISOString().split("T")[0],
    description: "",
  });
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [activityNote, setActivityNote] = useState("");

  if (!shipment) {
    return (
      <PageContainer>
        <Card className="p-8 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#172033] dark:text-slate-100">
            Shipment not found
          </p>
          <Link href="/operations/shipments">
            <Button variant="outline" size="sm">
              Back to Shipments
            </Button>
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const milestones = shipment.milestones || [];
  const completedCount = milestones.filter((m) => m.status === "Completed").length;

  const ModeIcon =
    shipment.transportMode === "Air"
      ? Plane
      : shipment.transportMode === "Road"
      ? Truck
      : shipment.transportMode === "Rail"
      ? Train
      : shipment.transportMode === "Multimodal"
      ? Layers
      : Ship;

  return (
    <PageContainer>
      <PageHeader
        title={shipment.shipmentNumber}
        subtitle={`${shipment.customerName} • ${shipment.origin} → ${shipment.destination} • ${shipment.carrierName || "Carrier TBD"}`}
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Shipments", href: "/operations/shipments" },
          { label: shipment.shipmentNumber },
        ]}
        statusBadge={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={shipment.status} />
            {shipment.isDelayed && (
              <Badge variant="danger">+{shipment.delayDays || 2}d Delay</Badge>
            )}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setNewStatus(shipment.status);
                setStatusNotes("");
                setIsStatusModalOpen(true);
              }}
            >
              Update Status
            </Button>
            {!shipment.isDelayed && shipment.status !== "Delivered" && shipment.status !== "Completed" ? (
              <Button
                variant="outline"
                size="sm"
                icon={AlertTriangle}
                onClick={() => setIsDelayModalOpen(true)}
              >
                Report Delay
              </Button>
            ) : shipment.isDelayed ? (
              <Button
                variant="outline"
                size="sm"
                icon={CheckCircle2}
                onClick={() => clearShipmentDelay(shipment.id)}
              >
                Clear Delay
              </Button>
            ) : null}
            <Link href={`/operations/bookings/create?shipmentId=${shipment.id}`}>
              <Button variant="primary" size="sm" icon={Anchor}>
                Book Space
              </Button>
            </Link>
          </div>
        }
      />

      {shipment.isDelayed && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#FECACA] dark:border-rose-800 text-[#B91C1C] dark:text-rose-300 flex items-start gap-2.5 text-[13px]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Delay Alert: +{shipment.delayDays || 2} days (Revised ETA: {shipment.eta})
            </p>
            <p className="text-[12px] mt-0.5">
              {shipment.delayReason || "Port congestion / carrier schedule adjustment"}
            </p>
          </div>
        </div>
      )}

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Mode & Carrier"
          value={shipment.transportMode}
          subtitle={shipment.carrierName || "Carrier pending"}
          icon={ModeIcon}
        />
        <MetricCard
          title="Vessel / Flight"
          value={
            shipment.vesselName ||
            shipment.flightNumber ||
            shipment.vehicleNumber ||
            "To be assigned"
          }
          subtitle={shipment.voyageNumber ? `Voyage ${shipment.voyageNumber}` : shipment.serviceType}
          icon={Anchor}
        />
        <MetricCard
          title="Departure (ETD)"
          value={shipment.etd}
          subtitle={shipment.originPort || shipment.originAirport || shipment.origin}
          icon={Calendar}
        />
        <MetricCard
          title="Arrival (ETA)"
          value={shipment.eta}
          subtitle={shipment.destinationPort || shipment.destinationAirport || shipment.destination}
          icon={MapPin}
        />
      </div>

      {/* Horizontal Milestone Stepper */}
      {milestones.length > 0 && (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold text-[#172033] dark:text-slate-100">
              Shipment Milestones
            </span>
            <span className="text-[12px] text-[#64748B]">
              {completedCount} of {milestones.length} completed
            </span>
          </div>
          <ProgressIndicator
            steps={milestones.slice(0, 6).map((m, idx) => ({
              id: m.id || String(idx),
              label: m.title,
              status:
                m.status === "Completed"
                  ? "completed"
                  : idx === completedCount
                  ? "current"
                  : "upcoming",
            }))}
          />
        </Card>
      )}

      {/* Tabs */}
      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "milestones", label: "Milestones", count: milestones.length },
              { id: "containers", label: "Containers", count: linkedContainers.length },
              { id: "documents", label: "Documents" },
              { id: "history", label: "History", count: (shipment.activities || []).length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5">
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-[13px]">
              <div className="lg:col-span-2 space-y-4">
                <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <span className="text-[12px] text-[#64748B] block">Cargo Description</span>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">
                    {shipment.cargoDescription}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                    <div>
                      <span className="text-[#64748B] block">Weight</span>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {shipment.weight ? `${shipment.weight.toLocaleString()} ${shipment.weightUnit}` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Volume</span>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {shipment.volume ? `${shipment.volume} ${shipment.volumeUnit}` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Quantity</span>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {shipment.quantity} {shipment.quantityUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Equipment</span>
                      <span className="font-semibold text-[#172033] dark:text-slate-100">
                        {shipment.containerType || "Standard"}
                      </span>
                    </div>
                  </div>
                </div>

                {shipment.specialRequirements && (
                  <div className="p-3.5 rounded-md bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800 text-[#B45309] dark:text-amber-300 text-[12px]">
                    <strong>Special Instructions:</strong> {shipment.specialRequirements}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <span className="text-[12px] text-[#64748B] block">Parent Job</span>
                  <Link
                    href={`/operations/jobs/${shipment.jobId}`}
                    className="font-mono font-semibold text-[#2563EB] hover:underline block"
                  >
                    {shipment.jobNumber}
                  </Link>
                  <p className="text-[12px] text-[#64748B]">Customer: {shipment.customerName}</p>
                </div>

                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#64748B]">Carrier Bookings</span>
                    <Link
                      href={`/operations/bookings/create?shipmentId=${shipment.id}`}
                      className="text-[12px] font-medium text-[#2563EB] hover:underline"
                    >
                      + Add
                    </Link>
                  </div>
                  {linkedBookings.length > 0 ? (
                    linkedBookings.map((b) => (
                      <div key={b.id} className="flex items-center justify-between gap-2 pt-1">
                        <Link
                          href={`/operations/bookings/${b.id}`}
                          className="font-mono text-[12px] font-medium text-[#2563EB] hover:underline truncate"
                        >
                          {b.bookingNumber}
                        </Link>
                        <StatusBadge status={b.status} />
                      </div>
                    ))
                  ) : (
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400">No bookings yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "milestones" && (
            <div className="space-y-4 text-[13px]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                  Shipment Milestones
                </h3>
                <Button variant="outline" size="xs" icon={Plus} onClick={() => setIsAddMilestoneOpen(true)}>
                  Add Milestone
                </Button>
              </div>

              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                {milestones.map((m, idx) => (
                  <div key={m.id || idx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#172033] dark:text-slate-100">{m.title}</span>
                        <StatusBadge status={m.status} />
                      </div>
                      <p className="text-[12px] text-[#64748B] mt-0.5">
                        {m.location ? `${m.location} • ` : ""}
                        {m.actualDate ? `Actual: ${m.actualDate}` : `Planned: ${m.plannedDate}`}
                      </p>
                    </div>
                    {m.status !== "Completed" && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => updateMilestoneStatus(shipment.id, m.id, "Completed")}
                      >
                        Mark Complete
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "containers" && (
            <div className="space-y-3 text-[13px]">
              {linkedContainers.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  {linkedContainers.map((c) => (
                    <div key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <Link
                          href={`/operations/containers/${c.id}`}
                          className="font-mono font-semibold text-[#2563EB] hover:underline"
                        >
                          {c.containerNumber}
                        </Link>
                        <p className="text-[12px] text-[#64748B]">
                          {c.containerSize} {c.containerType} • Seal: {c.sealNumber || "None"} • {c.currentLocation}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">No containers linked to this shipment yet.</p>
              )}
            </div>
          )}

          {activeTab === "documents" && <DocumentCompletenessWidget shipmentId={shipment.id} />}

          {activeTab === "history" && (
            <div className="space-y-4 text-[13px]">
              <div className="flex justify-end">
                <Button variant="outline" size="xs" icon={Plus} onClick={() => setIsActivityModalOpen(true)}>
                  Add Note
                </Button>
              </div>
              {(shipment.activities || []).length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  {(shipment.activities || []).map((act) => (
                    <div key={act.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#172033] dark:text-slate-100">{act.title}</p>
                        <p className="text-[12px] text-[#64748B]">{act.description}</p>
                      </div>
                      <div className="text-[12px] font-mono text-[#64748B] sm:text-right shrink-0">
                        <div>{act.timestamp}</div>
                        <div className="font-sans">{act.performedBy}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">No shipment history logged yet.</p>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Modals */}
      <Dialog
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title={`Update Status — ${shipment.shipmentNumber}`}
      >
        <div className="space-y-4">
          <Select
            label="Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ShipmentStatus)}
            options={[
              { value: "Draft", label: "Draft" },
              { value: "Scheduled", label: "Scheduled" },
              { value: "Booking Pending", label: "Booking Pending" },
              { value: "Booked", label: "Booked" },
              { value: "Cargo Ready", label: "Cargo Ready" },
              { value: "Picked Up", label: "Picked Up" },
              { value: "In Transit", label: "In Transit" },
              { value: "Arrived", label: "Arrived" },
              { value: "Delivered", label: "Delivered" },
              { value: "Delayed", label: "Delayed" },
              { value: "Completed", label: "Completed" },
            ]}
          />
          <Input label="Note" value={statusNotes} onChange={(e) => setStatusNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsStatusModalOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                updateShipmentStatus(shipment.id, newStatus, statusNotes);
                setIsStatusModalOpen(false);
              }}
            >
              Save Status
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={isDelayModalOpen}
        onClose={() => setIsDelayModalOpen(false)}
        title={`Report Delay — ${shipment.shipmentNumber}`}
      >
        <div className="space-y-4">
          <Input
            label="Delay Days"
            type="number"
            min={1}
            value={delayDays}
            onChange={(e) => setDelayDays(parseInt(e.target.value, 10) || 1)}
          />
          <Input
            label="Reason"
            value={delayReason}
            onChange={(e) => setDelayReason(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsDelayModalOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                markShipmentDelayed(shipment.id, delayDays, delayReason);
                setIsDelayModalOpen(false);
              }}
            >
              Record Delay
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={isAddMilestoneOpen}
        onClose={() => setIsAddMilestoneOpen(false)}
        title="Add Milestone"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addShipmentMilestone(shipment.id, {
              title: milestoneForm.title,
              type: milestoneForm.type,
              location: milestoneForm.location,
              plannedDate: milestoneForm.plannedDate,
              description: milestoneForm.description,
              status: "Upcoming",
            });
            setIsAddMilestoneOpen(false);
            setMilestoneForm({ ...milestoneForm, title: "", description: "" });
          }}
          className="space-y-4"
        >
          <Input
            label="Title"
            required
            value={milestoneForm.title}
            onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Location"
              value={milestoneForm.location}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, location: e.target.value })}
            />
            <Input
              label="Planned Date"
              type="date"
              value={milestoneForm.plannedDate}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, plannedDate: e.target.value })}
            />
          </div>
          <Input
            label="Description"
            value={milestoneForm.description}
            onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddMilestoneOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Add Milestone
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
        title="Log Shipment Note"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addShipmentActivity(shipment.id, "Operator Note", activityNote, "Note");
            setActivityNote("");
            setIsActivityModalOpen(false);
          }}
          className="space-y-4"
        >
          <Input
            label="Note"
            required
            value={activityNote}
            onChange={(e) => setActivityNote(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsActivityModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Note
            </Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
