"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormSection } from "@/components/ui/form";
import { TableColumn, TransportMode } from "@/types/common";
import { Enquiry, EnquiryStatus, EnquiryPriority, EnquirySource, CargoType, ServiceType } from "@/types/enquiry";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useCrmStore } from "@/store/use-crm-store";
import {
  FileText,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

export default function EnquiriesDashboardAndListPage() {
  const { enquiries, addEnquiry } = useEnquiryStore();
  const { customers } = useCrmStore();

  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");

  const [formData, setFormData] = useState({
    customerId: customers[0]?.id || "CUS-2026-001",
    customerName: customers[0]?.companyName || "ABC Electronics Pvt Ltd",
    companyId: customers[0]?.companyId || "COMP-001",
    contactName: customers[0]?.primaryContactName || "Rahul Sharma",
    contactEmail: customers[0]?.primaryContactEmail || "rahul@abcelectronics.com",
    contactPhone: customers[0]?.primaryContactPhone || "+91 98200 11223",
    source: "Email" as EnquirySource,
    status: "New" as EnquiryStatus,
    priority: "High" as EnquiryPriority,
    assignedTo: "Dakhani Usman",
    origin: "Mumbai Port (JNPT)",
    originCountry: "India",
    destination: "Jebel Ali Port",
    destinationCountry: "UAE",
    transportMode: "Ocean Freight" as TransportMode,
    serviceType: "Port-to-Port" as ServiceType,
    cargoType: "Consumer Electronics" as CargoType,
    cargoDescription: "Commercial Cargo Shipment of LED Smart Displays & Circuits",
    quantity: 450,
    quantityUnit: "Cartons",
    weightKg: 14500,
    volumeCbm: 52,
    containerType: "40ft High Cube",
    containerQuantity: 1,
    pickupDate: "2026-08-22",
    requiredDeliveryDate: "2026-09-02",
    incoterm: "FOB",
    specialRequirements: "Clean customs clearance & temperature moisture protection.",
    notes: "",
  });

  const totalEnquiries = enquiries.length;
  const newOrReview = enquiries.filter((e) => e.status === "New" || e.status === "Under Review").length;
  const ratePending = enquiries.filter((e) => e.status === "Rate Pending").length;
  const readyQuotation = enquiries.filter((e) => e.status === "Ready for Quotation").length;

  const filteredEnquiries = enquiries.filter((e) => {
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
    if (modeFilter !== "ALL" && e.transportMode !== modeFilter) return false;
    if (priorityFilter !== "ALL" && e.priority !== priorityFilter) return false;
    return true;
  });

  const columns: TableColumn<Enquiry>[] = [
    {
      key: "enquiryNumber",
      header: "Enquiry",
      sortable: true,
      accessor: (enq) => (
        <div>
          <Link
            href={`/sales/enquiries/${enq.id}`}
            className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline block"
          >
            {enq.enquiryNumber}
          </Link>
          <span className="text-[12px] text-[#64748B] dark:text-slate-400">{enq.customerName}</span>
        </div>
      ),
    },
    {
      key: "route",
      header: "Route",
      accessor: (enq) => (
        <div className="flex items-center gap-1.5 text-[#172033] dark:text-slate-200">
          <span>{enq.origin.split(" ")[0]}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          <span>{enq.destination.split(" ")[0]}</span>
        </div>
      ),
    },
    {
      key: "transportMode",
      header: "Mode",
      sortable: true,
      accessor: (enq) => (
        <span className="text-[#172033] dark:text-slate-200">{enq.transportMode}</span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      sortable: true,
      accessor: (enq) => (
        <Badge
          size="sm"
          variant={
            enq.priority === "Urgent"
              ? "danger"
              : enq.priority === "High"
              ? "warning"
              : "default"
          }
        >
          {enq.priority}
        </Badge>
      ),
    },
    {
      key: "requiredDeliveryDate",
      header: "Required Date",
      sortable: true,
      accessor: (enq) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">
          {enq.requiredDeliveryDate}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (enq) => <StatusBadge status={enq.status} />,
    },
    {
      key: "action",
      header: "Action",
      accessor: (enq) => (
        <Link href={`/sales/enquiries/${enq.id}`}>
          <Button variant="ghost" size="xs" icon={ArrowRight} iconPosition="right">
            Open
          </Button>
        </Link>
      ),
    },
  ];

  const handleCustomerSelect = (cusId: string) => {
    const targetCus = customers.find((c) => c.id === cusId);
    if (!targetCus) return;

    setFormData({
      ...formData,
      customerId: targetCus.id,
      customerName: targetCus.companyName,
      companyId: targetCus.companyId || "COMP-001",
      contactName: targetCus.primaryContactName,
      contactEmail: targetCus.primaryContactEmail,
      contactPhone: targetCus.primaryContactPhone,
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newEnq = addEnquiry(formData);
    toast.success(`Created Enquiry ${newEnq.enquiryNumber} for ${newEnq.customerName}`);
    setIsCreateDrawerOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Enquiries"
        subtitle="Capture customer freight requirements and prepare shipments for quoting."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateDrawerOpen(true)}>
            Create Enquiry
          </Button>
        }
      />

      {/* Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard title="Total Enquiries" value={totalEnquiries} subtitle="Active RFQs" icon={FileText} />
        <MetricCard title="New & Under Review" value={newOrReview} subtitle="Awaiting specs check" icon={Clock} />
        <MetricCard title="Rate Pending" value={ratePending} subtitle="Needs pricing" icon={SlidersHorizontal} />
        <MetricCard title="Ready for Quotation" value={readyQuotation} subtitle="Ready to quote" icon={CheckCircle2} />
      </div>

      {/* Data Table */}
      <DataTable
        data={filteredEnquiries}
        columns={columns}
        searchPlaceholder="Search enquiries by ID, customer, origin, or destination..."
        searchKey={(e) => `${e.enquiryNumber} ${e.customerName} ${e.origin} ${e.destination} ${e.cargoType}`}
        emptyMessage="No enquiries match your current filters."
        filters={
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { label: "All Statuses", value: "ALL" },
                { label: "New", value: "New" },
                { label: "Under Review", value: "Under Review" },
                { label: "Rate Pending", value: "Rate Pending" },
                { label: "Ready for Quotation", value: "Ready for Quotation" },
                { label: "Won", value: "Won" },
              ]}
            />
            <Select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              options={[
                { label: "All Modes", value: "ALL" },
                { label: "Ocean Freight", value: "Ocean Freight" },
                { label: "Air Freight", value: "Air Freight" },
                { label: "Road Freight", value: "Road Freight" },
                { label: "Rail Freight", value: "Rail Freight" },
              ]}
            />
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { label: "All Priorities", value: "ALL" },
                { label: "Urgent", value: "Urgent" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ]}
            />
          </div>
        }
      />

      {/* Create Enquiry Drawer */}
      <Drawer
        isOpen={isCreateDrawerOpen}
        onClose={() => setIsCreateDrawerOpen(false)}
        title="Create Enquiry"
        subtitle="Enter customer, route, cargo, and schedule details."
        width="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <FormSection title="1. Customer & Contact">
            <Select
              label="Customer"
              value={formData.customerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
              options={customers.map((c) => ({
                label: `${c.companyName} (${c.customerNumber})`,
                value: c.id,
              }))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Contact Person"
                required
                value={formData.contactName}
                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
              />
              <Input
                label="Contact Email"
                type="email"
                required
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
              />
            </div>
          </FormSection>

          <FormSection title="2. Route">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Origin"
                required
                value={formData.origin}
                onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
              />
              <Input
                label="Origin Country"
                required
                value={formData.originCountry}
                onChange={(e) => setFormData({ ...formData, originCountry: e.target.value })}
              />
              <Input
                label="Destination"
                required
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
              />
              <Input
                label="Destination Country"
                required
                value={formData.destinationCountry}
                onChange={(e) => setFormData({ ...formData, destinationCountry: e.target.value })}
              />
            </div>
          </FormSection>

          <FormSection title="3. Cargo & Transport">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Transport Mode"
                value={formData.transportMode}
                onChange={(e) =>
                  setFormData({ ...formData, transportMode: e.target.value as TransportMode })
                }
                options={[
                  { label: "Ocean Freight", value: "Ocean Freight" },
                  { label: "Air Freight", value: "Air Freight" },
                  { label: "Road Freight", value: "Road Freight" },
                  { label: "Rail Freight", value: "Rail Freight" },
                  { label: "Multimodal", value: "Multimodal" },
                ]}
              />
              <Select
                label="Service Scope"
                value={formData.serviceType}
                onChange={(e) =>
                  setFormData({ ...formData, serviceType: e.target.value as ServiceType })
                }
                options={[
                  { label: "Port-to-Port", value: "Port-to-Port" },
                  { label: "Door-to-Door", value: "Door-to-Door" },
                  { label: "Door-to-Port", value: "Door-to-Port" },
                  { label: "Port-to-Door", value: "Port-to-Door" },
                  { label: "Customs Clearance", value: "Customs Clearance" },
                ]}
              />
            </div>

            <Select
              label="Cargo Type"
              value={formData.cargoType}
              onChange={(e) => setFormData({ ...formData, cargoType: e.target.value as CargoType })}
              options={[
                { label: "Consumer Electronics", value: "Consumer Electronics" },
                { label: "Pharmaceuticals", value: "Pharmaceuticals" },
                { label: "Hazardous / Chemicals", value: "Hazardous / Chemicals" },
                { label: "Perishable / Cold Chain", value: "Perishable / Cold Chain" },
                { label: "Machinery & Equipment", value: "Machinery & Equipment" },
                { label: "Auto Parts", value: "Auto Parts" },
              ]}
            />

            <Input
              label="Cargo Description"
              required
              value={formData.cargoDescription}
              onChange={(e) => setFormData({ ...formData, cargoDescription: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
              />
              <Input
                label="Weight (KG)"
                type="number"
                value={formData.weightKg}
                onChange={(e) => setFormData({ ...formData, weightKg: Number(e.target.value) })}
              />
              <Input
                label="Volume (CBM)"
                type="number"
                value={formData.volumeCbm}
                onChange={(e) => setFormData({ ...formData, volumeCbm: Number(e.target.value) })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Container Type"
                value={formData.containerType}
                onChange={(e) => setFormData({ ...formData, containerType: e.target.value })}
                options={[
                  { label: "40ft High Cube", value: "40ft High Cube" },
                  { label: "20ft Standard", value: "20ft Standard" },
                  { label: "40ft Refrigerated", value: "40ft Refrigerated" },
                  { label: "LCL Container", value: "LCL Container" },
                ]}
              />
              <Input
                label="Container Qty"
                type="number"
                value={formData.containerQuantity}
                onChange={(e) =>
                  setFormData({ ...formData, containerQuantity: Number(e.target.value) })
                }
              />
            </div>
          </FormSection>

          <FormSection title="4. Schedule & Commercial Terms">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Pickup Date"
                type="date"
                required
                value={formData.pickupDate}
                onChange={(e) => setFormData({ ...formData, pickupDate: e.target.value })}
              />
              <Input
                label="Required Delivery Date"
                type="date"
                required
                value={formData.requiredDeliveryDate}
                onChange={(e) =>
                  setFormData({ ...formData, requiredDeliveryDate: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Incoterm"
                value={formData.incoterm}
                onChange={(e) => setFormData({ ...formData, incoterm: e.target.value })}
                options={[
                  { label: "FOB", value: "FOB" },
                  { label: "CIF", value: "CIF" },
                  { label: "DDP", value: "DDP" },
                  { label: "EXW", value: "EXW" },
                  { label: "CFR", value: "CFR" },
                ]}
              />
              <Select
                label="Priority"
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value as EnquiryPriority })
                }
                options={[
                  { label: "Urgent", value: "Urgent" },
                  { label: "High", value: "High" },
                  { label: "Medium", value: "Medium" },
                  { label: "Low", value: "Low" },
                ]}
              />
              <Input
                label="Owner"
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              />
            </div>
          </FormSection>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setIsCreateDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Enquiry
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
