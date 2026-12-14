"use client";

import React, { useState, useMemo } from "react";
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
import { LoadingState } from "@/components/ui/loading-state";
import { TableColumn } from "@/types/common";
import { Container } from "@/types/container";
import { useContainers } from "@/hooks/use-containers";
import {
  Container as ContainerIcon,
  Plus,
  Download,
  ShieldAlert,
  CheckCircle2,
  Compass,
  MapPin,
  Lock,
  Activity,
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
import { toast } from "sonner";

export default function ContainersRegistryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [conditionFilter, setConditionFilter] = useState("ALL");

  const { data: allContainers = [], isLoading: isAllLoading } = useContainers();
  const { data: filteredByBackend = [], isLoading: isTableLoading } = useContainers({
    search: searchQuery || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    size: sizeFilter !== "ALL" ? sizeFilter : undefined,
    type: typeFilter !== "ALL" ? typeFilter : undefined,
    condition: conditionFilter !== "ALL" ? conditionFilter : undefined,
  });

  const attentionRequired = useMemo(
    () =>
      allContainers.filter(
        (c) =>
          c.status === "Customs Hold" ||
          c.status === "Damaged" ||
          c.sealStatus === "Broken" ||
          c.condition === "Critical Damage" ||
          c.condition === "Damaged"
      ),
    [allContainers]
  );

  const displayedContainers = useMemo(() => {
    if (activeTab === "attention") {
      return filteredByBackend.filter(
        (c) =>
          c.status === "Customs Hold" ||
          c.status === "Damaged" ||
          c.sealStatus === "Broken" ||
          c.condition === "Critical Damage" ||
          c.condition === "Damaged"
      );
    }
    return filteredByBackend;
  }, [activeTab, filteredByBackend]);

  const inTransitCount = allContainers.filter(
    (c) => c.status === "In Transit" || c.status === "Departed" || c.status === "Loaded"
  ).length;
  const availableCount = allContainers.filter(
    (c) => c.status === "Available" || c.status === "Empty" || c.status === "Returned"
  ).length;

  const typeChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    allContainers.forEach((c) => {
      counts[c.containerType] = (counts[c.containerType] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [allContainers]);

  const upcomingArrivals = useMemo(
    () =>
      allContainers
        .filter((c) => c.status === "In Transit" || c.status === "At Destination")
        .slice(0, 6),
    [allContainers]
  );

  const activeFiltersCount = [
    searchQuery.trim() !== "",
    statusFilter !== "ALL",
    sizeFilter !== "ALL",
    typeFilter !== "ALL",
    conditionFilter !== "ALL",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setSizeFilter("ALL");
    setTypeFilter("ALL");
    setConditionFilter("ALL");
  };

  const handleExportCSV = () => {
    const headers = [
      "Container Number",
      "Size",
      "Type",
      "ISO Code",
      "Shipment",
      "Job",
      "Current Location",
      "Seal Number",
      "Status",
    ];
    const rows = displayedContainers.map((c) => [
      c.containerNumber,
      c.containerSize,
      c.containerType,
      c.isoCode,
      c.shipmentId,
      c.jobId,
      `${c.currentLocation} (${c.currentCountry})`,
      c.sealNumber || "Unsealed",
      c.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `floq-containers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${displayedContainers.length} container records`);
  };

  const columns: TableColumn<Container>[] = [
    {
      key: "containerNumber",
      header: "Container",
      sortable: true,
      render: (c) => (
        <div className="space-y-0.5">
          <Link
            href={`/operations/containers/${c.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {c.containerNumber}
          </Link>
          <span className="text-[11px] text-[#64748B] font-mono block">{c.id}</span>
        </div>
      ),
    },
    {
      key: "containerType",
      header: "Size & Type",
      sortable: true,
      render: (c) => (
        <div className="space-y-0.5 text-[13px]">
          <p className="font-medium text-[#172033] dark:text-slate-100">
            {c.containerSize} • {c.containerType}
          </p>
          <p className="text-[12px] text-[#64748B] font-mono">ISO {c.isoCode}</p>
        </div>
      ),
    },
    {
      key: "jobId",
      header: "Job & Shipment",
      render: (c) =>
        c.bookingId ? (
          <div className="space-y-0.5 text-[12px]">
            <p className="font-mono font-medium text-[#172033] dark:text-slate-100">
              {c.jobId}
            </p>
            <p className="font-mono text-[#64748B]">{c.shipmentId}</p>
          </div>
        ) : (
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">Unassigned pool</span>
        ),
    },
    {
      key: "currentLocation",
      header: "Current Location",
      sortable: true,
      render: (c) => (
        <div className="flex items-start gap-1.5 text-[13px]">
          <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-[#172033] dark:text-slate-100">
              {c.currentLocation}
            </p>
            <p className="text-[12px] text-[#64748B]">{c.currentCountry}</p>
          </div>
        </div>
      ),
    },
    {
      key: "sealNumber",
      header: "Seal #",
      render: (c) => (
        <div className="space-y-0.5 text-[12px]">
          <span className="inline-flex items-center gap-1 font-mono text-[#172033] dark:text-slate-200">
            <Lock className="w-3 h-3 text-[#94A3B8]" />
            {c.sealNumber || "Unsealed"}
          </span>
          <p
            className={
              c.sealStatus === "Broken"
                ? "text-[#B91C1C] font-medium"
                : "text-[#64748B]"
            }
          >
            {c.sealStatus}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (c) => <StatusBadge status={c.status} />,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Containers"
        subtitle="Track container inventory, seal integrity, terminal milestones, and equipment status."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={Download} onClick={handleExportCSV}>
              Export
            </Button>
            <Link href="/operations/containers/create">
              <Button variant="primary" size="sm" icon={Plus}>
                Register Container
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Fleet"
          value={isAllLoading ? "—" : allContainers.length}
          subtitle="Active container registry"
          icon={ContainerIcon}
        />
        <MetricCard
          title="In Transit"
          value={isAllLoading ? "—" : inTransitCount}
          subtitle="Loaded, departed, or en route"
          icon={Compass}
        />
        <MetricCard
          title="Available / Empty"
          value={isAllLoading ? "—" : availableCount}
          subtitle="Ready for dispatch"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Requires Inspection"
          value={isAllLoading ? "—" : attentionRequired.length}
          subtitle="Holds, damage, or broken seals"
          icon={ShieldAlert}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Containers", count: allContainers.length },
          { id: "attention", label: "Attention Required", count: attentionRequired.length },
          { id: "fleet", label: "Fleet Breakdown" },
        ]}
      />

      {activeTab === "fleet" ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <Card className="lg:col-span-3 p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Equipment Type Distribution
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Container count grouped by ISO equipment class
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} interval={0} tickMargin={6} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "var(--surface-subtle)" }}
                    formatter={(val: unknown) => [`${val} Units`, "Count"]}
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

          <Card className="lg:col-span-2 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                  Approaching Destination
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  In-transit & port discharge units
                </p>
              </div>
              <Activity className="w-4 h-4 text-[#64748B]" />
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[260px] overflow-y-auto">
              {upcomingArrivals.length > 0 ? (
                upcomingArrivals.map((c) => (
                  <Link
                    key={c.id}
                    href={`/operations/containers/${c.id}`}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 px-2 rounded-md transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                        {c.containerNumber}
                      </p>
                      <p className="text-[12px] text-[#64748B] truncate">
                        {c.currentLocation} → {c.destination}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))
              ) : (
                <p className="text-[13px] text-[#64748B] py-8 text-center">
                  No containers approaching destination.
                </p>
              )}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search container #, seal #, customer, or location..."
            activeFilterCount={activeFiltersCount}
            onResetFilters={clearFilters}
            primaryFilters={
              <>
                <div className="w-full sm:w-44">
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    options={[
                      { label: "All Statuses", value: "ALL" },
                      { label: "Available", value: "Available" },
                      { label: "Assigned", value: "Assigned" },
                      { label: "Empty", value: "Empty" },
                      { label: "Picked Up", value: "Picked Up" },
                      { label: "At Origin", value: "At Origin" },
                      { label: "Gate In", value: "Gate In" },
                      { label: "Loaded", value: "Loaded" },
                      { label: "Departed", value: "Departed" },
                      { label: "In Transit", value: "In Transit" },
                      { label: "At Destination", value: "At Destination" },
                      { label: "Customs Hold", value: "Customs Hold" },
                      { label: "Released", value: "Released" },
                      { label: "Out for Delivery", value: "Out for Delivery" },
                      { label: "Delivered", value: "Delivered" },
                      { label: "Empty Return Pending", value: "Empty Return Pending" },
                      { label: "Returned", value: "Returned" },
                      { label: "Damaged", value: "Damaged" },
                      { label: "Lost", value: "Lost" },
                    ]}
                  />
                </div>
                <div className="w-full sm:w-36">
                  <Select
                    value={sizeFilter}
                    onChange={(e) => setSizeFilter(e.target.value)}
                    options={[
                      { label: "All Sizes", value: "ALL" },
                      { label: "20FT", value: "20FT" },
                      { label: "40FT", value: "40FT" },
                      { label: "40FT HC", value: "40FT HC" },
                      { label: "45FT", value: "45FT" },
                    ]}
                  />
                </div>
              </>
            }
            advancedFilters={
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Equipment Type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  options={[
                    { label: "All Types", value: "ALL" },
                    { label: "Dry Van", value: "Dry Van" },
                    { label: "Reefer", value: "Reefer" },
                    { label: "Open Top", value: "Open Top" },
                    { label: "Flat Rack", value: "Flat Rack" },
                    { label: "Tank", value: "Tank" },
                    { label: "High Cube", value: "High Cube" },
                  ]}
                />
                <Select
                  label="Physical Condition"
                  value={conditionFilter}
                  onChange={(e) => setConditionFilter(e.target.value)}
                  options={[
                    { label: "All Conditions", value: "ALL" },
                    { label: "Good", value: "Good" },
                    { label: "Minor Damage", value: "Minor Damage" },
                    { label: "Damaged", value: "Damaged" },
                    { label: "Critical Damage", value: "Critical Damage" },
                    { label: "Inspection Required", value: "Inspection Required" },
                  ]}
                />
              </div>
            }
          />

          {isTableLoading ? (
            <LoadingState message="Loading container registry..." />
          ) : displayedContainers.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                title="No containers found"
                description={
                  activeFiltersCount > 0
                    ? "Try adjusting your search or active filters."
                    : "Register a physical container to assign equipment and track milestones."
                }
                actionLabel={activeFiltersCount > 0 ? "Reset filters" : "Register Container"}
                onAction={
                  activeFiltersCount > 0
                    ? clearFilters
                    : () => router.push("/operations/containers/create")
                }
              />
            </Card>
          ) : (
            <DataTable
              data={displayedContainers}
              columns={columns}
              hideToolbar
              onRowClick={(c) => router.push(`/operations/containers/${c.id}`)}
            />
          )}
        </div>
      )}
    </PageContainer>
  );
}
