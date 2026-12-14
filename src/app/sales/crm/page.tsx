"use client";

import React from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TableColumn } from "@/types/common";
import { Lead } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { formatCurrency } from "@/lib/utils";
import {
  Users2,
  UserCheck,
  Building2,
  CheckSquare,
  Plus,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { toast } from "sonner";

export default function CrmDashboardPage() {
  const { leads, customers, tasks, toggleTaskStatus } = useCrmStore();

  const totalLeads = leads.length;
  const qualifiedLeads = leads.filter(
    (l) => l.status === "Qualified" || l.status === "Proposal"
  ).length;
  const activeCustomers = customers.filter((c) => c.status === "Active").length;
  const followupsDue = tasks.filter(
    (t) => t.status === "Pending" || t.status === "In Progress"
  ).length;

  const pipelineStages = [
    { name: "New", count: leads.filter((l) => l.status === "New").length },
    { name: "Contacted", count: leads.filter((l) => l.status === "Contacted").length },
    { name: "Qualified", count: leads.filter((l) => l.status === "Qualified").length },
    { name: "Proposal", count: leads.filter((l) => l.status === "Proposal").length },
    { name: "Won", count: leads.filter((l) => l.status === "Won").length },
    { name: "Lost", count: leads.filter((l) => l.status === "Lost").length },
  ];

  const recentLeadsColumns: TableColumn<Lead>[] = [
    {
      key: "leadNumber",
      header: "Lead",
      sortable: true,
      accessor: (lead) => (
        <div>
          <Link
            href={`/sales/leads?id=${lead.id}`}
            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {lead.leadNumber}
          </Link>
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">
            {lead.companyName}
          </span>
        </div>
      ),
    },
    {
      key: "contactName",
      header: "Contact",
      accessor: (lead) => (
        <div>
          <div className="font-medium text-[#172033] dark:text-slate-200">{lead.contactName}</div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400">{lead.email}</div>
        </div>
      ),
    },
    {
      key: "estimatedValue",
      header: "Est. Value",
      sortable: true,
      accessor: (lead) => (
        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
          {formatCurrency(lead.estimatedValue)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Stage",
      sortable: true,
      accessor: (lead) => <StatusBadge status={lead.status} />,
    },
    {
      key: "action",
      header: "Action",
      accessor: (lead) => (
        <Link href={`/sales/leads?id=${lead.id}`}>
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
        title="CRM"
        subtitle="Manage sales leads, customer accounts, and follow-up activities."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/sales/enquiries">
              <Button variant="outline" size="sm">
                Enquiries
              </Button>
            </Link>
            <Link href="/sales/leads">
              <Button variant="primary" size="sm" icon={Plus}>
                New Lead
              </Button>
            </Link>
          </div>
        }
      />

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Total Leads"
          value={totalLeads}
          subtitle="Active opportunities"
          icon={Users2}
          href="/sales/leads"
        />
        <MetricCard
          title="Qualified & Proposal"
          value={qualifiedLeads}
          subtitle="In commercial review"
          icon={UserCheck}
          href="/sales/leads"
        />
        <MetricCard
          title="Active Customers"
          value={activeCustomers}
          subtitle="Contracted shippers"
          icon={Building2}
          href="/sales/customers"
        />
        <MetricCard
          title="Follow-ups Due"
          value={followupsDue}
          subtitle="Pending tasks"
          icon={CheckSquare}
          href="/sales/tasks"
        />
      </div>

      {/* Pipeline Strip */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            Lead Pipeline
          </h2>
          <Link href="/sales/leads" className="text-[12px] font-medium text-[#2563EB] hover:underline">
            Manage pipeline →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {pipelineStages.map((stage) => (
            <Link
              key={stage.name}
              href="/sales/leads"
              className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/40 hover:border-[#2563EB]/50 transition-colors"
            >
              <span className="text-[12px] text-[#64748B] dark:text-slate-400 block">
                {stage.name}
              </span>
              <span className="text-xl font-semibold text-[#172033] dark:text-slate-100 tabular-nums mt-0.5 block">
                {stage.count}
              </span>
            </Link>
          ))}
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <SectionHeader
            title="Recent Leads"
            description="Latest commercial opportunities in the pipeline."
            actions={
              <Link href="/sales/leads" className="text-[13px] font-medium text-[#2563EB] hover:underline">
                View all ({leads.length})
              </Link>
            }
          />
          <DataTable
            data={leads.slice(0, 6)}
            columns={recentLeadsColumns}
            searchPlaceholder="Filter leads..."
            pageSize={6}
            emptyMessage="No leads found."
          />
        </div>

        <div className="space-y-6">
          {/* Pipeline Stage Chart */}
          <div className="space-y-3">
            <SectionHeader title="Stage Breakdown" />
            <Card className="p-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineStages} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} interval={0} tickMargin={4} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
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
                      formatter={(val: unknown) => [`${val} leads`, "Count"]}
                    />
                    <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Pending Follow-ups */}
          <div className="space-y-3">
            <SectionHeader
              title="Follow-ups"
              actions={
                <Link href="/sales/tasks" className="text-[13px] font-medium text-[#2563EB] hover:underline">
                  View all ({tasks.length})
                </Link>
              }
            />
            <Card className="p-0 divide-y divide-[#E2E8F0] dark:divide-slate-800 overflow-hidden">
              {tasks.slice(0, 5).map((task) => {
                const done = task.status === "Completed";
                return (
                  <div key={task.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          toggleTaskStatus(task.id);
                          toast.success("Task status updated");
                        }}
                        aria-label={`Toggle task ${task.title}`}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          done
                            ? "bg-[#15803D] border-[#15803D] text-white"
                            : "border-[#CBD5E1] dark:border-slate-600 hover:border-[#2563EB]"
                        }`}
                      >
                        {done && <CheckCircle2 className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-medium truncate ${
                            done
                              ? "line-through text-[#64748B] dark:text-slate-400"
                              : "text-[#172033] dark:text-slate-100"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">
                          {task.relatedEntityName} • Due {task.dueDate}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
