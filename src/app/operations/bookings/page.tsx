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
import { TableColumn } from "@/types/common";
import { Booking } from "@/types/booking";
import { useBookingStore } from "@/store/use-booking-store";
import {
  Ship,
  Plane,
  Truck,
  Train,
  Globe,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Download,
  Calendar,
  ArrowRight,
  BookmarkCheck,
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

export default function BookingsListPage() {
  const router = useRouter();
  const { bookings } = useBookingStore();

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [carrierFilter, setCarrierFilter] = useState<string>("ALL");

  const totalCount = bookings.length;
  const confirmedCount = bookings.filter((b) => b.status === "Confirmed").length;
  const pendingCount = bookings.filter(
    (b) => b.status === "Requested" || b.status === "Pending Confirmation"
  ).length;
  const attentionRequired = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === "Rejected" || b.status === "Amendment Requested"
      ),
    [bookings]
  );

  const uniqueCarriers = useMemo(() => {
    const set = new Set<string>();
    bookings.forEach((b) => {
      if (b.carrierName) set.add(b.carrierName);
    });
    return Array.from(set).sort();
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (
        activeTab === "attention" &&
        b.status !== "Rejected" &&
        b.status !== "Amendment Requested"
      ) {
        return false;
      }
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (modeFilter !== "ALL" && b.transportMode !== modeFilter) return false;
      if (carrierFilter !== "ALL" && b.carrierName !== carrierFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${b.bookingNumber} ${b.shipmentId} ${b.customerName} ${b.carrierName} ${
          b.bookingReference || ""
        } ${b.origin} ${b.destination}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, activeTab, statusFilter, modeFilter, carrierFilter, searchQuery]);

  const activeFiltersCount = [
    statusFilter !== "ALL",
    modeFilter !== "ALL",
    carrierFilter !== "ALL",
    searchQuery.trim() !== "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setModeFilter("ALL");
    setCarrierFilter("ALL");
  };

  const upcomingSorted = useMemo(() => {
    return [...bookings]
      .filter((b) => b.status !== "Cancelled" && b.status !== "Completed")
      .sort((a, b) => new Date(a.etd).getTime() - new Date(b.etd).getTime())
      .slice(0, 8);
  }, [bookings]);

  const carrierData = useMemo(() => {
    const counts: Record<string, number> = {};
    bookings.forEach((b) => {
      counts[b.carrierName] = (counts[b.carrierName] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [bookings]);

  const handleExportCSV = () => {
    const headers = [
      "Booking Number",
      "Shipment ID",
      "Customer",
      "Carrier",
      "Mode",
      "Origin",
      "Destination",
      "ETD",
      "ETA",
      "Status",
    ];
    const rows = filteredBookings.map((b) => [
      b.bookingNumber,
      b.shipmentId,
      b.customerName,
      b.carrierName,
      b.transportMode,
      b.origin,
      b.destination,
      b.etd,
      b.eta,
      b.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `floq-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredBookings.length} bookings`);
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case "Sea":
        return <Ship className="w-3.5 h-3.5 text-[#64748B]" />;
      case "Air":
        return <Plane className="w-3.5 h-3.5 text-[#64748B]" />;
      case "Road":
        return <Truck className="w-3.5 h-3.5 text-[#64748B]" />;
      case "Rail":
        return <Train className="w-3.5 h-3.5 text-[#64748B]" />;
      default:
        return <Globe className="w-3.5 h-3.5 text-[#64748B]" />;
    }
  };

  const columns: TableColumn<Booking>[] = [
    {
      key: "bookingNumber",
      header: "Booking",
      sortable: true,
      render: (b) => (
        <div className="space-y-0.5">
          <Link
            href={`/operations/bookings/${b.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {b.bookingNumber}
          </Link>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400 font-mono block">
            {b.bookingReference || b.shipmentId}
          </span>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer",
      sortable: true,
      render: (b) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {b.customerName}
          </p>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400 font-mono">
            {b.jobId}
          </p>
        </div>
      ),
    },
    {
      key: "carrierName",
      header: "Carrier & Mode",
      sortable: true,
      render: (b) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {getModeIcon(b.transportMode)}
            <span>{b.carrierName}</span>
          </div>
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">
            {b.transportMode} • {b.serviceType}
          </span>
        </div>
      ),
    },
    {
      key: "origin",
      header: "Route",
      render: (b) => (
        <div className="flex items-center gap-1.5 text-[13px] text-[#172033] dark:text-slate-200 max-w-[230px]">
          <span className="truncate">{b.origin}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <span className="truncate">{b.destination}</span>
        </div>
      ),
    },
    {
      key: "etd",
      header: "ETD / ETA",
      sortable: true,
      render: (b) => (
        <div className="text-[12px] font-mono space-y-0.5">
          <div className="text-[#172033] dark:text-slate-200">ETD {b.etd}</div>
          <div className="text-[#64748B] dark:text-slate-400">ETA {b.eta}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (b) => <StatusBadge status={b.status} />,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Bookings"
        subtitle="Manage carrier space allocations, vessel/flight schedules, and booking confirmations."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={Download} onClick={handleExportCSV}>
              Export
            </Button>
            <Link href="/operations/bookings/create">
              <Button variant="primary" size="sm" icon={Plus}>
                Create Booking
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Bookings"
          value={totalCount}
          subtitle="All carrier allocations"
          icon={BookmarkCheck}
        />
        <MetricCard
          title="Confirmed"
          value={confirmedCount}
          subtitle="Space locked with carrier"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Pending Confirmation"
          value={pendingCount}
          subtitle="Awaiting carrier release"
          icon={Clock}
        />
        <MetricCard
          title="Attention Required"
          value={attentionRequired.length}
          subtitle="Rejected or amendments"
          icon={AlertTriangle}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Bookings", count: bookings.length },
          { id: "attention", label: "Attention Required", count: attentionRequired.length },
          { id: "schedule", label: "Schedule & Carriers" },
        ]}
      />

      {activeTab === "schedule" ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <Card className="lg:col-span-3 p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Top Carrier Allocations
              </h2>
              <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                Active bookings distributed by carrier partner
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={carrierData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} interval={0} tickMargin={6} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "var(--surface-subtle)" }}
                    formatter={(val: unknown) => [`${val} Bookings`, "Allocations"]}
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
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-2 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                  Upcoming Departures
                </h2>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  Next scheduled ETD departures
                </p>
              </div>
              <Calendar className="w-4 h-4 text-[#64748B]" />
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-[260px] overflow-y-auto">
              {upcomingSorted.length > 0 ? (
                upcomingSorted.map((b) => (
                  <Link
                    key={b.id}
                    href={`/operations/bookings/${b.id}`}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 px-2 rounded-md transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100 truncate">
                        {b.bookingNumber} • {b.carrierName}
                      </p>
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">
                        {b.origin} → {b.destination}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-[12px] font-mono font-medium text-[#172033] dark:text-slate-200">
                        {b.etd}
                      </p>
                      <StatusBadge status={b.status} />
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-[13px] text-[#64748B] py-8 text-center">
                  No upcoming departures scheduled.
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
            searchPlaceholder="Search booking #, shipment, customer, carrier, or route..."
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
                      { label: "Draft", value: "Draft" },
                      { label: "Requested", value: "Requested" },
                      { label: "Pending Confirmation", value: "Pending Confirmation" },
                      { label: "Confirmed", value: "Confirmed" },
                      { label: "Amendment Requested", value: "Amendment Requested" },
                      { label: "Amended", value: "Amended" },
                      { label: "Rejected", value: "Rejected" },
                      { label: "Cancelled", value: "Cancelled" },
                      { label: "Completed", value: "Completed" },
                    ]}
                  />
                </div>
                <div className="w-full sm:w-36">
                  <Select
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    options={[
                      { label: "All Modes", value: "ALL" },
                      { label: "Sea", value: "Sea" },
                      { label: "Air", value: "Air" },
                      { label: "Road", value: "Road" },
                      { label: "Rail", value: "Rail" },
                      { label: "Multimodal", value: "Multimodal" },
                    ]}
                  />
                </div>
              </>
            }
            advancedFilters={
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Carrier Partner"
                  value={carrierFilter}
                  onChange={(e) => setCarrierFilter(e.target.value)}
                  options={[
                    { label: "All Carriers", value: "ALL" },
                    ...uniqueCarriers.map((c) => ({ label: c, value: c })),
                  ]}
                />
              </div>
            }
          />

          {filteredBookings.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                title="No bookings found"
                description={
                  activeFiltersCount > 0
                    ? "Try clearing or adjusting your active filters."
                    : "Create your first carrier booking to reserve shipment space."
                }
                actionLabel={activeFiltersCount > 0 ? "Clear filters" : "Create Booking"}
                onAction={
                  activeFiltersCount > 0
                    ? clearFilters
                    : () => router.push("/operations/bookings/create")
                }
              />
            </Card>
          ) : (
            <DataTable
              data={filteredBookings}
              columns={columns}
              hideToolbar
              onRowClick={(b) => router.push(`/operations/bookings/${b.id}`)}
            />
          )}
        </div>
      )}
    </PageContainer>
  );
}
