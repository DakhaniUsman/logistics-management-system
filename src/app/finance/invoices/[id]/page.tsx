"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise, toMajor, toPaise } from "@/lib/gst/validators";
import { buildDemoQrMatrix } from "@/lib/gst/qr-svg";
import { InvoicePaymentRecord } from "@/types/gst";
import {
  CheckCircle2,
  Lock,
  QrCode,
  Printer,
  Download,
  CreditCard,
  XCircle,
  BadgePercent,
  Route,
} from "lucide-react";
import { toast } from "sonner";

export default function GSTInvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params.id as string) || "";

  const {
    activeOrgId,
    invoices,
    eInvoices,
    eWayBills,
    approveInvoice,
    issueInvoice,
    cancelInvoice,
    recordPayment,
    saveDemoEInvoice,
    createInvoice,
  } = useGSTStore();

  const invoice = invoices.find((i) => i.id === id && i.organizationId === activeOrgId);
  const linkedEInv = eInvoices.find((e) => e.invoiceId === invoice?.id);
  const linkedEwb = eWayBills.find((w) => w.invoiceId === invoice?.id);

  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isGeneratingIrn, setIsGeneratingIrn] = useState(false);

  const [payForm, setPayForm] = useState({
    amountMajor: invoice ? toMajor(invoice.balanceDuePaise) : 0,
    tdsMajor: 0,
    paymentDate: new Date().toISOString().split("T")[0],
    mode: "NEFT" as InvoicePaymentRecord["mode"],
    referenceNumber: "",
    notes: "",
  });

  const [cancelReason, setCancelReason] = useState("");
  const [noteForm, setNoteForm] = useState({
    kind: "Credit Note" as "Credit Note" | "Debit Note",
    reason: "Freight rate adjustment / Short shipment",
    amountMajor: 5000,
    gstRate: 18,
  });

  if (!invoice) {
    return (
      <PageContainer>
        <Card className="p-8 text-center space-y-3">
          <p className="text-[14px] font-semibold text-[#172033] dark:text-slate-100">
            Invoice not accessible or does not belong to the active Organization.
          </p>
          <Link href="/finance/invoices">
            <Button variant="outline" size="sm">Back to Invoices</Button>
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const isImmutable =
    invoice.status === "Issued" ||
    invoice.status === "Partially Paid" ||
    invoice.status === "Paid" ||
    invoice.status === "Cancelled";

  const handleApprove = () => {
    const res = approveInvoice(invoice.id);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Approved ${invoice.invoiceNumber}`);
  };

  const handleIssue = () => {
    const res = issueInvoice(invoice.id);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Issued ${invoice.invoiceNumber} — immutable snapshot locked`);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({
      invoiceId: invoice.id,
      paymentDate: payForm.paymentDate,
      amountPaise: toPaise(Number(payForm.amountMajor)),
      tdsDeductedPaise: toPaise(Number(payForm.tdsMajor)),
      mode: payForm.mode,
      referenceNumber: payForm.referenceNumber || `UTR-${Date.now().toString().slice(-6)}`,
      notes: payForm.notes,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success("Payment recorded cleanly");
    setIsPayOpen(false);
  };

  const handleCancelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) return toast.error("Cancellation reason is required");
    const res = cancelInvoice(invoice.id, cancelReason.trim());
    if (!res.ok) return toast.error(res.error);
    toast.success(`Cancelled ${invoice.invoiceNumber}`);
    setIsCancelOpen(false);
  };

  const handleGenerateDemoIrn = async () => {
    if (!isImmutable || invoice.status === "Cancelled") {
      return toast.error("Issue the invoice before generating a DEMO IRN.");
    }
    setIsGeneratingIrn(true);
    try {
      const idempotencyKey = `IRN-${invoice.id}-${invoice.invoiceNumber}`;
      const resp = await fetch("/api/gst/provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE_IRN",
          payload: {
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            supplierGstin: invoice.supplierGstin,
            recipientGstin: invoice.counterpartyGstin,
            invoiceDate: invoice.invoiceDate,
            documentKind: invoice.documentKind,
            grandTotalPaise: invoice.grandTotalPaise,
            idempotencyKey,
          },
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json.result?.irn) {
        return toast.error(json.error || "DEMO IRN generation failed");
      }
      const saved = saveDemoEInvoice(
        {
          gstRegistrationId: invoice.gstRegistrationId,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          counterpartyName: invoice.counterpartyName,
          counterpartyGstin: invoice.counterpartyGstin,
          invoiceDate: invoice.invoiceDate,
          grandTotalPaise: invoice.grandTotalPaise,
          environment: "DEMO",
          isSimulated: true,
          providerName: json.result.providerName,
          irn: json.result.irn,
          ackNo: json.result.ackNo,
          ackDt: json.result.ackDt,
          signedQrPayload: json.result.signedQrPayload,
          status: "DEMO IRN Generated",
          idempotencyKey,
        },
        json.callLogs
      );
      if (!saved.ok) return toast.error(saved.error);
      toast.success("DEMO E-Invoice IRN Generated (Simulated)");
    } catch {
      toast.error("Failed to contact local server GST provider");
    } finally {
      setIsGeneratingIrn(false);
    }
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createInvoice({
      direction: invoice.direction,
      documentKind: noteForm.kind,
      supplyCategory: invoice.supplyCategory,
      gstRegistrationId: invoice.gstRegistrationId,
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: new Date().toISOString().split("T")[0],
      counterpartyId: invoice.counterpartyId,
      counterpartyName: invoice.counterpartyName,
      counterpartyGstin: invoice.counterpartyGstin,
      billingAddress: invoice.billingAddress,
      placeOfSupplyStateCode: invoice.placeOfSupplyStateCode,
      reverseCharge: invoice.reverseCharge,
      currency: invoice.currency,
      linkedJobId: invoice.linkedJobId,
      linkedJobNumber: invoice.linkedJobNumber,
      originalInvoiceId: invoice.id,
      originalInvoiceNumber: invoice.invoiceNumber,
      adjustmentReason: noteForm.reason,
      lines: [
        {
          id: `NOTE-LI-${Date.now()}`,
          description: `${noteForm.kind} against ${invoice.invoiceNumber}: ${noteForm.reason}`,
          hsnSacCode: invoice.items[0]?.hsnSacCode || "996719",
          hsnSacType: invoice.items[0]?.hsnSacType || "SAC",
          chargeCategory: invoice.items[0]?.chargeCategory || "Other",
          quantity: 1,
          unit: "Adjustment",
          ratePaise: toPaise(Number(noteForm.amountMajor)),
          gstRatePercent: Number(noteForm.gstRate),
        },
      ],
      submitForApproval: false,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Created ${res.invoice?.documentKind} ${res.invoice?.invoiceNumber}`);
    setIsNoteOpen(false);
    router.push(`/finance/invoices/${res.invoice?.id}`);
  };

  const handleDownloadJson = () => {
    const payload = {
      _floqNotice: linkedEInv ? "CONTAINS DEMO SIMULATED E-INVOICE METADATA" : "FLOQ GST DOCUMENT",
      invoice: invoice.issuedSnapshot || invoice,
      demoEInvoice: linkedEInv || null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${invoice.invoiceNumber.replace(/[\\/]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const qrMatrix = linkedEInv ? buildDemoQrMatrix(linkedEInv.signedQrPayload) : null;

  return (
    <PageContainer>
      <PageHeader
        title={invoice.invoiceNumber}
        subtitle={`${invoice.documentKind} • ${invoice.direction} • ${invoice.counterpartyName}`}
        breadcrumbs={[
          { label: "Finance & GST", href: "/finance" },
          { label: "Invoices", href: "/finance/invoices" },
          { label: invoice.invoiceNumber },
        ]}
        statusBadge={<StatusBadge status={invoice.status} />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {(invoice.status === "Draft" || invoice.status === "Pending Approval") && (
              <Button variant="outline" size="sm" icon={CheckCircle2} onClick={handleApprove}>
                Approve
              </Button>
            )}
            {(invoice.status === "Approved" || invoice.status === "Draft") && (
              <Button variant="primary" size="sm" icon={Lock} onClick={handleIssue}>
                Issue Invoice
              </Button>
            )}
            {isImmutable && invoice.status !== "Cancelled" && invoice.balanceDuePaise > 0 && (
              <Button variant="primary" size="sm" icon={CreditCard} onClick={() => setIsPayOpen(true)}>
                Record Payment
              </Button>
            )}
            {isImmutable && invoice.status !== "Cancelled" && !linkedEInv && invoice.direction === "Sales" && (
              <Button
                variant="outline"
                size="sm"
                icon={QrCode}
                isLoading={isGeneratingIrn}
                onClick={handleGenerateDemoIrn}
              >
                Generate DEMO IRN
              </Button>
            )}
            {isImmutable && invoice.status !== "Cancelled" && (
              <Button variant="outline" size="sm" icon={BadgePercent} onClick={() => setIsNoteOpen(true)}>
                Credit / Debit Note
              </Button>
            )}
            <Button variant="outline" size="sm" icon={Download} onClick={handleDownloadJson}>
              JSON
            </Button>
            <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
              Print / PDF
            </Button>
            {invoice.status !== "Cancelled" && invoice.paidAmountPaise === 0 && (
              <Button variant="ghost" size="sm" icon={XCircle} onClick={() => setIsCancelOpen(true)}>
                Cancel
              </Button>
            )}
          </div>
        }
      />

      <GSTContextBanner showRoleSwitcher={false} />

      {isImmutable && (
        <div className="p-3 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-center justify-between gap-3 flex-wrap text-[12px]">
          <div className="flex items-center gap-2 font-medium">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Immutable Issued Snapshot Locked {invoice.issuedSnapshot ? `on ${invoice.issuedSnapshot.snapshotAt} by ${invoice.issuedSnapshot.snapshotBy}` : ""}. Ordinary line edits are blocked; use Credit/Debit Notes for adjustments.
            </span>
          </div>
          {invoice.linkedJobNumber && (
            <Link
              href={`/operations/jobs/${invoice.linkedJobId || invoice.linkedJobNumber}`}
              className="font-semibold underline"
            >
              Open Job {invoice.linkedJobNumber}
            </Link>
          )}
        </div>
      )}

      {/* Printable Invoice Sheet */}
      <Card className="p-6 space-y-6">
        <div className="flex flex-col md:flex-row justify-between gap-6 pb-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="space-y-1 text-[13px]">
            <Badge variant="info">{invoice.documentKind}</Badge>
            <h2 className="text-[18px] font-bold text-[#172033] dark:text-slate-100 pt-1">
              {invoice.supplierLegalName}
            </h2>
            <p className="font-mono text-[12px] text-[#2563EB] dark:text-blue-400">
              GSTIN: {invoice.supplierGstin}
            </p>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">{invoice.supplierAddress}</p>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              State: {invoice.supplierStateName} ({invoice.supplierStateCode})
            </p>
          </div>

          <div className="flex items-start gap-5">
            <div className="space-y-1 text-[12px] text-left md:text-right">
              <p><span className="text-[#64748B] dark:text-slate-400">Invoice No:</span> <strong className="font-mono text-[#172033] dark:text-slate-100">{invoice.invoiceNumber}</strong></p>
              <p><span className="text-[#64748B] dark:text-slate-400">Date:</span> <strong className="text-[#172033] dark:text-slate-100">{invoice.invoiceDate}</strong></p>
              <p><span className="text-[#64748B] dark:text-slate-400">Due Date:</span> <strong className="text-[#172033] dark:text-slate-100">{invoice.dueDate}</strong></p>
              <p><span className="text-[#64748B] dark:text-slate-400">Place of Supply:</span> <strong className="text-[#172033] dark:text-slate-100">{invoice.placeOfSupplyStateName} ({invoice.placeOfSupplyStateCode})</strong></p>
              <p><span className="text-[#64748B] dark:text-slate-400">Reverse Charge:</span> <strong>{invoice.reverseCharge ? "Yes" : "No"}</strong></p>
            </div>

            {linkedEInv && qrMatrix && (
              <div className="p-2 rounded border border-[#FDE68A] bg-[#FFFBEB] dark:border-amber-800 dark:bg-amber-950/30 text-center space-y-1 shrink-0">
                <svg width="76" height="76" viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`} className="mx-auto bg-white p-1 rounded">
                  {qrMatrix.map((row, r) =>
                    row.map((cell, c) =>
                      cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#172033" /> : null
                    )
                  )}
                </svg>
                <span className="block text-[9px] font-bold text-[#B45309] dark:text-amber-300 uppercase">
                  DEMO QR • NOT GOVT ISSUED
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Recipient & Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
          <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
            <span className="font-semibold text-[#64748B] dark:text-slate-400 uppercase text-[11px]">
              Billed To / Counterparty
            </span>
            <p className="font-semibold text-[13px] text-[#172033] dark:text-slate-100">
              {invoice.counterpartyName}
            </p>
            <p className="font-mono text-[#2563EB] dark:text-blue-400">
              GSTIN: {invoice.counterpartyGstin || "Unregistered Party"}
            </p>
            <p className="text-[#64748B] dark:text-slate-400">{invoice.billingAddress}</p>
          </div>

          <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
            <span className="font-semibold text-[#64748B] dark:text-slate-400 uppercase text-[11px]">
              Compliance & Operational Links
            </span>
            <p className="text-[#172033] dark:text-slate-200">
              Supply Type: <strong>{invoice.supplyCategory}</strong> ({invoice.isIntraState ? "Intra-State" : "Inter-State"})
            </p>
            {linkedEInv ? (
              <p className="font-mono text-[11px] text-[#1D4ED8] dark:text-blue-400 break-all">
                DEMO IRN: {linkedEInv.irn}
              </p>
            ) : (
              <p className="text-[#64748B] dark:text-slate-400">E-Invoice: Not generated</p>
            )}
            {linkedEwb ? (
              <p className="font-mono text-[11px] text-[#15803D] dark:text-emerald-400 flex items-center gap-1">
                <Route className="w-3 h-3" /> EWB: {linkedEwb.ewbNumber} ({linkedEwb.vehicleNumber})
              </p>
            ) : (
              <p className="text-[#64748B] dark:text-slate-400">E-Way Bill: None attached</p>
            )}
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
          <table className="w-full text-left text-[12px] logistics-table">
            <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">SAC/HSN</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Rate</th>
                <th className="py-2.5 px-3 text-right">Taxable</th>
                <th className="py-2.5 px-3 text-right">GST (%)</th>
                <th className="py-2.5 px-3 text-right">Tax Amt</th>
                <th className="py-2.5 px-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 font-medium text-[#172033] dark:text-slate-100">
                    {item.description}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#64748B] dark:text-slate-400">
                    {item.hsnSacCode}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPaise(item.ratePaise, invoice.currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatPaise(item.taxableValuePaise, invoice.currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">{item.gstRatePercent}%</td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#64748B] dark:text-slate-300">
                    {formatPaise(item.cgstPaise + item.sgstPaise + item.igstPaise, invoice.currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {formatPaise(item.totalPaise, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Payments */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-2 text-[12px]">
            <h3 className="font-semibold text-[#172033] dark:text-slate-100">
              Recorded Receipts / Settlements ({invoice.payments.length})
            </h3>
            {invoice.payments.length > 0 ? (
              <div className="space-y-1.5">
                {invoice.payments.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                        {p.referenceNumber} ({p.mode})
                      </span>
                      <span className="block text-[11px] text-[#64748B] dark:text-slate-400">
                        {p.paymentDate} • TDS: {formatPaise(p.tdsDeductedPaise)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[#15803D] dark:text-emerald-400">
                      {formatPaise(p.amountPaise, invoice.currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#64748B] dark:text-slate-400">No payments recorded yet.</p>
            )}
          </div>

          <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-2 text-[13px]">
            <div className="flex justify-between text-[#64748B] dark:text-slate-400">
              <span>Taxable Value</span>
              <span className="font-mono text-[#172033] dark:text-slate-100">
                {formatPaise(invoice.taxableValuePaise, invoice.currency)}
              </span>
            </div>
            {invoice.isIntraState ? (
              <>
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>CGST</span>
                  <span className="font-mono">{formatPaise(invoice.cgstTotalPaise, invoice.currency)}</span>
                </div>
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>SGST</span>
                  <span className="font-mono">{formatPaise(invoice.sgstTotalPaise, invoice.currency)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                <span>IGST</span>
                <span className="font-mono">{formatPaise(invoice.igstTotalPaise, invoice.currency)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-[15px] pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <span className="text-[#172033] dark:text-slate-100">Grand Total</span>
              <span className="font-mono text-[#2563EB] dark:text-blue-400">
                {formatPaise(invoice.grandTotalPaise, invoice.currency)}
              </span>
            </div>
            <div className="flex justify-between text-[12px] text-[#15803D] dark:text-emerald-400">
              <span>Paid</span>
              <span className="font-mono">{formatPaise(invoice.paidAmountPaise, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-[12px] font-semibold text-[#B45309] dark:text-amber-400">
              <span>Balance Due</span>
              <span className="font-mono">{formatPaise(invoice.balanceDuePaise, invoice.currency)}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog isOpen={isPayOpen} onClose={() => setIsPayOpen(false)} title={`Record Payment: ${invoice.invoiceNumber}`} maxWidth="md">
        <form onSubmit={handlePaymentSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount Received (₹) *"
              type="number"
              step="0.01"
              value={payForm.amountMajor}
              onChange={(e) => setPayForm({ ...payForm, amountMajor: Number(e.target.value) })}
              required
            />
            <Input
              label="TDS Deducted (₹)"
              type="number"
              step="0.01"
              value={payForm.tdsMajor}
              onChange={(e) => setPayForm({ ...payForm, tdsMajor: Number(e.target.value) })}
            />
            <Input
              label="Payment Date *"
              type="date"
              value={payForm.paymentDate}
              onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
              required
            />
            <Select
              label="Payment Mode *"
              value={payForm.mode}
              onChange={(e) => setPayForm({ ...payForm, mode: e.target.value as InvoicePaymentRecord["mode"] })}
              options={[
                { label: "NEFT", value: "NEFT" },
                { label: "RTGS", value: "RTGS" },
                { label: "IMPS", value: "IMPS" },
                { label: "UPI", value: "UPI" },
                { label: "Cheque", value: "Cheque" },
                { label: "Bank Transfer", value: "Bank Transfer" },
              ]}
            />
          </div>
          <Input
            label="UTR / Reference Number *"
            value={payForm.referenceNumber}
            onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
            placeholder="HDFCR5202608..."
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsPayOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Payment</Button>
          </div>
        </form>
      </Dialog>

      {/* Cancel Invoice Dialog */}
      <Dialog isOpen={isCancelOpen} onClose={() => setIsCancelOpen(false)} title={`Cancel Invoice: ${invoice.invoiceNumber}`} maxWidth="sm">
        <form onSubmit={handleCancelSubmit} className="space-y-3.5">
          <Input
            label="Cancellation Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Duplicate booking / Billing party changed"
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCancelOpen(false)}>Keep</Button>
            <Button variant="destructive" size="sm" type="submit">Confirm Cancel</Button>
          </div>
        </form>
      </Dialog>

      {/* Credit / Debit Note Dialog */}
      <Dialog isOpen={isNoteOpen} onClose={() => setIsNoteOpen(false)} title={`Issue Note against ${invoice.invoiceNumber}`} maxWidth="md">
        <form onSubmit={handleCreateNote} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Note Type *"
              value={noteForm.kind}
              onChange={(e) => setNoteForm({ ...noteForm, kind: e.target.value as "Credit Note" | "Debit Note" })}
              options={[
                { label: "Credit Note (Reduce Value / Tax)", value: "Credit Note" },
                { label: "Debit Note (Additional Charge)", value: "Debit Note" },
              ]}
            />
            <Input
              label="Adjustment Amount (₹) *"
              type="number"
              step="0.01"
              value={noteForm.amountMajor}
              onChange={(e) => setNoteForm({ ...noteForm, amountMajor: Number(e.target.value) })}
              required
            />
          </div>
          <Input
            label="Reason *"
            value={noteForm.reason}
            onChange={(e) => setNoteForm({ ...noteForm, reason: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsNoteOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Create Note</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
