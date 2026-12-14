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
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import {
  useContainer,
  useUpdateContainerStatus,
  useUpdateContainerLocation,
  useUpdateSeal,
  useUpdateCondition,
  useUpdateMilestone,
  useAddMilestone,
} from "@/hooks/use-containers";
import { ContainerStatus, ContainerCondition } from "@/types/container";
import {
  ArrowLeft,
  Lock,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  FileText,
  History,
  Plus,
  Compass,
  Package,
} from "lucide-react";
import { toast } from "sonner";

export default function ContainerDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const containerId = params.id as string;

  const { data: container, isLoading, isError, refetch } = useContainer(containerId);
  const updateStatusMutation = useUpdateContainerStatus();
  const updateLocationMutation = useUpdateContainerLocation();
  const updateSealMutation = useUpdateSeal();
  const updateConditionMutation = useUpdateCondition();
  const updateMilestoneMutation = useUpdateMilestone();
  const addMilestoneMutation = useAddMilestone();

  const [activeTab, setActiveTab] = useState("overview");

  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<ContainerStatus>("In Transit");
  const [statusPerformedBy, setStatusPerformedBy] = useState("Operations Manager");

  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [newLoc, setNewLoc] = useState("");
  const [newCountry, setNewCountry] = useState("");
  const [locPerformedBy, setLocPerformedBy] = useState("Operations Manager");

  const [isSealOpen, setIsSealOpen] = useState(false);
  const [newSealNum, setNewSealNum] = useState("");
  const [sealReason, setSealReason] = useState("");
  const [sealPerformedBy, setSealPerformedBy] = useState("Customs / Terminal Agent");

  const [isConditionOpen, setIsConditionOpen] = useState(false);
  const [newCondition, setNewCondition] = useState<ContainerCondition>("Good");
  const [conditionNotes, setConditionNotes] = useState("");
  const [conditionPerformedBy, setConditionPerformedBy] = useState("Port Inspector");

  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneType, setMilestoneType] = useState("In Transit");
  const [milestoneLoc, setMilestoneLoc] = useState("");
  const [milestoneStatus, setMilestoneStatus] = useState<"Pending" | "Completed" | "Delayed" | "Skipped">("Completed");
  const [milestonePlannedDate, setMilestonePlannedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const timelineEvents = useMemo(() => {
    if (!container?.activities) return [];
    return container.activities.map((act) => ({
      id: act.id,
      title: act.title,
      description: `${act.description} (by ${act.performedBy})`,
      timestamp: act.timestamp,
      completed: act.type === "Loaded" || act.type === "Delivered" || act.type === "Seal Assigned",
      isCurrent: act.type === "Status Changed" || act.type === "Location Updated",
    }));
  }, [container?.activities]);

  if (isLoading) {
    return (
      <PageContainer>
        <LoadingState message="Loading container profile..." />
      </PageContainer>
    );
  }

  if (isError || !container) {
    return (
      <PageContainer>
        <ErrorState
          title="Container not found"
          message={`Unable to load container "${containerId}".`}
          onRetry={() => refetch()}
        />
      </PageContainer>
    );
  }

  const grossWeight = container.tareWeight + container.cargoWeight;
  const weightUtilNum = Math.round((grossWeight / (container.maxGrossWeight || 32500)) * 100);

  const openStatusModal = () => {
    setNewStatus(container.status);
    setIsStatusOpen(true);
  };

  const openLocationModal = () => {
    setNewLoc(container.currentLocation);
    setNewCountry(container.currentCountry);
    setIsLocationOpen(true);
  };

  const openSealModal = () => {
    setNewSealNum("");
    setSealReason("");
    setIsSealOpen(true);
  };

  const openConditionModal = () => {
    setNewCondition(container.condition);
    setConditionNotes(container.notes || "");
    setIsConditionOpen(true);
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateStatusMutation.mutateAsync({
      id: container.id,
      status: newStatus,
      performedBy: statusPerformedBy,
    });
    toast.success(`Status updated to ${newStatus}`);
    setIsStatusOpen(false);
  };

  const handleLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateLocationMutation.mutateAsync({
      id: container.id,
      location: newLoc,
      country: newCountry,
      performedBy: locPerformedBy,
    });
    toast.success(`Location updated to ${newLoc}`);
    setIsLocationOpen(false);
  };

  const handleSealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSealMutation.mutateAsync({
      id: container.id,
      sealNumber: newSealNum,
      reason: sealReason,
      performedBy: sealPerformedBy,
    });
    toast.success(`Seal ${newSealNum} recorded`);
    setIsSealOpen(false);
  };

  const handleConditionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateConditionMutation.mutateAsync({
      id: container.id,
      condition: newCondition,
      notes: conditionNotes,
      performedBy: conditionPerformedBy,
    });
    toast.success(`Condition updated to ${newCondition}`);
    setIsConditionOpen(false);
  };

  const handleToggleMilestone = async (milestoneId: string, currentStatus: string) => {
    const next = currentStatus === "Completed" ? "Pending" : "Completed";
    await updateMilestoneMutation.mutateAsync({
      id: container.id,
      milestoneId,
      updates: {
        status: next,
        actualDate: next === "Completed" ? new Date().toISOString().split("T")[0] : undefined,
      },
      performedBy: "Operations Manager",
    });
    toast.success(`Milestone marked ${next}`);
  };

  const handleAddMilestoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMilestoneMutation.mutateAsync({
      id: container.id,
      milestone: {
        title: milestoneTitle,
        type: milestoneType,
        location: milestoneLoc,
        status: milestoneStatus,
        plannedDate: milestonePlannedDate,
        actualDate:
          milestoneStatus === "Completed"
            ? new Date().toISOString().split("T")[0]
            : undefined,
      },
      performedBy: "Operations Manager",
    });
    toast.success("Milestone logged");
    setMilestoneTitle("");
    setMilestoneLoc("");
    setIsAddMilestoneOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title={container.containerNumber}
        subtitle={`${container.containerSize} ${container.containerType} (ISO ${container.isoCode}) • ${container.currentLocation}, ${container.currentCountry}`}
        statusBadge={<StatusBadge status={container.status} />}
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Containers", href: "/operations/containers" },
          { label: container.containerNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/containers")}
            >
              Back
            </Button>
            <Button variant="outline" size="sm" icon={MapPin} onClick={openLocationModal}>
              Log Location
            </Button>
            <Button variant="outline" size="sm" icon={Lock} onClick={openSealModal}>
              Update Seal
            </Button>
            <Button variant="primary" size="sm" icon={Compass} onClick={openStatusModal}>
              Update Status
            </Button>
          </div>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview", icon: Package },
          { id: "milestones", label: "Location Milestones", count: container.milestones?.length || 0, icon: CheckSquare },
          { id: "seals", label: "Seal History", count: container.sealHistory?.length || 0, icon: Lock },
          { id: "documents", label: "Documents", icon: FileText },
          { id: "activities", label: "Activity History", count: container.activities?.length || 0, icon: History },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Equipment Information
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Container #</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {container.containerNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Size & Type</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {container.containerSize} • {container.containerType}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">ISO Code</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {container.isoCode}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Seal Number</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {container.sealNumber || "Unsealed"} ({container.sealStatus})
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Condition</span>
                  <Badge
                    variant={
                      container.condition === "Good"
                        ? "success"
                        : container.condition === "Minor Damage"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {container.condition}
                  </Badge>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Route</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {container.origin} → {container.destination}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                  Weight Information
                </h2>
                <span className="text-[13px] font-mono font-medium text-[#172033] dark:text-slate-200">
                  {weightUtilNum}% of max gross
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Tare Weight</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {container.tareWeight.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Cargo Payload</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {container.cargoWeight.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Current Gross</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {grossWeight.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Max Certified</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {container.maxGrossWeight.toLocaleString()} kg
                  </span>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden">
                <div
                  className={
                    weightUtilNum > 90
                      ? "h-full bg-[#B91C1C]"
                      : weightUtilNum > 75
                      ? "h-full bg-[#B45309]"
                      : "h-full bg-[#2563EB]"
                  }
                  style={{ width: `${Math.min(100, weightUtilNum)}%` }}
                />
              </div>

              {weightUtilNum > 95 && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 flex items-center gap-2 text-[12px] text-[#B91C1C] dark:text-red-300 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Payload is approaching the certified gross weight limit.</span>
                </div>
              )}
            </Card>

            {container.notes && (
              <Card className="p-5 space-y-2">
                <h3 className="text-[14px] font-semibold text-[#172033] dark:text-slate-100">
                  Inspection & Equipment Notes
                </h3>
                <p className="text-[13px] text-[#64748B] dark:text-slate-300 whitespace-pre-line">
                  {container.notes}
                </p>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Shipment Association
              </h2>
              {container.bookingId ? (
                <div className="space-y-3 text-[13px]">
                  <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Job ID</span>
                      <Link
                        href={`/operations/jobs/${container.jobId}`}
                        className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                      >
                        {container.jobId}
                      </Link>
                    </div>
                    <Link href={`/operations/jobs/${container.jobId}`}>
                      <Button variant="outline" size="xs">
                        Open Job
                      </Button>
                    </Link>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Booking</span>
                      <Link
                        href={`/operations/bookings/${container.bookingId}`}
                        className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                      >
                        {container.bookingId}
                      </Link>
                    </div>
                    <Link href={`/operations/bookings/${container.bookingId}`}>
                      <Button variant="outline" size="xs">
                        Open Booking
                      </Button>
                    </Link>
                  </div>
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Shipment Reference</span>
                    <Link
                      href={`/operations/shipments/${container.shipmentId}`}
                      className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {container.shipmentId}
                    </Link>
                  </div>
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Customer</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {container.customerName}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[13px] text-[#64748B] py-4">
                  This unit is currently unassigned in the equipment pool.
                </p>
              )}
            </Card>

            <Card className="p-5 space-y-2.5">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100 mb-1">
                Equipment Actions
              </h2>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                icon={Compass}
                onClick={openStatusModal}
              >
                Update Status ({container.status})
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                icon={MapPin}
                onClick={openLocationModal}
              >
                Log Current Location
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                icon={Lock}
                onClick={openSealModal}
              >
                Apply / Replace Seal
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                icon={AlertTriangle}
                onClick={openConditionModal}
              >
                Update Condition Report
              </Button>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "milestones" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Location & Terminal Milestones
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Mark physical gate-in, vessel loading, customs hold, and return events.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => setIsAddMilestoneOpen(true)}
            >
              Add Milestone
            </Button>
          </div>

          {container.milestones && container.milestones.length > 0 ? (
            <div className="space-y-2.5">
              {container.milestones.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(m.id, m.status)}
                      aria-label={`Toggle milestone ${m.title}`}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        m.status === "Completed"
                          ? "bg-[#15803D] border-[#15803D] text-white"
                          : "border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-slate-900"
                      }`}
                    >
                      {m.status === "Completed" && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-medium ${
                          m.status === "Completed"
                            ? "text-[#15803D] dark:text-emerald-400"
                            : "text-[#172033] dark:text-slate-100"
                        }`}
                      >
                        {m.title}
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        {m.location} • {m.type}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    {m.actualDate ? (
                      <span className="text-[12px] font-mono text-[#15803D] dark:text-emerald-400 block">
                        {m.actualDate}
                      </span>
                    ) : m.plannedDate ? (
                      <span className="text-[12px] font-mono text-[#64748B] block">
                        Plan {m.plannedDate}
                      </span>
                    ) : null}
                    <StatusBadge status={m.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No milestones recorded"
              description="Log container terminal and transit milestones as equipment moves."
              actionLabel="Add Milestone"
              onAction={() => setIsAddMilestoneOpen(true)}
            />
          )}
        </Card>
      )}

      {activeTab === "seals" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Seal Audit History
              </h2>
              <p className="text-[12px] text-[#64748B]">
                High-security seal assignments, customs inspections, and replacements.
              </p>
            </div>
            <Button variant="primary" size="sm" icon={Plus} onClick={openSealModal}>
              Apply / Replace Seal
            </Button>
          </div>

          {container.sealHistory && container.sealHistory.length > 0 ? (
            <div className="space-y-3">
              {container.sealHistory.map((sh, idx) => (
                <div
                  key={sh.id || idx}
                  className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2 text-[13px]"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                      {sh.id}
                    </span>
                    <span className="text-[12px] font-mono text-[#64748B]">
                      {sh.changedAt.substring(0, 16).replace("T", " ")}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Previous Seal</span>
                      <span className="font-mono line-through text-[#64748B]">
                        {sh.oldSealNumber || "None"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">New Seal</span>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {sh.newSealNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Status</span>
                      <span className="font-medium text-[#172033] dark:text-slate-100">
                        {sh.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] block">Recorded By</span>
                      <span className="font-medium text-[#172033] dark:text-slate-100">
                        {sh.changedBy}
                      </span>
                    </div>
                  </div>
                  <p className="text-[12px] text-[#64748B]">Reason: {sh.reason}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No seal changes recorded"
              description="Assign an initial seal number to track container security."
              actionLabel="Register Seal"
              onAction={openSealModal}
            />
          )}
        </Card>
      )}

      {activeTab === "documents" && (
        <DocumentCompletenessWidget containerId={container.id} />
      )}

      {activeTab === "activities" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Activity History
          </h2>
          {timelineEvents.length > 0 ? (
            <Timeline events={timelineEvents} />
          ) : (
            <EmptyState
              title="No activity history"
              description="Container updates and telemetry logs will appear here."
            />
          )}
        </Card>
      )}

      {/* Status Dialog */}
      <Dialog
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        title="Update Container Status"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <Select
            label="Transit Status *"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ContainerStatus)}
            options={[
              { label: "Available", value: "Available" },
              { label: "Assigned", value: "Assigned" },
              { label: "Empty", value: "Empty" },
              { label: "Picked Up", value: "Picked Up" },
              { label: "At Origin", value: "At Origin" },
              { label: "Gate In", value: "Gate In" },
              { label: "Loaded", value: "Loaded" },
              { label: "Departed", value: "Departed" },
              { label: "In Transit", value: "In Transit" },
              { label: "At Destination", value: "At Destination" },
              { label: "Customs Hold", value: "Customs Hold" },
              { label: "Released", value: "Released" },
              { label: "Out for Delivery", value: "Out for Delivery" },
              { label: "Delivered", value: "Delivered" },
              { label: "Empty Return Pending", value: "Empty Return Pending" },
              { label: "Returned", value: "Returned" },
              { label: "Damaged", value: "Damaged" },
              { label: "Lost", value: "Lost" },
            ]}
          />
          <Input
            label="Updated By *"
            value={statusPerformedBy}
            onChange={(e) => setStatusPerformedBy(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsStatusOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={updateStatusMutation.isPending}>
              Update Status
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Location Dialog */}
      <Dialog
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
        title="Log Current Location"
      >
        <form onSubmit={handleLocationSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Depot / Port / Vessel *"
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              required
            />
            <Input
              label="Country *"
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              required
            />
          </div>
          <Input
            label="Updated By *"
            value={locPerformedBy}
            onChange={(e) => setLocPerformedBy(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsLocationOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={updateLocationMutation.isPending}>
              Save Location
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Seal Dialog */}
      <Dialog
        isOpen={isSealOpen}
        onClose={() => setIsSealOpen(false)}
        title="Apply or Replace Container Seal"
      >
        <form onSubmit={handleSealSubmit} className="space-y-4">
          <Input
            label="High-Security Seal Number *"
            value={newSealNum}
            onChange={(e) => setNewSealNum(e.target.value)}
            placeholder="e.g. SL-881940"
            required
          />
          <Textarea
            label="Audit Reason *"
            value={sealReason}
            onChange={(e) => setSealReason(e.target.value)}
            placeholder="Initial factory lock, customs inspection replacement..."
            required
          />
          <Input
            label="Recorded By *"
            value={sealPerformedBy}
            onChange={(e) => setSealPerformedBy(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsSealOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={updateSealMutation.isPending}>
              Save Seal
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Condition Dialog */}
      <Dialog
        isOpen={isConditionOpen}
        onClose={() => setIsConditionOpen(false)}
        title="Equipment Condition & Damage Report"
      >
        <form onSubmit={handleConditionSubmit} className="space-y-4">
          <Select
            label="Condition Status *"
            value={newCondition}
            onChange={(e) => setNewCondition(e.target.value as ContainerCondition)}
            options={[
              { label: "Good (Fit for use)", value: "Good" },
              { label: "Minor Damage", value: "Minor Damage" },
              { label: "Damaged (Requires repair)", value: "Damaged" },
              { label: "Critical Damage (Out of service)", value: "Critical Damage" },
              { label: "Inspection Required", value: "Inspection Required" },
            ]}
          />
          <Textarea
            label="Inspection Notes *"
            value={conditionNotes}
            onChange={(e) => setConditionNotes(e.target.value)}
            required
          />
          <Input
            label="Inspector Name *"
            value={conditionPerformedBy}
            onChange={(e) => setConditionPerformedBy(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsConditionOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={updateConditionMutation.isPending}>
              Save Report
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Milestone Dialog */}
      <Dialog
        isOpen={isAddMilestoneOpen}
        onClose={() => setIsAddMilestoneOpen(false)}
        title="Add Container Milestone"
      >
        <form onSubmit={handleAddMilestoneSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Milestone Title *"
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              placeholder="e.g. Customs Cleared"
              required
            />
            <Select
              label="Milestone Type *"
              value={milestoneType}
              onChange={(e) => setMilestoneType(e.target.value)}
              options={[
                { label: "Assigned", value: "Assigned" },
                { label: "Empty Picked Up", value: "Empty Picked Up" },
                { label: "Gate In", value: "Gate In" },
                { label: "Loaded", value: "Loaded" },
                { label: "Departed", value: "Departed" },
                { label: "In Transit", value: "In Transit" },
                { label: "Arrived", value: "Arrived" },
                { label: "Delivered", value: "Delivered" },
                { label: "Empty Returned", value: "Empty Returned" },
                { label: "Customs Inspection", value: "Customs Inspection" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Location *"
              value={milestoneLoc}
              onChange={(e) => setMilestoneLoc(e.target.value)}
              required
            />
            <Select
              label="Status *"
              value={milestoneStatus}
              onChange={(e) =>
                setMilestoneStatus(
                  e.target.value as "Pending" | "Completed" | "Delayed" | "Skipped"
                )
              }
              options={[
                { label: "Pending", value: "Pending" },
                { label: "Completed", value: "Completed" },
                { label: "Delayed", value: "Delayed" },
                { label: "Skipped", value: "Skipped" },
              ]}
            />
          </div>
          <Input
            type="date"
            label="Planned Date"
            value={milestonePlannedDate}
            onChange={(e) => setMilestonePlannedDate(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setIsAddMilestoneOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={addMilestoneMutation.isPending}>
              Add Milestone
            </Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
