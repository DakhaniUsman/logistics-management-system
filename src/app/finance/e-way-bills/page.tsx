"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { formatPaise } from "@/lib/gst/validators";
import { EWayBillRecord, TransportModeCode } from "@/types/gst";
import { Plus, Truck, AlertTriangle, XCircle } from "lucide-react";
import { toast } from "sonner";

export default function EWayBillsPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    invoices,
    eWayBills,
    addEWayBill,
    updateEWayBillVehicle,
    cancelEWayBill,
  } = useGSTStore();
  const { shipments } = useShipmentStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentRegId = activeRegistrationId || orgRegs[0]?.id || "";
  const activeReg = orgRegs.find((r) => r.id === currentRegId) || orgRegs[0];
  const orgInvoices = invoices.filter(
    (inv) => inv.organizationId === activeOrgId && (!currentRegId || inv.gstRegistrationId === currentRegId) && inv.status !== "Cancelled"
  );
  const orgEwbs = eWayBills.filter(
    (w) => w.organizationId === activeOrgId && (!currentRegId || w.gstRegistrationId === currentRegId)
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [vehicleModalTarget, setVehicleModalTarget] = useState<EWayBillRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EWayBillRecord | null>(null);

  const [form, setForm] = useState({
    mode: "DEMO" as "DEMO" | "EXTERNAL",
    externalEwbNumber: "",
    invoiceId: orgInvoices[0]?.id || "",
    shipmentId: shipments[0]?.id || "",
    transporterName: "Southern Roadways & Trailer Movers",
    transporterId: "33AAACR4321D1Z9",
    transportMode: "1 - Road" as TransportModeCode,
    vehicleNumber: "TN-01-CD-8842",
    vehicleType: "Regular" as "Regular" | "ODC",
    dispatchFrom: activeReg?.city || "Chennai",
    dispatchPincode: activeReg?.pincode || "600001",
    deliverTo: "JNPT Container Terminal, Navi Mumbai",
    deliveryPincode: "400707",
    distanceKm: 1320,
    validUpto: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
  });

  const [vehicleForm, setVehicleForm] = useState({
    vehicleNumber: "",
    transportMode: "1 - Road" as TransportModeCode,
    fromPlace: "Krishnagiri Checkpost",
    reasonCode: "Transshipment / Vehicle Change",
  });
  const [cancelReason, setCancelReason] = useState("");

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReg) return toast.error("Select a GST Registration first.");
    const inv = orgInvoices.find((i) => i.id === form.invoiceId);
    const shp = shipments.find((s) => s.id === form.shipmentId);

    if (form.mode === "DEMO") {
      const resp = await fetch("/api/gst/provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE_EWB",
          payload: {
            invoiceId: inv?.id,
            invoiceNumber: inv?.invoiceNumber,
            supplierGstin: activeReg.gstin,
            recipientGstin: inv?.counterpartyGstin,
            vehicleNumber: form.vehicleNumber.toUpperCase(),
            transportMode: form.transportMode,
            distanceKm: Number(form.distanceKm),
            taxableValuePaise: inv?.taxableValuePaise || 6000000,
            idempotencyKey: `EWB-${Date.now()}`,
          },
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json.result?.ewbNumber) return toast.error(json.error || "DEMO EWB failed");

      const res = addEWayBill(
        {
          gstRegistrationId: activeReg.id,
          ewbNumber: json.result.ewbNumber,
          source: "DEMO Simulation",
          isSimulated: true,
          invoiceId: inv?.id,
          invoiceNumber: inv?.invoiceNumber,
          shipmentId: shp?.id,
          shipmentNumber: shp?.shipmentNumber,
          supplierGstin: activeReg.gstin,
          recipientGstin: inv?.counterpartyGstin,
          recipientName: inv?.counterpartyName || "Consignee",
          hsnCode: inv?.items[0]?.hsnSacCode || "8708",
          taxableValuePaise: inv?.taxableValuePaise || 6000000,
          transporterName: form.transporterName,
          transporterId: form.transporterId,
          transportMode: form.transportMode,
          vehicleNumber: form.vehicleNumber.toUpperCase(),
          vehicleType: form.vehicleType,
          dispatchFrom: form.dispatchFrom,
          dispatchPincode: form.dispatchPincode,
          deliverTo: form.deliverTo,
          deliveryPincode: form.deliveryPincode,
          distanceKm: Number(form.distanceKm),
          generatedAt: new Date().toISOString().split("T")[0],
          validUpto: json.result.validUpto,
          status: "DEMO EWB Generated",
        },
        json.callLogs
      );
      if (!res.ok) return toast.error(res.error);
      toast.success(json.result.message);
    } else {
      if (!form.externalEwbNumber.trim()) return toast.error("Enter the portal-generated E-Way Bill number.");
      const res = addEWayBill({
        gstRegistrationId: activeReg.id,
        ewbNumber: form.externalEwbNumber.trim(),
        source: "Manual / External Entry",
        isSimulated: false,
        invoiceId: inv?.id,
        invoiceNumber: inv?.invoiceNumber,
        shipmentId: shp?.id,
        shipmentNumber: shp?.shipmentNumber,
        supplierGstin: activeReg.gstin,
        recipientGstin: inv?.counterpartyGstin,
        recipientName: inv?.counterpartyName || "Consignee",
        hsnCode: inv?.items[0]?.hsnSacCode || "8708",
        taxableValuePaise: inv?.taxableValuePaise || 6000000,
        transporterName: form.transporterName,
        transporterId: form.transporterId,
        transportMode: form.transportMode,
        vehicleNumber: form.vehicleNumber.toUpperCase(),
        vehicleType: form.vehicleType,
        dispatchFrom: form.dispatchFrom,
        dispatchPincode: form.dispatchPincode,
        deliverTo: form.deliverTo,
        deliveryPincode: form.deliveryPincode,
        distanceKm: Number(form.distanceKm),
        generatedAt: new Date().toISOString().split("T")[0],
        validUpto: form.validUpto,
        status: "Manual / External",
      });
      if (!res.ok) return toast.error(res.error);
      toast.success(`Recorded external EWB ${form.externalEwbNumber}`);
    }
    setIsCreateOpen(false);
  };

  const handleVehicleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleModalTarget || !vehicleForm.vehicleNumber.trim()) return;
    const resp = await fetch("/api/gst/provider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_EWB_VEHICLE",
        payload: {
          ewbNumber: vehicleModalTarget.ewbNumber,
          vehicleNumber: vehicleForm.vehicleNumber.toUpperCase(),
          transportMode: vehicleForm.transportMode,
          fromPlace: vehicleForm.fromPlace,
          reasonCode: vehicleForm.reasonCode,
          idempotencyKey: `VEH-${vehicleModalTarget.id}-${Date.now()}`,
        },
      }),
    });
    const json = await resp.json();
    updateEWayBillVehicle(
      vehicleModalTarget.id,
      {
        vehicleNumber: vehicleForm.vehicleNumber.toUpperCase(),
        transportMode: vehicleForm.transportMode,
        fromPlace: vehicleForm.fromPlace,
        reasonCode: vehicleForm.reasonCode,
      },
      json.callLogs
    );
    toast.success(`Updated Part-B vehicle to ${vehicleForm.vehicleNumber.toUpperCase()}`);
    setVehicleModalTarget(null);
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    const resp = await fetch("/api/gst/provider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CANCEL_EWB",
        payload: {
          ewbNumber: cancelTarget.ewbNumber,
          cancelReason: cancelReason.trim(),
          idempotencyKey: `CAN-EWB-${cancelTarget.id}-${Date.now()}`,
        },
      }),
    });
    const json = await resp.json();
    cancelEWayBill(cancelTarget.id, cancelReason.trim(), json.callLogs);
    toast.success(`Cancelled EWB ${cancelTarget.ewbNumber}`);
    setCancelTarget(null);
    setCancelReason("");
  };

  return (
    <PageContainer>
      <PageHeader
        title="E-Way Bill Management"
        subtitle="Create DEMO E-Way Bills or record externally generated NIC portal EWB numbers with Part-B vehicle updates."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "E-Way Bills" }]}
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
            Create / Record E-Way Bill
          </Button>
        }
      />

      <GSTContextBanner />

      <div className="p-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 flex items-center gap-2 text-[12px]">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          Simulated EWBs carry the <strong>DEMO-EWB</strong> prefix and are not NIC government-issued. External portal EWBs can be logged manually with full audit history.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orgEwbs.map((ewb) => (
          <Card key={ewb.id} className="p-5 space-y-3 text-[13px]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-[#172033] dark:text-slate-100 text-[15px]">
                    {ewb.ewbNumber}
                  </span>
                  <Badge variant={ewb.isSimulated ? "warning" : "info"}>{ewb.source}</Badge>
                  <StatusBadge status={ewb.status} />
                </div>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5">
                  Invoice: {ewb.invoiceNumber || "—"} • Shipment: {ewb.shipmentNumber || "—"}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1 text-[12px]">
              <p className="font-medium text-[#172033] dark:text-slate-100">
                {ewb.dispatchFrom} ({ewb.dispatchPincode}) → {ewb.deliverTo} ({ewb.deliveryPincode})
              </p>
              <p className="text-[#64748B] dark:text-slate-400">
                Mode: {ewb.transportMode} • Vehicle: <strong className="font-mono text-[#172033] dark:text-slate-200">{ewb.vehicleNumber}</strong> • Distance: {ewb.distanceKm} km
              </p>
              <p className="text-[#64748B] dark:text-slate-400">
                Value: {formatPaise(ewb.taxableValuePaise)} • Valid Upto: <strong className="text-[#172033] dark:text-slate-200">{ewb.validUpto}</strong>
              </p>
            </div>

            <div className="text-[11px] text-[#64748B] dark:text-slate-400 space-y-1">
              <span className="font-semibold text-[#172033] dark:text-slate-200 block">
                Part-B Vehicle History ({ewb.vehicleHistory.length})
              </span>
              {ewb.vehicleHistory.slice(0, 2).map((vh) => (
                <div key={vh.id}>
                  {vh.updatedAt}: <strong className="font-mono">{vh.vehicleNumber}</strong> from {vh.fromPlace} ({vh.reasonCode})
                </div>
              ))}
              {ewb.cancelReason && (
                <p className="text-[#B91C1C] dark:text-red-400 font-medium">
                  Cancelled ({ewb.cancelledAt}): {ewb.cancelReason}
                </p>
              )}
            </div>

            {ewb.status !== "Cancelled" && (
              <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                <Button
                  variant="outline"
                  size="xs"
                  icon={Truck}
                  onClick={() => {
                    setVehicleModalTarget(ewb);
                    setVehicleForm({
                      vehicleNumber: ewb.vehicleNumber,
                      transportMode: ewb.transportMode,
                      fromPlace: ewb.dispatchFrom,
                      reasonCode: "Transshipment / Vehicle Change",
                    });
                  }}
                >
                  Update Vehicle (Part-B)
                </Button>
                <Button variant="ghost" size="xs" icon={XCircle} onClick={() => setCancelTarget(ewb)}>
                  Cancel EWB
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Create / Record EWB Dialog */}
      <Dialog isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create / Record E-Way Bill" maxWidth="lg">
        <form onSubmit={handleCreateSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Creation Source *"
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value as "DEMO" | "EXTERNAL" })}
              options={[
                { label: "Generate DEMO E-Way Bill (Simulated)", value: "DEMO" },
                { label: "Record External Portal EWB (Manual)", value: "EXTERNAL" },
              ]}
            />
            {form.mode === "EXTERNAL" && (
              <Input
                label="External EWB Number (12 digits) *"
                value={form.externalEwbNumber}
                onChange={(e) => setForm({ ...form, externalEwbNumber: e.target.value })}
                required
              />
            )}
            <Select
              label="Linked GST Invoice"
              value={form.invoiceId}
              onChange={(e) => setForm({ ...form, invoiceId: e.target.value })}
              options={orgInvoices.map((i) => ({ label: `${i.invoiceNumber} — ${i.counterpartyName}`, value: i.id }))}
            />
            <Select
              label="Linked Shipment"
              value={form.shipmentId}
              onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}
              options={shipments.slice(0, 15).map((s) => ({ label: `${s.shipmentNumber} — ${s.transportMode}`, value: s.id }))}
            />
            <Input
              label="Transporter Name *"
              value={form.transporterName}
              onChange={(e) => setForm({ ...form, transporterName: e.target.value })}
              required
            />
            <Input
              label="Vehicle Number *"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })}
              required
            />
            <Select
              label="Transport Mode *"
              value={form.transportMode}
              onChange={(e) => setForm({ ...form, transportMode: e.target.value as TransportModeCode })}
              options={[
                { label: "1 - Road", value: "1 - Road" },
                { label: "2 - Rail", value: "2 - Rail" },
                { label: "3 - Air", value: "3 - Air" },
                { label: "4 - Ship", value: "4 - Ship" },
              ]}
            />
            <Input
              label="Approximate Distance (KM) *"
              type="number"
              value={form.distanceKm}
              onChange={(e) => setForm({ ...form, distanceKm: Number(e.target.value) })}
              required
            />
            <Input
              label="Dispatch Place *"
              value={form.dispatchFrom}
              onChange={(e) => setForm({ ...form, dispatchFrom: e.target.value })}
              required
            />
            <Input
              label="Delivery Destination *"
              value={form.deliverTo}
              onChange={(e) => setForm({ ...form, deliverTo: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">
              {form.mode === "DEMO" ? "Generate DEMO EWB" : "Record External EWB"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Part-B Vehicle Update Dialog */}
      <Dialog isOpen={Boolean(vehicleModalTarget)} onClose={() => setVehicleModalTarget(null)} title={`Update Part-B Vehicle: ${vehicleModalTarget?.ewbNumber || ""}`} maxWidth="md">
        <form onSubmit={handleVehicleUpdate} className="space-y-3.5">
          <Input
            label="New Vehicle Number *"
            value={vehicleForm.vehicleNumber}
            onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleNumber: e.target.value.toUpperCase() })}
            required
          />
          <Input
            label="Place of Vehicle Change *"
            value={vehicleForm.fromPlace}
            onChange={(e) => setVehicleForm({ ...vehicleForm, fromPlace: e.target.value })}
            required
          />
          <Input
            label="Reason Code *"
            value={vehicleForm.reasonCode}
            onChange={(e) => setVehicleForm({ ...vehicleForm, reasonCode: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setVehicleModalTarget(null)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Update Vehicle</Button>
          </div>
        </form>
      </Dialog>

      <Dialog isOpen={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} title={`Cancel E-Way Bill: ${cancelTarget?.ewbNumber || ""}`} maxWidth="sm">
        <form onSubmit={handleCancelSubmit} className="space-y-3.5">
          <Input
            label="Cancellation Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setCancelTarget(null)}>Keep</Button>
            <Button variant="destructive" size="sm" type="submit">Cancel EWB</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
