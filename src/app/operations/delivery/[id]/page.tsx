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
import { Delivery, ProofOfDelivery } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { CreateDeliveryModal } from "@/components/delivery/create-delivery-modal";
import { DeliveryStatusModal } from "@/components/delivery/delivery-status-modal";
import { PodCaptureModal } from "@/components/delivery/pod-capture-modal";
import { PodVerifyModal } from "@/components/delivery/pod-verify-modal";
import { DeliveryDelayModal } from "@/components/delivery/delivery-delay-modal";
import { DeliveryFailureModal } from "@/components/delivery/delivery-failure-modal";
import {
  ArrowLeft,
  Truck,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Edit,
  PenTool,
  FileText,
  History,
  MapPin,
} from "lucide-react";

export default function DeliveryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const delId = params.id as string;

  const {
    deliveries,
    pods,
    getDeliveryById,
    getPODByDeliveryId,
    isCreateModalOpen,
    openCreateModal,
    closeCreateModal,
    isStatusModalOpen,
    openStatusModal,
    closeStatusModal,
    isPodCaptureModalOpen,
    openPodCaptureModal,
    closePodCaptureModal,
    isPodVerifyModalOpen,
    openPodVerifyModal,
    closePodVerifyModal,
    isDelayModalOpen,
    openDelayModal,
    closeDelayModal,
    isFailureModalOpen,
    openFailureModal,
    closeFailureModal,
    selectedDelivery,
    selectedPOD,
  } = useDeliveryStore();

  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [pod, setPod] = useState<ProofOfDelivery | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const loadData = async () => {
      const d = await getDeliveryById(delId);
      setDelivery(d);
      if (d) {
        const p = await getPODByDeliveryId(d.id);
        setPod(p);
      }
      setIsLoaded(true);
    };
    loadData();
  }, [delId, deliveries, pods, getDeliveryById, getPODByDeliveryId]);

  const progressSteps = useMemo(() => {
    const s = delivery?.status || "Pending";
    const out = [
      "Out for Delivery",
      "Arriving",
      "Arrived",
      "Unloading",
      "Delivered",
      "POD Pending",
      "POD Verified",
      "Completed",
    ].includes(s);
    const delivered = ["Delivered", "POD Pending", "POD Verified", "Completed"].includes(s);
    const completed = s === "Completed" || s === "POD Verified";
    return [
      {
        id: "dispatch",
        label: "Assigned & Scheduled",
        status: out ? ("completed" as const) : ("current" as const),
      },
      {
        id: "out",
        label: s === "Failed" ? "Failed Attempt" : s === "Delayed" ? "Delayed" : "Out for Delivery",
        status: delivered
          ? ("completed" as const)
          : out
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "pod",
        label: "Delivered / POD Pending",
        status: completed
          ? ("completed" as const)
          : delivered
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "completed",
        label: "Completed",
        status: completed ? ("completed" as const) : ("upcoming" as const),
      },
    ];
  }, [delivery?.status]);

  if (!isLoaded) {
    return (
      <PageContainer>
        <LoadingState message="Loading delivery details..." />
      </PageContainer>
    );
  }

  if (!delivery) {
    return (
      <PageContainer>
        <EmptyState
          title="Delivery not found"
          description={`Delivery order "${delId}" could not be found.`}
          actionLabel="Back to Delivery"
          onAction={() => router.push("/operations/delivery")}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={`${delivery.deliveryNumber} • ${delivery.customerName}`}
        subtitle={`${delivery.deliveryAddress}, ${delivery.deliveryCity} (${delivery.scheduledDate})`}
        statusBadge={
          <div className="flex items-center gap-2">
            <StatusBadge status={delivery.status} />
            <Badge variant={delivery.podStatus === "Verified" ? "success" : "warning"}>
              POD: {delivery.podStatus || "Pending"}
            </Badge>
          </div>
        }
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Delivery & POD", href: "/operations/delivery" },
          { label: delivery.deliveryNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/delivery")}
            >
              Back
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Edit}
              onClick={() => openCreateModal(delivery)}
            >
              Edit
            </Button>

            {delivery.status !== "Completed" && delivery.status !== "Delivered" && (
              <Button
                variant="primary"
                size="sm"
                icon={Truck}
                onClick={() => openStatusModal(delivery)}
              >
                Update Status
              </Button>
            )}

            {(delivery.status === "Delivered" || delivery.status === "POD Pending") && (
              <Button
                variant="primary"
                size="sm"
                icon={FileCheck}
                onClick={() => openPodCaptureModal(delivery)}
              >
                Capture POD
              </Button>
            )}

            {pod && pod.status === "Under Verification" && (
              <Button
                variant="primary"
                size="sm"
                icon={ShieldCheck}
                onClick={() => openPodVerifyModal(pod)}
              >
                Verify POD
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              icon={AlertTriangle}
              onClick={() => openDelayModal(delivery)}
            >
              Flag Delay
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={AlertOctagon}
              onClick={() => openFailureModal(delivery)}
            >
              Failure / Reschedule
            </Button>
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
          { id: "overview", label: "Overview", icon: MapPin },
          { id: "pod", label: "Proof of Delivery", count: pod ? 1 : 0, icon: PenTool },
          { id: "documents", label: "Documents", icon: FileText },
          { id: "timeline", label: "Timeline", icon: Truck },
          {
            id: "activities",
            label: "Activity History",
            count: delivery.activities.length,
            icon: History,
          },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Recipient & Destination Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Recipient Name</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {delivery.deliveryContactPerson}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Recipient Phone</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {delivery.deliveryContactPhone}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[12px] text-[#64748B] block">Delivery Address</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {delivery.deliveryAddress}, {delivery.deliveryCity}, {delivery.deliveryState}
                  </span>
                </div>
              </div>

              {delivery.deliveryInstructions && (
                <div className="p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[13px] text-[#1D4ED8] dark:text-blue-300">
                  <strong>Instructions:</strong> {delivery.deliveryInstructions}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Schedule & Cargo Handover
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Scheduled Date</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {delivery.scheduledDate}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Time Window</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {delivery.scheduledTimeWindow}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Attempt #</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    Attempt {delivery.attemptNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Cargo</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {delivery.cargoDescription}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Packages / Weight</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                    {delivery.packageCount} units • {delivery.cargoWeightKg.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Delivered At</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {delivery.actualDelivered || "Pending"}
                  </span>
                </div>
              </div>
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
                      href={`/operations/jobs/${delivery.jobId || delivery.jobNumber}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {delivery.jobNumber}
                    </Link>
                  </div>
                  <Link href={`/operations/jobs/${delivery.jobId || delivery.jobNumber}`}>
                    <Button variant="outline" size="xs">
                      Open Job
                    </Button>
                  </Link>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Vehicle & Driver</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-100 block">
                    {delivery.vehicleNumber || "MH 04 AB 1234"}
                  </span>
                  <span className="text-[12px] text-[#64748B]">
                    {delivery.driverName || "Assigned Driver"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Warehouse Dispatch</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100 block">
                    {delivery.dispatchNumber || "DSP-2026-00125"}
                  </span>
                  <span className="text-[12px] text-[#64748B]">
                    {delivery.warehouseName || "Warehouse Hub"}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "pod" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Proof of Delivery (POD)
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Recipient confirmation, shortages/damages, and e-signature record.
              </p>
            </div>
            {(delivery.status === "Delivered" || delivery.status === "POD Pending") && !pod && (
              <Button
                variant="primary"
                size="sm"
                icon={FileCheck}
                onClick={() => openPodCaptureModal(delivery)}
              >
                Capture POD
              </Button>
            )}
          </div>

          {pod ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">POD Number</span>
                  <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                    {pod.podNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Recipient</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {pod.recipientName} ({pod.recipientDesignation})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Received At</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {pod.receivedDate} {pod.receivedTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Cargo Condition</span>
                  <Badge variant={pod.condition === "Good Condition" ? "success" : "warning"}>
                    {pod.condition}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Delivered / Expected</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {pod.deliveredQuantity} / {pod.expectedQuantity}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
                    <PenTool className="w-4 h-4 text-[#2563EB]" />
                    Digital Signature
                  </span>
                  <Badge variant="success">Captured</Badge>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-[#64748B]">Document Ref</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {pod.documentNumber || `${pod.podNumber}.pdf`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Verified By</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {pod.verifiedBy || "Pending verification"}
                  </span>
                </div>
                {pod.remarks && (
                  <p className="text-[12px] text-[#64748B] pt-1">Notes: {pod.remarks}</p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No POD captured yet"
              description="Capture the recipient signature, delivered quantity, and cargo condition upon handover."
              actionLabel={
                delivery.status === "Delivered" || delivery.status === "POD Pending"
                  ? "Capture POD"
                  : undefined
              }
              onAction={
                delivery.status === "Delivered" || delivery.status === "POD Pending"
                  ? () => openPodCaptureModal(delivery)
                  : undefined
              }
            />
          )}
        </Card>
      )}

      {activeTab === "documents" && <DocumentCompletenessWidget jobId={delivery.jobId} />}

      {activeTab === "timeline" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Delivery Milestones
          </h2>
          <Timeline
            events={delivery.milestones.map((m) => ({
              id: m.id,
              title: m.title,
              description: m.timestamp ? `Completed at ${m.timestamp}` : "Pending",
              timestamp: m.timestamp || "Scheduled",
              completed: m.status === "Completed",
            }))}
          />
        </Card>
      )}

      {activeTab === "activities" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Activity History
          </h2>
          <Timeline
            events={delivery.activities.map((act) => ({
              id: act.id,
              title: act.title,
              description: `${act.description} (by ${act.performedBy})`,
              timestamp: act.timestamp,
              completed: true,
            }))}
          />
        </Card>
      )}

      <CreateDeliveryModal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        delivery={selectedDelivery}
      />
      <DeliveryStatusModal
        isOpen={isStatusModalOpen}
        onClose={closeStatusModal}
        delivery={selectedDelivery}
      />
      <PodCaptureModal
        isOpen={isPodCaptureModalOpen}
        onClose={closePodCaptureModal}
        delivery={selectedDelivery}
      />
      <PodVerifyModal
        isOpen={isPodVerifyModalOpen}
        onClose={closePodVerifyModal}
        pod={selectedPOD}
      />
      <DeliveryDelayModal
        isOpen={isDelayModalOpen}
        onClose={closeDelayModal}
        delivery={selectedDelivery}
      />
      <DeliveryFailureModal
        isOpen={isFailureModalOpen}
        onClose={closeFailureModal}
        delivery={selectedDelivery}
      />
    </PageContainer>
  );
}
