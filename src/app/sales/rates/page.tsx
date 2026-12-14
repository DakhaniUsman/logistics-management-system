"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TableColumn, TransportMode } from "@/types/common";
import { Rate, RateCategory, RateStatus, RateUnit } from "@/types/rate";
import { useRateStore } from "@/store/use-rate-store";
import { MOCK_VENDORS, MOCK_CARRIERS } from "@/data/mock/vendor-data";
import { formatCurrency } from "@/lib/utils";
import {
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

export default function RatesDashboardAndListPage() {
  const { rates, addRate, duplicateRate } = useRateStore();

  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [formData, setFormData] = useState({
    rateType: "Ocean Freight" as RateCategory,
    serviceType: "Port-to-Port",
    vendorId: MOCK_VENDORS[0].id,
    vendorName: MOCK_VENDORS[0].name,
    carrierId: MOCK_CARRIERS[0].id,
    carrierName: MOCK_CARRIERS[0].name,
    origin: "Mumbai Port (JNPT)",
    originCountry: "India",
    destination: "Jebel Ali Port",
    destinationCountry: "UAE",
    transportMode: "Ocean Freight" as TransportMode,
    containerType: "40ft High Cube",
    containerSize: "40FT",
    rate: 80000,
    currency: "INR",
    unit: "Per Container" as RateUnit,
    minimumCharge: 80000,
    validFrom: "2026-08-15",
    validUntil: "2026-09-15",
    status: "Active" as RateStatus,
    terms: "Subject to BAF & THC charges.",
    notes: "",
    createdBy: "Dakhani Usman",
    updatedBy: "Dakhani Usman",
  });

  const totalRates = rates.length;
  const activeRates = rates.filter((r) => r.status === "Active").length;
  const expiringSoon = rates.filter((r) => r.status === "Expiring Soon").length;
  const expiredRates = rates.filter((r) => r.status === "Expired").length;

  const filteredRates = rates.filter((r) => {
    if (typeFilter !== "ALL" && r.rateType !== typeFilter) return false;
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    return true;
  });

  const columns: TableColumn<Rate>[] = [
    {
      key: "vendorName",
      header: "Vendor",
      sortable: true,
      accessor: (r) => (
        <div>
          <Link
            href={`/sales/rates/${r.id}`}
            className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {r.vendorName}
          </Link>
          <span className="font-mono text-[12px] text-[#64748B]">{r.rateNumber}</span>
        </div>
      ),
    },
    {
      key: "rateType",
      header: "Mode / Category",
      sortable: true,
      accessor: (r) => <span className="text-[#172033] dark:text-slate-200">{r.rateType}</span>,
    },
    {
      key: "route",
      header: "Origin & Destination",
      accessor: (r) => (
        <div className="flex items-center gap-1.5 text-[#172033] dark:text-slate-200">
          <span>{r.origin.split(" ")[0]}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <span>{r.destination.split(" ")[0]}</span>
        </div>
      ),
    },
    {
      key: "validUntil",
      header: "Validity",
      sortable: true,
      accessor: (r) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">
          {r.validUntil}
        </span>
      ),
    },
    {
      key: "rate",
      header: "Rate",
      sortable: true,
      accessor: (r) => (
        <div>
          <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 block">
            {formatCurrency(r.rate, r.currency)}
          </span>
          <span className="text-[11px] text-[#64748B]">
            {r.currency} · {r.unit}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "action",
      header: "Action",
      accessor: (r) => (
        <div className="flex items-center gap-1.5">
          <Link href={`/sales/rates/${r.id}`}>
            <Button variant="ghost" size="xs">
              View
            </Button>
          </Link>
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              const dup = duplicateRate(r.id);
              if (dup) toast.success(`Duplicated rate as ${dup.rateNumber}`);
            }}
          >
            Copy
          </Button>
        </div>
      ),
    },
  ];

  const handleVendorSelect = (vendId: string) => {
    const v = MOCK_VENDORS.find((ven) => ven.id === vendId);
    if (v) {
      setFormData({ ...formData, vendorId: v.id, vendorName: v.name });
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newRate = addRate(formData);
    toast.success(`Created rate ${newRate.rateNumber} for ${newRate.vendorName}`);
    setIsCreateDrawerOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Rates"
        subtitle="Manage carrier freight tariffs, validity windows, and vendor costs."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/sales/rates/comparison">
              <Button variant="outline" size="sm" icon={SlidersHorizontal}>
                Compare Rates
              </Button>
            </Link>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateDrawerOpen(true)}>
              Add Rate
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Total Rates" value={totalRates} subtitle="Vendor tariffs" icon={Layers} />
        <MetricCard title="Active Rates" value={activeRates} subtitle="Available for quoting" icon={CheckCircle2} />
        <MetricCard title="Expiring Soon" value={expiringSoon} subtitle="Review needed" icon={AlertTriangle} />
        <MetricCard title="Expired" value={expiredRates} subtitle="Outdated tariffs" icon={Clock} />
      </div>

      {expiringSoon > 0 && (
        <div className="p-3.5 rounded-lg bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800 text-[#B45309] dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>{expiringSoon}</strong> vendor rate{expiringSoon === 1 ? "" : "s"} expiring soon. Compare alternatives before issuing new quotations.
            </span>
          </div>
          <Link href="/sales/rates/comparison" className="font-medium underline shrink-0">
            Compare rates →
          </Link>
        </div>
      )}

      <DataTable
        data={filteredRates}
        columns={columns}
        searchPlaceholder="Search rates by vendor, ID, origin, or destination..."
        searchKey={(r) => `${r.rateNumber} ${r.vendorName} ${r.origin} ${r.destination} ${r.rateType}`}
        emptyMessage="No tariff rates found."
        filters={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { label: "All Categories", value: "ALL" },
                { label: "Ocean Freight", value: "Ocean Freight" },
                { label: "Air Freight", value: "Air Freight" },
                { label: "Road Transport", value: "Road Transport" },
                { label: "Customs Clearance", value: "Customs Clearance" },
                { label: "Warehouse Handling", value: "Warehouse Handling" },
              ]}
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "ALL" },
                { label: "Active", value: "Active" },
                { label: "Expiring Soon", value: "Expiring Soon" },
                { label: "Expired", value: "Expired" },
                { label: "Draft", value: "Draft" },
              ]}
            />
          </div>
        }
      />

      <Drawer
        isOpen={isCreateDrawerOpen}
        onClose={() => setIsCreateDrawerOpen(false)}
        title="Add Tariff Rate"
        subtitle="Add a carrier rate or logistics cost component."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Select
            label="Category"
            value={formData.rateType}
            onChange={(e) => setFormData({ ...formData, rateType: e.target.value as RateCategory })}
            options={[
              { label: "Ocean Freight", value: "Ocean Freight" },
              { label: "Air Freight", value: "Air Freight" },
              { label: "Road Transport", value: "Road Transport" },
              { label: "Rail Transport", value: "Rail Transport" },
              { label: "Customs Clearance", value: "Customs Clearance" },
              { label: "Warehouse Handling", value: "Warehouse Handling" },
              { label: "Documentation", value: "Documentation" },
              { label: "Insurance", value: "Insurance" },
            ]}
          />
          <Select
            label="Vendor"
            value={formData.vendorId}
            onChange={(e) => handleVendorSelect(e.target.value)}
            options={MOCK_VENDORS.map((v) => ({ label: `${v.name} (${v.category})`, value: v.id }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Origin"
              required
              value={formData.origin}
              onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
            />
            <Input
              label="Destination"
              required
              value={formData.destination}
              onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Rate Amount"
              type="number"
              required
              value={formData.rate}
              onChange={(e) => setFormData({ ...formData, rate: Number(e.target.value) })}
            />
            <Select
              label="Currency"
              value={formData.currency}
              onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              options={[
                { label: "INR", value: "INR" },
                { label: "USD", value: "USD" },
                { label: "EUR", value: "EUR" },
              ]}
            />
            <Select
              label="Unit"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value as RateUnit })}
              options={[
                { label: "Per Container", value: "Per Container" },
                { label: "Per KG", value: "Per KG" },
                { label: "Per CBM", value: "Per CBM" },
                { label: "Per Shipment", value: "Per Shipment" },
                { label: "Per Trip", value: "Per Trip" },
                { label: "Flat Rate", value: "Flat Rate" },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Valid From"
              type="date"
              required
              value={formData.validFrom}
              onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
            />
            <Input
              label="Valid Until"
              type="date"
              required
              value={formData.validUntil}
              onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
            />
          </div>
          <Input
            label="Terms & Surcharges"
            value={formData.terms}
            onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Rate
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
