"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import {
  CustomsDeclaration,
  CustomsType,
  DutyPaymentStatus,
  CUSTOMS_TYPES,
  MOCK_CUSTOMS_OFFICES,
} from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { CustomsFormModal } from "@/components/customs/customs-form-modal";
import { CustomsFilingModal } from "@/components/customs/customs-filing-modal";
import { DutyPaymentModal } from "@/components/customs/duty-payment-modal";
import { ExaminationModal } from "@/components/customs/examination-modal";
import { CustomsQueryModal } from "@/components/customs/customs-query-modal";
import {
  ShieldCheck,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Send,
  Plus,
  RefreshCw,
  FileCheck2,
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

export default function CustomsDashboardPage() {
  const router = useRouter();
  const {
    declarations,
    filters,
    isLoading,
    fetchDeclarations,
    setFilters,
    clearFilters,
    getDashboardKPIs,
    isFormModalOpen,
    openFormModal,
    closeFormModal,
    isFilingModalOpen,
    openFilingModal,
    closeFilingModal,
    isDutyModalOpen,
    openDutyModal,
    closeDutyModal,
    isExaminationModalOpen,
    closeExaminationModal,
    isQueryModalOpen,
    openQueryModal,
    closeQueryModal,
    selectedDeclaration,
  } = useCustomsStore();

  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    fetchDeclarations();
  }, [fetchDeclarations]);

  const kpis = getDashboardKPIs();

  const pendingFilingCount = declarations.filter((d) =>
    ["Draft", "Documents Pending", "Ready to File"].includes(d.status)
  ).length;
  const attentionCount = kpis.queryRaised + kpis.onHold;

  const filteredDeclarations = useMemo(() => {
    return declarations.filter((d) => {
      if (
        activeTab === "filing" &&
        !["Draft", "Documents Pending", "Ready to File"].includes(d.status)
      ) {
        return false;
      }
      if (
        activeTab === "duty" &&
        d.status !== "Duty Pending" &&
        d.dutyPaymentStatus !== "Pending"
      ) {
        return false;
      }
      if (
        activeTab === "attention" &&
        !["Query Raised", "On Hold", "Examination Required"].includes(d.status)
      ) {
        return false;
      }

      if (filters.customsType && filters.customsType !== "ALL" && d.customsType !== filters.customsType) {
        return false;
      }
      if (filters.customsOffice && d.customsOffice !== filters.customsOffice) {
        return false;
      }
      if (
        filters.dutyStatus &&
        filters.dutyStatus !== "ALL" &&
        d.dutyPaymentStatus !== filters.dutyStatus
      ) {
        return false;
      }
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        const hay = `${d.declarationNumber} ${d.jobNumber} ${d.shipmentNumber} ${
          d.customerName
        } ${d.brokerName || ""} ${d.customsOffice} ${d.portOfEntry}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [declarations, activeTab, filters]);

  const statusChartData = useMemo(() => {
    const map: Record<string, number> = {};
    declarations.forEach((d) => {
      map[d.status] = (map[d.status] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [declarations]);

  const activeFilterCount = [
    Boolean(filters.search?.trim()),
    Boolean(filters.customsType && filters.customsType !== "ALL"),
    Boolean(filters.customsOffice),
    Boolean(filters.dutyStatus && filters.dutyStatus !== "ALL"),
  ].filter(Boolean).length;

  const columns: TableColumn<CustomsDeclaration>[] = [
    {
      key: "declarationNumber",
      header: "Declaration",
      sortable: true,
      render: (dec) => (
        <div className="space-y-0.5">
          <Link
            href={`/operations/customs/${dec.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-mono font-semibold text-[13px] text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {dec.declarationNumber}
          </Link>
          <span className="text-[12px] text-[#64748B] block">
            {dec.customsType} • {dec.direction}
          </span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Job & Customer",
      render: (dec) => (
        <div className="space-y-0.5">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {dec.customerName}
          </p>
          <p className="text-[12px] font-mono text-[#64748B]">
            {dec.jobNumber} • {dec.shipmentNumber}
          </p>
        </div>
      ),
    },
    {
      key: "customsOffice",
      header: "Port & Customs Office",
      render: (dec) => (
        <div className="space-y-0.5 max-w-[210px]">
          <p className="text-[13px] font-medium text-[#172033] dark:text-slate-100 truncate">
            {dec.portOfEntry}
          </p>
          <p className="text-[12px] text-[#64748B] truncate">{dec.customsOffice}</p>
        </div>
      ),
    },
    {
      key: "dutyPaymentStatus",
      header: "Duty Status",
      render: (dec) => (
        <div className="space-y-0.5">
          <p className="font-mono text-[13px] font-medium text-[#172033] dark:text-slate-100">
            {dec.currency} {dec.totalPayable.toLocaleString()}
          </p>
          <Badge
            variant={
              dec.dutyPaymentStatus === "Paid"
                ? "success"
                : dec.dutyPaymentStatus === "Pending"
                ? "warning"
                : "default"
            }
          >
            {dec.dutyPaymentStatus}
          </Badge>
        </div>
      ),
    },
    {
      key: "status",
      header: "Filing & Clearance",
      sortable: true,
      render: (dec) => <StatusBadge status={dec.status} />,
    },
    {
      key: "actions",
      header: "Next Action",
      render: (dec) => {
        if (["Draft", "Documents Pending", "Ready to File"].includes(dec.status)) {
          return (
            <Button
              variant="primary"
              size="xs"
              icon={Send}
              onClick={(e) => {
                e.stopPropagation();
                openFilingModal(dec);
              }}
            >
              File
            </Button>
          );
        }
        if (
          dec.status === "Duty Pending" ||
          (dec.dutyPaymentStatus === "Pending" && dec.totalPayable > 0)
        ) {
          return (
            <Button
              variant="primary"
              size="xs"
              icon={CreditCard}
              onClick={(e) => {
                e.stopPropagation();
                openDutyModal(dec);
              }}
            >
              Pay Duty
            </Button>
          );
        }
        if (dec.status === "Query Raised") {
          return (
            <Button
              variant="outline"
              size="xs"
              icon={AlertTriangle}
              onClick={(e) => {
                e.stopPropagation();
                openQueryModal(dec);
              }}
            >
              Respond
            </Button>
          );
        }
        return (
          <Button
            variant="outline"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/operations/customs/${dec.id}`);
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
        title="Customs Clearance"
        subtitle="Manage import and export declarations, regulatory filing, duty challans, and examinations."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchDeclarations()}
            >
              Refresh
            </Button>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openFormModal(null)}>
              Create Declaration
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Pending Filing / Docs"
          value={pendingFilingCount}
          subtitle="Awaiting submission"
          icon={FileCheck2}
          onClick={() => setActiveTab("filing")}
        />
        <MetricCard
          title="Duty Pending"
          value={kpis.dutyPending}
          subtitle={`Total ${kpis.totalDutyPendingAmount.toLocaleString()} due`}
          icon={CreditCard}
          onClick={() => setActiveTab("duty")}
        />
        <MetricCard
          title="Queries & Holds"
          value={attentionCount}
          subtitle="Objections or port holds"
          icon={AlertTriangle}
          onClick={() => setActiveTab("attention")}
        />
        <MetricCard
          title="Cleared / Released"
          value={kpis.cleared}
          subtitle="Out of charge granted"
          icon={CheckCircle2}
          onClick={() => setActiveTab("all")}
        />
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "all", label: "All Declarations", count: declarations.length },
          { id: "filing", label: "Ready / Docs Pending", count: pendingFilingCount },
          { id: "duty", label: "Duty Pending", count: kpis.dutyPending },
          { id: "attention", label: "Queries, Exams & Holds", count: attentionCount + kpis.examination },
          { id: "analytics", label: "Clearance Summary" },
        ]}
      />

      {activeTab === "analytics" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-5 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Declarations by Clearance Stage
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Current distribution across regulatory workflows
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
                    formatter={(val: unknown) => [`${val} Declarations`, "Count"]}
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
              Volume by Trade Direction
            </h2>
            <div className="space-y-3">
              {CUSTOMS_TYPES.map((type) => {
                const count = declarations.filter((d) => d.customsType === type).length;
                return (
                  <div
                    key={type}
                    className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 flex items-center justify-between text-[13px]"
                  >
                    <span className="font-medium text-[#172033] dark:text-slate-100">
                      {type} Declarations
                    </span>
                    <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="p-3 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 flex items-center gap-2 text-[12px] text-[#1D4ED8] dark:text-blue-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Integrated with Document Center verification checks.</span>
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar
            searchValue={filters.search || ""}
            onSearchChange={(val) => setFilters({ search: val })}
            searchPlaceholder="Search declaration #, job #, customer, broker, or port..."
            activeFilterCount={activeFilterCount}
            onResetFilters={clearFilters}
            primaryFilters={
              <>
                <div className="w-full sm:w-40">
                  <Select
                    value={filters.customsType || "ALL"}
                    onChange={(e) =>
                      setFilters({ customsType: e.target.value as CustomsType | "ALL" })
                    }
                    options={[
                      { label: "All Types", value: "ALL" },
                      ...CUSTOMS_TYPES.map((t) => ({ label: t, value: t })),
                    ]}
                  />
                </div>
                <div className="w-full sm:w-44">
                  <Select
                    value={filters.dutyStatus || "ALL"}
                    onChange={(e) =>
                      setFilters({ dutyStatus: e.target.value as DutyPaymentStatus | "ALL" })
                    }
                    options={[
                      { label: "All Duty Statuses", value: "ALL" },
                      { label: "Duty Pending", value: "Pending" },
                      { label: "Duty Paid", value: "Paid" },
                    ]}
                  />
                </div>
              </>
            }
            advancedFilters={
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Customs Office"
                  value={filters.customsOffice || ""}
                  onChange={(e) => setFilters({ customsOffice: e.target.value })}
                  options={[
                    { label: "All Customs Offices", value: "" },
                    ...MOCK_CUSTOMS_OFFICES.map((o) => ({ label: o, value: o })),
                  ]}
                />
              </div>
            }
          />

          {filteredDeclarations.length === 0 && !isLoading ? (
            <Card className="p-8">
              <EmptyState
                title="No customs declarations found"
                description={
                  activeFilterCount > 0 || activeTab !== "all"
                    ? "Try clearing active filters or switching tabs."
                    : "Create a customs declaration to start filing and duty workflows."
                }
                actionLabel={activeFilterCount > 0 ? "Clear filters" : "Create Declaration"}
                onAction={
                  activeFilterCount > 0 ? clearFilters : () => openFormModal(null)
                }
              />
            </Card>
          ) : (
            <DataTable
              data={filteredDeclarations}
              columns={columns}
              isLoading={isLoading}
              hideToolbar
              onRowClick={(dec) => router.push(`/operations/customs/${dec.id}`)}
            />
          )}
        </div>
      )}

      <CustomsFormModal
        isOpen={isFormModalOpen}
        onClose={closeFormModal}
        declaration={selectedDeclaration}
      />
      <CustomsFilingModal
        isOpen={isFilingModalOpen}
        onClose={closeFilingModal}
        declaration={selectedDeclaration}
      />
      <DutyPaymentModal
        isOpen={isDutyModalOpen}
        onClose={closeDutyModal}
        declaration={selectedDeclaration}
      />
      <ExaminationModal
        isOpen={isExaminationModalOpen}
        onClose={closeExaminationModal}
        declaration={selectedDeclaration}
      />
      <CustomsQueryModal
        isOpen={isQueryModalOpen}
        onClose={closeQueryModal}
        declaration={selectedDeclaration}
      />
    </PageContainer>
  );
}
