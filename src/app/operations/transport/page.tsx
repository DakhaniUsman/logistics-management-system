"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { TransportRequest, TransportRequestStatus, VEHICLE_TYPES, VehicleType } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { TransportRequestModal } from "@/components/transport/transport-request-modal";
import { AssignTransportModal } from "@/components/transport/assign-transport-modal";
import { TransportStatusModal } from "@/components/transport/transport-status-modal";
import { TransportDelayModal } from "@/components/transport/transport-delay-modal";
import { TransportExpenseModal } from "@/components/transport/transport-expense-modal";
import {
  Truck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function TransportDashboardPage() {
  const router = useRouter();
  const {
    requests,
    trips,
    filters,
    isLoading,
    fetchRequests,
    setFilters,
    clearFilters,
    getDashboardKPIs,
    isRequestModalOpen,
    openRequestModal,
    closeRequestModal,
    isAssignModalOpen,
    openAssignModal,
    closeAssignModal,
    isStatusModalOpen,
    openStatusModal,
    closeStatusModal,
    isDelayModalOpen,
    closeDelayModal,
    isExpenseModalOpen,
    closeExpenseModal,
    selectedRequest,
    selectedTrip,
  } = useTransportStore();

  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const kpis = getDashboardKPIs();

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (activeTab === "pending" && req.status !== "Pending Assignment") return false;
      if (
        activeTab === "transit" &&
        !["Scheduled", "Picked Up", "Loaded", "Departed", "In Transit", "Arrived"].includes(
          req.status
        )
      ) {
        return false;
      }
      if (activeTab === "delayed" && req.status !== "Delayed") return false;
      if (activeTab === "completed" && req.status !== "Completed") return false;

      if (filters.status && filters.status !== "ALL" && req.status !== filters.status) return false;
      if (
        filters.vehicleType &&
        filters.vehicleType !== "ALL" &&
        req.requiredVehicleType !== filters.vehicleType
      ) {
        return false;
      }
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${req.requestNumber} ${req.tripId || ""} ${req.jobNumber} ${
          req.shipmentNumber
        } ${req.customerName} ${req.assignedVehicleNumber || ""} ${
          req.assignedDriverName || ""
        } ${req.pickupLocation} ${req.destinationLocation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, activeTab, filters]);

  const statusChartData = useMemo(() => {
    const map: Record<string, number> = {};
    requests.forEach((r) => {
      map[r.status] = (map[r.status] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [requests]);

  const activeFilterCount = [
    Boolean(filters.search?.trim()),
    Boolean(filters.status && filters.status !== "ALL"),
    Boolean(filters.vehicleType && filters.vehicleType !== "ALL"),
  ].filter(Boolean).length;

  const columns: TableColumn<TransportRequest>[] = [
    {
      key: "requestNumber",
      header: "Request / Trip",
      sortable: true,
      render: (req) => (
        <div className="space-y-0.5">
          <Link
            href={`/operations/transport/${req.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {req.requestNumber}
          </Link>
          <span className="text-[12px] text-[#64748B] font-mono block">
            {req.tripId ? `Trip ${req.tripId}` : req.requiredVehicleType}
          </span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Job & Customer",
      render: (req) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {req.customerName}
          </p>
          <p className="text-[12px] font-mono text-[#64748B]">
            {req.jobNumber} • {req.shipmentNumber}
          </p>
        </div>
      ),
    },
    {
      key: "pickupLocation",
      header: "Pickup → Delivery",
      render: (req) => (
        <div className="text-[13px] space-y-0.5 max-w-[240px]">
          <p className="font-medium text-[#172033] dark:text-slate-100 truncate">
            {req.pickupLocation}
          </p>
          <p className="text-[12px] text-[#64748B] truncate">
            → {req.destinationLocation}
          </p>
        </div>
      ),
    },
    {
      key: "assignedVehicleNumber",
      header: "Driver & Vehicle",
      render: (req) =>
        req.assignedVehicleNumber ? (
          <div className="text-[13px] space-y-0.5">
            <p className="font-mono font-medium text-[#172033] dark:text-slate-100">
              {req.assignedVehicleNumber}
            </p>
            <p className="text-[12px] text-[#64748B]">{req.assignedDriverName}</p>
          </div>
        ) : (
          <span className="text-[12px] font-medium text-[#B45309] dark:text-amber-400">
            Unassigned
          </span>
        ),
    },
    {
      key: "pickupDate",
      header: "Schedule",
      sortable: true,
      render: (req) => (
        <div className="text-[12px] font-mono space-y-0.5">
          <p className="text-[#172033] dark:text-slate-200">{req.pickupDate}</p>
          <p className="text-[#64748B]">{req.pickupTime}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (req) => <StatusBadge status={req.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (req) => {
        const matchingTrip = trips.find(
          (t) => t.id === req.tripId || t.transportRequestId === req.id
        );
        if (req.status === "Pending Assignment") {
          return (
            <Button
              variant="primary"
              size="xs"
              icon={UserCheck}
              onClick={(e) => {
                e.stopPropagation();
                openAssignModal(req);
              }}
            >
              Assign
            </Button>
          );
        }
        if (matchingTrip) {
          return (
            <Button
              variant="outline"
              size="xs"
              icon={Truck}
              onClick={(e) => {
                e.stopPropagation();
                openStatusModal(matchingTrip);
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
              router.push(`/operations/transport/${req.id}`);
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
        title="Transport & Dispatch"
        subtitle="Manage haulage requests, fleet assignments, active road trips, and trip expenses."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => fetchRequests()}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openRequestModal(null)}>
              Create Request
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Pending Assignment"
          value={kpis.pendingAssignment}
          subtitle="Awaiting vehicle & driver"
          icon={Clock}
          onClick={() => setActiveTab("pending")}
        />
        <MetricCard
          title="In Transit / Active"
          value={kpis.scheduled + kpis.inTransit}
          subtitle="Dispatched on road"
          icon={Truck}
          onClick={() => setActiveTab("transit")}
        />
        <MetricCard
          title="Delayed Trips"
          value={kpis.delayed}
          subtitle="Requires dispatch review"
          icon={AlertTriangle}
          onClick={() => setActiveTab("delayed")}
        />
        <MetricCard
          title="Completed Trips"
          value={kpis.completed}
          subtitle="Delivered & vehicle released"
          icon={CheckCircle2}
          onClick={() => setActiveTab("completed")}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Requests", count: requests.length },
          { id: "pending", label: "Pending Assignment", count: kpis.pendingAssignment },
          { id: "transit", label: "Active Trips", count: kpis.scheduled + kpis.inTransit },
          { id: "delayed", label: "Delayed", count: kpis.delayed },
          { id: "completed", label: "Completed", count: kpis.completed },
          { id: "analytics", label: "Fleet Summary" },
        ]}
      />

      {activeTab === "analytics" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Trip Execution Breakdown
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Dispatch requests grouped by current workflow stage
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={statusChartData.slice(0, 7)}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} interval={0} tickMargin={6} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "var(--surface-subtle)" }}
                    formatter={(val: unknown) => [`${val} Requests`, "Count"]}
                    contentStyle={{
                      backgroundColor: "var(--popover)",
                      borderColor: "var(--border)",
                      color: "var(--popover-foreground)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    itemStyle={{ color: "var(--popover-foreground)" }}
                    labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Vehicle Demand by Class
            </h2>
            <div className="space-y-3">
              {VEHICLE_TYPES.slice(0, 4).map((type) => {
                const count = requests.filter((r) => r.requiredVehicleType === type).length;
                return (
                  <div
                    key={type}
                    className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 flex items-center justify-between text-[13px]"
                  >
                    <span className="font-medium text-[#172033] dark:text-slate-200">{type}</span>
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar
            searchValue={filters.search || ""}
            onSearchChange={(val) => setFilters({ search: val })}
            searchPlaceholder="Search request #, trip #, customer, vehicle, driver, or route..."
            activeFilterCount={activeFilterCount}
            onResetFilters={clearFilters}
            primaryFilters={
              <>
                <div className="w-full sm:w-44">
                  <Select
                    value={filters.status || "ALL"}
                    onChange={(e) =>
                      setFilters({ status: e.target.value as TransportRequestStatus | "ALL" })
                    }
                    options={[
                      { label: "All Statuses", value: "ALL" },
                      { label: "Pending Assignment", value: "Pending Assignment" },
                      { label: "Scheduled", value: "Scheduled" },
                      { label: "In Transit", value: "In Transit" },
                      { label: "Arrived", value: "Arrived" },
                      { label: "Completed", value: "Completed" },
                      { label: "Delayed", value: "Delayed" },
                    ]}
                  />
                </div>
                <div className="w-full sm:w-48">
                  <Select
                    value={filters.vehicleType || "ALL"}
                    onChange={(e) =>
                      setFilters({ vehicleType: e.target.value as VehicleType | "ALL" })
                    }
                    options={[
                      { label: "All Vehicle Types", value: "ALL" },
                      ...VEHICLE_TYPES.map((v) => ({ label: v, value: v })),
                    ]}
                  />
                </div>
              </>
            }
          />

          {filteredRequests.length === 0 && !isLoading ? (
            <Card className="p-8">
              <EmptyState
                title="No transport requests found"
                description={
                  activeFilterCount > 0 || activeTab !== "all"
                    ? "Try resetting your filters or switching tabs."
                    : "Create a transport request to schedule container haulage or dispatch."
                }
                actionLabel={activeFilterCount > 0 ? "Reset filters" : "Create Request"}
                onAction={
                  activeFilterCount > 0 ? clearFilters : () => openRequestModal(null)
                }
              />
            </Card>
          ) : (
            <DataTable
              data={filteredRequests}
              columns={columns}
              isLoading={isLoading}
              hideToolbar
              onRowClick={(req) => router.push(`/operations/transport/${req.id}`)}
            />
          )}
        </div>
      )}

      <TransportRequestModal
        isOpen={isRequestModalOpen}
        onClose={closeRequestModal}
        request={selectedRequest}
      />
      <AssignTransportModal
        isOpen={isAssignModalOpen}
        onClose={closeAssignModal}
        request={selectedRequest}
      />
      <TransportStatusModal
        isOpen={isStatusModalOpen}
        onClose={closeStatusModal}
        trip={selectedTrip}
      />
      <TransportDelayModal
        isOpen={isDelayModalOpen}
        onClose={closeDelayModal}
        trip={selectedTrip}
      />
      <TransportExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={closeExpenseModal}
        trip={selectedTrip}
      />
    </PageContainer>
  );
}
