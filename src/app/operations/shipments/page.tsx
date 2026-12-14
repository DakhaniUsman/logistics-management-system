"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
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
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { TableColumn } from "@/types/common";
import { Shipment, ShipmentStatus } from "@/types/shipment";
import { useShipmentStore } from "@/store/use-shipment-store";
import {
  Ship,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Plus,
  Download,
} from "lucide-react";
import { toast } from "sonner";

export default function ShipmentsDashboardAndListPage() {
  const { shipments, updateShipmentStatus, markShipmentDelayed, clearShipmentDelay } =
    useShipmentStore();

  const [activeTab, setActiveTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [carrierFilter, setCarrierFilter] = useState<string>("ALL");

  const [statusModalShipment, setStatusModalShipment] = useState<Shipment | null>(null);
  const [newStatus, setNewStatus] = useState<ShipmentStatus>("In Transit");
  const [statusNotes, setStatusNotes] = useState("");

  const [delayModalShipment, setDelayModalShipment] = useState<Shipment | null>(null);
  const [delayDays, setDelayDays] = useState(2);
  const [delayReason, setDelayReason] = useState("Port terminal congestion / feeder reschedule");

  const totalShipments = shipments.length;
  const inTransitCount = shipments.filter((s) => s.status === "In Transit").length;
  const delayedShipments = shipments.filter((s) => s.status === "Delayed" || s.isDelayed);
  const delayedCount = delayedShipments.length;
  const deliveredCount = shipments.filter(
    (s) => s.status === "Delivered" || s.status === "Completed"
  ).length;

  const distinctCarriers = useMemo(() => {
    const set = new Set<string>();
    shipments.forEach((s) => {
      if (s.carrierName) set.add(s.carrierName);
    });
    return Array.from(set).sort();
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    return shipments.filter((s) => {
      if (activeTab === "delayed" && !s.isDelayed && s.status !== "Delayed") return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (modeFilter !== "ALL" && s.transportMode !== modeFilter) return false;
      if (carrierFilter !== "ALL" && s.carrierName !== carrierFilter) return false;
      return true;
    });
  }, [shipments, activeTab, statusFilter, modeFilter, carrierFilter]);

  const handleExportCSV = () => {
    const headers = [
      "Shipment Number",
      "Job Number",
      "Customer",
      "Status",
      "Mode",
      "Carrier",
      "Origin",
      "Destination",
      "ETD",
      "ETA",
    ];
    const rows = filteredShipments.map((s) => [
      s.shipmentNumber,
      s.jobNumber,
      `"${s.customerName}"`,
      s.status,
      s.transportMode,
      `"${s.carrierName || ""}"`,
      `"${s.origin}"`,
      `"${s.destination}"`,
      s.etd,
      s.eta,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `shipments_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Shipments exported to CSV");
  };

  const columns: TableColumn<Shipment>[] = [
    {
      key: "shipmentNumber",
      header: "Shipment",
      sortable: true,
      accessor: (s) => (
        <div>
          <div className="flex items-center gap-1.5">
            <Link
              href={`/operations/shipments/${s.id}`}
              className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
            >
              {s.shipmentNumber}
            </Link>
            {s.isDelayed && (
              <Badge variant="danger" size="sm">
                +{s.delayDays || 2}d
              </Badge>
            )}
          </div>
          <span className="text-[12px] text-[#64748B]">{s.customerName}</span>
        </div>
      ),
    },
    {
      key: "jobNumber",
      header: "Job",
      accessor: (s) => (
        <Link
          href={`/operations/jobs/${s.jobId}`}
          className="font-mono text-[12px] text-[#64748B] hover:text-[#2563EB] hover:underline"
        >
          {s.jobNumber}
        </Link>
      ),
    },
    {
      key: "route",
      header: "Route",
      accessor: (s) => (
        <div className="flex items-center gap-1.5 text-[#172033] dark:text-slate-200">
          <span>{s.origin.split(" ")[0]}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <span>{s.destination.split(" ")[0]}</span>
        </div>
      ),
    },
    {
      key: "transportMode",
      header: "Mode & Carrier",
      accessor: (s) => (
        <div>
          <span className="text-[#172033] dark:text-slate-200 block">{s.transportMode}</span>
          <span className="text-[12px] text-[#64748B]">{s.carrierName || "Unassigned"}</span>
        </div>
      ),
    },
    {
      key: "eta",
      header: "ETD / ETA",
      sortable: true,
      accessor: (s) => (
        <div className="font-mono text-[12px]">
          <span className="text-[#64748B] block">ETD {s.etd}</span>
          <span className="text-[#172033] dark:text-slate-100 font-medium">ETA {s.eta}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      accessor: (s) => (
        <div className="flex items-center gap-1">
          <Link href={`/operations/shipments/${s.id}`}>
            <Button variant="ghost" size="xs">
              Open
            </Button>
          </Link>
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              setStatusModalShipment(s);
              setNewStatus(s.status);
              setStatusNotes("");
            }}
          >
            Status
          </Button>
          {!s.isDelayed && s.status !== "Delivered" && s.status !== "Completed" ? (
            <Button
              variant="ghost"
              size="xs"
              title="Report Delay"
              onClick={() => {
                setDelayModalShipment(s);
                setDelayDays(2);
                setDelayReason("Port congestion / feeder vessel reschedule");
              }}
              className="text-[#B91C1C]"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
            </Button>
          ) : s.isDelayed ? (
            <Button
              variant="ghost"
              size="xs"
              title="Clear Delay"
              onClick={() => clearShipmentDelay(s.id)}
              className="text-[#15803D]"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Shipments"
        subtitle="Track active freight movements, carrier schedules, milestones, and delays."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={Download} onClick={handleExportCSV}>
              Export
            </Button>
            <Link href="/operations/shipments/create">
              <Button variant="primary" size="sm" icon={Plus}>
                Create Shipment
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Total Shipments" value={totalShipments} subtitle="All consignments" icon={Ship} />
        <MetricCard title="In Transit" value={inTransitCount} subtitle="Currently moving" icon={Clock} />
        <MetricCard title="Delayed" value={delayedCount} subtitle="Exceptions flagged" icon={AlertTriangle} />
        <MetricCard title="Delivered" value={deliveredCount} subtitle="Completed arrivals" icon={CheckCircle2} />
      </div>

      <Tabs
        tabs={[
          { id: "all", label: "All Shipments", count: shipments.length },
          { id: "delayed", label: "Delayed & Exceptions", count: delayedCount },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "delayed" && delayedShipments.length === 0 ? (
        <EmptyState
          title="No delayed shipments"
          description="All active shipments are currently operating on schedule."
          icon={CheckCircle2}
        />
      ) : (
        <DataTable
          data={filteredShipments}
          columns={columns}
          searchPlaceholder="Search by shipment #, job #, customer, carrier, or route..."
          searchKey={(s) =>
            `${s.shipmentNumber} ${s.jobNumber} ${s.customerName} ${s.carrierName || ""} ${s.origin} ${s.destination}`
          }
          emptyMessage="No shipments found matching your filters."
          filters={
            <div className="flex items-center gap-2 flex-wrap">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "Scheduled", label: "Scheduled" },
                  { value: "Booking Pending", label: "Booking Pending" },
                  { value: "Booked", label: "Booked" },
                  { value: "Cargo Ready", label: "Cargo Ready" },
                  { value: "Picked Up", label: "Picked Up" },
                  { value: "In Transit", label: "In Transit" },
                  { value: "Arrived", label: "Arrived" },
                  { value: "Delivered", label: "Delivered" },
                  { value: "Delayed", label: "Delayed" },
                  { value: "Completed", label: "Completed" },
                ]}
              />
              <Select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                options={[
                  { value: "ALL", label: "All Modes" },
                  { value: "Sea", label: "Ocean (Sea)" },
                  { value: "Air", label: "Air Cargo" },
                  { value: "Road", label: "Road" },
                  { value: "Rail", label: "Rail" },
                  { value: "Multimodal", label: "Multimodal" },
                ]}
              />
              <Select
                value={carrierFilter}
                onChange={(e) => setCarrierFilter(e.target.value)}
                options={[
                  { value: "ALL", label: "All Carriers" },
                  ...distinctCarriers.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>
          }
        />
      )}

      {/* Status Modal */}
      <Dialog
        isOpen={!!statusModalShipment}
        onClose={() => setStatusModalShipment(null)}
        title={`Update Status — ${statusModalShipment?.shipmentNumber || ""}`}
      >
        <div className="space-y-4">
          <Select
            label="Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ShipmentStatus)}
            options={[
              { value: "Draft", label: "Draft" },
              { value: "Scheduled", label: "Scheduled" },
              { value: "Booking Pending", label: "Booking Pending" },
              { value: "Booked", label: "Booked" },
              { value: "Cargo Ready", label: "Cargo Ready" },
              { value: "Picked Up", label: "Picked Up" },
              { value: "In Transit", label: "In Transit" },
              { value: "Arrived", label: "Arrived" },
              { value: "Delivered", label: "Delivered" },
              { value: "Delayed", label: "Delayed" },
              { value: "Completed", label: "Completed" },
            ]}
          />
          <Input
            label="Note"
            value={statusNotes}
            onChange={(e) => setStatusNotes(e.target.value)}
            placeholder="Optional milestone or operator note..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setStatusModalShipment(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (statusModalShipment) {
                  updateShipmentStatus(statusModalShipment.id, newStatus, statusNotes);
                  setStatusModalShipment(null);
                }
              }}
            >
              Update Status
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Delay Modal */}
      <Dialog
        isOpen={!!delayModalShipment}
        onClose={() => setDelayModalShipment(null)}
        title={`Report Delay — ${delayModalShipment?.shipmentNumber || ""}`}
      >
        <div className="space-y-4">
          <Input
            label="Estimated Delay (Days)"
            type="number"
            min={1}
            max={30}
            value={delayDays}
            onChange={(e) => setDelayDays(parseInt(e.target.value, 10) || 1)}
          />
          <Input
            label="Delay Reason"
            value={delayReason}
            onChange={(e) => setDelayReason(e.target.value)}
            placeholder="e.g. Port congestion or vessel schedule shift"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setDelayModalShipment(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (delayModalShipment) {
                  markShipmentDelayed(delayModalShipment.id, delayDays, delayReason);
                  setDelayModalShipment(null);
                }
              }}
            >
              Record Delay
            </Button>
          </div>
        </div>
      </Dialog>
    </PageContainer>
  );
}
