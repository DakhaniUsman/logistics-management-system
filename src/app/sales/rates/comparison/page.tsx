"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useRateStore } from "@/store/use-rate-store";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { formatCurrency } from "@/lib/utils";
import { Award, ExternalLink, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

export default function RateComparisonEnginePage() {
  const { rates, toggleComponentInBasket, getBasketForEnquiry, getEstimatedTotalCost } = useRateStore();
  const { enquiries } = useEnquiryStore();

  const [selectedEnquiryId, setSelectedEnquiryId] = useState(enquiries[0]?.id || "ENQ-2026-001");
  const [selectedOrigin, setSelectedOrigin] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const currentEnquiry = enquiries.find((e) => e.id === selectedEnquiryId) || enquiries[0];

  const matchedRates = rates.filter((r) => {
    if (selectedCategory !== "ALL" && r.rateType !== selectedCategory) return false;
    if (selectedOrigin && !r.origin.toLowerCase().includes(selectedOrigin.toLowerCase())) return false;
    if (selectedDestination && !r.destination.toLowerCase().includes(selectedDestination.toLowerCase()))
      return false;
    return true;
  });

  const activeMatchedRates = matchedRates.filter((r) => r.status === "Active");
  const lowestRate =
    activeMatchedRates.length > 0
      ? activeMatchedRates.reduce((min, r) => (r.rate < min.rate ? r : min), activeMatchedRates[0])
      : null;

  const currentBasket = getBasketForEnquiry(selectedEnquiryId);
  const totalEstimatedCost = getEstimatedTotalCost(selectedEnquiryId);

  return (
    <PageContainer>
      <PageHeader
        title="Rate Comparison"
        subtitle="Compare carrier rates side-by-side and build an estimated cost for an enquiry."
        breadcrumbs={[
          { label: "Commercial", href: "/sales/crm" },
          { label: "Rates", href: "/sales/rates" },
          { label: "Comparison" },
        ]}
        actions={
          <Link href={`/sales/quotations/builder?enquiryId=${selectedEnquiryId}`}>
            <Button variant="primary" size="sm" icon={FileSpreadsheet}>
              Build Quotation
            </Button>
          </Link>
        }
      />

      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            label="Enquiry"
            value={selectedEnquiryId}
            onChange={(e) => setSelectedEnquiryId(e.target.value)}
            options={enquiries.slice(0, 15).map((enq) => ({
              label: `${enq.enquiryNumber} — ${enq.customerName}`,
              value: enq.id,
            }))}
          />
          <Select
            label="Service Category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={[
              { label: "All Categories", value: "ALL" },
              { label: "Ocean Freight", value: "Ocean Freight" },
              { label: "Air Freight", value: "Air Freight" },
              { label: "Road Transport", value: "Road Transport" },
              { label: "Customs Clearance", value: "Customs Clearance" },
              { label: "Documentation", value: "Documentation" },
            ]}
          />
          <Input
            label="Filter Origin"
            placeholder="e.g. Mumbai or Chennai"
            value={selectedOrigin}
            onChange={(e) => setSelectedOrigin(e.target.value)}
          />
          <Input
            label="Filter Destination"
            placeholder="e.g. Jebel Ali or Singapore"
            value={selectedDestination}
            onChange={(e) => setSelectedDestination(e.target.value)}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Comparison Table */}
        <div className="lg:col-span-2 space-y-4">
          {lowestRate && (
            <div className="p-3.5 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/30 border border-[#BBF7D0] dark:border-emerald-800 text-[#15803D] dark:text-emerald-300 flex items-center gap-2.5 text-[13px]">
              <Award className="w-4 h-4 shrink-0" />
              <span>
                Lowest active rate: <strong>{lowestRate.vendorName}</strong> ({lowestRate.rateNumber}) at{" "}
                <strong>{formatCurrency(lowestRate.rate, lowestRate.currency)}</strong> {lowestRate.unit}
              </span>
            </div>
          )}

          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                Available Carrier Rates ({matchedRates.length})
              </h2>
              <span className="text-[12px] text-[#64748B]">Select components to add to cost estimate</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 text-[12px] font-medium border-b border-[#E2E8F0] dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Carrier / Vendor</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Total Cost</th>
                    <th className="px-4 py-3">Validity</th>
                    <th className="px-4 py-3">Terms / Charges</th>
                    <th className="px-4 py-3 text-right">Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {matchedRates.length > 0 ? (
                    matchedRates.slice(0, 12).map((r) => {
                      const isSelected = currentBasket.some((c) => c.rateId === r.id);
                      const isLowest = lowestRate?.id === r.id;

                      return (
                        <tr
                          key={r.id}
                          className={
                            isLowest
                              ? "bg-[#F0FDF4]/50 dark:bg-emerald-950/15"
                              : "hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                          }
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 font-medium text-[#172033] dark:text-slate-100">
                              <span>{r.vendorName}</span>
                              {isLowest && <Badge variant="success" size="sm">Lowest</Badge>}
                            </div>
                            <span className="text-[12px] text-[#64748B]">{r.rateType}</span>
                          </td>
                          <td className="px-4 py-3 text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                            {r.origin.split(" ")[0]} → {r.destination.split(" ")[0]}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                              {formatCurrency(r.rate, r.currency)}
                            </div>
                            <div className="text-[11px] text-[#64748B]">{r.unit}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[12px] text-[#64748B] whitespace-nowrap">
                            {r.validUntil}
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[#64748B] max-w-[180px] truncate">
                            {r.terms || "Standard terms"}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <Button
                              variant={isSelected ? "secondary" : "outline"}
                              size="xs"
                              onClick={() => {
                                toggleComponentInBasket(selectedEnquiryId, {
                                  rateId: r.id,
                                  rateNumber: r.rateNumber,
                                  category: r.rateType,
                                  vendorName: r.vendorName,
                                  carrierName: r.carrierName,
                                  amount: r.rate,
                                  currency: r.currency,
                                  unit: r.unit,
                                });
                                toast.success(isSelected ? "Removed from estimate" : "Added to estimate");
                              }}
                            >
                              {isSelected ? "Remove" : "Select"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                        No matching carrier rates found. Try clearing your origin or destination filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right: Cost Estimate Basket */}
        <div>
          <Card className="p-5 space-y-4 sticky top-20">
            <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <span className="font-mono text-[12px] font-semibold text-[#2563EB] dark:text-blue-400">
                {currentEnquiry?.enquiryNumber}
              </span>
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Selected Cost Estimate
              </h2>
              <p className="text-[12px] text-[#64748B]">{currentEnquiry?.customerName}</p>
            </div>

            <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
              <span className="text-[12px] text-[#64748B] block">Estimated Internal Cost</span>
              <span className="text-2xl font-mono font-semibold text-[#172033] dark:text-slate-100 block mt-0.5">
                {formatCurrency(totalEstimatedCost)}
              </span>
              <span className="text-[12px] text-[#64748B]">
                {currentBasket.length} selected component{currentBasket.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-2 text-[13px]">
              {currentBasket.length > 0 ? (
                currentBasket.map((comp) => (
                  <div
                    key={comp.rateId}
                    className="p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[#172033] dark:text-slate-100 block truncate">
                        {comp.category}
                      </span>
                      <span className="text-[12px] text-[#64748B] block truncate">{comp.vendorName}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 block">
                        {formatCurrency(comp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleComponentInBasket(selectedEnquiryId, comp)}
                        className="text-[11px] text-[#B91C1C] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#64748B] text-center py-4 border border-dashed border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  Select rates from the table to estimate total cost.
                </p>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <Link href={`/sales/quotations/builder?enquiryId=${selectedEnquiryId}`} className="block">
                <Button variant="primary" size="sm" className="w-full" icon={FileSpreadsheet}>
                  Proceed to Quotation Builder
                </Button>
              </Link>
              <Link href={`/sales/enquiries/${selectedEnquiryId}`} className="block">
                <Button variant="outline" size="sm" className="w-full" icon={ExternalLink}>
                  Back to Enquiry
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
