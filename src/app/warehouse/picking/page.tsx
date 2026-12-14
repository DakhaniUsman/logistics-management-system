"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { TableColumn } from "@/types/common";
import { PickList } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { PickingModal } from "@/components/warehouse/picking-modal";
import { Boxes, CheckCircle2, Clock, RefreshCw } from "lucide-react";

export default function WarehousePickingPage() {
  const {
    pickLists,
    isLoading,
    fetchPickLists,
    isPickingModalOpen,
    openPickingModal,
    closePickingModal,
    selectedPickList,
  } = useWarehouseStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchPickLists();
  }, [fetchPickLists]);

  const pickedCount = pickLists.filter((p) => p.status === "Picked").length;
  const urgentCount = pickLists.filter(
    (p) => p.priority === "Urgent" || p.priority === "High"
  ).length;

  const filteredPickLists = useMemo(() => {
    return pickLists.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.pickNumber} ${p.jobNumber} ${p.shipmentNumber} ${p.customerName} ${p.warehouseName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pickLists, search, statusFilter]);

  const activeFilterCount = [search.trim() !== "", statusFilter !== "ALL"].filter(Boolean).length;

  const columns: TableColumn<PickList>[] = [
    {
      key: "pickNumber",
      header: "Pick List",
      sortable: true,
      render: (pick) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100 block">
            {pick.pickNumber}
          </span>
          <span className="text-[12px] text-[#64748B] block">{pick.warehouseName}</span>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer & Job",
      render: (pick) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {pick.customerName}
          </p>
          <Link
            href={`/operations/jobs/${pick.jobId || pick.jobNumber}`}
            className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {pick.jobNumber} • {pick.shipmentNumber}
          </Link>
        </div>
      ),
    },
    {
      key: "totalRequestedQty",
      header: "Pick Progress",
      render: (pick) => (
        <span className="font-mono text-[13px] text-[#172033] dark:text-slate-100">
          {pick.totalPickedQty} / {pick.totalRequestedQty} units
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (pick) => (
        <Badge
          variant={
            pick.priority === "Urgent"
              ? "danger"
              : pick.priority === "High"
              ? "warning"
              : "default"
          }
        >
          {pick.priority}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (pick) => <StatusBadge status={pick.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (pick) => (
        <Button
          variant={pick.status === "Picked" ? "outline" : "primary"}
          size="xs"
          icon={CheckCircle2}
          onClick={() => openPickingModal(pick)}
        >
          {pick.status === "Picked" ? "View Items" : "Execute Pick"}
        </Button>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Picking Operations"
        subtitle="Manage stock retrieval lists, location-level picking execution, and packing handoffs."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/inventory" },
          { label: "Picking" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => fetchPickLists()}
          >
            Refresh
          </Button>
        }
      />

      <Card className="p-4">
        <ProgressIndicator
          steps={[
            { id: "pick", label: "Picking", status: "current" },
            { id: "pack", label: "Packing", status: "upcoming" },
            { id: "ready", label: "Ready for Dispatch", status: "upcoming" },
            { id: "disp", label: "Dispatched", status: "upcoming" },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Total Pick Lists" value={pickLists.length} icon={Boxes} />
        <MetricCard
          title="Pending / Active"
          value={pickLists.length - pickedCount}
          icon={Clock}
        />
        <MetricCard title="Completed Picked" value={pickedCount} icon={CheckCircle2} />
        <MetricCard title="High / Urgent" value={urgentCount} icon={Boxes} />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search pick #, job #, shipment, or customer..."
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearch("");
          setStatusFilter("ALL");
        }}
        primaryFilters={
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "ALL" },
                { label: "Pending", value: "Pending" },
                { label: "Assigned", value: "Assigned" },
                { label: "In Progress", value: "In Progress" },
                { label: "Picked", value: "Picked" },
              ]}
            />
          </div>
        }
      />

      {filteredPickLists.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="No pick lists found"
            description="Adjust your filters or wait for new outbound warehouse orders."
            actionLabel={activeFilterCount > 0 ? "Clear filters" : undefined}
            onAction={
              activeFilterCount > 0
                ? () => {
                    setSearch("");
                    setStatusFilter("ALL");
                  }
                : undefined
            }
          />
        </Card>
      ) : (
        <DataTable data={filteredPickLists} columns={columns} isLoading={isLoading} hideToolbar />
      )}

      <PickingModal
        isOpen={isPickingModalOpen}
        onClose={closePickingModal}
        pickList={selectedPickList}
      />
    </PageContainer>
  );
}
