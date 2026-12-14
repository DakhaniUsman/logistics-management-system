"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TableColumn } from "@/types/common";
import { Job } from "@/types/job";
import { useJobStore } from "@/store/use-job-store";
import { Briefcase, Plus, ArrowRight, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function JobsDashboardAndListPage() {
  const { jobs } = useJobStore();

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");

  const activeJobs = jobs.filter((j) => j.status === "Active" || j.status === "In Progress").length;
  const inProgressCount = jobs.filter((j) => j.status === "In Progress").length;
  const delayedCount = jobs.filter((j) => j.status === "Delayed").length;
  const completedCount = jobs.filter((j) => j.status === "Completed").length;

  const filteredJobs = jobs.filter((j) => {
    if (statusFilter !== "ALL" && j.status !== statusFilter) return false;
    if (priorityFilter !== "ALL" && j.priority !== priorityFilter) return false;
    if (modeFilter !== "ALL" && j.transportMode !== modeFilter) return false;
    return true;
  });

  const columns: TableColumn<Job>[] = [
    {
      key: "jobNumber",
      header: "Job ID",
      sortable: true,
      accessor: (j) => (
        <div className="flex items-center gap-1.5">
          <Link
            href={`/operations/jobs/${j.id}`}
            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            {j.jobNumber || j.jobNo || j.id}
          </Link>
          {j.priority === "Urgent" && (
            <Badge variant="danger" size="sm">
              Urgent
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer",
      sortable: true,
      accessor: (j) => (
        <span className="font-medium text-[#172033] dark:text-slate-100">{j.customerName}</span>
      ),
    },
    {
      key: "route",
      header: "Route",
      accessor: (j) => (
        <div className="flex items-center gap-1.5 text-[#172033] dark:text-slate-200">
          <span>{(j.origin || "").split(" ")[0]}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <span>{(j.destination || "").split(" ")[0]}</span>
        </div>
      ),
    },
    {
      key: "transportMode",
      header: "Mode",
      sortable: true,
      accessor: (j) => (
        <span className="text-[#64748B] dark:text-slate-300">{j.transportMode}</span>
      ),
    },
    {
      key: "assignedTo",
      header: "Operator",
      accessor: (j) => (
        <span className="text-[#64748B] dark:text-slate-400">{j.assignedTo}</span>
      ),
    },
    {
      key: "requiredDeliveryDate",
      header: "Expected Completion",
      sortable: true,
      accessor: (j) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">
          {j.requiredDeliveryDate}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (j) => <StatusBadge status={j.status} />,
    },
    {
      key: "action",
      header: "Action",
      accessor: (j) => (
        <Link href={`/operations/jobs/${j.id}`}>
          <Button variant="ghost" size="xs" icon={ArrowRight} iconPosition="right">
            Open
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Jobs"
        subtitle="Manage end-to-end operational jobs from booking to final delivery."
        actions={
          <Link href="/operations/jobs/create">
            <Button variant="primary" size="sm" icon={Plus}>
              Create Job
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Active Jobs" value={activeJobs} subtitle={`${jobs.length} total`} icon={Briefcase} />
        <MetricCard title="In Progress" value={inProgressCount} subtitle="Moving freight" icon={Clock} />
        <MetricCard title="Delayed" value={delayedCount} subtitle="Needs attention" icon={AlertTriangle} />
        <MetricCard title="Completed" value={completedCount} subtitle="Closed jobs" icon={CheckCircle2} />
      </div>

      <DataTable
        data={filteredJobs}
        columns={columns}
        searchPlaceholder="Search jobs by ID, customer, quotation, or route..."
        searchKey={(j) =>
          `${j.jobNumber || ""} ${j.customerName} ${j.quotationNumber || ""} ${j.origin} ${j.destination} ${j.cargoDescription}`
        }
        emptyMessage="No operational jobs match your filters."
        filters={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "ALL" },
                { label: "Active", value: "Active" },
                { label: "In Progress", value: "In Progress" },
                { label: "On Hold", value: "On Hold" },
                { label: "Delayed", value: "Delayed" },
                { label: "Completed", value: "Completed" },
              ]}
            />
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { label: "All Priorities", value: "ALL" },
                { label: "Urgent", value: "Urgent" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ]}
            />
            <Select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              options={[
                { label: "All Modes", value: "ALL" },
                { label: "Ocean Freight", value: "Ocean Freight" },
                { label: "Air Freight", value: "Air Freight" },
                { label: "Road Transport", value: "Road Transport" },
              ]}
            />
          </div>
        }
      />
    </PageContainer>
  );
}
