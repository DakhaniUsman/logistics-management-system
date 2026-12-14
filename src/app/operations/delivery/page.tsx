"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { Delivery, DeliveryStatus, PODStatus } from "@/types/delivery";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { CreateDeliveryModal } from "@/components/delivery/create-delivery-modal";
import { DeliveryStatusModal } from "@/components/delivery/delivery-status-modal";
import { PodCaptureModal } from "@/components/delivery/pod-capture-modal";
import { PodVerifyModal } from "@/components/delivery/pod-verify-modal";
import { DeliveryDelayModal } from "@/components/delivery/delivery-delay-modal";
import { DeliveryFailureModal } from "@/components/delivery/delivery-failure-modal";
import {
  Truck,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
} from "lucide-react";

export default function DeliveryDashboardPage() {
  const router = useRouter();
  const {
    deliveries,
    filters,
    isLoading,
    fetchDeliveries,
    setFilters,
    clearFilters,
    getDashboardKPIs,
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
    closePodVerifyModal,
    isDelayModalOpen,
    closeDelayModal,
    isFailureModalOpen,
    closeFailureModal,
    selectedDelivery,
    selectedPOD,
  } = useDeliveryStore();

  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  const kpis = getDashboardKPIs();

  const pendingDispatchCount = deliveries.filter((d) =>
    ["Pending", "Scheduled", "Ready for Dispatch"].includes(d.status)
  ).length;

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((del) => {
      if (
        activeTab === "dispatch" &&
        !["Pending", "Scheduled", "Ready for Dispatch"].includes(del.status)
      ) {
        return false;
      }
      if (
        activeTab === "transit" &&
        !["Out for Delivery", "Arriving", "Arrived", "Unloading"].includes(del.status)
      ) {
        return false;
      }
      if (
        activeTab === "pod" &&
        del.status !== "Delivered" &&
        del.status !== "POD Pending" &&
        del.podStatus !== "Under Verification"
      ) {
        return false;
      }
      if (activeTab === "exceptions" && del.status !== "Delayed" && del.status !== "Failed") {
        return false;
      }

      if (filters.status && filters.status !== "ALL" && del.status !== filters.status) return false;
      if (filters.podStatus && filters.podStatus !== "ALL" && del.podStatus !== filters.podStatus) {
        return false;
      }
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${del.deliveryNumber} ${del.jobNumber} ${del.shipmentNumber} ${
          del.customerName
        } ${del.deliveryCity} ${del.vehicleNumber || ""} ${del.driverName || ""} ${
          del.deliveryContactPerson
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deliveries, activeTab, filters]);

  const activeFilterCount = [
    Boolean(filters.search?.trim()),
    Boolean(filters.status && filters.status !== "ALL"),
    Boolean(filters.podStatus && filters.podStatus !== "ALL"),
  ].filter(Boolean).length;

  const columns: TableColumn<Delivery>[] = [
    {
      key: "deliveryNumber",
      header: "Delivery",
      sortable: true,
      render: (del) => (
        <div className="space-y-0.5">
          <Link
            href={`/operations/delivery/${del.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {del.deliveryNumber}
          </Link>
          <span className="text-[12px] text-[#64748B] font-mono block">{del.jobNumber}</span>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer & Destination",
      render: (del) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {del.customerName}
          </p>
          <p className="text-[12px] text-[#64748B]">
            {del.deliveryCity}, {del.deliveryState} • {del.deliveryContactPerson}
          </p>
        </div>
      ),
    },
    {
      key: "scheduledDate",
      header: "Schedule",
      sortable: true,
      render: (del) => (
        <div className="text-[12px] space-y-0.5">
          <p className="font-mono font-medium text-[#172033] dark:text-slate-100">
            {del.scheduledDate}
          </p>
          <p className="text-[#64748B] truncate max-w-[160px]">{del.scheduledTimeWindow}</p>
        </div>
      ),
    },
    {
      key: "vehicleNumber",
      header: "Driver & Vehicle",
      render: (del) => (
        <div className="text-[12px] space-y-0.5">
          <p className="font-mono font-medium text-[#172033] dark:text-slate-100">
            {del.vehicleNumber || "Pending"}
          </p>
          <p className="text-[#64748B]">{del.driverName || "Unassigned"}</p>
        </div>
      ),
    },
    {
      key: "podStatus",
      header: "POD Status",
      render: (del) => (
        <Badge
          variant={
            del.podStatus === "Verified"
              ? "success"
              : del.podStatus === "Under Verification"
              ? "info"
              : "warning"
          }
        >
          {del.podStatus || "Pending"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Delivery Status",
      sortable: true,
      render: (del) => <StatusBadge status={del.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (del) => {
        if (del.status === "Delivered" || del.status === "POD Pending") {
          return (
            <Button
              variant="primary"
              size="xs"
              icon={FileCheck}
              onClick={(e) => {
                e.stopPropagation();
                openPodCaptureModal(del);
              }}
            >
              Capture POD
            </Button>
          );
        }
        if (["Scheduled", "Out for Delivery", "Arrived", "Unloading"].includes(del.status)) {
          return (
            <Button
              variant="outline"
              size="xs"
              icon={Truck}
              onClick={(e) => {
                e.stopPropagation();
                openStatusModal(del);
              }}
            >
              Update
            </Button>
          );
        }
        return (
          <Button
            variant="outline"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/operations/delivery/${del.id}`);
            }}
          >
            Open
          </Button>
        );
      },
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Delivery & POD"
        subtitle="Manage last-mile dispatch, recipient handovers, and Proof of Delivery verification."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchDeliveries()}
            >
              Refresh
            </Button>
            <Link href="/operations/delivery/pod">
              <Button variant="outline" size="sm" icon={ShieldCheck}>
                POD Queue ({kpis.podPending})
              </Button>
            </Link>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openCreateModal(null)}>
              Schedule Delivery
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Pending Dispatch"
          value={pendingDispatchCount}
          subtitle="Scheduled for handover"
          icon={Truck}
          onClick={() => setActiveTab("dispatch")}
        />
        <MetricCard
          title="Out for Delivery"
          value={kpis.outForDelivery + kpis.arriving}
          subtitle="Active on customer routes"
          icon={Truck}
          onClick={() => setActiveTab("transit")}
        />
        <MetricCard
          title="POD Pending"
          value={kpis.podPending}
          subtitle="Awaiting signature / review"
          icon={FileCheck}
          href="/operations/delivery/pod"
        />
        <MetricCard
          title="Completed / Exceptions"
          value={`${kpis.deliveredToday} / ${kpis.delayed + kpis.failed}`}
          subtitle="Delivered vs delayed/failed"
          icon={kpis.delayed + kpis.failed > 0 ? AlertTriangle : CheckCircle2}
          onClick={() => setActiveTab(kpis.delayed + kpis.failed > 0 ? "exceptions" : "all")}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Deliveries", count: deliveries.length },
          { id: "dispatch", label: "Pending Dispatch", count: pendingDispatchCount },
          {
            id: "transit",
            label: "Out for Delivery",
            count: kpis.outForDelivery + kpis.arriving,
          },
          { id: "pod", label: "POD Capture / Verify", count: kpis.podPending },
          { id: "exceptions", label: "Delayed / Failed", count: kpis.delayed + kpis.failed },
        ]}
      />

      <div className="space-y-4">
        <FilterBar
          searchValue={filters.search || ""}
          onSearchChange={(val) => setFilters({ search: val })}
          searchPlaceholder="Search delivery #, job #, customer, city, driver, or vehicle..."
          activeFilterCount={activeFilterCount}
          onResetFilters={clearFilters}
          primaryFilters={
            <>
              <div className="w-full sm:w-44">
                <Select
                  value={filters.status || "ALL"}
                  onChange={(e) =>
                    setFilters({ status: e.target.value as DeliveryStatus | "ALL" })
                  }
                  options={[
                    { label: "All Statuses", value: "ALL" },
                    { label: "Scheduled", value: "Scheduled" },
                    { label: "Out for Delivery", value: "Out for Delivery" },
                    { label: "Arrived", value: "Arrived" },
                    { label: "Delivered", value: "Delivered" },
                    { label: "POD Pending", value: "POD Pending" },
                    { label: "Completed", value: "Completed" },
                    { label: "Delayed", value: "Delayed" },
                    { label: "Failed", value: "Failed" },
                  ]}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  value={filters.podStatus || "ALL"}
                  onChange={(e) =>
                    setFilters({ podStatus: e.target.value as PODStatus | "ALL" })
                  }
                  options={[
                    { label: "All POD Statuses", value: "ALL" },
                    { label: "Verified", value: "Verified" },
                    { label: "Under Verification", value: "Under Verification" },
                    { label: "Pending", value: "Pending" },
                  ]}
                />
              </div>
            </>
          }
        />

        {filteredDeliveries.length === 0 && !isLoading ? (
          <Card className="p-8">
            <EmptyState
              title="No deliveries found"
              description={
                activeFilterCount > 0 || activeTab !== "all"
                  ? "Try clearing active filters or switching tabs."
                  : "Schedule your first delivery order to track handovers and POD capture."
              }
              actionLabel={activeFilterCount > 0 ? "Clear filters" : "Schedule Delivery"}
              onAction={
                activeFilterCount > 0 ? clearFilters : () => openCreateModal(null)
              }
            />
          </Card>
        ) : (
          <DataTable
            data={filteredDeliveries}
            columns={columns}
            isLoading={isLoading}
            hideToolbar
            onRowClick={(del) => router.push(`/operations/delivery/${del.id}`)}
          />
        )}
      </div>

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
