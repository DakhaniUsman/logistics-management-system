"use client";

import React, { useMemo, useEffect } from "react";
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
import { GoodsReceipt } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { GrnFormModal } from "@/components/warehouse/grn-form-modal";
import { PutAwayModal } from "@/components/warehouse/putaway-modal";
import {
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Boxes,
  Plus,
  RefreshCw,
} from "lucide-react";

export default function WarehouseGRNPage() {
  const {
    grns,
    filters,
    isLoading,
    fetchGRNs,
    verifyGRN,
    setFilters,
    clearFilters,
    isGrnModalOpen,
    openGrnModal,
    closeGrnModal,
    isPutAwayModalOpen,
    openPutAwayModal,
    closePutAwayModal,
    selectedGRN,
  } = useWarehouseStore();

  useEffect(() => {
    fetchGRNs();
  }, [fetchGRNs]);

  const verifiedCount = grns.filter(
    (g) => g.status === "Verified" || g.status === "Completed"
  ).length;
  const discrepancyCount = grns.filter(
    (g) => g.status === "Discrepancy" || g.damagedQuantity > 0 || g.shortQuantity > 0
  ).length;
  const pendingCount = grns.filter((g) => g.status === "Pending Verification").length;

  const filteredGRNs = useMemo(() => {
    return grns.filter((g) => {
      if (filters.status && filters.status !== "ALL" && g.status !== filters.status) return false;
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${g.grnNumber} ${g.jobNumber} ${g.shipmentNumber} ${
          g.customerName
        } ${g.vehicleNumber || ""} ${g.warehouseName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [grns, filters]);

  const activeFilterCount = [
    Boolean(filters.search?.trim()),
    Boolean(filters.status && filters.status !== "ALL"),
  ].filter(Boolean).length;

  const columns: TableColumn<GoodsReceipt>[] = [
    {
      key: "grnNumber",
      header: "GRN",
      sortable: true,
      render: (grn) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100 block">
            {grn.grnNumber}
          </span>
          <span className="text-[12px] text-[#64748B] block">{grn.warehouseName}</span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Job & Customer",
      render: (grn) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {grn.customerName}
          </p>
          <Link
            href={`/operations/jobs/${grn.jobId || grn.jobNumber}`}
            className="text-[12px] font-mono text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {grn.jobNumber} • {grn.shipmentNumber}
          </Link>
        </div>
      ),
    },
    {
      key: "receivedQuantity",
      header: "Received / Expected",
      render: (grn) => (
        <div className="font-mono text-[12px] space-y-0.5">
          <p className="font-medium text-[#172033] dark:text-slate-100">
            Rec {grn.receivedQuantity.toLocaleString()} / Exp{" "}
            {grn.expectedQuantity.toLocaleString()}
          </p>
          <p className="text-[#64748B]">
            Net accepted: {grn.netAcceptedQuantity.toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      key: "damagedQuantity",
      header: "Exceptions",
      render: (grn) =>
        grn.damagedQuantity > 0 || grn.shortQuantity > 0 ? (
          <div className="text-[12px] font-mono space-y-0.5">
            {grn.shortQuantity > 0 && (
              <span className="text-[#B91C1C] block">Short: {grn.shortQuantity}</span>
            )}
            {grn.damagedQuantity > 0 && (
              <span className="text-[#B45309] block">Damaged: {grn.damagedQuantity}</span>
            )}
          </div>
        ) : (
          <span className="text-[12px] font-medium text-[#15803D] dark:text-emerald-400">
            Clean receipt
          </span>
        ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (grn) => <StatusBadge status={grn.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (grn) => {
        if (grn.status === "Pending Verification" || grn.status === "Discrepancy") {
          return (
            <Button
              variant="primary"
              size="xs"
              icon={CheckCircle2}
              onClick={() => verifyGRN(grn.id)}
            >
              Verify
            </Button>
          );
        }
        if (grn.status === "Verified" || grn.status === "Put Away Pending") {
          return (
            <Button
              variant="outline"
              size="xs"
              icon={Boxes}
              onClick={openPutAwayModal}
            >
              Put Away
            </Button>
          );
        }
        return (
          <span className="text-[12px] text-[#64748B]">
            {grn.status === "Completed" ? "Stored" : "—"}
          </span>
        );
      },
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Goods Receipt Notes (GRN)"
        subtitle="Verify inbound cargo receipts, log shortages or damages, and allocate put-away storage."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/inventory" },
          { label: "GRN Receiving" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => fetchGRNs()}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openGrnModal(null)}>
              Create GRN
            </Button>
          </div>
        }
      />

      <Card className="p-4">
        <ProgressIndicator
          steps={[
            { id: "received", label: "Received", status: "completed" },
            {
              id: "verified",
              label: "Verified",
              status: pendingCount > 0 ? "current" : "completed",
            },
            {
              id: "putaway",
              label: "Put Away",
              status: pendingCount > 0 ? "upcoming" : "current",
            },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Total GRNs" value={grns.length} icon={FileCheck} />
        <MetricCard title="Pending Verification" value={pendingCount} icon={Clock} />
        <MetricCard title="Verified / Stored" value={verifiedCount} icon={CheckCircle2} />
        <MetricCard title="Discrepancies" value={discrepancyCount} icon={AlertTriangle} />
      </div>

      <FilterBar
        searchValue={filters.search || ""}
        onSearchChange={(val) => setFilters({ search: val })}
        searchPlaceholder="Search GRN #, job #, shipment, customer, or warehouse..."
        activeFilterCount={activeFilterCount}
        onResetFilters={clearFilters}
        primaryFilters={
          <div className="w-full sm:w-48">
            <Select
              value={filters.status || "ALL"}
              onChange={(e) => setFilters({ status: e.target.value })}
              options={[
                { label: "All GRN Statuses", value: "ALL" },
                { label: "Pending Verification", value: "Pending Verification" },
                { label: "Verified", value: "Verified" },
                { label: "Discrepancy", value: "Discrepancy" },
                { label: "Completed", value: "Completed" },
              ]}
            />
          </div>
        }
      />

      {filteredGRNs.length === 0 && !isLoading ? (
        <Card className="p-8">
          <EmptyState
            title="No GRN records found"
            description="Generate a Goods Receipt Note when inbound shipments arrive at a warehouse."
            actionLabel={activeFilterCount > 0 ? "Clear filters" : "Create GRN"}
            onAction={activeFilterCount > 0 ? clearFilters : () => openGrnModal(null)}
          />
        </Card>
      ) : (
        <DataTable data={filteredGRNs} columns={columns} isLoading={isLoading} hideToolbar />
      )}

      <GrnFormModal isOpen={isGrnModalOpen} onClose={closeGrnModal} grn={selectedGRN} />
      <PutAwayModal isOpen={isPutAwayModalOpen} onClose={closePutAwayModal} />
    </PageContainer>
  );
}
