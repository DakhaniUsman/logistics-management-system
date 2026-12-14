"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/form";
import { QuotationLineItem } from "@/types/quotation";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useRateStore } from "@/store/use-rate-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { formatCurrency } from "@/lib/utils";
import {
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Lock,
  ChevronDown,
  ChevronUp,
  Send,
} from "lucide-react";
import { toast } from "sonner";

function QuotationBuilderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const defaultEnquiryId = searchParams.get("enquiryId") || "ENQ-2026-001";

  const { enquiries } = useEnquiryStore();
  const { getEstimatedTotalCost } = useRateStore();
  const { addQuotation } = useQuotationStore();

  const [selectedEnquiryId, setSelectedEnquiryId] = useState(defaultEnquiryId);
  const selectedEnquiry = enquiries.find((e) => e.id === selectedEnquiryId) || enquiries[0];

  const initialInternalCost = getEstimatedTotalCost(selectedEnquiry?.id || "ENQ-2026-001") || 108000;

  const [internalCost, setInternalCost] = useState(initialInternalCost);
  const [marginType, setMarginType] = useState<"fixed" | "percentage">("fixed");
  const [marginValue, setMarginValue] = useState(22000);
  const [discountType, setDiscountType] = useState<"fixed" | "percentage">("fixed");
  const [discountValue, setDiscountValue] = useState(0);
  const [taxName, setTaxName] = useState("GST");
  const [taxPercentage, setTaxPercentage] = useState(18);
  const [paymentTerms, setPaymentTerms] = useState("Net 30 Days");
  const [transitTime, setTransitTime] = useState("5 - 7 Days");
  const [incoterm, setIncoterm] = useState(selectedEnquiry?.incoterm || "FOB");
  const [validUntil, setValidUntil] = useState("2026-08-31");
  const [showAdvancedPricing, setShowAdvancedPricing] = useState(false);
  const [termsAndConditions, setTermsAndConditions] = useState(
    "1. Rates subject to space & equipment availability.\n2. Demurrage free time: 7 days at POD.\n3. Tariff includes BAF and THC surcharges.\n4. Payment terms: Net 30 Days."
  );

  const [lineItems, setLineItems] = useState<QuotationLineItem[]>([
    {
      id: "ITEM-1",
      description: `Ocean Freight Container Shipment (${selectedEnquiry?.origin.split(" ")[0]} to ${selectedEnquiry?.destination.split(" ")[0]})`,
      quantity: 1,
      unit: "Container",
      unitPrice: 95000,
      totalPrice: 95000,
      internalCostReference: 80000,
    },
    {
      id: "ITEM-2",
      description: "First Mile Feeder Trailer Pickup & Transportation",
      quantity: 1,
      unit: "Trip",
      unitPrice: 18000,
      totalPrice: 18000,
      internalCostReference: 15000,
    },
    {
      id: "ITEM-3",
      description: "Customs EDI House Clearance & Port Examination",
      quantity: 1,
      unit: "Shipment",
      unitPrice: 10000,
      totalPrice: 10000,
      internalCostReference: 8000,
    },
    {
      id: "ITEM-4",
      description: "Master Bill of Lading Documentation Fee",
      quantity: 1,
      unit: "Document",
      unitPrice: 3500,
      totalPrice: 3500,
      internalCostReference: 2500,
    },
    {
      id: "ITEM-5",
      description: "Marine Freight Transit Cargo Insurance Policy",
      quantity: 1,
      unit: "Shipment",
      unitPrice: 3500,
      totalPrice: 3500,
      internalCostReference: 3000,
    },
  ]);

  useEffect(() => {
    if (selectedEnquiry) {
      const cost = getEstimatedTotalCost(selectedEnquiry.id) || 108000;
      setInternalCost(cost);
      setIncoterm(selectedEnquiry.incoterm);
    }
  }, [selectedEnquiryId]);

  const lineItemsSubtotal = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const marginAmount = marginType === "percentage" ? (internalCost * marginValue) / 100 : marginValue;
  const marginPercentage = internalCost > 0 ? (marginAmount / internalCost) * 100 : 0;
  const sellingPriceBeforeDiscount = internalCost + marginAmount;
  const discountAmount =
    discountType === "percentage"
      ? (sellingPriceBeforeDiscount * discountValue) / 100
      : discountValue;
  const taxableAmount = Math.max(0, sellingPriceBeforeDiscount - discountAmount);
  const taxAmount = (taxableAmount * taxPercentage) / 100;
  const grandTotal = taxableAmount + taxAmount;

  const handleAddLineItem = () => {
    const nextId = lineItems.length + 1;
    setLineItems([
      ...lineItems,
      {
        id: `ITEM-${nextId}`,
        description: "Additional Logistics Charge",
        quantity: 1,
        unit: "Shipment",
        unitPrice: 5000,
        totalPrice: 5000,
      },
    ]);
  };

  const handleRemoveLineItem = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems(lineItems.filter((item) => item.id !== id));
  };

  const handleUpdateLineItem = (id: string, key: keyof QuotationLineItem, value: string | number) => {
    setLineItems(
      lineItems.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [key]: value };
          if (key === "quantity" || key === "unitPrice") {
            updated.totalPrice = updated.quantity * updated.unitPrice;
          }
          return updated;
        }
        return item;
      })
    );
  };

  const handleSaveQuotation = (status: "Draft" | "Pending Approval" | "Sent") => {
    if (!selectedEnquiry) return;

    const newQuot = addQuotation({
      enquiryId: selectedEnquiry.id,
      enquiryNumber: selectedEnquiry.enquiryNumber,
      customerId: selectedEnquiry.customerId,
      customerName: selectedEnquiry.customerName,
      companyId: selectedEnquiry.companyId,
      contactName: selectedEnquiry.contactName,
      contactEmail: selectedEnquiry.contactEmail,
      contactPhone: selectedEnquiry.contactPhone,
      revisionNumber: 1,
      status,
      validFrom: new Date().toISOString().split("T")[0],
      validUntil,
      currency: "INR",
      items: lineItems,
      internalCost,
      marginType,
      marginValue,
      marginAmount,
      marginPercentage,
      subtotal: lineItemsSubtotal,
      discountType,
      discountValue,
      discountAmount,
      taxableAmount,
      taxName,
      taxPercentage,
      taxAmount,
      grandTotal,
      paymentTerms,
      transitTime,
      incoterm,
      serviceType: selectedEnquiry.serviceType,
      origin: selectedEnquiry.origin,
      destination: selectedEnquiry.destination,
      transportMode: selectedEnquiry.transportMode,
      termsAndConditions,
      createdBy: "Dakhani Usman",
      sentAt: status === "Sent" ? new Date().toISOString().split("T")[0] : undefined,
    });

    toast.success(`Created Quotation ${newQuot.quotationNumber}`);
    router.push(`/sales/quotations/${newQuot.id}`);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Quotation Builder"
        subtitle="Build a customer quotation from an enquiry, set your margin, and review totals."
        breadcrumbs={[
          { label: "Commercial", href: "/sales/crm" },
          { label: "Quotations", href: "/sales/quotations" },
          { label: "Builder" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Guided Steps */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Customer & Enquiry */}
          <Card className="p-5 space-y-4">
            <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                1. Customer & Enquiry
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Select the source enquiry to prefill shipper and shipment details.
              </p>
            </div>

            <Select
              label="Source Enquiry"
              value={selectedEnquiryId}
              onChange={(e) => setSelectedEnquiryId(e.target.value)}
              options={enquiries.map((enq) => ({
                label: `${enq.enquiryNumber} — ${enq.customerName} (${enq.origin.split(" ")[0]} → ${enq.destination.split(" ")[0]})`,
                value: enq.id,
              }))}
            />

            {selectedEnquiry && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customer</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">
                    {selectedEnquiry.customerName}
                  </span>
                  <span className="block text-[12px] text-[#64748B]">
                    {selectedEnquiry.contactName} ({selectedEnquiry.contactEmail})
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Shipment Details</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1">
                    <span>{selectedEnquiry.origin.split(" ")[0]}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                    <span>{selectedEnquiry.destination.split(" ")[0]}</span>
                  </span>
                  <span className="block text-[12px] text-[#64748B]">
                    {selectedEnquiry.transportMode} • {selectedEnquiry.containerType}
                  </span>
                </div>
              </div>
            )}
          </Card>

          {/* Step 2: Internal Cost & Margin */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                  2. Internal Cost & Commercial Margin
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Internal costs are never visible on the customer quotation.
                </p>
              </div>
              <Badge variant="warning" size="sm" className="gap-1">
                <Lock className="w-3 h-3" /> Internal Only
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Estimated Internal Cost (₹)"
                type="number"
                value={internalCost}
                onChange={(e) => setInternalCost(Number(e.target.value))}
              />
              <Select
                label="Margin Type"
                value={marginType}
                onChange={(e) => setMarginType(e.target.value as "fixed" | "percentage")}
                options={[
                  { label: "Fixed Amount (₹)", value: "fixed" },
                  { label: "Percentage (%)", value: "percentage" },
                ]}
              />
              <Input
                label={marginType === "fixed" ? "Margin Amount (₹)" : "Margin (%)"}
                type="number"
                value={marginValue}
                onChange={(e) => setMarginValue(Number(e.target.value))}
              />
            </div>
          </Card>

          {/* Step 3: Customer-Facing Line Items */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                  3. Customer Line Items
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Charges displayed to the customer on the quotation.
                </p>
              </div>
              <Button variant="outline" size="xs" icon={Plus} onClick={handleAddLineItem}>
                Add Line
              </Button>
            </div>

            <div className="space-y-3">
              {lineItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 items-end"
                >
                  <div className="sm:col-span-5">
                    <Input
                      label="Description"
                      value={item.description}
                      onChange={(e) => handleUpdateLineItem(item.id, "description", e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Qty"
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleUpdateLineItem(item.id, "quantity", Number(e.target.value))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Unit Price (₹)"
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => handleUpdateLineItem(item.id, "unitPrice", Number(e.target.value))}
                    />
                  </div>
                  <div className="sm:col-span-2 text-left sm:text-right pb-2">
                    <span className="text-[11px] text-[#64748B] block">Total</span>
                    <span className="font-mono font-semibold text-[13px] text-[#172033] dark:text-slate-100">
                      {formatCurrency(item.totalPrice)}
                    </span>
                  </div>
                  <div className="sm:col-span-1 flex justify-end pb-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label="Remove line item"
                      className="p-1.5 text-[#64748B] dark:text-slate-400 hover:text-[#B91C1C] dark:hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Step 4: Taxes & Terms (with Progressive Disclosure for Advanced Options) */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                  4. Taxes & Commercial Terms
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Configure tax rates, validity, and payment terms.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                icon={showAdvancedPricing ? ChevronUp : ChevronDown}
                iconPosition="right"
                onClick={() => setShowAdvancedPricing((v) => !v)}
              >
                {showAdvancedPricing ? "Hide Advanced" : "Discounts & Notes"}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <Select
                label="Tax"
                value={taxName}
                onChange={(e) => {
                  setTaxName(e.target.value);
                  if (e.target.value === "Exempt") setTaxPercentage(0);
                  else setTaxPercentage(18);
                }}
                options={[
                  { label: "GST (18%)", value: "GST" },
                  { label: "Tax Exempt (0%)", value: "Exempt" },
                ]}
              />
              <Input
                label="Tax Rate (%)"
                type="number"
                value={taxPercentage}
                onChange={(e) => setTaxPercentage(Number(e.target.value))}
              />
              <Select
                label="Payment Terms"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                options={[
                  { label: "Net 15 Days", value: "Net 15 Days" },
                  { label: "Net 30 Days", value: "Net 30 Days" },
                  { label: "Net 45 Days", value: "Net 45 Days" },
                  { label: "Advance Payment", value: "Advance Payment" },
                ]}
              />
              <Input
                label="Valid Until"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>

            {showAdvancedPricing && (
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <Select
                    label="Discount Type"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as "fixed" | "percentage")}
                    options={[
                      { label: "Fixed (₹)", value: "fixed" },
                      { label: "Percentage (%)", value: "percentage" },
                    ]}
                  />
                  <Input
                    label="Discount Value"
                    type="number"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                  />
                  <Input
                    label="Transit Time"
                    value={transitTime}
                    onChange={(e) => setTransitTime(e.target.value)}
                  />
                  <Select
                    label="Incoterm"
                    value={incoterm}
                    onChange={(e) => setIncoterm(e.target.value)}
                    options={[
                      { label: "FOB", value: "FOB" },
                      { label: "CIF", value: "CIF" },
                      { label: "DDP", value: "DDP" },
                      { label: "EXW", value: "EXW" },
                      { label: "CFR", value: "CFR" },
                    ]}
                  />
                </div>
                <Textarea
                  label="Terms & Conditions"
                  value={termsAndConditions}
                  onChange={(e) => setTermsAndConditions(e.target.value)}
                />
              </div>
            )}
          </Card>
        </div>

        {/* Right 1 Column: Financial Summary */}
        <div>
          <Card className="p-5 space-y-5 sticky top-20">
            {/* Internal Profitability (Confidential) */}
            <div className="p-4 rounded-md bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800 space-y-2.5 text-[13px]">
              <div className="flex items-center gap-1.5 text-[#B45309] dark:text-amber-400 font-semibold text-[12px]">
                <Lock className="w-3.5 h-3.5" />
                <span>Internal Profitability (Confidential)</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#64748B] dark:text-slate-400">Internal Cost</span>
                  <span className="font-mono text-[#172033] dark:text-slate-200">
                    {formatCurrency(internalCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B] dark:text-slate-400">Expected Margin</span>
                  <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">
                    +{formatCurrency(marginAmount)} ({marginPercentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Customer Selling Price */}
            <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-2.5 text-[13px]">
              <span className="text-[12px] font-semibold text-[#172033] dark:text-slate-200 block">
                Customer Quotation Summary
              </span>
              <div className="space-y-1.5 text-[#64748B] dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Line Items Subtotal</span>
                  <span className="font-mono text-[#172033] dark:text-slate-200">
                    {formatCurrency(lineItemsSubtotal)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Discount</span>
                    <span className="font-mono">-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Taxable Amount</span>
                  <span className="font-mono text-[#172033] dark:text-slate-200">
                    {formatCurrency(taxableAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {taxName} ({taxPercentage}%)
                  </span>
                  <span className="font-mono text-[#172033] dark:text-slate-200">
                    +{formatCurrency(taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E2E8F0] dark:border-slate-800 pt-2.5 text-[15px] font-semibold text-[#172033] dark:text-white">
                  <span>Grand Total</span>
                  <span className="font-mono text-[#2563EB] dark:text-blue-400">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                icon={CheckCircle2}
                onClick={() => handleSaveQuotation("Pending Approval")}
              >
                Submit for Approval
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => handleSaveQuotation("Draft")}
              >
                Save as Draft
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                icon={Send}
                onClick={() => handleSaveQuotation("Sent")}
              >
                Save & Mark Sent
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

export default function QuotationBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-[13px] text-[#64748B]">
          Loading Quotation Builder...
        </div>
      }
    >
      <QuotationBuilderContent />
    </Suspense>
  );
}
