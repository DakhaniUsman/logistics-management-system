"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { ProofOfDelivery } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { PodVerifyModal } from "@/components/delivery/pod-verify-modal";
import {
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Clock,
} from "lucide-react";

export default function PODVerificationQueuePage() {
  const router = useRouter();
  const {
    pods,
    isLoading,
    fetchPODs,
    isPodVerifyModalOpen,
    openPodVerifyModal,
    closePodVerifyModal,
    selectedPOD,
  } = useDeliveryStore();

  useEffect(() => {
    fetchPODs();
  }, [fetchPODs]);

  const verifiedCount = pods.filter((p) => p.status === "Verified").length;
  const underVerificationCount = pods.filter(
    (p) => p.status === "Under Verification" || p.status === "Captured"
  ).length;
  const rejectedCount = pods.filter((p) => p.status === "Rejected").length;

  const columns: TableColumn<ProofOfDelivery>[] = [
    {
      key: "podNumber",
      header: "POD Reference",
      sortable: true,
      render: (pod) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100 block">
            {pod.podNumber}
          </span>
          <Link
            href={`/operations/delivery/${pod.deliveryId}`}
            onClick={(e) => e.stopPropagation()}
            className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {pod.deliveryNumber}
          </Link>
        </div>
      ),
    },
    {
      key: "recipientName",
      header: "Recipient",
      render: (pod) => (
        <div className="space-y-0.5 text-[13px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">
            {pod.recipientName}
          </p>
          <p className="text-[12px] text-[#64748B]">{pod.recipientDesignation}</p>
        </div>
      ),
    },
    {
      key: "receivedDate",
      header: "Received",
      render: (pod) => (
        <div className="text-[12px] font-mono">
          <p className="text-[#172033] dark:text-slate-100">{pod.receivedDate}</p>
          <p className="text-[#64748B]">{pod.receivedTime}</p>
        </div>
      ),
    },
    {
      key: "deliveredQuantity",
      header: "Quantities",
      render: (pod) => (
        <div className="text-[12px] font-mono space-y-0.5">
          <p className="text-[#172033] dark:text-slate-100">
            {pod.deliveredQuantity} / {pod.expectedQuantity}
          </p>
          {(pod.shortQuantity > 0 || pod.damagedQuantity > 0) && (
            <p className="text-[#B45309]">
              Short {pod.shortQuantity} • Damaged {pod.damagedQuantity}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "condition",
      header: "Condition",
      render: (pod) => (
        <Badge variant={pod.condition === "Good Condition" ? "success" : "warning"}>
          {pod.condition}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (pod) => (
        <Badge
          variant={
            pod.status === "Verified"
              ? "success"
              : pod.status === "Rejected"
              ? "danger"
              : "warning"
          }
        >
          {pod.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Action",
      render: (pod) =>
        pod.status !== "Verified" ? (
          <Button
            variant="primary"
            size="xs"
            icon={ShieldCheck}
            onClick={(e) => {
              e.stopPropagation();
              openPodVerifyModal(pod);
            }}
          >
            Verify
          </Button>
        ) : (
          <Button
            variant="outline"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/operations/delivery/${pod.deliveryId}`);
            }}
          >
            View Delivery
          </Button>
        ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Proof of Delivery Verification"
        subtitle="Audit captured recipient signatures, quantities, and delivery photos to close out orders."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Delivery & POD", href: "/operations/delivery" },
          { label: "POD Queue" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/delivery")}
            >
              Back
            </Button>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => fetchPODs()}>
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Total PODs" value={pods.length} icon={FileCheck} />
        <MetricCard
          title="Pending Verification"
          value={underVerificationCount}
          icon={Clock}
        />
        <MetricCard title="Verified" value={verifiedCount} icon={ShieldCheck} />
        <MetricCard title="Rejected" value={rejectedCount} icon={AlertTriangle} />
      </div>

      {pods.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="No POD records yet"
            description="Captured Proofs of Delivery from drivers will appear here for sign-off."
            actionLabel="Go to Deliveries"
            onAction={() => router.push("/operations/delivery")}
          />
        </Card>
      ) : (
        <DataTable
          data={pods}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search POD #, delivery #, or recipient..."
          searchKey={(p) => `${p.podNumber} ${p.deliveryNumber} ${p.recipientName}`}
          onRowClick={(pod) => router.push(`/operations/delivery/${pod.deliveryId}`)}
        />
      )}

      <PodVerifyModal
        isOpen={isPodVerifyModalOpen}
        onClose={closePodVerifyModal}
        pod={selectedPOD}
      />
    </PageContainer>
  );
}
