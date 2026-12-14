"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Timeline } from "@/components/ui/timeline";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { TableColumn } from "@/types/common";
import { Lead, LeadStatus, LeadSource } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { formatCurrency } from "@/lib/utils";
import {
  Plus,
  MoreVertical,
  UserCheck,
  Edit,
  FileText,
  Mail,
  Phone,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

const PIPELINE_STAGES: LeadStatus[] = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];
const ACTIVE_PIPELINE: LeadStatus[] = ["New", "Contacted", "Qualified", "Proposal", "Won"];

export default function LeadsPage() {
  const { leads, addLead, updateLead, updateLeadStatus, convertLeadToCustomer, activities, addActivity } =
    useCrmStore();

  const [selectedLead, setSelectedLead] = useState<Lead | null>(leads[0] || null);
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");

  const [formData, setFormData] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    source: "Website" as LeadSource,
    status: "New" as LeadStatus,
    owner: "Dakhani Usman",
    industry: "Consumer Electronics",
    location: "Mumbai, Maharashtra",
    estimatedValue: 2500000,
    expectedCloseDate: "2026-09-30",
    notes: "",
  });

  const [activityFormData, setActivityFormData] = useState({
    type: "Call" as const,
    title: "",
    description: "",
  });

  const filteredLeads = leads.filter((l) => {
    if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
    if (sourceFilter !== "ALL" && l.source !== sourceFilter) return false;
    return true;
  });

  const columns: TableColumn<Lead>[] = [
    {
      key: "leadNumber",
      header: "Lead",
      sortable: true,
      accessor: (lead) => (
        <div>
          <div className="font-mono font-semibold text-[#172033] dark:text-slate-100">
            {lead.leadNumber}
          </div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400">{lead.companyName}</div>
        </div>
      ),
    },
    {
      key: "contactName",
      header: "Contact",
      accessor: (lead) => (
        <div>
          <div className="font-medium text-[#172033] dark:text-slate-200">{lead.contactName}</div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400">{lead.email}</div>
        </div>
      ),
    },
    {
      key: "estimatedValue",
      header: "Est. Value",
      sortable: true,
      accessor: (lead) => (
        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
          {formatCurrency(lead.estimatedValue)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Stage",
      sortable: true,
      accessor: (lead) => <StatusBadge status={lead.status} />,
    },
    {
      key: "owner",
      header: "Owner",
      accessor: (lead) => <span className="text-[#64748B] dark:text-slate-400">{lead.owner}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      accessor: (lead) => (
        <DropdownMenu
          trigger={
            <Button variant="ghost" size="xs" icon={MoreVertical} aria-label="Lead actions" />
          }
          items={[
            {
              label: "View Details",
              icon: FileText,
              onClick: () => setSelectedLead(lead),
            },
            {
              label: "Edit Lead",
              icon: Edit,
              onClick: () => {
                setSelectedLead(lead);
                setFormData({
                  companyName: lead.companyName,
                  contactName: lead.contactName,
                  email: lead.email,
                  phone: lead.phone,
                  source: lead.source,
                  status: lead.status,
                  owner: lead.owner,
                  industry: lead.industry,
                  location: lead.location,
                  estimatedValue: lead.estimatedValue,
                  expectedCloseDate: lead.expectedCloseDate,
                  notes: lead.notes || "",
                });
                setIsEditDrawerOpen(true);
              },
            },
            {
              label: "Convert to Customer",
              icon: UserCheck,
              disabled: lead.status === "Won" || lead.status === "Lost",
              onClick: () => {
                setSelectedLead(lead);
                setIsConvertModalOpen(true);
              },
            },
          ]}
        />
      ),
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newLead = addLead(formData);
    toast.success(`Created Lead ${newLead.leadNumber} for ${newLead.companyName}`);
    setIsCreateDrawerOpen(false);
    setSelectedLead(newLead);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    updateLead(selectedLead.id, formData);
    toast.success(`Updated Lead ${selectedLead.leadNumber}`);
    setIsEditDrawerOpen(false);
  };

  const handleConvertLead = () => {
    if (!selectedLead) return;
    const newCus = convertLeadToCustomer(selectedLead.id);
    toast.success(`Converted ${selectedLead.companyName} to Customer (${newCus.customerNumber})`);
    setIsConvertModalOpen(false);
    setSelectedLead({ ...selectedLead, status: "Won", convertedCustomerId: newCus.id });
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    addActivity({
      type: activityFormData.type,
      title: activityFormData.title,
      description: activityFormData.description,
      relatedEntity: "Lead",
      relatedEntityId: selectedLead.id,
      relatedEntityName: selectedLead.companyName,
      assignedTo: selectedLead.owner,
      status: "Completed",
    });
    toast.success(`Logged ${activityFormData.type} for ${selectedLead.companyName}`);
    setIsAddActivityOpen(false);
    setActivityFormData({ type: "Call", title: "", description: "" });
  };

  const leadActivities = activities
    .filter((a) => a.relatedEntity === "Lead" && a.relatedEntityId === selectedLead?.id)
    .map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      timestamp: a.createdAt,
      completed: a.status === "Completed",
    }));

  const currentStageIndex = selectedLead ? ACTIVE_PIPELINE.indexOf(selectedLead.status) : -1;

  return (
    <PageContainer>
      <PageHeader
        title="Leads"
        subtitle="Track sales opportunities from initial enquiry through conversion."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateDrawerOpen(true)}>
            Create Lead
          </Button>
        }
      />

      {/* Pipeline Stage Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
            statusFilter === "ALL"
              ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-400"
              : "bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
          }`}
        >
          <span className="text-[12px] text-[#64748B] dark:text-slate-400 block">All Leads</span>
          <span className="text-lg font-semibold tabular-nums">{leads.length}</span>
        </button>

        {PIPELINE_STAGES.map((stage) => {
          const count = leads.filter((l) => l.status === stage).length;
          const active = statusFilter === stage;
          return (
            <button
              type="button"
              key={stage}
              onClick={() => setStatusFilter(stage)}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                active
                  ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-400"
                  : "bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              }`}
            >
              <span className="text-[12px] text-[#64748B] dark:text-slate-400 block">{stage}</span>
              <span className="text-lg font-semibold tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DataTable
            data={filteredLeads}
            columns={columns}
            searchPlaceholder="Search leads by company, contact, or ID..."
            searchKey={(l) => `${l.leadNumber} ${l.companyName} ${l.contactName} ${l.email}`}
            onRowClick={(lead) => setSelectedLead(lead)}
            emptyMessage="No leads match the selected filters."
            filters={
              <div className="flex items-center gap-2">
                <Select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  options={[
                    { label: "All Sources", value: "ALL" },
                    { label: "Website", value: "Website" },
                    { label: "Referral", value: "Referral" },
                    { label: "Email", value: "Email" },
                    { label: "LinkedIn", value: "LinkedIn" },
                    { label: "Trade Show", value: "Trade Show" },
                  ]}
                />
              </div>
            }
          />
        </div>

        {/* Selected Lead Panel */}
        <div>
          {selectedLead ? (
            <Card className="p-5 space-y-5 sticky top-20">
              <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-semibold text-[#2563EB] dark:text-blue-400">
                    {selectedLead.leadNumber}
                  </span>
                  <StatusBadge status={selectedLead.status} />
                </div>
                <h2 className="text-[17px] font-semibold text-[#172033] dark:text-slate-100 mt-1">
                  {selectedLead.companyName}
                </h2>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  {selectedLead.industry} • {selectedLead.location}
                </p>
              </div>

              {/* Pipeline Progress */}
              {selectedLead.status !== "Lost" && (
                <div className="space-y-2">
                  <span className="text-[12px] font-medium text-[#64748B]">Pipeline Stage</span>
                  <ProgressIndicator
                    className="pb-1"
                    steps={ACTIVE_PIPELINE.map((st, idx) => ({
                      id: st,
                      label: st,
                      status:
                        selectedLead.status === "Won"
                          ? "completed"
                          : idx < currentStageIndex
                          ? "completed"
                          : idx === currentStageIndex
                          ? "current"
                          : "upcoming",
                    }))}
                  />
                </div>
              )}

              {/* Quick Stage Update */}
              <div className="space-y-1.5">
                <span className="text-[12px] font-medium text-[#64748B] block">Update Stage</span>
                <div className="flex flex-wrap gap-1.5">
                  {PIPELINE_STAGES.map((st) => (
                    <button
                      type="button"
                      key={st}
                      onClick={() => {
                        updateLeadStatus(selectedLead.id, st);
                        setSelectedLead({ ...selectedLead, status: st });
                      }}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded-md border transition-colors cursor-pointer ${
                        selectedLead.status === st
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#172033] dark:hover:text-slate-100"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                <div>
                  <span className="text-[#64748B] block">Est. Value</span>
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100 text-[14px]">
                    {formatCurrency(selectedLead.estimatedValue)}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Expected Close</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-200">
                    {selectedLead.expectedCloseDate}
                  </span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Source</span>
                  <span className="font-medium text-[#172033] dark:text-slate-200">{selectedLead.source}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Owner</span>
                  <span className="font-medium text-[#172033] dark:text-slate-200">{selectedLead.owner}</span>
                </div>
              </div>

              {/* Contact Box */}
              <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1.5 text-[13px]">
                <div className="font-semibold text-[#172033] dark:text-slate-100">
                  {selectedLead.contactName}
                </div>
                <div className="text-[12px] text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedLead.email}</span>
                </div>
                <div className="text-[12px] text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedLead.phone}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  icon={UserCheck}
                  disabled={selectedLead.status === "Won" || selectedLead.status === "Lost"}
                  onClick={() => setIsConvertModalOpen(true)}
                >
                  {selectedLead.status === "Won" ? "Converted" : "Convert to Customer"}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  icon={Plus}
                  onClick={() => setIsAddActivityOpen(true)}
                >
                  Activity
                </Button>
              </div>

              {/* Timeline */}
              <div className="space-y-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                <h3 className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                  Activity History ({leadActivities.length})
                </h3>
                <Timeline events={leadActivities} />
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-[13px] text-[#64748B]">
              Select a lead from the list to view details.
            </Card>
          )}
        </div>
      </div>

      {/* Create Lead Drawer */}
      <Drawer
        isOpen={isCreateDrawerOpen}
        onClose={() => setIsCreateDrawerOpen(false)}
        title="Create Lead"
        subtitle="Add a new prospective customer opportunity."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Company Name"
            required
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            placeholder="e.g. SunRise Solar Energy Corp"
          />
          <Input
            label="Primary Contact"
            required
            value={formData.contactName}
            onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
            placeholder="e.g. Meera Patel"
          />
          <Input
            label="Contact Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <Input
            label="Contact Phone"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Select
            label="Lead Source"
            value={formData.source}
            onChange={(e) => setFormData({ ...formData, source: e.target.value as LeadSource })}
            options={[
              { label: "Website Inbound", value: "Website" },
              { label: "Referral", value: "Referral" },
              { label: "Email Inquiry", value: "Email" },
              { label: "LinkedIn", value: "LinkedIn" },
              { label: "Trade Show", value: "Trade Show" },
            ]}
          />
          <Select
            label="Industry"
            value={formData.industry}
            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            options={[
              { label: "Consumer Electronics", value: "Consumer Electronics" },
              { label: "Pharmaceuticals", value: "Pharmaceuticals" },
              { label: "Renewable Energy", value: "Renewable Energy" },
              { label: "Automotive Parts", value: "Automotive Parts" },
              { label: "Industrial Machinery", value: "Industrial Machinery" },
              { label: "Cold Chain & Food", value: "Cold Chain & Food" },
            ]}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Estimated Value (₹)"
              type="number"
              value={formData.estimatedValue}
              onChange={(e) => setFormData({ ...formData, estimatedValue: Number(e.target.value) })}
            />
            <Input
              label="Expected Close Date"
              type="date"
              value={formData.expectedCloseDate}
              onChange={(e) => setFormData({ ...formData, expectedCloseDate: e.target.value })}
            />
          </div>
          <Input
            label="Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Trade lane or cargo notes..."
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Lead
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Edit Lead Drawer */}
      <Drawer
        isOpen={isEditDrawerOpen}
        onClose={() => setIsEditDrawerOpen(false)}
        title={`Edit Lead ${selectedLead?.leadNumber || ""}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Company Name"
            required
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
          />
          <Input
            label="Primary Contact"
            required
            value={formData.contactName}
            onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <Input
            label="Phone"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Input
            label="Estimated Value (₹)"
            type="number"
            value={formData.estimatedValue}
            onChange={(e) => setFormData({ ...formData, estimatedValue: Number(e.target.value) })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsEditDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Convert Modal */}
      <Dialog
        isOpen={isConvertModalOpen}
        onClose={() => setIsConvertModalOpen(false)}
        title="Convert Lead to Customer"
        description="Create an active customer account from this lead."
      >
        {selectedLead && (
          <div className="space-y-4 text-[13px]">
            <div className="p-3 rounded-md bg-[#F0FDF4] dark:bg-emerald-950/40 border border-[#BBF7D0] dark:border-emerald-800 text-[#15803D] dark:text-emerald-300">
              Converting <strong>{selectedLead.companyName}</strong> marks lead {selectedLead.leadNumber} as <strong>Won</strong> and creates a customer profile for enquiries, quotations, and jobs.
            </div>
            <div className="space-y-1.5 text-[#64748B] dark:text-slate-300">
              <p><strong className="text-[#172033] dark:text-slate-100">Company:</strong> {selectedLead.companyName}</p>
              <p><strong className="text-[#172033] dark:text-slate-100">Primary Contact:</strong> {selectedLead.contactName} ({selectedLead.email})</p>
              <p><strong className="text-[#172033] dark:text-slate-100">Account Owner:</strong> {selectedLead.owner}</p>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setIsConvertModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" icon={CheckCircle2} onClick={handleConvertLead}>
                Confirm Conversion
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Log Activity Modal */}
      <Dialog
        isOpen={isAddActivityOpen}
        onClose={() => setIsAddActivityOpen(false)}
        title={`Log Activity — ${selectedLead?.companyName || ""}`}
      >
        <form onSubmit={handleAddActivity} className="space-y-4">
          <Select
            label="Type"
            value={activityFormData.type}
            onChange={(e) => setActivityFormData({ ...activityFormData, type: e.target.value as any })}
            options={[
              { label: "Call", value: "Call" },
              { label: "Meeting", value: "Meeting" },
              { label: "Email", value: "Email" },
              { label: "Follow-up", value: "Follow-up" },
              { label: "Note", value: "Note" },
            ]}
          />
          <Input
            label="Title"
            required
            value={activityFormData.title}
            onChange={(e) => setActivityFormData({ ...activityFormData, title: e.target.value })}
          />
          <Input
            label="Details"
            required
            value={activityFormData.description}
            onChange={(e) => setActivityFormData({ ...activityFormData, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddActivityOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Activity
            </Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
