"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { useJobStore } from "@/store/use-job-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useCustomsStore } from "@/store/use-customs-store";
import { useTransportStore } from "@/store/use-transport-store";
import { useCrmStore } from "@/store/use-crm-store";
import { calculateInvoiceTaxes, TaxLineInput } from "@/lib/gst/tax-engine";
import { extractBillableChargesForJob } from "@/lib/gst/job-billing";
import {
  INDIAN_STATES,
  formatPaise,
  inferStateFromGstinOrName,
  toMajor,
  toPaise,
} from "@/lib/gst/validators";
import { GSTDocumentKind, GSTInvoice, JobBillableCharge, SupplyCategory } from "@/types/gst";
import { Plus, Trash2, AlertTriangle, CheckCircle2, Lock } from "lucide-react";
import { toast } from "sonner";

function CreateInvoiceFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialJobId = searchParams.get("jobId") || "";
  const initialDirection = searchParams.get("direction") === "Purchase" ? "Purchase" : "Sales";

  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    hsnMasters,
    invoices,
    createInvoice,
  } = useGSTStore();
  const { jobs } = useJobStore();
  const { quotations } = useQuotationStore();
  const { shipments } = useShipmentStore();
  const { declarations } = useCustomsStore();
  const { trips } = useTransportStore();
  const { customers, companies } = useCrmStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId && r.isActive);
  const orgHsn = hsnMasters.filter((m) => m.organizationId === activeOrgId && m.isActive);

  const [gstRegistrationId, setGstRegistrationId] = useState(
    activeRegistrationId || orgRegs[0]?.id || ""
  );
  const [direction, setDirection] = useState<"Sales" | "Purchase">(initialDirection);
  const [documentKind, setDocumentKind] = useState<GSTDocumentKind>(
    initialDirection === "Purchase" ? "Purchase Bill" : "Tax Invoice"
  );
  const [supplyCategory, setSupplyCategory] = useState<SupplyCategory>("B2B");
  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]
  );
  const [counterpartyId, setCounterpartyId] = useState("");
  const [counterpartyName, setCounterpartyName] = useState("");
  const [counterpartyGstin, setCounterpartyGstin] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [placeOfSupplyStateCode, setPlaceOfSupplyStateCode] = useState(
    orgRegs[0]?.stateCode || "33"
  );
  const [reverseCharge, setReverseCharge] = useState(false);
  const [exportLutNumber, setExportLutNumber] = useState("");
  const [currency, setCurrency] = useState<GSTInvoice["currency"]>("INR");
  const [notes, setNotes] = useState("");
  const [allowDuplicateAdjustment, setAllowDuplicateAdjustment] = useState(false);

  const [lines, setLines] = useState<TaxLineInput[]>([
    {
      id: "LINE-1",
      description: "Freight Forwarding & Agency Handling",
      hsnSacCode: "996521",
      hsnSacType: "SAC",
      chargeCategory: "Freight",
      quantity: 1,
      unit: "Shipment",
      ratePaise: toPaise(45000),
      discountPaise: 0,
      gstRatePercent: 5,
    },
  ]);

  // Extract Job billable charges safely (no internal costs exposed)
  const selectedJob = jobs.find(
    (j) =>
      j.id === selectedJobId ||
      j.jobNumber === selectedJobId ||
      j.jobNo === selectedJobId
  );

  const jobCharges: JobBillableCharge[] = useMemo(() => {
    if (!selectedJob) return [];
    return extractBillableChargesForJob({
      job: selectedJob,
      quotations,
      shipments,
      customsDeclarations: declarations,
      transportTrips: trips,
      existingInvoices: invoices.filter((i) => i.organizationId === activeOrgId),
    });
  }, [selectedJob, quotations, shipments, declarations, trips, invoices, activeOrgId]);

  useEffect(() => {
    if (!selectedJob) return;
    const customer = customers.find(
      (c) =>
        c.id === selectedJob.customerId ||
        c.companyName.toLowerCase() === (selectedJob.customerName || "").toLowerCase()
    );
    const company = companies.find(
      (co) =>
        co.id === customer?.companyId ||
        co.companyName.toLowerCase() === (selectedJob.customerName || "").toLowerCase()
    );
    const gstin = customer?.gstin || company?.taxId || "";
    const inferredState = inferStateFromGstinOrName(gstin, customer?.city || company?.state);

    setCounterpartyId(customer?.id || selectedJob.customerId || "");
    setCounterpartyName(selectedJob.customerName || customer?.companyName || "");
    setCounterpartyGstin(gstin);
    setBillingAddress(
      customer?.billingAddress ||
        company?.address ||
        `${customer?.city || company?.city || "India"}`
    );
    setPlaceOfSupplyStateCode(inferredState.code);

    if (customer?.sezUnit) {
      setSupplyCategory("SEZWP");
    } else if (!gstin && selectedJob.destinationCountry && selectedJob.destinationCountry !== "India") {
      setSupplyCategory("EXPWOP");
    } else if (!gstin) {
      setSupplyCategory("B2CS");
    } else {
      setSupplyCategory("B2B");
    }

    const unbilled = jobCharges.filter(
      (c) => allowDuplicateAdjustment || !c.alreadyBilledInvoiceId
    );
    if (unbilled.length > 0) {
      setLines(
        unbilled.map((c, idx) => ({
          id: `JOB-LINE-${idx + 1}`,
          description: c.description,
          hsnSacCode: c.hsnSacCode,
          hsnSacType: c.hsnSacType,
          chargeCategory: c.chargeCategory,
          quantity: c.quantity,
          unit: c.unit,
          ratePaise: c.ratePaise,
          discountPaise: 0,
          gstRatePercent: c.defaultGstRate,
          sourceChargeKey: c.chargeKey,
        }))
      );
    }
  }, [selectedJob, jobCharges, customers, companies, allowDuplicateAdjustment]);

  const activeReg = orgRegs.find((r) => r.id === gstRegistrationId) || orgRegs[0];

  const taxPreview = useMemo(() => {
    if (!activeReg) return null;
    return calculateInvoiceTaxes(lines, {
      supplierRegistration:
        direction === "Sales"
          ? activeReg
          : {
              stateCode: (counterpartyGstin || activeReg.stateCode).slice(0, 2),
              registrationType: "Regular",
            },
      placeOfSupplyStateCode,
      supplyCategory,
      reverseCharge,
      invoiceDate,
      hsnMasters: orgHsn,
    });
  }, [
    lines,
    activeReg,
    direction,
    counterpartyGstin,
    placeOfSupplyStateCode,
    supplyCategory,
    reverseCharge,
    invoiceDate,
    orgHsn,
  ]);

  const handleCustomerPick = (custId: string) => {
    setCounterpartyId(custId);
    const cus = customers.find((c) => c.id === custId);
    if (!cus) return;
    const comp = companies.find((co) => co.id === cus.companyId);
    const gstin = cus.gstin || comp?.taxId || "";
    const state = inferStateFromGstinOrName(gstin, cus.city || comp?.state);
    setCounterpartyName(cus.companyName);
    setCounterpartyGstin(gstin);
    setBillingAddress(cus.billingAddress || comp?.address || `${cus.city}, ${cus.country}`);
    setPlaceOfSupplyStateCode(state.code);
    if (!gstin) setSupplyCategory("B2CS");
    else setSupplyCategory(cus.sezUnit ? "SEZWP" : "B2B");
  };

  const addLineItem = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `LINE-${Date.now()}`,
        description: "",
        hsnSacCode: "996719",
        hsnSacType: "SAC",
        chargeCategory: "Documentation",
        quantity: 1,
        unit: "Unit",
        ratePaise: 0,
        discountPaise: 0,
        gstRatePercent: 18,
      },
    ]);
  };

  const handleSave = (submitForApproval: boolean) => {
    if (!activeReg) return toast.error("Select an active GST Registration.");
    if (!counterpartyName.trim()) return toast.error("Counterparty / Customer name is required.");
    if (lines.length === 0) return toast.error("Add at least one billable line item.");

    const matchedShipment = shipments.find(
      (s) => selectedJob && s.jobId?.toLowerCase() === selectedJob.id.toLowerCase()
    );

    const res = createInvoice({
      direction,
      documentKind,
      supplyCategory,
      gstRegistrationId: activeReg.id,
      invoiceDate,
      dueDate,
      counterpartyId: counterpartyId || undefined,
      counterpartyName: counterpartyName.trim(),
      counterpartyGstin: counterpartyGstin.trim() || undefined,
      billingAddress: billingAddress.trim() || "Registered Address",
      placeOfSupplyStateCode,
      reverseCharge,
      exportLutNumber: exportLutNumber.trim() || undefined,
      currency,
      linkedJobId: selectedJob?.id,
      linkedJobNumber: selectedJob?.jobNumber || selectedJob?.jobNo || selectedJob?.id,
      linkedShipmentId: matchedShipment?.id,
      linkedShipmentNumber: matchedShipment?.shipmentNumber,
      lines,
      notes,
      submitForApproval,
    });

    if (!res.ok) {
      toast.error(res.error || "Could not create invoice");
      return;
    }

    toast.success(`Created ${res.invoice?.invoiceNumber} (${res.invoice?.status})`);
    router.push(`/finance/invoices/${res.invoice?.id}`);
  };

  const duplicateBlockedCount = jobCharges.filter((c) => Boolean(c.alreadyBilledInvoiceId)).length;

  return (
    <PageContainer>
      <PageHeader
        title={selectedJob ? `Bill Job: ${selectedJob.jobNumber || selectedJob.id}` : "Create GST Invoice / Voucher"}
        subtitle="Guided tax invoice workflow powered by FLOQ's decimal-safe integer-paise GST calculation engine."
        breadcrumbs={[
          { label: "Finance & GST", href: "/finance" },
          { label: "Invoices", href: "/finance/invoices" },
          { label: "Create" },
        ]}
      />

      <GSTContextBanner />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Section 1: Registration, Direction & Job Link */}
          <Card className="p-5 space-y-4">
            <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              1. Registration, Supply Type & Job Link
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Supplier / Own GSTIN *"
                value={gstRegistrationId}
                onChange={(e) => setGstRegistrationId(e.target.value)}
                options={orgRegs.map((r) => ({ label: `${r.gstin} (${r.stateName})`, value: r.id }))}
              />
              <Select
                label="Direction *"
                value={direction}
                onChange={(e) => {
                  const dir = e.target.value as "Sales" | "Purchase";
                  setDirection(dir);
                  setDocumentKind(dir === "Purchase" ? "Purchase Bill" : "Tax Invoice");
                }}
                options={[
                  { label: "Sales Invoice (Outward)", value: "Sales" },
                  { label: "Purchase Bill (Inward)", value: "Purchase" },
                ]}
              />
              <Select
                label="Supply Category *"
                value={supplyCategory}
                onChange={(e) => setSupplyCategory(e.target.value as SupplyCategory)}
                options={[
                  { label: "B2B (Registered)", value: "B2B" },
                  { label: "B2CL (Unreg Inter > ₹2.5L)", value: "B2CL" },
                  { label: "B2CS (Unregistered Small)", value: "B2CS" },
                  { label: "EXPWP (Export w/ IGST)", value: "EXPWP" },
                  { label: "EXPWOP (Export LUT 0%)", value: "EXPWOP" },
                  { label: "SEZWP (SEZ w/ Tax)", value: "SEZWP" },
                  { label: "SEZWOP (SEZ w/o Tax)", value: "SEZWOP" },
                  { label: "RCM (Reverse Charge)", value: "RCM" },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Link Operational Job"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                placeholder="Optional: Pull charges from Job..."
                options={jobs.map((j) => ({
                  label: `${j.jobNumber || j.id} — ${j.customerName}`,
                  value: j.id,
                }))}
              />
              <Input
                label="Invoice Date *"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
              <Input
                label="Payment Due Date *"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            {selectedJob && duplicateBlockedCount > 0 && (
              <div className="p-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 flex items-center justify-between gap-3 flex-wrap text-[12px]">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    Duplicate Billing Guard locked {duplicateBlockedCount} charge(s) already billed on prior Job invoices.
                  </span>
                </div>
                <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowDuplicateAdjustment}
                    onChange={(e) => setAllowDuplicateAdjustment(e.target.checked)}
                  />
                  Unlock as Authorized Adjustment
                </label>
              </div>
            )}
          </Card>

          {/* Section 2: Counterparty & Place of Supply */}
          <Card className="p-5 space-y-4">
            <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              2. {direction === "Sales" ? "Customer" : "Vendor / Supplier"} Details & Place of Supply
            </h2>

            {direction === "Sales" && (
              <Select
                label="Select Existing Customer (Auto-populates GSTIN & State)"
                value={counterpartyId}
                onChange={(e) => handleCustomerPick(e.target.value)}
                placeholder="Choose customer..."
                options={customers.map((c) => ({
                  label: `${c.companyName} (${c.city})`,
                  value: c.id,
                }))}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Legal / Counterparty Name *"
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                required
              />
              <Input
                label="Counterparty GSTIN (Optional for B2C/Export)"
                value={counterpartyGstin}
                onChange={(e) => {
                  const g = e.target.value.toUpperCase();
                  setCounterpartyGstin(g);
                  if (g.length >= 2 && INDIAN_STATES.some((s) => s.code === g.slice(0, 2))) {
                    setPlaceOfSupplyStateCode(g.slice(0, 2));
                  }
                }}
                placeholder="27AAACA1234H1Z5"
              />
              <Select
                label="Place of Supply State *"
                value={placeOfSupplyStateCode}
                onChange={(e) => setPlaceOfSupplyStateCode(e.target.value)}
                options={INDIAN_STATES.map((s) => ({ label: `${s.code} - ${s.name}`, value: s.code }))}
              />
              <Select
                label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as GSTInvoice["currency"])}
                options={[
                  { label: "INR (₹)", value: "INR" },
                  { label: "USD ($)", value: "USD" },
                  { label: "EUR (€)", value: "EUR" },
                ]}
              />
            </div>

            <Input
              label="Billing Address *"
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
            />

            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <label className="flex items-center gap-2 text-[#172033] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reverseCharge}
                  onChange={(e) => setReverseCharge(e.target.checked)}
                />
                Supply attracts Reverse Charge (RCM)
              </label>
              {(supplyCategory === "EXPWOP" || supplyCategory === "SEZWOP") && (
                <div className="w-64">
                  <Input
                    label="LUT Reference No"
                    value={exportLutNumber}
                    onChange={(e) => setExportLutNumber(e.target.value)}
                    placeholder="AD330426001294K"
                  />
                </div>
              )}
            </div>
          </Card>

          {/* Section 3: Line Items & HSN/SAC */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                3. Billable Charges & SAC / HSN Classification
              </h2>
              <Button variant="outline" size="xs" icon={Plus} type="button" onClick={addLineItem}>
                Add Line
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line, index) => (
                <div
                  key={line.id}
                  className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2.5 bg-[#F8FAFC] dark:bg-slate-950/30"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <Input
                        label="Charge Description *"
                        value={line.description}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) => (i === index ? { ...l, description: e.target.value } : l))
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Select
                        label="SAC / HSN"
                        value={line.hsnSacCode}
                        onChange={(e) => {
                          const code = e.target.value;
                          const matched = orgHsn.find((m) => m.code === code);
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === index
                                ? {
                                    ...l,
                                    hsnSacCode: code,
                                    hsnSacType: matched?.type || "SAC",
                                    taxTreatment: matched?.taxCategory || "Taxable",
                                    gstRatePercent: matched?.igstRate ?? l.gstRatePercent,
                                  }
                                : l
                            )
                          );
                        }}
                        options={orgHsn.map((m) => ({
                          label: `${m.code} (${m.igstRate}%)`,
                          value: m.code,
                        }))}
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <Input
                        label="Qty"
                        type="number"
                        min={1}
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) => (i === index ? { ...l, quantity: Number(e.target.value) || 1 } : l))
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        label="Rate (₹)"
                        type="number"
                        step="0.01"
                        value={toMajor(line.ratePaise)}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === index ? { ...l, ratePaise: toPaise(Number(e.target.value)) } : l
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <Input
                        label="GST %"
                        type="number"
                        value={line.gstRatePercent ?? 18}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === index ? { ...l, gstRatePercent: Number(e.target.value) } : l
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end pb-1">
                      <button
                        type="button"
                        aria-label="Remove line"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                        className="p-1.5 text-[#64748B] dark:text-slate-400 hover:text-[#B91C1C] dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Live Tax Engine Summary */}
        <div className="space-y-4">
          <Card className="p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                GST Tax Computation
              </h2>
              {taxPreview && (
                <Badge variant={taxPreview.isIntraState ? "info" : "warning"}>
                  {taxPreview.isIntraState ? "Intra-State (CGST+SGST)" : "Inter-State (IGST)"}
                </Badge>
              )}
            </div>

            {taxPreview?.requiresFinanceApproval && (
              <div className="p-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 text-[12px] space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Finance Approval Required
                </div>
                <p>{taxPreview.approvalFlagReasons.join(" ")}</p>
              </div>
            )}

            {taxPreview && (
              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {formatPaise(taxPreview.subtotalPaise, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>Taxable Value</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {formatPaise(taxPreview.taxableValuePaise, currency)}
                  </span>
                </div>
                {taxPreview.isIntraState ? (
                  <>
                    <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                      <span>CGST</span>
                      <span className="font-mono text-[#172033] dark:text-slate-100">
                        {formatPaise(taxPreview.cgstTotalPaise, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                      <span>SGST / UTGST</span>
                      <span className="font-mono text-[#172033] dark:text-slate-100">
                        {formatPaise(taxPreview.sgstTotalPaise, currency)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                    <span>IGST</span>
                    <span className="font-mono text-[#172033] dark:text-slate-100">
                      {formatPaise(taxPreview.igstTotalPaise, currency)}
                    </span>
                  </div>
                )}
                {taxPreview.roundOffPaise !== 0 && (
                  <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                    <span>Round-off</span>
                    <span className="font-mono">{formatPaise(taxPreview.roundOffPaise, currency)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex justify-between items-center font-semibold text-[15px]">
                  <span className="text-[#172033] dark:text-slate-100">Grand Total</span>
                  <span className="font-mono text-[#2563EB] dark:text-blue-400">
                    {formatPaise(taxPreview.grandTotalPaise, currency)}
                  </span>
                </div>
                {reverseCharge && (
                  <p className="text-[11px] text-[#B45309] dark:text-amber-400">
                    RCM Active: GST payable directly by recipient ({formatPaise(taxPreview.taxTotalPaise)}).
                  </p>
                )}
              </div>
            )}

            <Input
              label="Invoice Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal cost & margin data excluded..."
            />

            <div className="space-y-2 pt-2">
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                icon={CheckCircle2}
                type="button"
                onClick={() => handleSave(true)}
              >
                Save & Submit for Approval
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                type="button"
                onClick={() => handleSave(false)}
              >
                Save as Draft
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

export default function CreateGSTInvoicePage() {
  return (
    <Suspense fallback={<PageContainer><Card className="p-6 text-[13px]">Loading invoice composer...</Card></PageContainer>}>
      <CreateInvoiceFormInner />
    </Suspense>
  );
}
