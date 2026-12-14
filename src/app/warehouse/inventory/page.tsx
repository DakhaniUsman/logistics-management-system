"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { TableColumn } from "@/types/common";
import { WarehouseLocation } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { WarehouseFormModal } from "@/components/warehouse/warehouse-form-modal";
import { GrnFormModal } from "@/components/warehouse/grn-form-modal";
import { PutAwayModal } from "@/components/warehouse/putaway-modal";
import { PickingModal } from "@/components/warehouse/picking-modal";
import { PackingModal } from "@/components/warehouse/packing-modal";
import { DispatchModal } from "@/components/warehouse/dispatch-modal";
import {
  Warehouse as WarehouseIcon,
  FileCheck,
  Boxes,
  Package,
  Truck,
  Plus,
  RefreshCw,
  ArrowRight,
  Clock,
} from "lucide-react";

export default function WarehouseInventoryDashboardPage() {
  const {
    warehouses,
    locations,
    putAways,
    dispatches,
    tasks,
    isLoading,
    fetchWarehouses,
    fetchGRNs,
    fetchPutAways,
    fetchPickLists,
    fetchPackingOps,
    fetchDispatches,
    getDashboardKPIs,
    isWarehouseModalOpen,
    openWarehouseModal,
    closeWarehouseModal,
    isGrnModalOpen,
    openGrnModal,
    closeGrnModal,
    isPutAwayModalOpen,
    openPutAwayModal,
    closePutAwayModal,
    isPickingModalOpen,
    closePickingModal,
    isPackingModalOpen,
    closePackingModal,
    isDispatchModalOpen,
    closeDispatchModal,
    selectedWarehouse,
    selectedGRN,
    selectedPickList,
    selectedPacking,
    selectedDispatch,
  } = useWarehouseStore();

  const [activeTab, setActiveTab] = useState("inventory");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchWarehouses();
    fetchGRNs();
    fetchPutAways();
    fetchPickLists();
    fetchPackingOps();
    fetchDispatches();
  }, [
    fetchWarehouses,
    fetchGRNs,
    fetchPutAways,
    fetchPickLists,
    fetchPackingOps,
    fetchDispatches,
  ]);

  const kpis = getDashboardKPIs();

  const filteredLocations = useMemo(() => {
    if (!search.trim()) return locations;
    const q = search.toLowerCase();
    return locations.filter((l) =>
      `${l.locationCode} ${l.zoneName} ${l.locationType} ${l.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [locations, search]);

  const inventoryColumns: TableColumn<WarehouseLocation>[] = [
    {
      key: "locationCode",
      header: "Location Code",
      sortable: true,
      render: (loc) => (
        <span className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400">
          {loc.locationCode}
        </span>
      ),
    },
    {
      key: "zoneName",
      header: "Zone & Storage Type",
      render: (loc) => (
        <div className="space-y-0.5 text-[13px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">{loc.zoneName}</p>
          <p className="text-[12px] text-[#64748B]">{loc.locationType}</p>
        </div>
      ),
    },
    {
      key: "occupiedUnits",
      header: "Stock Units",
      sortable: true,
      render: (loc) => (
        <span className="font-mono text-[13px] font-medium text-[#172033] dark:text-slate-100">
          {loc.occupiedUnits.toLocaleString()} / {loc.capacityUnits.toLocaleString()}
        </span>
      ),
    },
    {
      key: "capacityUnits",
      header: "Available Space",
      render: (loc) => (
        <span className="font-mono text-[13px] text-[#15803D] dark:text-emerald-400">
          {(loc.capacityUnits - loc.occupiedUnits).toLocaleString()} units free
        </span>
      ),
    },
    {
      key: "status",
      header: "Bin Status",
      sortable: true,
      render: (loc) => <StatusBadge status={loc.status} />,
    },
  ];

  const dispatchedCount = dispatches.filter((d) => d.status === "Dispatched").length;

  const workflowLinks = [
    {
      label: "1. GRN Receiving",
      count: kpis.pendingGRNs,
      unit: "pending",
      href: "/warehouse/grn",
      icon: FileCheck,
    },
    {
      label: "2. Picking Queue",
      count: kpis.pickingPending,
      unit: "active",
      href: "/warehouse/picking",
      icon: Boxes,
    },
    {
      label: "3. Packing Staging",
      count: kpis.packingPending,
      unit: "active",
      href: "/warehouse/packing",
      icon: Package,
    },
    {
      label: "4. Outbound Dispatch",
      count: kpis.readyForDispatch,
      unit: "ready",
      href: "/warehouse/dispatch",
      icon: Truck,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Warehouse Inventory"
        subtitle="Monitor bin occupancy, active put-away allocations, and warehouse floor workflow queues."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/locations" },
          { label: "Inventory" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchWarehouses()}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Boxes}
              onClick={openPutAwayModal}
            >
              Assign Put-Away
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => openGrnModal(null)}
            >
              Create GRN
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Warehouses"
          value={kpis.warehouses}
          subtitle={`${warehouses.reduce((s, w) => s + w.occupiedSqFt, 0).toLocaleString()} sq ft used`}
          icon={WarehouseIcon}
          href="/warehouse/locations"
        />
        <MetricCard
          title="Pending GRNs"
          value={kpis.pendingGRNs}
          subtitle={`${kpis.putAwayPending} awaiting put-away`}
          icon={FileCheck}
          href="/warehouse/grn"
        />
        <MetricCard
          title="Picking & Packing"
          value={kpis.pickingPending + kpis.packingPending}
          subtitle="Active fulfillment jobs"
          icon={Package}
          href="/warehouse/picking"
        />
        <MetricCard
          title="Ready to Dispatch"
          value={kpis.readyForDispatch}
          subtitle={`${dispatchedCount} dispatched`}
          icon={Truck}
          href="/warehouse/dispatch"
        />
      </div>

      {/* Stage Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {workflowLinks.map((stage) => {
          const Icon = stage.icon;
          return (
            <Link key={stage.href} href={stage.href}>
              <Card className="p-4 hover:border-[#2563EB]/50 transition-colors flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                      {stage.label}
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      {stage.count} {stage.unit}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
              </Card>
            </Link>
          );
        })}
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "inventory", label: "Storage Locations & Stock", count: locations.length },
          { id: "putaway", label: "Put-Away Queue", count: putAways.length },
          { id: "tasks", label: "Operator Tasks", count: tasks.length },
        ]}
      />

      {activeTab === "inventory" && (
        <div className="space-y-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search bin code, zone, rack type, or status..."
          />
          <DataTable
            data={filteredLocations}
            columns={inventoryColumns}
            isLoading={isLoading}
            hideToolbar
          />
        </div>
      )}

      {activeTab === "putaway" && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Put-Away Storage Allocations
            </h2>
            <Button variant="primary" size="sm" icon={Boxes} onClick={openPutAwayModal}>
              Process Put-Away
            </Button>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {putAways.map((pa) => (
              <div
                key={pa.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"
              >
                <div>
                  <p className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {pa.putAwayNumber} • GRN {pa.grnNumber}
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    {pa.warehouseName} → Location {pa.locationCode} ({pa.quantity} units)
                  </p>
                </div>
                <StatusBadge status={pa.status} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === "tasks" && (
        <Card className="p-5 space-y-3">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Active Floor Tasks
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[#64748B]" />
                  <div>
                    <p className="font-medium text-[#172033] dark:text-slate-100">
                      {task.taskType} • {task.entityNumber}
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      {task.warehouseName} • Assignee:{" "}
                      {task.assignedOperatorName || "Unassigned"}
                    </p>
                  </div>
                </div>
                <StatusBadge status={task.status} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <WarehouseFormModal
        isOpen={isWarehouseModalOpen}
        onClose={closeWarehouseModal}
        warehouse={selectedWarehouse}
      />
      <GrnFormModal isOpen={isGrnModalOpen} onClose={closeGrnModal} grn={selectedGRN} />
      <PutAwayModal isOpen={isPutAwayModalOpen} onClose={closePutAwayModal} />
      <PickingModal
        isOpen={isPickingModalOpen}
        onClose={closePickingModal}
        pickList={selectedPickList}
      />
      <PackingModal
        isOpen={isPackingModalOpen}
        onClose={closePackingModal}
        packing={selectedPacking}
      />
      <DispatchModal
        isOpen={isDispatchModalOpen}
        onClose={closeDispatchModal}
        dispatch={selectedDispatch}
      />
    </PageContainer>
  );
}
