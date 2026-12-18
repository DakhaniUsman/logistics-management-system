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
import { Timeline } from "@/components/ui/timeline";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { JobStatus, JobPriority } from "@/types/job";
import { useJobStore } from "@/store/use-job-store";
import { useBookingStore } from "@/store/use-booking-store";
import { useCustomsStore } from "@/store/use-customs-store";
import { useTransportStore } from "@/store/use-transport-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useGSTStore } from "@/store/use-gst-store";
import { extractBillableChargesForJob } from "@/lib/gst/job-billing";
import { formatPaise } from "@/lib/gst/validators";
import { useContainers } from "@/hooks/use-containers";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import { formatCurrency } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  UserCheck,
  DollarSign,
  Building2,
  Calendar,
  Plus,
  Ship,
  Truck,
  ShieldCheck,
  CheckSquare,
  Square,
  ExternalLink,
  Receipt,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

export default function JobDetailPage() {
  const params = useParams();
  const jobId = (params.id as string) || "JOB-2026-00001";

  const { jobs, updateJobStatus, assignJob, closeJob, addJobTask, toggleTaskStatus, addJobActivity } =
    useJobStore();

  const job =
    jobs.find(
      (j) =>
        j.id.toLowerCase() === jobId.toLowerCase() ||
        (j.jobNumber || j.jobNo || "").toLowerCase() === jobId.toLowerCase()
    ) || jobs[0];

  const { bookings } = useBookingStore();
  const { shipments } = useShipmentStore();
  const { declarations, getCustomsForJob } = useCustomsStore();
  const { trips, getTransportForJob } = useTransportStore();
  const { quotations } = useQuotationStore();
  const { invoices, activeOrgId } = useGSTStore();
  const { data: allContainers = [] } = useContainers({});

  const jobBookings = job
    ? bookings.filter(
        (b) =>
          b.jobId.toLowerCase() === job.id.toLowerCase() ||
          b.jobId.toLowerCase() === (job.jobNumber || "").toLowerCase()
      )
    : [];

  const matchingShipment = job
    ? shipments.find(
        (s) =>
          s.jobId.toLowerCase() === job.id.toLowerCase() ||
          s.jobNumber?.toLowerCase() === job.jobNumber?.toLowerCase()
      )
    : undefined;

  const jobContainers = job
    ? allContainers.filter(
        (c) =>
          c.jobId?.toLowerCase() === job.id.toLowerCase() ||
          jobBookings.some((b) => b.id === c.bookingId)
      )
    : [];

  const jobCustoms = job ? getCustomsForJob(job.id) : [];
  const activeCustoms = jobCustoms[0];
  const jobTransport = job ? getTransportForJob(job.id) : [];
  const activeTransport = jobTransport[0];

  const jobInvoices = job
    ? invoices.filter(
        (inv) =>
          inv.organizationId === activeOrgId &&
          inv.direction === "Sales" &&
          (inv.linkedJobId === job.id ||
            inv.linkedJobNumber === (job.jobNumber || job.jobNo))
      )
    : [];

  const jobBillableCharges = job
    ? extractBillableChargesForJob({
        job,
        quotations,
        shipments,
        customsDeclarations: declarations || [],
        transportTrips: trips,
        existingInvoices: invoices.filter((inv) => inv.organizationId === activeOrgId),
      })
    : [];

  const [activeTab, setActiveTab] = useState("overview");
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<JobStatus>(job?.status || "Active");
  const [statusNote, setStatusNote] = useState("");
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [assignedLead, setAssignedLead] = useState<string>(job?.assignedTo || "Vikram Mehta");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    assignedTo: job?.assignedTo || "Vikram Mehta",
    priority: "High" as JobPriority,
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
  });
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [activityForm, setActivityForm] = useState({ title: "", description: "" });

  if (!job) {
    return (
      <PageContainer>
        <Card className="p-8 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#172033] dark:text-slate-100">Job not found</p>
          <Link href="/operations/jobs">
            <Button variant="outline" size="sm">
              Back to Jobs
            </Button>
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const activityEvents = (job.activities || []).map((a) => ({
    id: a.id,
    title: a.title,
    description: `${a.description} • By ${a.performedBy}`,
    timestamp: a.timestamp,
    completed: true,
  }));

  const handleStatusChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateJobStatus(job.id, newStatus, statusNote);
    toast.success(`Updated status of ${job.jobNumber} to ${newStatus}`);
    setIsStatusDialogOpen(false);
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    assignJob(job.id, assignedLead, "Freight Operations");
    toast.success(`Assigned ${job.jobNumber} to ${assignedLead}`);
    setIsAssignDialogOpen(false);
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addJobTask(job.id, {
      title: taskForm.title,
      description: taskForm.description,
      assignedTo: taskForm.assignedTo,
      priority: taskForm.priority,
      dueDate: taskForm.dueDate,
      status: "Pending",
    });
    toast.success(`Added task "${taskForm.title}"`);
    setIsTaskModalOpen(false);
    setTaskForm({ ...taskForm, title: "", description: "" });
  };

  const handleAddActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addJobActivity(job.id, activityForm.title, activityForm.description, "Note");
    toast.success("Activity logged");
    setIsActivityModalOpen(false);
    setActivityForm({ title: "", description: "" });
  };

  const handleCloseJobAction = () => {
    closeJob(job.id, "Operational fulfillment complete.");
    toast.success(`Completed Job ${job.jobNumber}`);
  };

  const progressSteps = [
    {
      id: "booking",
      label: "Booking",
      status: (jobBookings.length > 0 ? "completed" : "current") as "completed" | "current" | "upcoming",
    },
    {
      id: "shipment",
      label: "Shipment",
      status: (matchingShipment ? "completed" : jobBookings.length > 0 ? "current" : "upcoming") as
        | "completed"
        | "current"
        | "upcoming",
    },
    {
      id: "customs",
      label: "Customs",
      status: (activeCustoms?.status === "Cleared" || activeCustoms?.status === "Released"
        ? "completed"
        : activeCustoms
        ? "current"
        : "upcoming") as "completed" | "current" | "upcoming",
    },
    {
      id: "transport",
      label: "Transport",
      status: (activeTransport?.status === "Completed"
        ? "completed"
        : activeTransport
        ? "current"
        : "upcoming") as "completed" | "current" | "upcoming",
    },
    {
      id: "completed",
      label: "Completed",
      status: (job.status === "Completed" ? "completed" : "upcoming") as "completed" | "current" | "upcoming",
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={`${job.jobNumber || job.jobNo || job.id} — ${job.customerName || "Customer"}`}
        subtitle={`${job.origin} → ${job.destination} • ${job.transportMode}`}
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Jobs", href: "/operations/jobs" },
          { label: job.jobNumber || job.jobNo || job.id },
        ]}
        statusBadge={
          <div className="flex items-center gap-2">
            <StatusBadge status={job.status} />
            <Badge variant={job.priority === "Urgent" ? "danger" : "warning"}>
              {job.priority} Priority
            </Badge>
          </div>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/finance/invoices/create?jobId=${job.id}`}>
              <Button variant="primary" size="sm" icon={Receipt}>
                Generate Invoice
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => setIsStatusDialogOpen(true)}>
              Update Status
            </Button>
            <Button variant="outline" size="sm" icon={UserCheck} onClick={() => setIsAssignDialogOpen(true)}>
              Assign
            </Button>
            {job.status !== "Completed" && (
              <Button variant="outline" size="sm" icon={CheckCircle2} onClick={handleCloseJobAction}>
                Complete Job
              </Button>
            )}
          </div>
        }
      />

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Customer"
          value={job.customerName || "Customer"}
          subtitle={job.contactName}
          icon={Building2}
        />
        <MetricCard
          title="Est. Revenue"
          value={formatCurrency(job.estimatedRevenue || 0)}
          subtitle={`Est. Cost: ${formatCurrency(job.estimatedCost || 0)}`}
          icon={DollarSign}
        />
        <MetricCard
          title="Expected Delivery"
          value={job.requiredDeliveryDate || "TBD"}
          subtitle={`Pickup: ${job.pickupDate || "TBD"}`}
          icon={Calendar}
        />
        <MetricCard
          title="Responsible Operator"
          value={job.assignedTo || "Unassigned"}
          subtitle={job.assignedDepartment}
          icon={UserCheck}
        />
      </div>

      {/* Stage Progress */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
            Execution Progress
          </span>
          <span className="text-[12px] text-[#64748B]">{job.serviceType}</span>
        </div>
        <ProgressIndicator steps={progressSteps} />
      </Card>

      {/* Standardized 7 Tabs */}
      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "shipments", label: "Shipments & Bookings", count: jobBookings.length + (matchingShipment ? 1 : 0) },
              { id: "containers", label: "Containers", count: jobContainers.length },
              { id: "customs", label: "Customs", count: jobCustoms.length },
              { id: "transport", label: "Transport", count: jobTransport.length },
              { id: "documents", label: "Documents", count: (job.documents || []).length },
              { id: "billing", label: "Billing & GST", count: jobInvoices.length },
              { id: "tasks", label: "Tasks & Activity", count: (job.tasks || []).length + (job.activities || []).length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5">
          {/* 1. Overview */}
          {activeTab === "overview" && (
            <div className="space-y-5 text-[13px]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Cargo</span>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">{job.cargoDescription}</p>
                  <p className="text-[12px] text-[#64748B]">
                    {job.quantity} {job.quantityUnit} {job.containerType ? `(${job.containerType})` : ""}
                  </p>
                </div>

                <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Route</span>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">
                    {job.origin} ({job.originCountry})
                  </p>
                  <p className="text-[12px] text-[#2563EB] font-medium">
                    → {job.destination} ({job.destinationCountry})
                  </p>
                </div>

                <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Handling Notes</span>
                  <p className="text-[#172033] dark:text-slate-200">
                    {job.specialRequirements || "Standard logistics handling."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
                  <span className="text-[12px] text-[#64748B] block">Source Quotation</span>
                  {job.quotationId ? (
                    <Link
                      href={`/sales/quotations/${job.quotationId}`}
                      className="font-mono font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{job.quotationNumber}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="text-[#64748B]">Direct Operational Entry</span>
                  )}
                  <p className="text-[12px] text-[#64748B]">
                    Payment Terms: <strong className="text-[#172033] dark:text-slate-200">{job.paymentTerms}</strong> •
                    Incoterm: <strong className="text-[#172033] dark:text-slate-200">{job.incoterm}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
                  <span className="text-[12px] text-[#64748B] block">Financial Summary</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Revenue</span>
                    <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                      {formatCurrency(job.estimatedRevenue || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Est. Profit</span>
                    <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">
                      {formatCurrency((job.estimatedRevenue || 0) - (job.estimatedCost || 0))} (
                      {(job.expectedMarginPercentage || 20).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Shipments & Bookings */}
          {activeTab === "shipments" && (
            <div className="space-y-5 text-[13px]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
                <div>
                  <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                    Shipment & Carrier Bookings
                  </h3>
                  <p className="text-[12px] text-[#64748B]">
                    Manage the parent shipment file and carrier space allocations for this job.
                  </p>
                </div>
                {matchingShipment ? (
                  <Link href={`/operations/bookings/create?shipmentId=${matchingShipment.id}`}>
                    <Button variant="primary" size="xs" icon={Plus}>
                      Create Booking
                    </Button>
                  </Link>
                ) : (
                  <Link href={`/operations/shipments/create?jobId=${job.id}`}>
                    <Button variant="primary" size="xs" icon={Plus}>
                      Create Shipment
                    </Button>
                  </Link>
                )}
              </div>

              {matchingShipment && (
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Ship className="w-4 h-4 text-[#2563EB]" />
                      <Link
                        href={`/operations/shipments/${matchingShipment.id}`}
                        className="font-mono font-semibold text-[#2563EB] hover:underline"
                      >
                        {matchingShipment.shipmentNumber}
                      </Link>
                      <StatusBadge status={matchingShipment.status} />
                    </div>
                    <p className="text-[12px] text-[#64748B]">
                      {matchingShipment.transportMode} • {matchingShipment.carrierName || "Carrier TBD"} • ETA{" "}
                      {matchingShipment.eta}
                    </p>
                  </div>
                  <Link href={`/operations/shipments/${matchingShipment.id}`}>
                    <Button variant="outline" size="xs" icon={ArrowRight} iconPosition="right">
                      Open Shipment
                    </Button>
                  </Link>
                </div>
              )}

              {jobBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {jobBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                            {b.bookingNumber}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="text-[12px] text-[#64748B]">
                          Carrier: <strong className="text-[#172033] dark:text-slate-200">{b.carrierName}</strong>
                        </p>
                        <p className="text-[12px] text-[#64748B]">
                          Ref: {b.bookingReference || "Pending"} • ETD {b.etd} / ETA {b.eta}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex justify-end">
                        <Link href={`/operations/bookings/${b.id}`}>
                          <Button variant="ghost" size="xs" icon={ArrowRight} iconPosition="right">
                            View Booking
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">
                  No carrier bookings linked to this job yet.
                </p>
              )}
            </div>
          )}

          {/* 3. Containers */}
          {activeTab === "containers" && (
            <div className="space-y-4 text-[13px]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                  Assigned Containers ({jobContainers.length})
                </h3>
                <Link href="/operations/containers/create">
                  <Button variant="outline" size="xs" icon={Plus}>
                    Register Container
                  </Button>
                </Link>
              </div>
              {jobContainers.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  {jobContainers.map((c) => (
                    <div key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <Link
                          href={`/operations/containers/${c.id}`}
                          className="font-mono font-semibold text-[#2563EB] hover:underline"
                        >
                          {c.containerNumber}
                        </Link>
                        <p className="text-[12px] text-[#64748B]">
                          {c.containerSize} {c.containerType} • Seal: {c.sealNumber || "Unsealed"} •{" "}
                          {c.currentLocation}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">
                  No containers assigned to this job yet.
                </p>
              )}
            </div>
          )}

          {/* 4. Customs */}
          {activeTab === "customs" && (
            <div className="space-y-4 text-[13px]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                  Customs Declarations ({jobCustoms.length})
                </h3>
                <Link href="/operations/customs/create">
                  <Button variant="outline" size="xs" icon={Plus}>
                    New Declaration
                  </Button>
                </Link>
              </div>
              {jobCustoms.length > 0 ? (
                <div className="space-y-3">
                  {jobCustoms.map((dec) => (
                    <div
                      key={dec.id}
                      className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                          <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                            {dec.declarationNumber}
                          </span>
                          <StatusBadge status={dec.status} />
                        </div>
                        <p className="text-[12px] text-[#64748B]">
                          {dec.customsType} • {dec.customsOffice} • Duty: {dec.currency}{" "}
                          {dec.totalPayable.toLocaleString()}
                        </p>
                      </div>
                      <Link href={`/operations/customs/${dec.id}`}>
                        <Button variant="outline" size="xs" icon={ArrowRight} iconPosition="right">
                          Open Customs
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">
                  No customs declaration filed for this job yet.
                </p>
              )}
            </div>
          )}

          {/* 5. Transport */}
          {activeTab === "transport" && (
            <div className="space-y-4 text-[13px]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                  Transport Requests ({jobTransport.length})
                </h3>
                <Link href="/operations/transport/create">
                  <Button variant="outline" size="xs" icon={Plus}>
                    Request Transport
                  </Button>
                </Link>
              </div>
              {jobTransport.length > 0 ? (
                <div className="space-y-3">
                  {jobTransport.map((tr) => (
                    <div
                      key={tr.id}
                      className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-[#2563EB]" />
                          <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                            {tr.requestNumber}
                          </span>
                          <StatusBadge status={tr.status} />
                        </div>
                        <p className="text-[12px] text-[#64748B]">
                          {tr.pickupLocation} → {tr.destinationLocation}
                        </p>
                        {tr.assignedVehicleNumber && (
                          <p className="text-[12px] font-mono text-[#64748B]">
                            Vehicle: {tr.assignedVehicleNumber} ({tr.assignedDriverName})
                          </p>
                        )}
                      </div>
                      <Link href={`/operations/transport/${tr.id}`}>
                        <Button variant="outline" size="xs" icon={ArrowRight} iconPosition="right">
                          Open Transport
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">
                  No road transport request created for this job yet.
                </p>
              )}
            </div>
          )}

          {/* 6. Documents */}
          {activeTab === "documents" && <DocumentCompletenessWidget jobId={job.id} />}

          {/* 7. Tasks & Activity */}
          {activeTab === "tasks" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-[13px]">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                  <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                    Tasks ({(job.tasks || []).length})
                  </h3>
                  <Button variant="outline" size="xs" icon={Plus} onClick={() => setIsTaskModalOpen(true)}>
                    Add Task
                  </Button>
                </div>

                {(job.tasks || []).length > 0 ? (
                  <div className="space-y-2">
                    {(job.tasks || []).map((task) => (
                      <div
                        key={task.id}
                        className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleTaskStatus(job.id, task.id)}
                            className="text-[#2563EB] cursor-pointer shrink-0"
                            aria-label={`Toggle ${task.title}`}
                          >
                            {task.status === "Completed" ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-[#94A3B8]" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <span
                              className={`font-medium text-[#172033] dark:text-slate-100 block truncate ${
                                task.status === "Completed" ? "line-through text-[#64748B] dark:text-slate-400" : ""
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="text-[12px] text-[#64748B]">
                              {task.assignedTo} • Due {task.dueDate}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={task.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#64748B] py-4 text-center">No tasks assigned yet.</p>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                  <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                    Activity Log ({activityEvents.length})
                  </h3>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Plus}
                    onClick={() => setIsActivityModalOpen(true)}
                  >
                    Log Note
                  </Button>
                </div>
                <Timeline events={activityEvents} />
              </div>
            </div>
          )}

          {/* Billing & GST Sync Tab */}
          {activeTab === "billing" && (
            <div className="space-y-5 text-[13px]">
              <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#172033] dark:text-slate-100">
                    Customer GST Billing & Duplicate Guard
                  </h3>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    Internal job costs are automatically excluded. Previously billed items are locked unless authorized.
                  </p>
                </div>
                <Link href={`/finance/invoices/create?jobId=${job.id}`}>
                  <Button variant="primary" size="xs" icon={Receipt}>
                    Generate Invoice for Job
                  </Button>
                </Link>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-[#172033] dark:text-slate-100">
                  Billable Operational Charges ({jobBillableCharges.length})
                </h4>
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  {jobBillableCharges.map((ch) => (
                    <div key={ch.chargeKey} className="p-3 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-medium text-[#172033] dark:text-slate-100 block">
                          {ch.description}
                        </span>
                        <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
                          SAC {ch.hsnSacCode} • GST {ch.defaultGstRate}% • {ch.chargeCategory}
                        </span>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 block">
                          {formatPaise(ch.ratePaise * ch.quantity)}
                        </span>
                        {ch.alreadyBilledInvoiceNumber ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#15803D] dark:text-emerald-400 font-medium">
                            <Lock className="w-3 h-3" /> Billed on {ch.alreadyBilledInvoiceNumber}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#B45309] dark:text-amber-400 font-medium">
                            Ready to Bill
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-[#172033] dark:text-slate-100">
                  Linked GST Sales Invoices ({jobInvoices.length})
                </h4>
                {jobInvoices.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {jobInvoices.map((inv) => (
                      <Link
                        key={inv.id}
                        href={`/finance/invoices/${inv.id}`}
                        className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex items-center justify-between transition-colors"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 block">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                            {inv.invoiceDate} • Paid {formatPaise(inv.paidAmountPaise, inv.currency)}
                          </span>
                        </div>
                        <div className="text-right space-y-1">
                          <span className="font-mono font-semibold block">
                            {formatPaise(inv.grandTotalPaise, inv.currency)}
                          </span>
                          <StatusBadge status={inv.status} />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    No GST invoices generated for this Job yet.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Dialogs */}
      <Dialog
        isOpen={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        title="Update Job Status"
        description={`Change status for ${job.jobNumber}`}
      >
        <form onSubmit={handleStatusChangeSubmit} className="space-y-4">
          <Select
            label="Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as JobStatus)}
            options={[
              { label: "Active", value: "Active" },
              { label: "In Progress", value: "In Progress" },
              { label: "On Hold", value: "On Hold" },
              { label: "Delayed", value: "Delayed" },
              { label: "Completed", value: "Completed" },
              { label: "Cancelled", value: "Cancelled" },
            ]}
          />
          <Input
            label="Note"
            placeholder="Reason or milestone update..."
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Update Status
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={isAssignDialogOpen}
        onClose={() => setIsAssignDialogOpen(false)}
        title="Reassign Operator"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <Select
            label="Operations Lead"
            value={assignedLead}
            onChange={(e) => setAssignedLead(e.target.value)}
            options={[
              { label: "Vikram Mehta (Air Freight)", value: "Vikram Mehta" },
              { label: "Siddharth Rao (Ocean Export)", value: "Siddharth Rao" },
              { label: "Neha Kapoor (Customs)", value: "Neha Kapoor" },
              { label: "Amit Patel (Transport)", value: "Amit Patel" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Assignment
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="Add Job Task">
        <form onSubmit={handleAddTaskSubmit} className="space-y-4">
          <Input
            label="Title"
            required
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
          />
          <Input
            label="Description"
            value={taskForm.description}
            onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assigned To"
              value={taskForm.assignedTo}
              onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
              options={[
                { label: "Vikram Mehta", value: "Vikram Mehta" },
                { label: "Siddharth Rao", value: "Siddharth Rao" },
                { label: "Neha Kapoor", value: "Neha Kapoor" },
              ]}
            />
            <Input
              label="Due Date"
              type="date"
              required
              value={taskForm.dueDate}
              onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Task
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={isActivityModalOpen}
        onClose={() => setIsActivityModalOpen(false)}
        title="Log Operational Note"
      >
        <form onSubmit={handleAddActivitySubmit} className="space-y-4">
          <Input
            label="Title"
            required
            value={activityForm.title}
            onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
          />
          <Input
            label="Details"
            required
            value={activityForm.description}
            onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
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
