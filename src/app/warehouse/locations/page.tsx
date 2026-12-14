"use client";

import React, { useState, useMemo, useEffect } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { WarehouseLocation } from "@/types/warehouse";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { WarehouseFormModal } from "@/components/warehouse/warehouse-form-modal";
import { Warehouse as WarehouseIcon, MapPin, Layers, Plus, RefreshCw } from "lucide-react";

export default function WarehouseLocationsPage() {
  const {
    warehouses,
    locations,
    fetchWarehouses,
    isWarehouseModalOpen,
    openWarehouseModal,
    closeWarehouseModal,
    selectedWarehouse,
  } = useWarehouseStore();

  const [activeTab, setActiveTab] = useState("facilities");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchWarehouses();
  }, [fetchWarehouses]);

  const totalSqFt = warehouses.reduce((s, w) => s + w.capacitySqFt, 0);
  const occupiedSqFt = warehouses.reduce((s, w) => s + w.occupiedSqFt, 0);
  const avgUtil = totalSqFt > 0 ? Math.round((occupiedSqFt / totalSqFt) * 100) : 0;

  const filteredLocations = useMemo(() => {
    if (!search.trim()) return locations;
    const q = search.toLowerCase();
    return locations.filter((l) =>
      `${l.locationCode} ${l.zoneName} ${l.locationType} ${l.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [locations, search]);

  const locationColumns: TableColumn<WarehouseLocation>[] = [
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
      header: "Zone",
      sortable: true,
      render: (loc) => (
        <span className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
          {loc.zoneName}
        </span>
      ),
    },
    {
      key: "locationType",
      header: "Rack / Bin Type",
      render: (loc) => <span className="text-[13px] text-[#64748B]">{loc.locationType}</span>,
    },
    {
      key: "occupiedUnits",
      header: "Occupancy",
      render: (loc) => {
        const pct =
          loc.capacityUnits > 0
            ? Math.round((loc.occupiedUnits / loc.capacityUnits) * 100)
            : 0;
        return (
          <div className="space-y-1 min-w-[140px]">
            <div className="flex justify-between text-[12px] font-mono">
              <span className="text-[#172033] dark:text-slate-100">
                {loc.occupiedUnits} / {loc.capacityUnits}
              </span>
              <span className="text-[#64748B]">{pct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[#2563EB]" style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (loc) => <StatusBadge status={loc.status} />,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Warehouse Locations"
        subtitle="Manage warehouse facilities, operational zones, and aisle/rack storage locations."
        breadcrumbs={[
          { label: "Warehouse", href: "/warehouse/inventory" },
          { label: "Locations" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchWarehouses()}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => openWarehouseModal(null)}
            >
              Add Warehouse
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          title="Facilities"
          value={warehouses.length}
          subtitle="Active fulfillment hubs"
          icon={WarehouseIcon}
        />
        <MetricCard
          title="Storage Bins"
          value={locations.length}
          subtitle="Registered rack & floor spots"
          icon={MapPin}
        />
        <MetricCard
          title="Overall Utilization"
          value={`${avgUtil}%`}
          subtitle={`${occupiedSqFt.toLocaleString()} / ${totalSqFt.toLocaleString()} sq ft`}
          icon={Layers}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "facilities", label: "Facilities & Zones", count: warehouses.length },
          { id: "bins", label: "Rack & Bin Locations", count: locations.length },
        ]}
      />

      {activeTab === "facilities" ? (
        warehouses.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              title="No warehouses configured"
              description="Add a warehouse facility to manage zones, racks, and receipts."
              actionLabel="Add Warehouse"
              onAction={() => openWarehouseModal(null)}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {warehouses.map((wh) => (
              <Card key={wh.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                        {wh.name}
                      </h2>
                      <Badge variant="default">{wh.code}</Badge>
                    </div>
                    <p className="text-[13px] text-[#64748B] mt-0.5">
                      {wh.city}, {wh.state} • {wh.warehouseType}
                    </p>
                  </div>
                  <StatusBadge status={wh.status} />
                </div>

                <div className="grid grid-cols-3 gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/50 border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                  <div>
                    <span className="text-[#64748B] block">Manager</span>
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {wh.managerName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Capacity</span>
                    <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                      {wh.capacitySqFt.toLocaleString()} sq ft
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Utilization</span>
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                      {wh.utilizationPercentage}%
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[#64748B] block">
                    Operational Zones ({wh.zones.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {wh.zones.map((zone) => {
                      const pct =
                        zone.capacityUnits > 0
                          ? Math.round((zone.occupiedUnits / zone.capacityUnits) * 100)
                          : 0;
                      return (
                        <div
                          key={zone.id}
                          className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5 text-[12px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#172033] dark:text-slate-100 truncate">
                              {zone.name}
                            </span>
                            <span className="font-mono text-[#64748B] shrink-0">{zone.code}</span>
                          </div>
                          <div className="flex justify-between text-[11px] text-[#64748B]">
                            <span>{zone.zoneType}</span>
                            <span className="font-mono">
                              {zone.occupiedUnits}/{zone.capacityUnits} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-[#2563EB]"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Filter location code, zone, or rack type..."
          />
          <DataTable data={filteredLocations} columns={locationColumns} hideToolbar />
        </div>
      )}

      <WarehouseFormModal
        isOpen={isWarehouseModalOpen}
        onClose={closeWarehouseModal}
        warehouse={selectedWarehouse}
      />
    </PageContainer>
  );
}
