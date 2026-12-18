"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Drawer } from "@/components/ui/drawer";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise } from "@/lib/gst/validators";
import { buildDemoQrMatrix } from "@/lib/gst/qr-svg";
import { DemoEInvoiceRecord, GSTInvoice } from "@/types/gst";
import { QrCode, AlertTriangle, Download, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export default function DemoEInvoicesPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    invoices,
    eInvoices,
    saveDemoEInvoice,
    cancelDemoEInvoice,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";

  const eligibleInvoices = invoices.filter(
    (inv) =>
      inv.organizationId === activeOrgId &&
      (!currentRegId || inv.gstRegistrationId === currentRegId) &&
      inv.direction === "Sales" &&
      (inv.status === "Issued" || inv.status === "Partially Paid" || inv.status === "Paid")
  );

  const orgEInvoices = eInvoices.filter(
    (e) => e.organizationId === activeOrgId && (!currentRegId || e.gstRegistrationId === currentRegId)
  );

  const [selectedEInv, setSelectedEInv] = useState<DemoEInvoiceRecord | null>(orgEInvoices[0] || null);
  const [loadingInvoiceId, setLoadingInvoiceId] = useState<string | null>(null);
  const [simulateTimeoutCheck, setSimulateTimeoutCheck] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<DemoEInvoiceRecord | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const validateEligibility = (inv: GSTInvoice): string[] => {
    const errs: string[] = [];
    if (!inv.supplierGstin || inv.supplierGstin.length !== 15) errs.push("Missing Supplier GSTIN");
    if ((inv.supplyCategory === "B2B" || inv.supplyCategory === "SEZWP") && !inv.counterpartyGstin) {
      errs.push("Recipient GSTIN required for B2B E-Invoice");
    }
    if (inv.items.some((i) => !i.hsnSacCode)) errs.push("HSN/SAC missing on item");
    return errs;
  };

  const handleGenerateIrn = async (inv: GSTInvoice) => {
    const errors = validateEligibility(inv);
    if (errors.length > 0) {
      toast.error(`Pre-IRP Validation Failed: ${errors.join(", ")}`);
      return;
    }

    setLoadingInvoiceId(inv.id);
    try {
      const idempotencyKey = `IRN-${inv.id}-${inv.invoiceNumber}`;
      const resp = await fetch("/api/gst/provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE_IRN",
          payload: {
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber,
            supplierGstin: inv.supplierGstin,
            recipientGstin: inv.counterpartyGstin,
            invoiceDate: inv.invoiceDate,
            documentKind: inv.documentKind,
            grandTotalPaise: inv.grandTotalPaise,
            idempotencyKey,
            simulateUncertainTimeout: simulateTimeoutCheck,
          },
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json.result?.irn) {
        return toast.error(json.error || "DEMO IRN generation error");
      }

      const saved = saveDemoEInvoice(
        {
          gstRegistrationId: inv.gstRegistrationId,
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          counterpartyName: inv.counterpartyName,
          counterpartyGstin: inv.counterpartyGstin,
          invoiceDate: inv.invoiceDate,
          grandTotalPaise: inv.grandTotalPaise,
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
      setSelectedEInv(saved.data || null);
      toast.success(json.result.message);
    } catch {
      toast.error("Failed to call DEMO E-Invoice adapter");
    } finally {
      setLoadingInvoiceId(null);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    const resp = await fetch("/api/gst/provider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CANCEL_IRN",
        payload: {
          irn: cancelTarget.irn,
          cancelReason: cancelReason.trim(),
          idempotencyKey: `CAN-IRN-${cancelTarget.id}-${Date.now()}`,
        },
      }),
    });
    const json = await resp.json();
    cancelDemoEInvoice(cancelTarget.id, cancelReason.trim(), json.callLogs);
    toast.success("DEMO IRN cancelled locally");
    setCancelTarget(null);
    setCancelReason("");
    setSelectedEInv(null);
  };

  const qrMatrix = selectedEInv ? buildDemoQrMatrix(selectedEInv.signedQrPayload) : null;

  return (
    <PageContainer>
      <PageHeader
        title="E-Invoice Management (DEMO Simulation)"
        subtitle="Validate issued B2B/Export invoices, trigger simulated ManualGSTProvider IRNs, inspect DEMO QR codes, and download responses."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "E-Invoices (DEMO)" }]}
      />

      <GSTContextBanner />

      <div className="p-3.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>SIMULATION NOTICE:</strong> Generated IRNs, Acknowledgements, and QR payloads are explicitly prefixed <strong>DEMO</strong> using local adapters. No NIC / IRP portal submission occurs.
          </span>
        </div>
        <label className="flex items-center gap-1.5 font-medium shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={simulateTimeoutCheck}
            onChange={(e) => setSimulateTimeoutCheck(e.target.checked)}
          />
          Test Pre-Retry Status Lookup
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            Eligible Issued Sales Invoices ({eligibleInvoices.length})
          </h2>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
            {eligibleInvoices.map((inv) => {
              const existing = orgEInvoices.find((e) => e.invoiceId === inv.id && e.status === "DEMO IRN Generated");
              const errs = validateEligibility(inv);
              return (
                <div key={inv.id} className="p-3.5 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <Link
                      href={`/finance/invoices/${inv.id}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
                    >
                      {inv.invoiceNumber}
                    </Link>
                    <span className="text-[12px] text-[#64748B] dark:text-slate-400 block truncate">
                      {inv.counterpartyName} ({inv.counterpartyGstin || "URP"}) • {formatPaise(inv.grandTotalPaise, inv.currency)}
                    </span>
                    {errs.length > 0 && (
                      <span className="text-[11px] text-[#B91C1C] dark:text-red-400 block">
                        Validation: {errs.join(", ")}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    {existing ? (
                      <Button variant="outline" size="xs" onClick={() => setSelectedEInv(existing)}>
                        View DEMO IRN
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="xs"
                        icon={QrCode}
                        isLoading={loadingInvoiceId === inv.id}
                        disabled={errs.length > 0}
                        onClick={() => handleGenerateIrn(inv)}
                      >
                        Generate DEMO IRN
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            {eligibleInvoices.length === 0 && (
              <div className="p-6 text-center text-[13px] text-[#64748B] dark:text-slate-400">
                No issued Sales Invoices in the active GSTIN. Issue a Sales Invoice first.
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
            Generated DEMO E-Invoice Ledger ({orgEInvoices.length})
          </h2>
          <div className="space-y-2.5">
            {orgEInvoices.map((rec) => (
              <div
                key={rec.id}
                onClick={() => setSelectedEInv(rec)}
                className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 cursor-pointer space-y-1.5 text-[12px] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {rec.invoiceNumber}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="warning">DEMO</Badge>
                    <StatusBadge status={rec.status} />
                  </div>
                </div>
                <p className="font-mono text-[11px] text-[#2563EB] dark:text-blue-400 break-all">
                  {rec.irn}
                </p>
                <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                  <span>Ack: {rec.ackNo} ({rec.ackDt})</span>
                  <span className="font-mono font-medium">{formatPaise(rec.grandTotalPaise)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* DEMO E-Invoice Viewer Drawer */}
      <Drawer
        isOpen={Boolean(selectedEInv)}
        onClose={() => setSelectedEInv(null)}
        title={`DEMO E-Invoice: ${selectedEInv?.invoiceNumber || ""}`}
        subtitle="Simulated acknowledgement & QR code (NOT government-issued)"
      >
        {selectedEInv && qrMatrix && (
          <div className="space-y-4 text-[13px]">
            <div className="p-4 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] dark:border-amber-800 dark:bg-amber-950/30 text-center space-y-2">
              <svg width="140" height="140" viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`} className="mx-auto bg-white p-2 rounded border border-[#E2E8F0]">
                {qrMatrix.map((row, r) =>
                  row.map((cell, c) =>
                    cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#172033" /> : null
                  )
                )}
              </svg>
              <span className="block text-[11px] font-bold text-[#B45309] dark:text-amber-300 uppercase">
                DEMO QR CODE — NOT GOVERNMENT ISSUED
              </span>
            </div>

            <div className="space-y-2 p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
              <div>
                <span className="text-[#64748B] dark:text-slate-400 block">Simulated IRN</span>
                <span className="font-mono font-semibold break-all text-[#172033] dark:text-slate-100">
                  {selectedEInv.irn}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Ack No (DEMO)</span>
                  <span className="font-mono font-semibold">{selectedEInv.ackNo}</span>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Ack Date</span>
                  <span className="font-mono">{selectedEInv.ackDt}</span>
                </div>
              </div>
              <div className="pt-1">
                <span className="text-[#64748B] dark:text-slate-400 block">Adapter</span>
                <span className="flex items-center gap-1 text-[#15803D] dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {selectedEInv.providerName}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={() => {
                  const blob = new Blob([JSON.stringify(selectedEInv, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `DEMO-EINV-${selectedEInv.ackNo}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Download DEMO Response JSON
              </Button>
              {selectedEInv.status === "DEMO IRN Generated" && (
                <Button
                  variant="destructive"
                  size="sm"
                  icon={XCircle}
                  onClick={() => setCancelTarget(selectedEInv)}
                >
                  Cancel DEMO IRN
                </Button>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Dialog isOpen={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title="Cancel DEMO IRN" maxWidth="sm">
        <form onSubmit={handleCancelSubmit} className="space-y-3.5">
          <Input
            label="Cancellation Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Incorrect taxable value / Duplicate doc"
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setCancelTarget(null)}>Keep</Button>
            <Button variant="destructive" size="sm" type="submit">Cancel DEMO IRN</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
