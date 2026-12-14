"use client";

import React, { useState, useEffect, useMemo } from "react";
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
import { LoadingState } from "@/components/ui/loading-state";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import { TransportRequest, Trip } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { TransportRequestModal } from "@/components/transport/transport-request-modal";
import { AssignTransportModal } from "@/components/transport/assign-transport-modal";
import { TransportStatusModal } from "@/components/transport/transport-status-modal";
import { TransportDelayModal } from "@/components/transport/transport-delay-modal";
import { TransportExpenseModal } from "@/components/transport/transport-expense-modal";
import {
  ArrowLeft,
  Truck,
  UserCheck,
  AlertTriangle,
  Edit,
  Plus,
  MapPin,
  FileText,
  History,
  DollarSign,
  Boxes,
  Compass,
} from "lucide-react";

export default function TransportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reqId = params.id as string;

  const {
    requests,
    trips,
    getRequestById,
    getTripById,
    isRequestModalOpen,
    openRequestModal,
    closeRequestModal,
    isAssignModalOpen,
    openAssignModal,
    closeAssignModal,
    isStatusModalOpen,
    openStatusModal,
    closeStatusModal,
    isDelayModalOpen,
    openDelayModal,
    closeDelayModal,
    isExpenseModalOpen,
    openExpenseModal,
    closeExpenseModal,
    selectedRequest,
    selectedTrip,
  } = useTransportStore();

  const [request, setRequest] = useState<TransportRequest | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const loadData = async () => {
      const r = await getRequestById(reqId);
      setRequest(r);
      if (r?.tripId) {
        const t = await getTripById(r.tripId);
        setTrip(t);
      }
      setIsLoaded(true);
    };
    loadData();
  }, [reqId, requests, trips, getRequestById, getTripById]);

  const matchingTrip =
    trip ||
    (request
      ? trips.find((t) => t.id === request.tripId || t.transportRequestId === request.id)
      : undefined);

  const progressSteps = useMemo(() => {
    const s = request?.status || "Pending Assignment";
    const assigned = s !== "Pending Assignment" && s !== "Draft";
    const inTransit = ["Picked Up", "Loaded", "Departed", "In Transit", "Arrived", "Completed", "Delayed"].includes(s);
    const completed = s === "Completed";
    return [
      { id: "req", label: "Request Created", status: "completed" as const },
      {
        id: "assign",
        label: "Vehicle Assigned",
        status: assigned ? ("completed" as const) : ("current" as const),
      },
      {
        id: "transit",
        label: s === "Delayed" ? "Delayed in Transit" : "In Transit",
        status: completed
          ? ("completed" as const)
          : inTransit
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "done",
        label: "Completed",
        status: completed ? ("completed" as const) : ("upcoming" as const),
      },
    ];
  }, [request?.status]);

  if (!isLoaded) {
    return (
      <PageContainer>
        <LoadingState message="Loading transport request..." />
      </PageContainer>
    );
  }

  if (!request) {
    return (
      <PageContainer>
        <EmptyState
          title="Transport request not found"
          description={`Request "${reqId}" could not be located.`}
          actionLabel="Back to Transport"
          onAction={() => router.push("/operations/transport")}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={`${request.requestNumber} • ${request.requiredVehicleType}`}
        subtitle={`${request.pickupLocation} → ${request.destinationLocation}`}
        statusBadge={
          <div className="flex items-center gap-2">
            <StatusBadge status={request.status} />
            <Badge
              variant={
                request.priority === "Critical" || request.priority === "Urgent"
                  ? "danger"
                  : "default"
              }
            >
              {request.priority} Priority
            </Badge>
          </div>
        }
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Transport", href: "/operations/transport" },
          { label: request.requestNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/transport")}
            >
              Back
            </Button>
            <Button variant="outline" size="sm" icon={Edit} onClick={() => openRequestModal(request)}>
              Edit
            </Button>
            {request.status === "Pending Assignment" && (
              <Button
                variant="primary"
                size="sm"
                icon={UserCheck}
                onClick={() => openAssignModal(request)}
              >
                Assign Vehicle & Driver
              </Button>
            )}
            {matchingTrip && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Truck}
                  onClick={() => openStatusModal(matchingTrip)}
                >
                  Update Trip Status
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Plus}
                  onClick={() => openExpenseModal(matchingTrip)}
                >
                  Add Expense
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={AlertTriangle}
                  onClick={() => openDelayModal(matchingTrip)}
                >
                  Flag Delay
                </Button>
              </>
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
          { id: "assignment", label: "Driver & Vehicle", icon: Truck },
          {
            id: "expenses",
            label: "Expenses",
            count: matchingTrip?.expenses.length || 0,
            icon: DollarSign,
          },
          { id: "documents", label: "Documents", icon: FileText },
          { id: "timeline", label: "Timeline", icon: MapPin },
          {
            id: "activities",
            label: "Activity History",
            count: matchingTrip?.activities.length || 0,
            icon: History,
          },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Pickup & Delivery Route
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
                <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1.5">
                  <span className="text-[12px] font-medium text-[#64748B] block">Pickup Location</span>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">
                    {request.pickupLocation}
                  </p>
                  {request.pickupContactPerson && (
                    <p className="text-[12px] text-[#64748B]">
                      Contact: {request.pickupContactPerson}
                    </p>
                  )}
                  <p className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 pt-1">
                    Scheduled: {request.pickupDate} ({request.pickupTime})
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1.5">
                  <span className="text-[12px] font-medium text-[#64748B] block">
                    Delivery Location
                  </span>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">
                    {request.destinationLocation}
                  </p>
                  {request.destinationContactPerson && (
                    <p className="text-[12px] text-[#64748B]">
                      Contact: {request.destinationContactPerson}
                    </p>
                  )}
                  <p className="text-[12px] font-mono text-[#15803D] dark:text-emerald-400 pt-1">
                    Expected Delivery: {request.expectedDeliveryDate}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Cargo & Equipment Requirements
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Cargo Description</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {request.cargoDescription}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Weight</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {request.cargoWeightKg.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Vehicle Class</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {request.requiredVehicleType}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Min Capacity</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {request.requiredCapacityTonnes} T
                  </span>
                </div>
              </div>

              {request.specialInstructions && (
                <div className="p-3 rounded-lg bg-[#FFFBEB] dark:bg-amber-950/20 border border-[#FDE68A] dark:border-amber-900 text-[13px] text-[#B45309] dark:text-amber-300">
                  <strong>Instructions:</strong> {request.specialInstructions}
                </div>
              )}

              {matchingTrip?.delayReason && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-red-950/20 border border-[#FECACA] dark:border-red-900 text-[13px] text-[#B91C1C] dark:text-red-300">
                  <strong>Delay Reported:</strong> {matchingTrip.delayReason}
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
                    <span className="text-[12px] text-[#64748B] block">Operational Job</span>
                    <Link
                      href={`/operations/jobs/${request.jobId || request.jobNumber}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {request.jobNumber}
                    </Link>
                  </div>
                  <Link href={`/operations/jobs/${request.jobId || request.jobNumber}`}>
                    <Button variant="outline" size="xs">
                      Open
                    </Button>
                  </Link>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customer</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {request.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Shipment</span>
                  <Link
                    href={`/operations/shipments/${request.shipmentId}`}
                    className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    {request.shipmentNumber}
                  </Link>
                </div>
                {request.customsNumber && (
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Customs Release</span>
                    <Link
                      href={`/operations/customs/${request.customsId || request.customsNumber}`}
                      className="font-mono font-medium text-[#15803D] dark:text-emerald-400 hover:underline"
                    >
                      {request.customsNumber} ({request.customsStatus})
                    </Link>
                  </div>
                )}
                {request.containerNumbers.length > 0 && (
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Containers</span>
                    <span className="font-mono text-[#172033] dark:text-slate-100">
                      {request.containerNumbers.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-5 space-y-2.5">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Handoff Links
              </h2>
              <Link href="/warehouse/grn" className="block">
                <Button variant="outline" size="sm" className="w-full justify-start" icon={Boxes}>
                  Receive at Warehouse (GRN)
                </Button>
              </Link>
              <Link href="/operations/delivery" className="block">
                <Button variant="outline" size="sm" className="w-full justify-start" icon={Truck}>
                  Delivery & POD Verification
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "assignment" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Assigned Vehicle, Driver & Carrier
            </h2>
            {request.status === "Pending Assignment" && (
              <Button
                variant="primary"
                size="sm"
                icon={UserCheck}
                onClick={() => openAssignModal(request)}
              >
                Assign Now
              </Button>
            )}
          </div>

          {request.assignedVehicleNumber ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
              <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1.5">
                <span className="text-[12px] text-[#64748B] block">Vehicle</span>
                <p className="font-mono font-semibold text-[15px] text-[#172033] dark:text-slate-100">
                  {request.assignedVehicleNumber}
                </p>
                <p className="text-[#64748B]">{request.requiredVehicleType}</p>
              </div>
              <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1.5">
                <span className="text-[12px] text-[#64748B] block">Driver</span>
                <p className="font-semibold text-[15px] text-[#172033] dark:text-slate-100">
                  {request.assignedDriverName}
                </p>
                <p className="text-[#64748B]">
                  {matchingTrip?.driverPhone || "+91 98700 12345"} • HMV
                </p>
              </div>
              <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1.5">
                <span className="text-[12px] text-[#64748B] block">Transport Vendor</span>
                <p className="font-semibold text-[15px] text-[#172033] dark:text-slate-100">
                  {request.assignedVendorName}
                </p>
                <p className="text-[#64748B] font-mono">{request.assignedVendorId}</p>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No vehicle or driver assigned"
              description="Assign an available truck and commercial driver to dispatch this request."
              actionLabel="Assign Vehicle & Driver"
              onAction={() => openAssignModal(request)}
            />
          )}
        </Card>
      )}

      {activeTab === "expenses" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Trip Expenses & Cost Summary
            </h2>
            {matchingTrip && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => openExpenseModal(matchingTrip)}
              >
                Add Expense
              </Button>
            )}
          </div>

          {matchingTrip ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40">
                  <span className="text-[12px] text-[#64748B] block">Estimated Cost</span>
                  <span className="text-[18px] font-semibold font-mono text-[#172033] dark:text-slate-100">
                    {matchingTrip.currency} {matchingTrip.estimatedCost.toLocaleString()}
                  </span>
                </div>
                <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40">
                  <span className="text-[12px] text-[#64748B] block">Actual Cost</span>
                  <span className="text-[18px] font-semibold font-mono text-[#172033] dark:text-slate-100">
                    {matchingTrip.currency} {matchingTrip.actualCost.toLocaleString()}
                  </span>
                </div>
                <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40">
                  <span className="text-[12px] text-[#64748B] block">Variance</span>
                  <span
                    className={`text-[18px] font-semibold font-mono ${
                      matchingTrip.actualCost > matchingTrip.estimatedCost
                        ? "text-[#B45309]"
                        : "text-[#15803D]"
                    }`}
                  >
                    {matchingTrip.currency}{" "}
                    {(matchingTrip.actualCost - matchingTrip.estimatedCost).toLocaleString()}
                  </span>
                </div>
              </div>

              {matchingTrip.expenses.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
                  {matchingTrip.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3.5 flex items-center justify-between gap-4 text-[13px]"
                    >
                      <div>
                        <p className="font-medium text-[#172033] dark:text-slate-100">
                          {exp.category}
                        </p>
                        <p className="text-[12px] text-[#64748B]">{exp.description}</p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                          By {exp.createdBy} on {exp.expenseDate}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 shrink-0">
                        {exp.currency} {exp.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No expenses recorded"
                  description="Log fuel, toll, parking, or driver allowance expenses for this trip."
                  actionLabel="Add Expense"
                  onAction={() => openExpenseModal(matchingTrip)}
                />
              )}
            </div>
          ) : (
            <EmptyState
              title="Trip not yet dispatched"
              description="Assign a vehicle and driver first to track trip expenses."
              actionLabel="Assign Vehicle"
              onAction={() => openAssignModal(request)}
            />
          )}
        </Card>
      )}

      {activeTab === "documents" && <DocumentCompletenessWidget jobId={request.jobId} />}

      {activeTab === "timeline" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Trip Execution Milestones
          </h2>
          {matchingTrip ? (
            <Timeline
              events={matchingTrip.milestones.map((m) => ({
                id: m.id,
                title: m.title,
                description: m.completedBy ? `Completed by ${m.completedBy}` : "Pending",
                timestamp: m.timestamp || "Scheduled",
                completed: m.status === "Completed",
              }))}
            />
          ) : (
            <EmptyState
              title="No trip timeline available"
              description="Timeline milestones are initialized once the vehicle is dispatched."
            />
          )}
        </Card>
      )}

      {activeTab === "activities" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Activity History
          </h2>
          {matchingTrip?.activities.length ? (
            <Timeline
              events={matchingTrip.activities.map((act) => ({
                id: act.id,
                title: act.title,
                description: `${act.description} (by ${act.performedBy})`,
                timestamp: act.timestamp,
                completed: true,
              }))}
            />
          ) : (
            <EmptyState
              title="No activity recorded"
              description="Status changes, delays, and expense events will appear here."
            />
          )}
        </Card>
      )}

      <TransportRequestModal
        isOpen={isRequestModalOpen}
        onClose={closeRequestModal}
        request={selectedRequest}
      />
      <AssignTransportModal
        isOpen={isAssignModalOpen}
        onClose={closeAssignModal}
        request={selectedRequest}
      />
      <TransportStatusModal
        isOpen={isStatusModalOpen}
        onClose={closeStatusModal}
        trip={selectedTrip}
      />
      <TransportDelayModal
        isOpen={isDelayModalOpen}
        onClose={closeDelayModal}
        trip={selectedTrip}
      />
      <TransportExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={closeExpenseModal}
        trip={selectedTrip}
      />
    </PageContainer>
  );
}
