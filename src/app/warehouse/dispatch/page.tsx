"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { TableColumn } from "@/types/common";
import { Dispatch } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { DispatchModal } from "@/components/warehouse/dispatch-modal";
import { Truck, CheckCircle2, Clock, RefreshCw } from "lucide-react";

export default function WarehouseDispatchPage() {
  const {
    dispatches,
    isLoading,
    fetchDispatches,
    isDispatchModalOpen,
    openDispatchModal,
    closeDispatchModal,
    selectedDispatch,
  } = useWarehouseStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchDispatches();
  }, [fetchDispatches]);

  const dispatchedCount = dispatches.filter((d) => d.status === "Dispatched").length;

  const filteredDispatches = useMemo(() => {
    return dispatches.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${d.dispatchNumber} ${d.packingNumber} ${d.jobNumber} ${
          d.customerName
        } ${d.vehicleNumber || ""} ${d.driverName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dispatches, search, statusFilter]);

  const activeFilterCount = [search.trim() !== "", statusFilter !== "ALL"].filter(Boolean).length;

  const columns: TableColumn<Dispatch>[] = [
    {
      key: "dispatchNumber",
      header: "Dispatch",
      sortable: true,
      render: (dsp) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100 block">
            {dsp.dispatchNumber}
          </span>
          <span className="text-[12px] text-[#64748B] font-mono block">
            Pack {dsp.packingNumber}
          </span>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer & Job",
      render: (dsp) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {dsp.customerName}
          </p>
          <Link
            href={`/operations/jobs/${dsp.jobId || dsp.jobNumber}`}
            className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {dsp.jobNumber} • {dsp.shipmentNumber}
          </Link>
        </div>
      ),
    },
    {
      key: "vehicleNumber",
      header: "Truck & Driver",
      render: (dsp) => (
        <div className="text-[12px] space-y-0.5">
          <p className="font-mono font-medium text-[#172033] dark:text-slate-100">
            {dsp.vehicleNumber || "Pending truck"}
          </p>
          <p className="text-[#64748B]">{dsp.driverName || "Unassigned"}</p>
        </div>
      ),
    },
    {
      key: "dispatchDate",
      header: "Dispatch Date",
      sortable: true,
      render: (dsp) => (
        <span className="font-mono text-[13px] text-[#172033] dark:text-slate-200">
          {dsp.dispatchDate}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (dsp) => <StatusBadge status={dsp.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (dsp) =>
        dsp.status === "Dispatched" ? (
          <Link href="/operations/delivery/create">
            <Button variant="outline" size="xs" icon={Truck}>
              Schedule Delivery
            </Button>
          </Link>
        ) : (
          <Button
            variant="primary"
            size="xs"
            icon={CheckCircle2}
            onClick={() => openDispatchModal(dsp)}
          >
            Confirm Loading
          </Button>
        ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Outbound Dispatch"
        subtitle="Confirm dock loading, assign transport vehicles, and hand off cargo for last-mile delivery."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/inventory" },
          { label: "Dispatch" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => fetchDispatches()}
          >
            Refresh
          </Button>
        }
      />

      <Card className="p-4">
        <ProgressIndicator
          steps={[
            { id: "pick", label: "Picking", status: "completed" },
            { id: "pack", label: "Packing", status: "completed" },
            {
              id: "ready",
              label: "Ready for Dispatch",
              status: dispatches.length - dispatchedCount > 0 ? "current" : "completed",
            },
            {
              id: "disp",
              label: "Dispatched",
              status: dispatchedCount > 0 ? "current" : "upcoming",
            },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard title="Total Dispatches" value={dispatches.length} icon={Truck} />
        <MetricCard
          title="Ready / Loading"
          value={dispatches.length - dispatchedCount}
          icon={Clock}
        />
        <MetricCard title="Dispatched" value={dispatchedCount} icon={CheckCircle2} />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search dispatch #, packing #, job #, customer, or vehicle..."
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
                { label: "Ready", value: "Ready" },
                { label: "Loading", value: "Loading" },
                { label: "Dispatched", value: "Dispatched" },
              ]}
            />
          </div>
        }
      />

      {filteredDispatches.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="No outbound dispatches found"
            description="Packed orders ready for vehicle loading will appear here."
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
        <DataTable data={filteredDispatches} columns={columns} isLoading={isLoading} hideToolbar />
      )}

      <DispatchModal
        isOpen={isDispatchModalOpen}
        onClose={closeDispatchModal}
        dispatch={selectedDispatch}
      />
    </PageContainer>
  );
}
