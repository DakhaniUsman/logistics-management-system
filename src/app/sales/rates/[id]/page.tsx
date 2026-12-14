"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Timeline } from "@/components/ui/timeline";
import { useRateStore } from "@/store/use-rate-store";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { formatCurrency } from "@/lib/utils";
import {
  DollarSign,
  Ship,
  Building2,
  Calendar,
  Copy,
  Edit,
  Archive,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

export default function RateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rateId = (params.id as string) || "RATE-2026-001";

  const { rates, updateRate, duplicateRate, archiveRate } = useRateStore();
  const { enquiries } = useEnquiryStore();

  const rate =
    rates.find(
      (r) =>
        r.id.toLowerCase() === rateId.toLowerCase() ||
        r.rateNumber.toLowerCase() === rateId.toLowerCase()
    ) || rates[0];

  const [activeTab, setActiveTab] = useState("overview");
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);

  const [editForm, setEditForm] = useState({
    rate: rate?.rate || 80000,
    validUntil: rate?.validUntil || "2026-08-31",
    terms: rate?.terms || "",
    reason: "Monthly tariff adjustment",
  });

  if (!rate) {
    return (
      <PageContainer>
        <Card className="p-8 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#172033] dark:text-slate-100">Rate not found</p>
          <Link href="/sales/rates">
            <Button variant="outline" size="sm">Back to Rates</Button>
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const linkedEnquiries = enquiries.filter(
    (e) =>
      e.origin.includes(rate.origin.split(" ")[0]) &&
      e.destination.includes(rate.destination.split(" ")[0])
  );

  const historyEvents = (rate.history || []).map((h) => ({
    id: h.id,
    title: `Adjusted to ${formatCurrency(h.newRate, rate.currency)} (was ${formatCurrency(h.previousRate, rate.currency)})`,
    description: `${h.reason} • By ${h.changedBy}`,
    timestamp: h.changedDate,
    completed: true,
  }));

  const handleDuplicate = () => {
    const dup = duplicateRate(rate.id);
    if (dup) {
      toast.success(`Duplicated rate as ${dup.rateNumber}`);
      router.push(`/sales/rates/${dup.id}`);
    }
  };

  const handleArchive = () => {
    archiveRate(rate.id);
    toast.success(`Archived rate ${rate.rateNumber}`);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateRate(
      rate.id,
      { rate: editForm.rate, validUntil: editForm.validUntil, terms: editForm.terms },
      editForm.reason
    );
    toast.success(`Updated rate ${rate.rateNumber}`);
    setIsEditDrawerOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title={`${rate.rateNumber} — ${rate.vendorName}`}
        subtitle={`${rate.rateType} • ${rate.origin} → ${rate.destination}`}
        breadcrumbs={[
          { label: "Commercial", href: "/sales/crm" },
          { label: "Rates", href: "/sales/rates" },
          { label: rate.rateNumber },
        ]}
        statusBadge={<StatusBadge status={rate.status} />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" icon={Edit} onClick={() => setIsEditDrawerOpen(true)}>
              Edit
            </Button>
            <Button variant="outline" size="sm" icon={Copy} onClick={handleDuplicate}>
              Duplicate
            </Button>
            <Button variant="outline" size="sm" icon={Archive} onClick={handleArchive}>
              Archive
            </Button>
            <Link href="/sales/rates/comparison">
              <Button variant="primary" size="sm" icon={SlidersHorizontal}>
                Compare Rates
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Tariff Rate"
          value={formatCurrency(rate.rate, rate.currency)}
          subtitle={`${rate.currency} • ${rate.unit}`}
          icon={DollarSign}
        />
        <MetricCard
          title="Vendor"
          value={rate.vendorName}
          subtitle={rate.carrierName || rate.serviceType}
          icon={Building2}
        />
        <MetricCard
          title="Route"
          value={`${rate.origin.split(" ")[0]} → ${rate.destination.split(" ")[0]}`}
          subtitle={rate.transportMode}
          icon={Ship}
        />
        <MetricCard
          title="Valid Until"
          value={rate.validUntil}
          subtitle={`From ${rate.validFrom}`}
          icon={Calendar}
        />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "overview", label: "Terms & Specs" },
              { id: "history", label: "Price History", count: (rate.history || []).length },
              { id: "enquiries", label: "Matching Enquiries", count: linkedEnquiries.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5">
          {activeTab === "overview" && (
            <div className="space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Equipment</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">
                    {rate.containerType || "Standard Freight"}
                  </span>
                </div>
                <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Minimum Charge</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {formatCurrency(rate.minimumCharge || rate.rate, rate.currency)}
                  </span>
                </div>
              </div>

              {rate.terms && (
                <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                  <span className="text-[12px] text-[#64748B] block">Terms & Surcharges</span>
                  <p className="text-[#172033] dark:text-slate-200">{rate.terms}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="max-w-xl mx-auto">
              <Timeline events={historyEvents} />
            </div>
          )}

          {activeTab === "enquiries" && (
            <div className="space-y-2.5 text-[13px]">
              {linkedEnquiries.length > 0 ? (
                linkedEnquiries.map((e) => (
                  <Link
                    key={e.id}
                    href={`/sales/enquiries/${e.id}`}
                    className="block p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#2563EB]">{e.enquiryNumber}</span>
                      <StatusBadge status={e.status} />
                    </div>
                    <p className="font-medium text-[#172033] dark:text-slate-100 mt-1">{e.customerName}</p>
                    <p className="text-[12px] text-[#64748B]">
                      {e.origin} → {e.destination}
                    </p>
                  </Link>
                ))
              ) : (
                <p className="text-[13px] text-[#64748B] text-center py-6">
                  No enquiries currently match this trade lane.
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      <Drawer
        isOpen={isEditDrawerOpen}
        onClose={() => setIsEditDrawerOpen(false)}
        title={`Edit Rate — ${rate.rateNumber}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Tariff Rate Amount"
            type="number"
            required
            value={editForm.rate}
            onChange={(e) => setEditForm({ ...editForm, rate: Number(e.target.value) })}
          />
          <Input
            label="Valid Until"
            type="date"
            required
            value={editForm.validUntil}
            onChange={(e) => setEditForm({ ...editForm, validUntil: e.target.value })}
          />
          <Input
            label="Revision Reason"
            required
            value={editForm.reason}
            onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
          />
          <Input
            label="Terms & Notes"
            value={editForm.terms}
            onChange={(e) => setEditForm({ ...editForm, terms: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsEditDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
