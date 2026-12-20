"use client";

import React, { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { normalizeLeadToStage } from "@/lib/crm/pipeline-helpers";
import { formatCurrency } from "@/lib/utils";
import {
  Company,
  Contact,
  Customer,
  CustomerCategory,
  Lead,
  LeadSource,
  PipelineStageId,
} from "@/types/crm";
import { TableColumn } from "@/types/common";
import { Plus, UserCheck, Eye, Pencil } from "lucide-react";
import { toast } from "sonner";

export function CrmLeadsDirectory({
  onOpenProfile,
  stageFilter: controlledStageFilter,
  onStageFilterChange,
}: {
  onOpenProfile: (entityType: "Lead" | "Company" | "Customer", entityId: string) => void;
  stageFilter?: string;
  onStageFilterChange?: (stage: string) => void;
}) {
  const { leads, pipelineStages, addLead, updateLead, convertLeadToCustomer } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";

  const [internalStageFilter, setInternalStageFilter] = useState("ALL");
  const stageFilter = controlledStageFilter ?? internalStageFilter;
  const setStageFilter = onStageFilterChange ?? setInternalStageFilter;

  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    source: "Website" as LeadSource,
    status: "New / Cold Lead" as PipelineStageId,
    owner: user.name || "Dakhani Usman",
    industry: "Logistics & Manufacturing",
    location: "Chennai, Tamil Nadu",
    estimatedValue: 2000000,
    expectedCloseDate: "2026-10-30",
    nextFollowUpDate: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
    notes: "",
  });

  const [editForm, setEditForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    source: "Website" as LeadSource,
    status: "New / Cold Lead" as PipelineStageId,
    owner: "",
    estimatedValue: 0,
    nextFollowUpDate: "",
    notes: "",
  });

  const openEditModal = (lead: Lead) => {
    setEditForm({
      companyName: lead.companyName,
      contactName: lead.contactName,
      email: lead.email,
      phone: lead.phone,
      source: lead.source,
      status: normalizeLeadToStage(lead.status),
      owner: lead.owner,
      estimatedValue: lead.estimatedValue,
      nextFollowUpDate: lead.nextFollowUpDate || lead.expectedCloseDate,
      notes: lead.notes || "",
    });
    setEditingLead(lead);
  };

  const filtered = leads.filter((l) => {
    if (stageFilter !== "ALL" && normalizeLeadToStage(l.status) !== stageFilter) return false;
    if (sourceFilter !== "ALL" && l.source !== sourceFilter) return false;
    return true;
  });

  const columns: TableColumn<Lead>[] = [
    {
      key: "leadNumber",
      header: "Lead Name",
      sortable: true,
      accessor: (l) => (
        <div>
          <span className="font-semibold text-[#172033] dark:text-slate-100 block">
            {l.companyName}
          </span>
          <span className="font-mono text-[11px] text-[#2563EB] dark:text-blue-400">
            {l.leadNumber}
          </span>
        </div>
      ),
    },
    {
      key: "companyName",
      header: "Company",
      accessor: (l) => (
        <div className="text-[12px]">
          <span className="text-[#172033] dark:text-slate-200 font-medium block">
            {l.companyName}
          </span>
          <span className="text-[#64748B] dark:text-slate-400">{l.location || l.industry || "India"}</span>
        </div>
      ),
    },
    {
      key: "contactName",
      header: "Contact Person",
      accessor: (l) => (
        <div className="text-[12px]">
          <span className="block font-medium text-[#172033] dark:text-slate-200">{l.contactName}</span>
          <span className="text-[#64748B] dark:text-slate-400">{l.email}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Pipeline Stage",
      accessor: (l) => <StatusBadge status={normalizeLeadToStage(l.status)} />,
    },
    {
      key: "owner",
      header: "Assigned Employee",
      accessor: (l) => <span>{l.owner}</span>,
    },
    {
      key: "estimatedValue",
      header: "Estimated Value",
      sortable: true,
      accessor: (l) => <span className="font-mono font-semibold">{formatCurrency(l.estimatedValue)}</span>,
    },
    {
      key: "nextFollowUpDate",
      header: "Next Follow-up",
      accessor: (l) => (
        <span className="font-mono text-[12px] text-[#64748B] dark:text-slate-400">
          {l.nextFollowUpDate || l.expectedCloseDate}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      accessor: (l) => (
        <div
          className="flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="xs"
            icon={Eye}
            title="View Lead Details"
            onClick={() => onOpenProfile("Lead", l.id)}
          >
            View
          </Button>
          {!isViewer && (
            <Button
              variant="ghost"
              size="xs"
              icon={Pencil}
              title="Edit Lead"
              onClick={() => openEditModal(l)}
            >
              Edit
            </Button>
          )}
          {!l.convertedCustomerId ? (
            !isViewer && (
              <Button
                variant="outline"
                size="xs"
                icon={UserCheck}
                className="rounded-[9px]"
                onClick={() => {
                  const { customer, reusedExisting } = convertLeadToCustomer(l.id, user.name);
                  toast.success(
                    reusedExisting
                      ? `Linked to existing Customer ${customer.customerNumber}`
                      : `Converted ${l.companyName} to Customer ${customer.customerNumber}`
                  );
                }}
              >
                Convert
              </Button>
            )
          ) : (
            <Badge variant="success" size="sm">
              Converted
            </Badge>
          )}
        </div>
      ),
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addLead(form);
    toast.success(`Created Lead ${created.leadNumber}`);
    setIsAddOpen(false);
    setForm({ ...form, companyName: "", contactName: "", email: "", phone: "", notes: "" });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    updateLead(editingLead.id, {
      ...editForm,
    });
    toast.success(`Updated Lead ${editingLead.leadNumber}`);
    setEditingLead(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-56">
            <Select
              aria-label="Filter by Pipeline Stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              options={[
                { label: "All Pipeline Stages", value: "ALL" },
                ...pipelineStages.map((s) => ({ label: s.label, value: s.id })),
              ]}
            />
          </div>
          <div className="w-40">
            <Select
              aria-label="Filter by Source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              options={[
                { label: "All Sources", value: "ALL" },
                { label: "Website", value: "Website" },
                { label: "Referral", value: "Referral" },
                { label: "LinkedIn", value: "LinkedIn" },
                { label: "Email", value: "Email" },
                { label: "Phone", value: "Phone" },
                { label: "Trade Show", value: "Trade Show" },
              ]}
            />
          </div>
          {stageFilter !== "ALL" && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setStageFilter("ALL")}
            >
              Clear Stage Filter
            </Button>
          )}
        </div>

        {!isViewer && (
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            className="rounded-[9px]"
            onClick={() => setIsAddOpen(true)}
          >
            Add Lead
          </Button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <DataTable
          data={filtered}
          columns={columns}
          searchKey={(l) => `${l.companyName} ${l.contactName} ${l.leadNumber} ${l.owner}`}
          searchPlaceholder="Search leads by company, contact, ID, or owner..."
          onRowClick={(l) => onOpenProfile("Lead", l.id)}
        />
      </div>

      <Dialog
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add CRM Lead"
        description="Capture a potential customer opportunity inside FLOQ CRM."
        size="standard"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Company Name *"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              required
            />
            <Input
              label="Contact Person *"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              required
            />
            <Input
              label="Email *"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
            <Select
              label="Pipeline Stage"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PipelineStageId })}
              options={pipelineStages.map((s) => ({ label: s.label, value: s.id }))}
            />
            <Select
              label="Lead Source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
              options={[
                { label: "Website", value: "Website" },
                { label: "Referral", value: "Referral" },
                { label: "LinkedIn", value: "LinkedIn" },
                { label: "Email", value: "Email" },
                { label: "Phone", value: "Phone" },
                { label: "Trade Show", value: "Trade Show" },
              ]}
            />
            <Input
              label="Estimated Value (₹)"
              type="number"
              value={form.estimatedValue}
              onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })}
            />
            <Input
              label="Next Follow-up Date"
              type="date"
              value={form.nextFollowUpDate}
              onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
            />
          </div>
          <Input
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Initial enquiry notes or trade lane requirements"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Lead
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={Boolean(editingLead)}
        onClose={() => setEditingLead(null)}
        title={`Edit Lead ${editingLead?.leadNumber || ""}`}
        description="Update lead contact, pipeline stage, value, or next follow-up date."
        size="standard"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Company Name *"
              value={editForm.companyName}
              onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })}
              required
            />
            <Input
              label="Contact Person *"
              value={editForm.contactName}
              onChange={(e) => setEditForm({ ...editForm, contactName: e.target.value })}
              required
            />
            <Input
              label="Email *"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              required
            />
            <Input
              label="Assigned Employee"
              value={editForm.owner}
              onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })}
              required
            />
            <Input
              label="Estimated Value (₹)"
              type="number"
              value={editForm.estimatedValue}
              onChange={(e) => setEditForm({ ...editForm, estimatedValue: Number(e.target.value) })}
            />
            <Input
              label="Next Follow-up Date"
              type="date"
              value={editForm.nextFollowUpDate}
              onChange={(e) => setEditForm({ ...editForm, nextFollowUpDate: e.target.value })}
            />
            <Select
              label="Lead Source"
              value={editForm.source}
              onChange={(e) => setEditForm({ ...editForm, source: e.target.value as LeadSource })}
              options={[
                { label: "Website", value: "Website" },
                { label: "Referral", value: "Referral" },
                { label: "LinkedIn", value: "LinkedIn" },
                { label: "Email", value: "Email" },
                { label: "Phone", value: "Phone" },
                { label: "Trade Show", value: "Trade Show" },
              ]}
            />
          </div>
          <Input
            label="Notes"
            value={editForm.notes}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setEditingLead(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export function CrmCompaniesDirectory({
  onOpenProfile,
}: {
  onOpenProfile: (entityType: "Lead" | "Company" | "Customer", entityId: string) => void;
}) {
  const { companies, contacts, leads, addCompany } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [form, setForm] = useState({
    companyName: "",
    industry: "Manufacturing",
    email: "",
    phone: "",
    address: "",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    taxId: "",
    status: "Active Prospect" as Company["status"],
    owner: user.name || "Dakhani Usman",
  });

  const columns: TableColumn<Company>[] = [
    {
      key: "companyName",
      header: "Company Name",
      sortable: true,
      accessor: (c) => (
        <div>
          <span className="font-semibold text-[#172033] dark:text-slate-100 block">
            {c.companyName}
          </span>
          <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
            {c.taxId || "No GSTIN"}
          </span>
        </div>
      ),
    },
    { key: "industry", header: "Industry", accessor: (c) => <span>{c.industry}</span> },
    {
      key: "city",
      header: "Location",
      accessor: (c) => (
        <span>
          {c.city}, {c.state || c.country}
        </span>
      ),
    },
    {
      key: "contacts",
      header: "Associated Contacts",
      accessor: (c) => {
        const ctCount = contacts.filter(
          (ct) => ct.companyId === c.id || ct.companyName.toLowerCase() === c.companyName.toLowerCase()
        ).length;
        return <span className="font-mono text-[12px]">{ctCount} contact(s)</span>;
      },
    },
    {
      key: "leads",
      header: "Associated Leads",
      accessor: (c) => {
        const ldCount = leads.filter(
          (l) => l.companyId === c.id || l.companyName.toLowerCase() === c.companyName.toLowerCase()
        ).length;
        return <span className="font-mono text-[12px]">{ldCount} lead(s)</span>;
      },
    },
    {
      key: "status",
      header: "Relationship Status",
      accessor: (c) => <StatusBadge status={c.status === "Customer" ? "Active" : c.status} />,
    },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addCompany(form);
    toast.success(`Added Company ${created.companyName}`);
    setIsAddOpen(false);
    setForm({ ...form, companyName: "", email: "", phone: "", address: "" });
  };

  return (
    <div className="space-y-4">
      {!isViewer && (
        <div className="flex justify-end">
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddOpen(true)}>
            Add Company
          </Button>
        </div>
      )}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <DataTable
          data={companies}
          columns={columns}
          searchKey={(c) => `${c.companyName} ${c.industry} ${c.city} ${c.taxId || ""}`}
          searchPlaceholder="Search companies..."
          onRowClick={(c) => onOpenProfile("Company", c.id)}
        />
      </div>

      <Dialog
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Company Organization"
        description="Register a corporate entity to group related contacts, leads, and customer records."
        size="standard"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input
            label="Company Name *"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Industry *"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              required
            />
            <Input
              label="GSTIN / Tax ID"
              value={form.taxId}
              onChange={(e) => setForm({ ...form, taxId: e.target.value.toUpperCase() })}
            />
            <Input
              label="Email *"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
            <Input
              label="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
            <Input
              label="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
          </div>
          <Input
            label="Address *"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Company
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export function CrmContactsDirectory({
  onOpenProfile,
}: {
  onOpenProfile: (entityType: "Lead" | "Company" | "Customer", entityId: string) => void;
}) {
  const { contacts, companies, addContact } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    designation: "Logistics Manager",
    email: "",
    phone: "",
    companyId: companies[0]?.id || "",
    department: "Supply Chain",
    assignedEmployee: user.name || "Dakhani Usman",
    isPrimary: false,
  });

  const filtered = contacts.filter((c) => companyFilter === "ALL" || c.companyId === companyFilter);

  const columns: TableColumn<Contact>[] = [
    {
      key: "name",
      header: "Contact Name",
      sortable: true,
      accessor: (c) => (
        <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
          {c.firstName} {c.lastName}
          {c.isPrimary && (
            <Badge variant="info" size="sm">
              Primary
            </Badge>
          )}
        </span>
      ),
    },
    { key: "designation", header: "Designation", accessor: (c) => <span>{c.designation}</span> },
    { key: "companyName", header: "Company", accessor: (c) => <span>{c.companyName}</span> },
    {
      key: "email",
      header: "Email",
      accessor: (c) => <span className="text-[12px]">{c.email}</span>,
    },
    {
      key: "phone",
      header: "Phone",
      accessor: (c) => <span className="font-mono text-[12px]">{c.phone}</span>,
    },
    {
      key: "assignedEmployee",
      header: "Assigned Employee",
      accessor: (c) => <span>{c.assignedEmployee || "Dakhani Usman"}</span>,
    },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const company = companies.find((co) => co.id === form.companyId);
    addContact({
      ...form,
      companyName: company?.companyName || "Corporate Account",
    });
    toast.success(`Added contact ${form.firstName} ${form.lastName}`);
    setIsAddOpen(false);
    setForm({ ...form, firstName: "", lastName: "", email: "", phone: "" });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="w-64">
          <Select
            aria-label="Filter by Company"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            options={[
              { label: "All Companies", value: "ALL" },
              ...companies.map((c) => ({ label: c.companyName, value: c.id })),
            ]}
          />
        </div>
        {!isViewer && (
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddOpen(true)}>
            Add Contact
          </Button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <DataTable
          data={filtered}
          columns={columns}
          searchKey={(c) => `${c.firstName} ${c.lastName} ${c.companyName} ${c.email}`}
          searchPlaceholder="Search contacts..."
          onRowClick={(c) => {
            if (c.companyId) onOpenProfile("Company", c.companyId);
          }}
        />
      </div>

      <Dialog
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Contact Person"
        description="Link a stakeholder to an existing company account."
        size="standard"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Select
            label="Company *"
            value={form.companyId}
            onChange={(e) => setForm({ ...form, companyId: e.target.value })}
            options={companies.map((c) => ({ label: c.companyName, value: c.id }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First Name *"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
            />
            <Input
              label="Last Name *"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              required
            />
            <Input
              label="Designation *"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              required
            />
            <Input
              label="Assigned Employee"
              value={form.assignedEmployee}
              onChange={(e) => setForm({ ...form, assignedEmployee: e.target.value })}
            />
            <Input
              label="Email *"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <Checkbox
            label="Mark as Primary Contact"
            checked={form.isPrimary}
            onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Contact
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export function CrmCustomersDirectory({
  onOpenProfile,
}: {
  onOpenProfile: (entityType: "Lead" | "Company" | "Customer", entityId: string) => void;
}) {
  const { customers, addCustomer } = useCrmStore();
  const { enquiries } = useEnquiryStore();
  const { quotations } = useQuotationStore();
  const { shipments } = useShipmentStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [form, setForm] = useState({
    companyName: "",
    industry: "Consumer Electronics",
    status: "Active" as const,
    category: "Standard" as CustomerCategory,
    accountOwner: user.name || "Dakhani Usman",
    primaryContactName: "",
    primaryContactEmail: "",
    primaryContactPhone: "",
    country: "India",
    city: "Chennai",
    gstin: "",
    creditLimit: 5000000,
    paymentTerms: "Net 30 Days",
    companyId: "COMP-001",
  });

  const columns: TableColumn<Customer>[] = [
    {
      key: "customerNumber",
      header: "Customer Name",
      sortable: true,
      accessor: (c) => (
        <div>
          <span className="font-semibold text-[#172033] dark:text-slate-100 block">
            {c.companyName}
          </span>
          <span className="font-mono text-[11px] text-[#2563EB] dark:text-blue-400">
            {c.customerNumber} {c.gstin ? `• ${c.gstin}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "industry",
      header: "Company",
      accessor: (c) => (
        <div className="text-[12px]">
          <span className="block text-[#172033] dark:text-slate-200">{c.city}, {c.country}</span>
          <span className="text-[#64748B] dark:text-slate-400">{c.industry}</span>
        </div>
      ),
    },
    {
      key: "primaryContactName",
      header: "Contact Person",
      accessor: (c) => (
        <div className="text-[12px]">
          <span className="block font-medium">{c.primaryContactName}</span>
          <span className="text-[#64748B] dark:text-slate-400">{c.primaryContactEmail}</span>
        </div>
      ),
    },
    { key: "status", header: "Customer Status", accessor: (c) => <StatusBadge status={c.status} /> },
    {
      key: "enquiries",
      header: "Enquiries",
      accessor: (c) => {
        const count = enquiries.filter(
          (e) => e.customerId === c.id || e.customerName.toLowerCase() === c.companyName.toLowerCase()
        ).length;
        return <span className="font-mono text-[12px]">{count}</span>;
      },
    },
    {
      key: "quotations",
      header: "Quotations",
      accessor: (c) => {
        const count = quotations.filter(
          (q) => q.customerId === c.id || q.customerName.toLowerCase() === c.companyName.toLowerCase()
        ).length;
        return <span className="font-mono text-[12px]">{count}</span>;
      },
    },
    {
      key: "shipments",
      header: "Shipments",
      accessor: (c) => {
        const count = shipments.filter(
          (s) => s.customerName?.toLowerCase() === c.companyName.toLowerCase()
        ).length;
        return <span className="font-mono text-[12px]">{count}</span>;
      },
    },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addCustomer(form);
    toast.success(`Added Customer ${created.customerNumber}`);
    setIsAddOpen(false);
    setForm({
      ...form,
      companyName: "",
      primaryContactName: "",
      primaryContactEmail: "",
      primaryContactPhone: "",
    });
  };

  return (
    <div className="space-y-4">
      {!isViewer && (
        <div className="flex justify-end">
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddOpen(true)}>
            Add Customer
          </Button>
        </div>
      )}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <DataTable
          data={customers}
          columns={columns}
          searchKey={(c) => `${c.customerNumber} ${c.companyName} ${c.primaryContactName} ${c.city}`}
          searchPlaceholder="Search customers..."
          onRowClick={(c) => onOpenProfile("Customer", c.id)}
        />
      </div>

      <Dialog
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Customer Account"
        description="Create an active commercial customer account with billing & credit terms."
        size="standard"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input
            label="Company Name *"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}
              options={[
                { label: "VIP Enterprise", value: "VIP Enterprise" },
                { label: "Key Account", value: "Key Account" },
                { label: "Standard", value: "Standard" },
              ]}
            />
            <Input
              label="Customer GSTIN (Optional)"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
            />
            <Input
              label="Primary Contact *"
              value={form.primaryContactName}
              onChange={(e) => setForm({ ...form, primaryContactName: e.target.value })}
              required
            />
            <Input
              label="Contact Email *"
              type="email"
              value={form.primaryContactEmail}
              onChange={(e) => setForm({ ...form, primaryContactEmail: e.target.value })}
              required
            />
            <Input
              label="Contact Phone *"
              value={form.primaryContactPhone}
              onChange={(e) => setForm({ ...form, primaryContactPhone: e.target.value })}
              required
            />
            <Input
              label="Credit Limit (₹)"
              type="number"
              value={form.creditLimit}
              onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Customer
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
