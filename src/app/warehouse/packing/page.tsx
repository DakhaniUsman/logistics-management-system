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
import { PackingOperation } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { PackingModal } from "@/components/warehouse/packing-modal";
import { Package, CheckCircle2, Clock, RefreshCw } from "lucide-react";

export default function WarehousePackingPage() {
  const {
    packingOps,
    isLoading,
    fetchPackingOps,
    isPackingModalOpen,
    openPackingModal,
    closePackingModal,
    selectedPacking,
  } = useWarehouseStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchPackingOps();
  }, [fetchPackingOps]);

  const readyCount = packingOps.filter((p) => p.status === "Ready for Dispatch").length;
  const totalPackages = packingOps.reduce((s, p) => s + p.packageCount, 0);

  const filteredPacking = useMemo(() => {
    return packingOps.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.packingNumber} ${p.pickNumber} ${p.jobNumber} ${p.customerName} ${p.warehouseName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [packingOps, search, statusFilter]);

  const activeFilterCount = [search.trim() !== "", statusFilter !== "ALL"].filter(Boolean).length;

  const columns: TableColumn<PackingOperation>[] = [
    {
      key: "packingNumber",
      header: "Packing Job",
      sortable: true,
      render: (pack) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100 block">
            {pack.packingNumber}
          </span>
          <span className="text-[12px] text-[#64748B] font-mono block">
            Pick {pack.pickNumber}
          </span>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer & Job",
      render: (pack) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {pack.customerName}
          </p>
          <Link
            href={`/operations/jobs/${pack.jobId || pack.jobNumber}`}
            className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {pack.jobNumber} • {pack.shipmentNumber}
          </Link>
        </div>
      ),
    },
    {
      key: "packingType",
      header: "Packing Format",
      render: (pack) => (
        <span className="text-[13px] text-[#172033] dark:text-slate-200">
          {pack.packingType}
        </span>
      ),
    },
    {
      key: "packageCount",
      header: "Units / Gross Weight",
      render: (pack) => (
        <span className="font-mono text-[13px] text-[#172033] dark:text-slate-100">
          {pack.packageCount} pkgs • {pack.totalWeightKg.toLocaleString()} kg
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (pack) => <StatusBadge status={pack.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (pack) => (
        <Button
          variant={pack.status === "Ready for Dispatch" ? "outline" : "primary"}
          size="xs"
          icon={CheckCircle2}
          onClick={() => openPackingModal(pack)}
        >
          {pack.status === "Ready for Dispatch" ? "View Details" : "Pack & Stage"}
        </Button>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Packing Operations"
        subtitle="Palletize, crate, record gross weights, and stage cargo for outbound dispatch."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/inventory" },
          { label: "Packing" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => fetchPackingOps()}
          >
            Refresh
          </Button>
        }
      />

      <Card className="p-4">
        <ProgressIndicator
          steps={[
            { id: "pick", label: "Picking", status: "completed" },
            { id: "pack", label: "Packing", status: "current" },
            { id: "ready", label: "Ready for Dispatch", status: "upcoming" },
            { id: "disp", label: "Dispatched", status: "upcoming" },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Total Packing Ops" value={packingOps.length} icon={Package} />
        <MetricCard
          title="In Progress"
          value={packingOps.length - readyCount}
          icon={Clock}
        />
        <MetricCard title="Ready for Dispatch" value={readyCount} icon={CheckCircle2} />
        <MetricCard title="Total Packages" value={totalPackages} icon={Package} />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search packing #, pick #, job #, or customer..."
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
                { label: "In Progress", value: "In Progress" },
                { label: "Packed", value: "Packed" },
                { label: "Ready for Dispatch", value: "Ready for Dispatch" },
              ]}
            />
          </div>
        }
      />

      {filteredPacking.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="No packing jobs found"
            description="Completed pick lists move here for palletizing and outbound staging."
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
        <DataTable data={filteredPacking} columns={columns} isLoading={isLoading} hideToolbar />
      )}

      <PackingModal
        isOpen={isPackingModalOpen}
        onClose={closePackingModal}
        packing={selectedPacking}
      />
    </PageContainer>
  );
}
