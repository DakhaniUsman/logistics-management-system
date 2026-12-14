"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Timeline } from "@/components/ui/timeline";
import { EnquiryStatus } from "@/types/enquiry";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useCrmStore } from "@/store/use-crm-store";
import { useRateStore } from "@/store/use-rate-store";
import { formatCurrency } from "@/lib/utils";
import {
  FileText,
  Ship,
  Plane,
  Calendar,
  Package,
  MapPin,
  Plus,
  Edit,
  UserCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

export default function EnquiryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const enquiryId = (params.id as string) || "ENQ-2026-001";

  const { enquiries, updateEnquiryStatus, assignEnquiry, updateEnquiry, addEnquiry } = useEnquiryStore();
  const { activities, addActivity } = useCrmStore();
  const { getBasketForEnquiry, getEstimatedTotalCost } = useRateStore();

  const enquiry =
    enquiries.find(
      (e) =>
        e.id.toLowerCase() === enquiryId.toLowerCase() ||
        e.enquiryNumber.toLowerCase() === enquiryId.toLowerCase()
    ) || enquiries[0];

  const [activeTab, setActiveTab] = useState("overview");
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isLogActivityOpen, setIsLogActivityOpen] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);

  const [selectedStatus, setSelectedStatus] = useState<EnquiryStatus>(enquiry?.status || "Under Review");
  const [assignedUser, setAssignedUser] = useState(enquiry?.assignedTo || "Dakhani Usman");
  const [activityForm, setActivityForm] = useState({ title: "", description: "" });
  const [editForm, setEditForm] = useState({
    cargoDescription: enquiry?.cargoDescription || "",
    origin: enquiry?.origin || "",
    destination: enquiry?.destination || "",
    quantity: enquiry?.quantity || 100,
    weightKg: enquiry?.weightKg || 5000,
    specialRequirements: enquiry?.specialRequirements || "",
  });

  if (!enquiry) {
    return (
      <PageContainer>
        <Card className="p-8 text-center space-y-3">
          <p className="text-[14px] font-medium text-[#172033] dark:text-slate-100">Enquiry not found</p>
          <Link href="/sales/enquiries">
            <Button variant="outline" size="sm">Back to Enquiries</Button>
          </Link>
        </Card>
      </PageContainer>
    );
  }

  const enquiryActivities = activities
    .filter((a) => a.relatedEntity === "Customer" && a.relatedEntityId === enquiry.customerId)
    .map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      timestamp: a.createdAt,
      completed: a.status === "Completed",
    }));

  const basket = getBasketForEnquiry(enquiry.id);
  const totalCost = getEstimatedTotalCost(enquiry.id);

  const handleStatusChangeSubmit = () => {
    updateEnquiryStatus(enquiry.id, selectedStatus);
    toast.success(`Enquiry ${enquiry.enquiryNumber} updated to ${selectedStatus}`);
    setIsStatusDialogOpen(false);
  };

  const handleAssignSubmit = () => {
    assignEnquiry(enquiry.id, assignedUser);
    toast.success(`Assigned ${enquiry.enquiryNumber} to ${assignedUser}`);
    setIsAssignDialogOpen(false);
  };

  const handleLogActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addActivity({
      type: "Note",
      title: activityForm.title,
      description: activityForm.description,
      relatedEntity: "Customer",
      relatedEntityId: enquiry.customerId,
      relatedEntityName: enquiry.customerName,
      assignedTo: enquiry.assignedTo,
      status: "Completed",
    });
    toast.success("Activity logged");
    setIsLogActivityOpen(false);
    setActivityForm({ title: "", description: "" });
  };

  const handleDuplicateEnquiry = () => {
    const duplicated = addEnquiry({
      ...enquiry,
      status: "New",
      notes: `Duplicated from ${enquiry.enquiryNumber}`,
    });
    toast.success(`Duplicated enquiry as ${duplicated.enquiryNumber}`);
    router.push(`/sales/enquiries/${duplicated.id}`);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateEnquiry(enquiry.id, editForm);
    toast.success(`Saved changes to ${enquiry.enquiryNumber}`);
    setIsEditDrawerOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title={`${enquiry.enquiryNumber} — ${enquiry.customerName}`}
        subtitle={`${enquiry.origin} → ${enquiry.destination} • ${enquiry.transportMode}`}
        breadcrumbs={[
          { label: "Commercial", href: "/sales/crm" },
          { label: "Enquiries", href: "/sales/enquiries" },
          { label: enquiry.enquiryNumber },
        ]}
        statusBadge={
          <div className="flex items-center gap-2">
            <StatusBadge status={enquiry.status} />
            <Badge
              variant={
                enquiry.priority === "Urgent"
                  ? "danger"
                  : enquiry.priority === "High"
                  ? "warning"
                  : "default"
              }
            >
              {enquiry.priority} Priority
            </Badge>
          </div>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" icon={Edit} onClick={() => setIsEditDrawerOpen(true)}>
              Edit
            </Button>
            <Button variant="outline" size="sm" icon={CheckCircle2} onClick={() => setIsStatusDialogOpen(true)}>
              Status
            </Button>
            <Button variant="outline" size="sm" icon={UserCheck} onClick={() => setIsAssignDialogOpen(true)}>
              Assign
            </Button>
            <Button variant="outline" size="sm" icon={Copy} onClick={handleDuplicateEnquiry}>
              Duplicate
            </Button>
            <Link href={`/sales/quotations/builder?enquiryId=${enquiry.id}`}>
              <Button variant="primary" size="sm" icon={FileText}>
                Create Quotation
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Cargo"
          value={enquiry.cargoType}
          subtitle={`${enquiry.quantity} ${enquiry.quantityUnit} (${enquiry.weightKg} KG)`}
          icon={Package}
        />
        <MetricCard
          title="Mode & Equipment"
          value={enquiry.transportMode}
          subtitle={`${enquiry.containerQuantity}x ${enquiry.containerType}`}
          icon={enquiry.transportMode === "Ocean Freight" ? Ship : Plane}
        />
        <MetricCard
          title="Route"
          value={`${enquiry.origin.split(" ")[0]} → ${enquiry.destination.split(" ")[0]}`}
          subtitle={`Incoterm: ${enquiry.incoterm}`}
          icon={MapPin}
        />
        <MetricCard
          title="Required Delivery"
          value={enquiry.requiredDeliveryDate}
          subtitle={`Pickup: ${enquiry.pickupDate}`}
          icon={Calendar}
        />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "cargo", label: "Cargo & Packaging" },
              { id: "route", label: "Route & Schedule" },
              { id: "rates", label: "Cost Estimate", count: basket.length },
              { id: "timeline", label: "Activity", count: enquiryActivities.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5">
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[13px]">
              <div className="space-y-3">
                <h3 className="text-[14px] font-semibold text-[#172033] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                  Customer & Contact
                </h3>
                <dl className="space-y-2">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Customer</dt>
                    <dd className="font-medium text-[#172033] dark:text-slate-100">{enquiry.customerName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Customer ID</dt>
                    <dd className="font-mono text-[#2563EB]">{enquiry.customerId}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Contact</dt>
                    <dd className="text-[#172033] dark:text-slate-200">{enquiry.contactName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Email</dt>
                    <dd className="font-mono text-[#64748B]">{enquiry.contactEmail}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Phone</dt>
                    <dd className="font-mono text-[#64748B]">{enquiry.contactPhone}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Source</dt>
                    <dd className="text-[#172033] dark:text-slate-200">{enquiry.source}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-3">
                <h3 className="text-[14px] font-semibold text-[#172033] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                  Assignment & Commercial Terms
                </h3>
                <dl className="space-y-2">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Assigned To</dt>
                    <dd className="font-medium text-[#172033] dark:text-slate-100">{enquiry.assignedTo}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Service Scope</dt>
                    <dd className="text-[#172033] dark:text-slate-200">{enquiry.serviceType}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Incoterm</dt>
                    <dd className="text-[#172033] dark:text-slate-200">{enquiry.incoterm}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Created</dt>
                    <dd className="font-mono text-[#64748B]">{enquiry.createdAt}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">Last Updated</dt>
                    <dd className="font-mono text-[#64748B]">{enquiry.updatedAt}</dd>
                  </div>
                </dl>

                {enquiry.specialRequirements && (
                  <div className="p-3 rounded-md bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800 text-[#B45309] dark:text-amber-300 text-[12px]">
                    <strong>Special Instructions:</strong> {enquiry.specialRequirements}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "cargo" && (
            <div className="space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[12px] text-[#64748B] block">Classification</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">{enquiry.cargoType}</span>
                </div>
                <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[12px] text-[#64748B] block">Gross Weight</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">{enquiry.weightKg} KG</span>
                </div>
                <div className="p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-[12px] text-[#64748B] block">Cubic Volume</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">{enquiry.volumeCbm} CBM</span>
                </div>
              </div>
              <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                <span className="text-[12px] text-[#64748B] block">Equipment & Cargo Description</span>
                <p className="font-semibold text-[#172033] dark:text-slate-100">
                  {enquiry.containerQuantity}x {enquiry.containerType} • {enquiry.quantity} {enquiry.quantityUnit}
                </p>
                <p className="text-[#64748B] dark:text-slate-400">{enquiry.cargoDescription}</p>
              </div>
            </div>
          )}

          {activeTab === "route" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                <span className="text-[12px] font-medium text-[#64748B] block">Origin</span>
                <p className="font-semibold text-[#172033] dark:text-slate-100 text-[15px]">{enquiry.origin}</p>
                <p className="text-[#64748B]">{enquiry.originCountry}</p>
                <p className="font-mono text-[12px] text-[#172033] dark:text-slate-300 pt-2">
                  Pickup Date: {enquiry.pickupDate}
                </p>
              </div>
              <div className="p-4 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                <span className="text-[12px] font-medium text-[#64748B] block">Destination</span>
                <p className="font-semibold text-[#172033] dark:text-slate-100 text-[15px]">{enquiry.destination}</p>
                <p className="text-[#64748B]">{enquiry.destinationCountry}</p>
                <p className="font-mono text-[12px] text-[#172033] dark:text-slate-300 pt-2">
                  Required Delivery: {enquiry.requiredDeliveryDate}
                </p>
              </div>
            </div>
          )}

          {activeTab === "rates" && (
            <div className="space-y-4 text-[13px]">
              <div className="p-4 rounded-md bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[12px] font-medium text-[#1D4ED8] dark:text-blue-400 block">
                    Estimated Internal Cost
                  </span>
                  <p className="text-xl font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {formatCurrency(totalCost)}
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    {basket.length} rate component{basket.length === 1 ? "" : "s"} selected
                  </p>
                </div>
                <Link href="/sales/rates/comparison">
                  <Button variant="primary" size="sm" icon={ExternalLink}>
                    Compare Rates
                  </Button>
                </Link>
              </div>

              {basket.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                  {basket.map((item) => (
                    <div key={item.rateId} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-[#172033] dark:text-slate-100 block">{item.category}</span>
                        <span className="text-[12px] text-[#64748B]">
                          {item.vendorName} ({item.rateNumber})
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 block">
                          {formatCurrency(item.amount)}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{item.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-[#64748B]">
                  No vendor rate components selected yet. Use Compare Rates to add components.
                </p>
              )}
            </div>
          )}

          {activeTab === "timeline" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button variant="outline" size="xs" icon={Plus} onClick={() => setIsLogActivityOpen(true)}>
                  Log Activity
                </Button>
              </div>
              <div className="max-w-xl mx-auto">
                <Timeline events={enquiryActivities} />
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Dialogs & Drawers */}
      <Dialog
        isOpen={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        title="Update Enquiry Status"
        description={`Change status for ${enquiry.enquiryNumber}`}
      >
        <div className="space-y-4">
          <Select
            label="Status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as EnquiryStatus)}
            options={[
              { label: "New", value: "New" },
              { label: "Under Review", value: "Under Review" },
              { label: "Information Required", value: "Information Required" },
              { label: "Rate Pending", value: "Rate Pending" },
              { label: "Ready for Quotation", value: "Ready for Quotation" },
              { label: "Won", value: "Won" },
              { label: "Lost", value: "Lost" },
              { label: "Cancelled", value: "Cancelled" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsStatusDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleStatusChangeSubmit}>Update Status</Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={isAssignDialogOpen}
        onClose={() => setIsAssignDialogOpen(false)}
        title="Assign Representative"
      >
        <div className="space-y-4">
          <Select
            label="Representative"
            value={assignedUser}
            onChange={(e) => setAssignedUser(e.target.value)}
            options={[
              { label: "Dakhani Usman", value: "Dakhani Usman" },
              { label: "Priya Nair", value: "Priya Nair" },
              { label: "Rohan Varma", value: "Rohan Varma" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsAssignDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAssignSubmit}>Save</Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={isLogActivityOpen}
        onClose={() => setIsLogActivityOpen(false)}
        title="Log Activity"
      >
        <form onSubmit={handleLogActivitySubmit} className="space-y-4">
          <Input
            label="Title"
            required
            value={activityForm.title}
            onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
          />
          <Input
            label="Description"
            required
            value={activityForm.description}
            onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsLogActivityOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Activity</Button>
          </div>
        </form>
      </Dialog>

      <Drawer
        isOpen={isEditDrawerOpen}
        onClose={() => setIsEditDrawerOpen(false)}
        title={`Edit ${enquiry.enquiryNumber}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Cargo Description"
            value={editForm.cargoDescription}
            onChange={(e) => setEditForm({ ...editForm, cargoDescription: e.target.value })}
          />
          <Input
            label="Origin"
            value={editForm.origin}
            onChange={(e) => setEditForm({ ...editForm, origin: e.target.value })}
          />
          <Input
            label="Destination"
            value={editForm.destination}
            onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Quantity"
              type="number"
              value={editForm.quantity}
              onChange={(e) => setEditForm({ ...editForm, quantity: Number(e.target.value) })}
            />
            <Input
              label="Gross Weight (KG)"
              type="number"
              value={editForm.weightKg}
              onChange={(e) => setEditForm({ ...editForm, weightKg: Number(e.target.value) })}
            />
          </div>
          <Input
            label="Special Instructions"
            value={editForm.specialRequirements}
            onChange={(e) => setEditForm({ ...editForm, specialRequirements: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsEditDrawerOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Changes</Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
