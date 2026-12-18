"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { formatPaise, toPaise } from "@/lib/gst/validators";
import { GSTInvoice } from "@/types/gst";
import { TableColumn } from "@/types/common";
import { Plus, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function CreditDebitNotesPage() {
  const { activeOrgId, activeRegistrationId, registrations, invoices, createInvoice } = useGSTStore();
  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";

  const notes = invoices.filter(
    (inv) =>
      inv.organizationId === activeOrgId &&
      (!currentRegId || inv.gstRegistrationId === currentRegId) &&
      (inv.documentKind === "Credit Note" || inv.documentKind === "Debit Note")
  );

  const issuedOriginals = invoices.filter(
    (inv) =>
      inv.organizationId === activeOrgId &&
      (!currentRegId || inv.gstRegistrationId === currentRegId) &&
      inv.documentKind !== "Credit Note" &&
      inv.documentKind !== "Debit Note" &&
      inv.status !== "Draft" &&
      inv.status !== "Cancelled"
  );

  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({
    originalInvoiceId: issuedOriginals[0]?.id || "",
    documentKind: "Credit Note" as "Credit Note" | "Debit Note",
    amountMajor: 5000,
    gstRate: 18,
    reason: "Freight rate post-audit correction",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orig = issuedOriginals.find((o) => o.id === form.originalInvoiceId);
    if (!orig) return toast.error("Select an issued parent invoice first.");
    const res = createInvoice({
      direction: orig.direction,
      documentKind: form.documentKind,
      supplyCategory: orig.supplyCategory,
      gstRegistrationId: orig.gstRegistrationId,
      invoiceDate: new Date().toISOString().split("T")[0],
      dueDate: new Date().toISOString().split("T")[0],
      counterpartyId: orig.counterpartyId,
      counterpartyName: orig.counterpartyName,
      counterpartyGstin: orig.counterpartyGstin,
      billingAddress: orig.billingAddress,
      placeOfSupplyStateCode: orig.placeOfSupplyStateCode,
      reverseCharge: orig.reverseCharge,
      currency: orig.currency,
      linkedJobId: orig.linkedJobId,
      linkedJobNumber: orig.linkedJobNumber,
      originalInvoiceId: orig.id,
      originalInvoiceNumber: orig.invoiceNumber,
      adjustmentReason: form.reason,
      lines: [
        {
          id: `CDN-${Date.now()}`,
          description: `${form.documentKind} (${orig.invoiceNumber}): ${form.reason}`,
          hsnSacCode: orig.items[0]?.hsnSacCode || "996719",
          hsnSacType: orig.items[0]?.hsnSacType || "SAC",
          chargeCategory: orig.items[0]?.chargeCategory || "Other",
          quantity: 1,
          unit: "Adjustment",
          ratePaise: toPaise(Number(form.amountMajor)),
          gstRatePercent: Number(form.gstRate),
        },
      ],
      submitForApproval: false,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Created ${res.invoice?.documentKind} ${res.invoice?.invoiceNumber}`);
    setIsOpen(false);
  };

  const columns: TableColumn<GSTInvoice>[] = [
    {
      key: "invoiceNumber",
      header: "Note Number",
      accessor: (n) => (
        <Link href={`/finance/invoices/${n.id}`} className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline flex items-center gap-1">
          {n.invoiceNumber}
          <ExternalLink className="w-3 h-3" />
        </Link>
      ),
    },
    {
      key: "documentKind",
      header: "Type",
      accessor: (n) => (
        <Badge variant={n.documentKind === "Credit Note" ? "warning" : "info"}>
          {n.documentKind}
        </Badge>
      ),
    },
    {
      key: "originalInvoiceNumber",
      header: "Parent Invoice",
      accessor: (n) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-300">
          {n.originalInvoiceNumber || "—"}
        </span>
      ),
    },
    {
      key: "counterpartyName",
      header: "Party",
      accessor: (n) => <span className="font-medium">{n.counterpartyName}</span>,
    },
    {
      key: "grandTotalPaise",
      header: "Total Value",
      accessor: (n) => <span className="font-mono font-semibold">{formatPaise(n.grandTotalPaise, n.currency)}</span>,
    },
    {
      key: "status",
      header: "Status",
      accessor: (n) => <StatusBadge status={n.status} />,
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="GST Credit & Debit Notes"
        subtitle="Controlled post-issuance commercial and tax adjustments linked to original issued invoices."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "Credit & Debit Notes" }]}
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsOpen(true)}>
            Create Credit / Debit Note
          </Button>
        }
      />

      <GSTContextBanner />

      <DataTable
        data={notes}
        columns={columns}
        searchKey={(n) => `${n.invoiceNumber} ${n.counterpartyName} ${n.originalInvoiceNumber || ""}`}
        emptyMessage="No Credit or Debit Notes issued yet. Select an issued Tax Invoice or Purchase Bill to create a controlled adjustment note."
      />

      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="Create GST Credit / Debit Note" maxWidth="md">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Select
            label="Original Issued Invoice *"
            value={form.originalInvoiceId}
            onChange={(e) => setForm({ ...form, originalInvoiceId: e.target.value })}
            options={issuedOriginals.map((o) => ({
              label: `${o.invoiceNumber} — ${o.counterpartyName}`,
              value: o.id,
            }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <Select
              label="Note Kind *"
              value={form.documentKind}
              onChange={(e) => setForm({ ...form, documentKind: e.target.value as "Credit Note" | "Debit Note" })}
              options={[
                { label: "Credit Note", value: "Credit Note" },
                { label: "Debit Note", value: "Debit Note" },
              ]}
            />
            <Input
              label="Taxable Value (₹) *"
              type="number"
              step="0.01"
              value={form.amountMajor}
              onChange={(e) => setForm({ ...form, amountMajor: Number(e.target.value) })}
              required
            />
            <Input
              label="GST Rate (%)"
              type="number"
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
            />
          </div>
          <Input
            label="Adjustment Reason *"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Create Note</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
