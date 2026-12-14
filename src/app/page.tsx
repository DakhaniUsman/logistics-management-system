"use client";

import React from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { TableColumn } from "@/types/common";
import { Job } from "@/types/job";
import {
  Briefcase,
  Ship,
  ShieldCheck,
  Truck,
  FileWarning,
  PackageCheck,
  Plus,
  ArrowRight,
  AlertTriangle,
  Clock,
  FileCheck,
  Boxes,
} from "lucide-react";
import { useJobStore } from "@/store/use-job-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useCustomsStore } from "@/store/use-customs-store";
import { useTransportStore } from "@/store/use-transport-store";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { useDocumentStore } from "@/store/use-document-store";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function GlobalDashboardPage() {
  const { jobs } = useJobStore();
  const { shipments } = useShipmentStore();
  const { declarations } = useCustomsStore();
  const { requests: transportReqs, trips: transportTrips } = useTransportStore();
  const { grns } = useWarehouseStore();
  const { deliveries, pods } = useDeliveryStore();
  const { documents } = useDocumentStore();

  // Key operational metrics
  const activeJobsCount = jobs.filter((j) => j.status === "Active" || j.status === "In Progress").length;
  const inTransitCount = shipments.filter((s) => s.status === "In Transit").length;
  const pendingCustomsCount = declarations.filter(
    (d) =>
      d.status === "Under Assessment" ||
      d.status === "Examination Required" ||
      d.status === "Query Raised" ||
      d.status === "Draft"
  ).length;
  const pendingDeliveriesCount = deliveries.filter(
    (d) => d.status !== "Completed" && d.status !== "Delivered" && d.status !== "Cancelled"
  ).length;
  const pendingDocumentsCount = documents.filter(
    (d) =>
      d.verificationStatus === "Not Reviewed" ||
      d.verificationStatus === "Under Review" ||
      d.status === "Pending Verification"
  ).length;
  const completedDeliveriesCount = deliveries.filter(
    (d) => d.status === "Completed" || d.status === "Delivered"
  ).length;

  // Attention items
  const delayedShipmentsCount = shipments.filter((s) => s.status === "Delayed" || s.isDelayed).length;
  const unassignedTransportCount = transportReqs.filter((r) => r.status === "Pending Assignment").length;
  const pendingGrnCount = grns.filter(
    (g) => g.status === "Pending Verification" || g.status === "Discrepancy"
  ).length;
  const unverifiedPodsCount = pods.filter(
    (p) => p.status === "Under Verification" || p.status === "Pending"
  ).length;

  const attentionItems = [
    {
      id: "delayed-shipments",
      title: "Delayed shipments",
      count: delayedShipmentsCount,
      description: `${delayedShipmentsCount} shipment${delayedShipmentsCount === 1 ? "" : "s"} behind schedule`,
      href: "/operations/shipments",
      actionLabel: "Review shipments",
      severity: delayedShipmentsCount > 0 ? ("error" as const) : ("neutral" as const),
      icon: AlertTriangle,
    },
    {
      id: "pending-customs",
      title: "Pending customs clearance",
      count: pendingCustomsCount,
      description: `${pendingCustomsCount} declaration${pendingCustomsCount === 1 ? "" : "s"} awaiting assessment or filing`,
      href: "/operations/customs",
      actionLabel: "Open customs",
      severity: pendingCustomsCount > 0 ? ("warning" as const) : ("neutral" as const),
      icon: ShieldCheck,
    },
    {
      id: "missing-docs",
      title: "Documents pending verification",
      count: pendingDocumentsCount,
      description: `${pendingDocumentsCount} trade document${pendingDocumentsCount === 1 ? "" : "s"} require review`,
      href: "/documents/verification",
      actionLabel: "Verify documents",
      severity: pendingDocumentsCount > 0 ? ("warning" as const) : ("neutral" as const),
      icon: FileWarning,
    },
    {
      id: "unassigned-transport",
      title: "Unassigned transport requests",
      count: unassignedTransportCount,
      description: `${unassignedTransportCount} haulage request${unassignedTransportCount === 1 ? "" : "s"} need vehicle assignment`,
      href: "/operations/transport",
      actionLabel: "Assign fleet",
      severity: unassignedTransportCount > 0 ? ("warning" as const) : ("neutral" as const),
      icon: Truck,
    },
    {
      id: "pending-grn",
      title: "Pending warehouse receipts",
      count: pendingGrnCount,
      description: `${pendingGrnCount} GRN${pendingGrnCount === 1 ? "" : "s"} awaiting verification`,
      href: "/warehouse/grn",
      actionLabel: "Inspect GRNs",
      severity: pendingGrnCount > 0 ? ("info" as const) : ("neutral" as const),
      icon: Boxes,
    },
    {
      id: "unverified-pods",
      title: "Unverified PODs",
      count: unverifiedPodsCount,
      description: `${unverifiedPodsCount} proof of delivery record${unverifiedPodsCount === 1 ? "" : "s"} awaiting sign-off`,
      href: "/operations/delivery/pod",
      actionLabel: "Verify PODs",
      severity: unverifiedPodsCount > 0 ? ("info" as const) : ("neutral" as const),
      icon: FileCheck,
    },
  ].filter((item) => item.count > 0);

  // Operational pipeline volume chart (uniform brand accent, clean axes)
  const stageVolumeData = [
    { stage: "Jobs", count: jobs.length },
    { stage: "Shipments", count: shipments.length },
    { stage: "Customs", count: declarations.length },
    { stage: "Transport", count: transportTrips.length },
    { stage: "GRNs", count: grns.length },
    { stage: "Deliveries", count: deliveries.length },
  ];

  // Recent operational activity columns (Section 6.4)
  const recentActivityColumns: TableColumn<Job>[] = [
    {
      key: "jobNumber",
      header: "Job ID",
      sortable: true,
      accessor: (job) => (
        <Link
          href={`/operations/jobs/${job.id}`}
          className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
        >
          {job.jobNumber || job.jobNo || job.id}
        </Link>
      ),
    },
    {
      key: "customerName",
      header: "Customer",
      sortable: true,
      accessor: (job) => (
        <span className="font-medium text-[#172033] dark:text-slate-100">
          {job.customerName}
        </span>
      ),
    },
    {
      key: "origin",
      header: "Origin",
      accessor: (job) => (
        <span className="text-[#64748B] dark:text-slate-400">
          {(job.origin || "").split(",")[0]}
        </span>
      ),
    },
    {
      key: "destination",
      header: "Destination",
      accessor: (job) => (
        <span className="text-[#64748B] dark:text-slate-400">
          {(job.destination || "").split(",")[0]}
        </span>
      ),
    },
    {
      key: "transportMode",
      header: "Mode",
      sortable: true,
      accessor: (job) => (
        <span className="text-[#172033] dark:text-slate-200">{job.transportMode}</span>
      ),
    },
    {
      key: "status",
      header: "Current Status",
      sortable: true,
      accessor: (job) => <StatusBadge status={job.status} />,
    },
    {
      key: "requiredDeliveryDate",
      header: "Expected Delivery",
      sortable: true,
      accessor: (job) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">
          {job.requiredDeliveryDate}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      accessor: (job) => (
        <Link href={`/operations/jobs/${job.id}`}>
          <Button variant="ghost" size="xs" icon={ArrowRight} iconPosition="right">
            Open
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageContainer>
      {/* Section 1: Page Header */}
      <PageHeader
        title="Overview"
        subtitle="Monitor your logistics operations and pending activities."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/operations/jobs">
              <Button variant="outline" size="sm">
                View All Jobs
              </Button>
            </Link>
            <Link href="/operations/jobs/create">
              <Button variant="primary" size="sm" icon={Plus}>
                Create Job
              </Button>
            </Link>
          </div>
        }
      />

      {/* Section 2: Key Operational Metrics */}
      <section aria-label="Key operational metrics">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <MetricCard
            title="Active Jobs"
            value={activeJobsCount}
            subtitle={`${jobs.length} total`}
            icon={Briefcase}
            href="/operations/jobs"
          />
          <MetricCard
            title="In Transit"
            value={inTransitCount}
            subtitle="Active shipments"
            icon={Ship}
            href="/operations/shipments"
          />
          <MetricCard
            title="Pending Customs"
            value={pendingCustomsCount}
            subtitle="Awaiting clearance"
            icon={ShieldCheck}
            href="/operations/customs"
          />
          <MetricCard
            title="Pending Deliveries"
            value={pendingDeliveriesCount}
            subtitle="Scheduled or out"
            icon={Truck}
            href="/operations/delivery"
          />
          <MetricCard
            title="Pending Documents"
            value={pendingDocumentsCount}
            subtitle="Needs verification"
            icon={FileWarning}
            href="/documents/verification"
          />
          <MetricCard
            title="Completed Deliveries"
            value={completedDeliveriesCount}
            subtitle="Delivered & closed"
            icon={PackageCheck}
            href="/operations/delivery"
          />
        </div>
      </section>

      {/* Section 3: Attention Required & Section 5: Operational Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attention Required */}
        <section className="lg:col-span-2 space-y-3">
          <SectionHeader
            title="Attention required"
            description="Operational tasks and exceptions that need immediate action."
          />

          <Card className="p-0 divide-y divide-[#E2E8F0] dark:divide-slate-800 overflow-hidden">
            {attentionItems.length > 0 ? (
              attentionItems.map((item) => {
                const Icon = item.icon;
                const badgeClass =
                  item.severity === "error"
                    ? "bg-[#FEF2F2] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-400"
                    : item.severity === "warning"
                    ? "bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-400"
                    : "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-400";

                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className={`p-2 rounded-md shrink-0 ${badgeClass}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                            {item.title}
                          </span>
                          <span className={`px-1.5 py-0.5 text-[11px] font-medium rounded-full tabular-nums ${badgeClass}`}>
                            {item.count}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <Link href={item.href} className="shrink-0">
                      <Button variant="outline" size="xs" icon={ArrowRight} iconPosition="right">
                        {item.actionLabel}
                      </Button>
                    </Link>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-[13px] text-[#64748B]">
                All operational queues are clear. No immediate actions required.
              </div>
            )}
          </Card>
        </section>

        {/* Operational Overview Chart */}
        <section className="space-y-3">
          <SectionHeader
            title="Operational volume"
            description="Active records across execution stages."
          />

          <Card className="p-4 flex flex-col justify-between h-[calc(100%-3.25rem)]">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageVolumeData} margin={{ top: 12, right: 12, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="stage"
                    stroke="var(--text-muted)"
                    fontSize={10}
                    interval={0}
                    tickMargin={6}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--surface-subtle)" }}
                    contentStyle={{
                      backgroundColor: "var(--popover)",
                      borderColor: "var(--border)",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "var(--popover-foreground)",
                    }}
                    itemStyle={{ color: "var(--popover-foreground)" }}
                    labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                    formatter={(val: unknown) => [`${val} records`, "Count"]}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-3 mt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-[12px] text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Live branch totals
              </span>
              <Link href="/operations/jobs" className="font-medium text-[#2563EB] hover:underline">
                View jobs →
              </Link>
            </div>
          </Card>
        </section>
      </div>

      {/* Section 4: Recent Operational Activity */}
      <section className="space-y-3">
        <SectionHeader
          title="Recent operational activity"
          description="Latest logistics jobs and their current delivery timeline."
          actions={
            <Link href="/operations/jobs" className="text-[13px] font-medium text-[#2563EB] hover:underline">
              View all ({jobs.length})
            </Link>
          }
        />

        <DataTable
          data={jobs.slice(0, 10)}
          columns={recentActivityColumns}
          searchPlaceholder="Search by job ID, customer, or destination..."
          searchKey={(j) => `${j.jobNumber || ""} ${j.customerName} ${j.origin} ${j.destination}`}
          pageSize={8}
          emptyMessage="No operational jobs found for the active branch."
        />
      </section>
    </PageContainer>
  );
}
