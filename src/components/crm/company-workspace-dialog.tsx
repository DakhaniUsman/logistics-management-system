"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { HighlightText } from "@/components/crm/highlight-text";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import {
  ActivityType,
  COMPANY_FOLLOW_UP_STATUSES,
  CompanyRelationshipStatus,
  Contact,
  FOLLOW_UP_TYPES,
  FollowUpColumn,
  FollowUpType,
  LeadPriority,
  LeadSource,
  PipelineStageId,
  TaskPriority,
} from "@/types/crm";
import {
  getFollowUpsForCompany,
  isSalesCrmActivity,
  normalizeFollowUpStatus,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import { resolveCompanyRelationshipStatus } from "@/lib/crm/company-crm";
import { formatCurrency } from "@/lib/utils";
import {
  Globe,
  MapPin,
  Mail,
  Phone,
  Pencil,
  UserPlus,
  Plus,
  CalendarClock,
  Briefcase,
  FileSpreadsheet,
  CheckCircle2,
  Star,
  UserX,
  UserCheck,
  Clock,
  History,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

export interface CompanyWorkspaceSelection {
  companyId: string;
  initialTab?: "overview" | "contacts" | "opportunities" | "timeline" | "followups";
  highlightId?: string;
  highlightQuery?: string;
}

interface CompanyWorkspaceDialogProps {
  selection: CompanyWorkspaceSelection | null;
  onClose: () => void;
}

export function CompanyWorkspaceDialog({ selection, onClose }: CompanyWorkspaceDialogProps) {
  if (!selection) return null;
  return (
    <CompanyWorkspaceInner
      key={`${selection.companyId}-${selection.initialTab || "overview"}-${selection.highlightId || ""}-${selection.highlightQuery || ""}`}
      selection={selection}
      onClose={onClose}
    />
  );
}

function CompanyWorkspaceInner({
  selection,
  onClose,
}: {
  selection: CompanyWorkspaceSelection;
  onClose: () => void;
}) {
  const {
    companies,
    contacts,
    leads,
    customers,
    followUps,
    activities,
    pipelineStages,
    saveCompanyProfile,
    updateCompanyRelationshipStatus,
    addContact,
    updateContact,
    setPrimaryContact,
    toggleContactActive,
    addActivity,
    addOpportunity,
    moveLeadStage,
    addFollowUp,
    completeFollowUp,
    moveFollowUpColumn,
    rescheduleFollowUp,
    reassignFollowUp,
  } = useCrmStore();
  const { user } = useAppStore();
  const { enquiries } = useEnquiryStore();
  const { quotations } = useQuotationStore();
  const { shipments } = useShipmentStore();
  const isViewer = user.role === "Viewer";

  const company = companies.find((c) => c.id === selection.companyId);

  const [activeTab, setActiveTab] = useState<string>(selection.initialTab || "overview");
  const [activeInlinePanel, setActiveInlinePanel] = useState<
    null | "editCompany" | "addContact" | "logInteraction" | "scheduleFollowUp" | "addOpportunity"
  >(null);

  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [completingFollowUpId, setCompletingFollowUpId] = useState<string | null>(null);
  const [completionNotesInput, setCompletionNotesInput] = useState("");
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("11:00");
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const [editCompForm, setEditCompForm] = useState({
    companyName: company?.companyName || "",
    industry: company?.industry || "",
    website: company?.website || "",
    email: company?.email || "",
    phone: company?.phone || "",
    address: company?.address || "",
    city: company?.city || "",
    state: company?.state || "",
    taxId: company?.taxId || "",
    owner: company?.owner || user.name,
    notes: company?.notes || "",
  });

  const [contactForm, setContactForm] = useState({
    firstName: "",
    lastName: "",
    designation: "Commercial Manager",
    email: "",
    phone: "",
    department: "Supply Chain",
    isPrimary: false,
    notes: "",
  });

  const [actForm, setActForm] = useState({
    type: "Call" as ActivityType,
    contactId: "",
    description: "",
  });

  const [fuForm, setFuForm] = useState({
    title: "",
    followUpType: "Phone Call" as FollowUpType,
    description: "",
    dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    dueTime: "11:00",
    assignedEmployee: company?.owner || user.name,
    priority: "High" as TaskPriority,
    contactId: "",
    opportunityId: "",
  });

  const [oppForm, setOppForm] = useState({
    title: "",
    stage: "New / Cold Lead" as PipelineStageId,
    estimatedValue: 2500000,
    source: "Website" as LeadSource,
    priority: "High" as LeadPriority,
    expectedCloseDate: new Date(Date.now() + 86400000 * 30).toISOString().split("T")[0],
    notes: "",
  });

  if (!company) {
    return (
      <Dialog isOpen onClose={onClose} title="Company Not Found" size="confirmation">
        <p className="text-[13px] text-[#64748B] dark:text-slate-400">
          The selected company record could not be found in the active dataset.
        </p>
      </Dialog>
    );
  }

  const today = new Date().toISOString().split("T")[0];
  const compNorm = company.companyName.trim().toLowerCase();
  const relationshipStatus = resolveCompanyRelationshipStatus(company, customers, leads);

  const companyContacts = contacts.filter(
    (ct) => ct.companyId === company.id || ct.companyName.toLowerCase() === compNorm
  );
  const activeContacts = companyContacts.filter((ct) => ct.status !== "Inactive");
  const primaryContact =
    activeContacts.find((ct) => ct.id === company.primaryContactId || ct.isPrimary) ||
    activeContacts[0];

  const companyOpportunities = leads.filter(
    (l) => l.companyId === company.id || l.companyName.toLowerCase() === compNorm
  );
  const openOpportunities = companyOpportunities.filter((l) => {
    const st = normalizeLeadToStage(l.status);
    return st !== "Won / Customer" && st !== "Lost";
  });
  const totalOpportunityValue = companyOpportunities
    .filter((l) => normalizeLeadToStage(l.status) !== "Lost")
    .reduce((sum, l) => sum + (l.estimatedValue || 0), 0);
  const currentStage: PipelineStageId | "No Opportunity" = openOpportunities[0]
    ? normalizeLeadToStage(openOpportunities[0].status)
    : companyOpportunities[0]
    ? normalizeLeadToStage(companyOpportunities[0].status)
    : relationshipStatus === "Active Customer"
    ? "Won / Customer"
    : "No Opportunity";

  const companyFollowUps = getFollowUpsForCompany(followUps, company, leads, customers);
  const pendingFollowUps = companyFollowUps
    .filter((f) => normalizeFollowUpStatus(f.column, f.dueDate, today) !== "Completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const companyActivities = activities
    .filter(isSalesCrmActivity)
    .filter(
      (a) =>
        a.companyId === company.id ||
        a.relatedEntityId === company.id ||
        a.relatedEntityName.toLowerCase() === compNorm
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const relatedCustomerIds = new Set(
    customers
      .filter((cu) => cu.companyId === company.id || cu.companyName.toLowerCase() === compNorm)
      .map((cu) => cu.id)
  );
  const relatedQuotations = quotations.filter(
    (q) => relatedCustomerIds.has(q.customerId) || q.customerName.toLowerCase() === compNorm
  );
  const relatedEnquiries = enquiries.filter(
    (e) => relatedCustomerIds.has(e.customerId) || e.customerName.toLowerCase() === compNorm
  );
  const relatedShipments = shipments.filter(
    (s) => s.customerName?.toLowerCase() === compNorm
  );

  // Handlers
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveCompanyProfile(
      company.id,
      {
        ...editCompForm,
        website: editCompForm.website.trim() || undefined,
        taxId: editCompForm.taxId.trim() || undefined,
      },
      user.name
    );
    if (!res.ok) return toast.error(res.error);
    toast.success("Company profile updated");
    setActiveInlinePanel(null);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.firstName.trim()) return;
    if (editingContact) {
      updateContact(editingContact.id, {
        ...contactForm,
        companyId: company.id,
        companyName: company.companyName,
      });
      toast.success(`Updated contact ${contactForm.firstName} ${contactForm.lastName}`);
      setEditingContact(null);
    } else {
      addContact({
        ...contactForm,
        companyId: company.id,
        companyName: company.companyName,
        assignedEmployee: company.owner || user.name,
        status: "Active",
      });
      toast.success(`Added contact ${contactForm.firstName} ${contactForm.lastName}`);
    }
    setActiveInlinePanel(null);
    setContactForm({
      firstName: "",
      lastName: "",
      designation: "Commercial Manager",
      email: "",
      phone: "",
      department: "Supply Chain",
      isPrimary: false,
      notes: "",
    });
  };

  const handleLogInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.description.trim()) return;
    const contact = activeContacts.find((c) => c.id === actForm.contactId);
    const contactName = contact ? `${contact.firstName} ${contact.lastName}` : undefined;
    addActivity({
      type: actForm.type,
      title: `${actForm.type}${contactName ? ` with ${contactName}` : ""}`,
      description: actForm.description.trim(),
      relatedEntity: "Company",
      relatedEntityId: company.id,
      relatedEntityName: company.companyName,
      companyId: company.id,
      contactId: contact?.id,
      contactName,
      assignedTo: user.name,
      status: "Completed",
      domain: "crm",
    });
    toast.success(`${actForm.type} logged to company relationship timeline`);
    setActForm({ type: "Call", contactId: "", description: "" });
    setActiveInlinePanel(null);
    setActiveTab("timeline");
  };

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuForm.description.trim()) return;
    const contact = activeContacts.find((c) => c.id === fuForm.contactId) || primaryContact;
    const contactName = contact ? `${contact.firstName} ${contact.lastName}` : undefined;
    const res = await addFollowUp({
      title: fuForm.title.trim() || `${fuForm.followUpType} — ${company.companyName}`,
      relatedEntity: "Company",
      relatedEntityId: company.id,
      opportunityId: fuForm.opportunityId || openOpportunities[0]?.id,
      contactId: contact?.id,
      contactName,
      followUpType: fuForm.followUpType,
      description: fuForm.description.trim(),
      dueDate: fuForm.dueDate,
      dueTime: fuForm.dueTime,
      assignedEmployee: fuForm.assignedEmployee || company.owner || user.name,
      priority: fuForm.priority,
      actor: user.name,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success("Follow-up scheduled & added to company timeline");
    setFuForm({ ...fuForm, title: "", description: "" });
    setActiveInlinePanel(null);
    setActiveTab("followups");
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title.trim()) return;
    const res = await addOpportunity({
      companyId: company.id,
      contactId: primaryContact?.id,
      title: oppForm.title.trim(),
      stage: oppForm.stage,
      estimatedValue: oppForm.estimatedValue,
      source: oppForm.source,
      priority: oppForm.priority,
      owner: company.owner || user.name,
      expectedCloseDate: oppForm.expectedCloseDate,
      notes: oppForm.notes.trim() || undefined,
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Opportunity added to ${company.companyName}`);
    setOppForm({ ...oppForm, title: "", notes: "" });
    setActiveInlinePanel(null);
    setActiveTab("opportunities");
  };

  const openEditContact = (ct: Contact) => {
    setEditingContact(ct);
    setContactForm({
      firstName: ct.firstName,
      lastName: ct.lastName,
      designation: ct.designation,
      email: ct.email,
      phone: ct.phone,
      department: ct.department,
      isPrimary: ct.isPrimary,
      notes: ct.notes || "",
    });
    setActiveInlinePanel("addContact");
    setActiveTab("contacts");
  };

  return (
    <Dialog
      isOpen
      onClose={onClose}
      title={company.companyName}
      description={`${company.industry} • ${company.city}, ${company.state}`}
      size="large"
    >
      <div className="space-y-5 text-[13px]">
        {/* COMPANY HEADER WORKSPACE STRIP */}
        <div className="p-4 rounded-[16px] bg-[#F8FAFC] dark:bg-slate-950/50 border border-[#E2E8F0] dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={relationshipStatus} />
                <StatusBadge status={currentStage} />
                {company.taxId && (
                  <Badge variant="default" size="sm">
                    GSTIN: {company.taxId}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#64748B] dark:text-slate-400">
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" /> Website
                  </a>
                )}
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {company.city}, {company.state}, {company.country}
                </span>
                <span>Owner: <strong className="text-[#172033] dark:text-slate-200">{company.owner}</strong></span>
                <span>
                  Opportunity Value:{" "}
                  <strong className="font-mono text-[#172033] dark:text-slate-100">
                    {formatCurrency(totalOpportunityValue)}
                  </strong>
                </span>
              </div>
            </div>

            {!isViewer && (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Relationship Status"
                  value={relationshipStatus}
                  onChange={async (e) => {
                    const nextRel = e.target.value as CompanyRelationshipStatus;
                    const res = await updateCompanyRelationshipStatus(company.id, nextRel, user.name);
                    if (!res.ok) return toast.error(res.error);
                    toast.success(`Relationship status updated to ${nextRel}`);
                  }}
                  className="h-8 px-2.5 rounded-[9px] text-[12px] font-medium bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-100"
                >
                  <option value="Prospect">Prospect</option>
                  <option value="Active Customer">Active Customer</option>
                  <option value="Inactive Customer">Inactive Customer</option>
                  <option value="Former Customer">Former Customer</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            )}
          </div>

          {/* Primary Contact + Workspace Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
            <div className="text-[12px] text-[#475569] dark:text-slate-300 flex flex-wrap items-center gap-3">
              <span>
                Primary Contact:{" "}
                <strong className="text-[#172033] dark:text-slate-100">
                  {primaryContact ? `${primaryContact.firstName} ${primaryContact.lastName}` : company.primaryContactName || "Unassigned"}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Phone className="w-3 h-3" /> {primaryContact?.phone || company.phone}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px]">
                <Mail className="w-3 h-3" /> {primaryContact?.email || company.email}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!isViewer && (
                <>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Pencil}
                    onClick={() =>
                      setActiveInlinePanel((p) => (p === "editCompany" ? null : "editCompany"))
                    }
                  >
                    Edit Company
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={UserPlus}
                    onClick={() => {
                      setEditingContact(null);
                      setActiveInlinePanel((p) => (p === "addContact" ? null : "addContact"));
                    }}
                  >
                    Add Contact
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Plus}
                    onClick={() =>
                      setActiveInlinePanel((p) => (p === "logInteraction" ? null : "logInteraction"))
                    }
                  >
                    Log Interaction
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={CalendarClock}
                    onClick={() =>
                      setActiveInlinePanel((p) =>
                        p === "scheduleFollowUp" ? null : "scheduleFollowUp"
                      )
                    }
                  >
                    Schedule Follow-up
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Briefcase}
                    onClick={() =>
                      setActiveInlinePanel((p) => (p === "addOpportunity" ? null : "addOpportunity"))
                    }
                  >
                    Add Opportunity
                  </Button>
                </>
              )}
              <Link href="/sales/quotations/builder">
                <Button variant="primary" size="xs" icon={FileSpreadsheet}>
                  Create Quotation
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* INLINE ACTION FORMS */}
        {activeInlinePanel === "editCompany" && (
          <form
            onSubmit={handleSaveCompany}
            className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Company Name *" value={editCompForm.companyName} onChange={(e) => setEditCompForm({ ...editCompForm, companyName: e.target.value })} required />
              <Input label="Industry *" value={editCompForm.industry} onChange={(e) => setEditCompForm({ ...editCompForm, industry: e.target.value })} required />
              <Input label="Website" value={editCompForm.website} onChange={(e) => setEditCompForm({ ...editCompForm, website: e.target.value })} />
              <Input label="Assigned Salesperson *" value={editCompForm.owner} onChange={(e) => setEditCompForm({ ...editCompForm, owner: e.target.value })} required />
              <Input label="Email *" value={editCompForm.email} onChange={(e) => setEditCompForm({ ...editCompForm, email: e.target.value })} required />
              <Input label="Phone *" value={editCompForm.phone} onChange={(e) => setEditCompForm({ ...editCompForm, phone: e.target.value })} required />
              <Input label="City *" value={editCompForm.city} onChange={(e) => setEditCompForm({ ...editCompForm, city: e.target.value })} required />
              <Input label="GSTIN" value={editCompForm.taxId} onChange={(e) => setEditCompForm({ ...editCompForm, taxId: e.target.value.toUpperCase() })} />
            </div>
            <Input label="Notes" value={editCompForm.notes} onChange={(e) => setEditCompForm({ ...editCompForm, notes: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setActiveInlinePanel(null)}>Cancel</Button>
              <Button variant="primary" size="xs" type="submit">Save Company</Button>
            </div>
          </form>
        )}

        {activeInlinePanel === "addContact" && (
          <form
            onSubmit={handleSaveContact}
            className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 space-y-3"
          >
            <p className="text-[12px] font-semibold text-[#172033] dark:text-slate-100">
              {editingContact ? `Edit Contact: ${editingContact.firstName} ${editingContact.lastName}` : `Add Contact under ${company.companyName}`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="First Name *" value={contactForm.firstName} onChange={(e) => setContactForm({ ...contactForm, firstName: e.target.value })} required />
              <Input label="Last Name *" value={contactForm.lastName} onChange={(e) => setContactForm({ ...contactForm, lastName: e.target.value })} required />
              <Input label="Designation *" value={contactForm.designation} onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })} required />
              <Input label="Email *" type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} required />
              <Input label="Phone *" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} required />
              <Input label="Notes" value={contactForm.notes} onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })} />
            </div>
            <label className="inline-flex items-center gap-2 text-[12px] text-[#475569] dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={contactForm.isPrimary}
                onChange={(e) => setContactForm({ ...contactForm, isPrimary: e.target.checked })}
              />
              Set as Primary Contact for {company.companyName}
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => { setActiveInlinePanel(null); setEditingContact(null); }}>Cancel</Button>
              <Button variant="primary" size="xs" type="submit">{editingContact ? "Save Contact" : "Add Contact"}</Button>
            </div>
          </form>
        )}

        {activeInlinePanel === "logInteraction" && (
          <form
            onSubmit={handleLogInteraction}
            className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Interaction Type"
                value={actForm.type}
                onChange={(e) => setActForm({ ...actForm, type: e.target.value as ActivityType })}
                options={[
                  { label: "Call", value: "Call" },
                  { label: "Meeting", value: "Meeting" },
                  { label: "Email", value: "Email" },
                  { label: "Note", value: "Note" },
                  { label: "Proposal", value: "Proposal" },
                ]}
              />
              <Select
                label="Related Contact"
                value={actForm.contactId}
                onChange={(e) => setActForm({ ...actForm, contactId: e.target.value })}
                options={[
                  { label: "Company General", value: "" },
                  ...activeContacts.map((ct) => ({
                    label: `${ct.firstName} ${ct.lastName} (${ct.designation})`,
                    value: ct.id,
                  })),
                ]}
              />
            </div>
            <Input
              label="Interaction Description *"
              value={actForm.description}
              onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
              placeholder="Discussed Q4 reefer tariff, agreed on Friday follow-up..."
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setActiveInlinePanel(null)}>Cancel</Button>
              <Button variant="primary" size="xs" type="submit">Log Interaction</Button>
            </div>
          </form>
        )}

        {activeInlinePanel === "scheduleFollowUp" && (
          <form
            onSubmit={handleScheduleFollowUp}
            className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Follow-up Title *"
                placeholder="Send revised FCL rate card"
                value={fuForm.title}
                onChange={(e) => setFuForm({ ...fuForm, title: e.target.value })}
                required
              />
              <Select
                label="Type"
                value={fuForm.followUpType}
                onChange={(e) => setFuForm({ ...fuForm, followUpType: e.target.value as FollowUpType })}
                options={FOLLOW_UP_TYPES.map((t) => ({ label: t, value: t }))}
              />
              <Select
                label="Related Contact"
                value={fuForm.contactId}
                onChange={(e) => setFuForm({ ...fuForm, contactId: e.target.value })}
                options={[
                  { label: primaryContact ? `${primaryContact.firstName} ${primaryContact.lastName}` : "Default Contact", value: "" },
                  ...activeContacts.map((ct) => ({
                    label: `${ct.firstName} ${ct.lastName}`,
                    value: ct.id,
                  })),
                ]}
              />
              <Input
                label="Due Date *"
                type="date"
                value={fuForm.dueDate}
                onChange={(e) => setFuForm({ ...fuForm, dueDate: e.target.value })}
                required
              />
              <Input
                label="Due Time"
                type="time"
                value={fuForm.dueTime}
                onChange={(e) => setFuForm({ ...fuForm, dueTime: e.target.value })}
              />
              <Select
                label="Priority"
                value={fuForm.priority}
                onChange={(e) => setFuForm({ ...fuForm, priority: e.target.value as TaskPriority })}
                options={[
                  { label: "Low", value: "Low" },
                  { label: "Medium", value: "Medium" },
                  { label: "High", value: "High" },
                  { label: "Urgent", value: "Urgent" },
                ]}
              />
            </div>
            <Input
              label="Description *"
              value={fuForm.description}
              onChange={(e) => setFuForm({ ...fuForm, description: e.target.value })}
              placeholder="Confirm booking volume and Customs CHA terms"
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setActiveInlinePanel(null)}>Cancel</Button>
              <Button variant="primary" size="xs" type="submit">Schedule Follow-up</Button>
            </div>
          </form>
        )}

        {activeInlinePanel === "addOpportunity" && (
          <form
            onSubmit={handleCreateOpportunity}
            className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Opportunity Title *"
                placeholder="West Europe Air Freight Tender"
                value={oppForm.title}
                onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
                required
              />
              <Input
                label="Estimated Value (₹) *"
                type="number"
                value={oppForm.estimatedValue}
                onChange={(e) => setOppForm({ ...oppForm, estimatedValue: Number(e.target.value) })}
                required
              />
              <Select
                label="Initial Stage"
                value={oppForm.stage}
                onChange={(e) => setOppForm({ ...oppForm, stage: e.target.value as PipelineStageId })}
                options={pipelineStages.map((s) => ({ label: s.label, value: s.id }))}
              />
              <Input
                label="Expected Close Date *"
                type="date"
                value={oppForm.expectedCloseDate}
                onChange={(e) => setOppForm({ ...oppForm, expectedCloseDate: e.target.value })}
                required
              />
            </div>
            <Input
              label="Opportunity Notes"
              value={oppForm.notes}
              onChange={(e) => setOppForm({ ...oppForm, notes: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setActiveInlinePanel(null)}>Cancel</Button>
              <Button variant="primary" size="xs" type="submit">Create Opportunity</Button>
            </div>
          </form>
        )}

        {/* COMPANY WORKSPACE TABS */}
        <Tabs
          tabs={[
            { id: "overview", label: "Overview" },
            { id: "contacts", label: "Contacts", count: activeContacts.length },
            { id: "opportunities", label: "Opportunities", count: companyOpportunities.length },
            { id: "timeline", label: "Timeline", count: companyActivities.length },
            { id: "followups", label: "Follow-ups", count: companyFollowUps.length },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 block">Sales Stage</span>
                <div className="mt-1"><StatusBadge status={currentStage} /></div>
              </div>
              <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 block">Active Opportunities</span>
                <strong className="text-[16px] font-bold text-[#172033] dark:text-slate-100 mt-1 block">
                  {openOpportunities.length} ({formatCurrency(totalOpportunityValue)})
                </strong>
              </div>
              <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 block">Quotations & Enquiries</span>
                <strong className="text-[16px] font-bold text-[#172033] dark:text-slate-100 mt-1 block">
                  {relatedQuotations.length} Quotes • {relatedEnquiries.length} Enq
                </strong>
              </div>
              <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 block">Pending Follow-ups</span>
                <strong className="text-[16px] font-bold text-[#172033] dark:text-slate-100 mt-1 block">
                  {pendingFollowUps.length} open
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
                <span className="font-semibold text-[#172033] dark:text-slate-100 block">
                  Last Interaction
                </span>
                {companyActivities[0] ? (
                  <>
                    <p className="font-medium text-[#172033] dark:text-slate-200">
                      {companyActivities[0].title}
                    </p>
                    <p className="text-[#64748B] dark:text-slate-400 line-clamp-2">
                      {companyActivities[0].description}
                    </p>
                    <span className="font-mono text-[11px] text-[#94A3B8]">
                      {companyActivities[0].createdAt} • {companyActivities[0].assignedTo}
                    </span>
                  </>
                ) : (
                  <p className="text-[#64748B] dark:text-slate-400">No interactions recorded yet.</p>
                )}
              </div>

              <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
                <span className="font-semibold text-[#172033] dark:text-slate-100 block">
                  Next Scheduled Follow-up
                </span>
                {pendingFollowUps[0] ? (
                  <>
                    <p className="font-medium text-[#172033] dark:text-slate-200">
                      {pendingFollowUps[0].title || pendingFollowUps[0].followUpType}
                    </p>
                    <p className="text-[#64748B] dark:text-slate-400 line-clamp-2">
                      {pendingFollowUps[0].description}
                    </p>
                    <span className="font-mono text-[11px] text-[#2563EB] dark:text-blue-400">
                      Due {pendingFollowUps[0].dueDate}
                      {pendingFollowUps[0].dueTime ? ` ${pendingFollowUps[0].dueTime}` : ""} • {pendingFollowUps[0].assignedEmployee}
                    </span>
                  </>
                ) : (
                  <p className="text-[#64748B] dark:text-slate-400">No pending follow-ups.</p>
                )}
              </div>
            </div>

            {company.notes && (
              <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                <span className="font-semibold text-[#172033] dark:text-slate-100 block mb-1">
                  Company Notes & Address
                </span>
                <p className="text-[#475569] dark:text-slate-300">
                  <HighlightText text={company.notes} query={selection.highlightQuery} />
                </p>
                <p className="text-[#64748B] dark:text-slate-400 mt-1">{company.address}</p>
              </div>
            )}

            {(relatedQuotations.length > 0 || relatedShipments.length > 0) && (
              <div className="space-y-1.5 text-[12px]">
                <span className="font-semibold text-[#64748B] dark:text-slate-400 block">
                  Linked Commercial & Operational Records
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {relatedQuotations.map((q) => (
                    <Link
                      key={q.id}
                      href={`/sales/quotations/${q.id}`}
                      className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex items-center justify-between"
                    >
                      <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                        {q.quotationNumber}
                      </span>
                      <StatusBadge status={q.status} />
                    </Link>
                  ))}
                  {relatedShipments.slice(0, 4).map((s) => (
                    <Link
                      key={s.id}
                      href={`/operations/shipments/${s.id}`}
                      className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex items-center justify-between"
                    >
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {s.shipmentNumber}
                      </span>
                      <StatusBadge status={s.status} />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CONTACTS */}
        {activeTab === "contacts" && (
          <div className="space-y-2.5">
            {companyContacts.map((ct) => {
              const isInactive = ct.status === "Inactive";
              const isMatch = selection.highlightId === ct.id;
              return (
                <div
                  key={ct.id}
                  ref={
                    isMatch
                      ? (el) => {
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                      : undefined
                  }
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    isMatch
                      ? "bg-[#EFF6FF]/85 dark:bg-blue-950/40 border-[#2563EB]"
                      : isInactive
                      ? "opacity-60 border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40"
                      : "border-[#E2E8F0] dark:border-slate-800"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-[#172033] dark:text-slate-100">
                        <HighlightText
                          text={`${ct.firstName} ${ct.lastName}`}
                          query={selection.highlightQuery}
                        />
                      </span>
                      {ct.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
                      {isInactive && <Badge variant="default" size="sm">Inactive</Badge>}
                      <span className="text-[12px] text-[#64748B] dark:text-slate-400">
                        {ct.designation}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[12px] text-[#475569] dark:text-slate-300 font-mono">
                      <span>
                        <HighlightText text={ct.phone} query={selection.highlightQuery} />
                      </span>
                      <span className="font-sans">
                        <HighlightText text={ct.email} query={selection.highlightQuery} />
                      </span>
                    </div>
                    {ct.notes && (
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                        <HighlightText text={ct.notes} query={selection.highlightQuery} />
                      </p>
                    )}
                  </div>

                  {!isViewer && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isInactive && !ct.isPrimary && (
                        <Button
                          variant="outline"
                          size="xs"
                          icon={Star}
                          onClick={() => {
                            setPrimaryContact(company.id, ct.id);
                            toast.success(`${ct.firstName} set as primary contact`);
                          }}
                        >
                          Make Primary
                        </Button>
                      )}
                      <Button variant="ghost" size="xs" icon={Pencil} onClick={() => openEditContact(ct)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        icon={isInactive ? UserCheck : UserX}
                        onClick={() => {
                          toggleContactActive(ct.id, isInactive);
                          toast.success(isInactive ? "Contact reactivated" : "Contact deactivated");
                        }}
                      >
                        {isInactive ? "Activate" : "Deactivate"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
            {companyContacts.length === 0 && (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No contacts recorded for {company.companyName} yet.
              </p>
            )}
          </div>
        )}

        {/* TAB 3: OPPORTUNITIES */}
        {activeTab === "opportunities" && (
          <div className="space-y-3">
            {companyOpportunities.map((opp) => {
              const stage = normalizeLeadToStage(opp.status);
              const isMatch = selection.highlightId === opp.id;
              return (
                <div
                  key={opp.id}
                  ref={
                    isMatch
                      ? (el) => {
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                      : undefined
                  }
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    isMatch
                      ? "bg-[#EFF6FF]/85 dark:bg-blue-950/40 border-[#2563EB]"
                      : "border-[#E2E8F0] dark:border-slate-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#172033] dark:text-slate-100 block">
                        <HighlightText
                          text={opp.title || opp.leadNumber}
                          query={selection.highlightQuery}
                        />
                      </span>
                      <span className="text-[11px] font-mono text-[#2563EB] dark:text-blue-400">
                        {opp.leadNumber} • Source: {opp.source} • Close: {opp.expectedCloseDate}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#172033] dark:text-slate-100">
                        {formatCurrency(opp.estimatedValue)}
                      </span>
                      <StatusBadge status={stage} />
                    </div>
                  </div>

                  {opp.notes && (
                    <p className="text-[12px] text-[#475569] dark:text-slate-300">
                      <HighlightText text={opp.notes} query={selection.highlightQuery} />
                    </p>
                  )}

                  {!isViewer && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] dark:border-slate-800">
                      <select
                        aria-label={`Pipeline stage for ${opp.title || opp.leadNumber}`}
                        value={stage}
                        onChange={async (e) => {
                          const targetStage = e.target.value as PipelineStageId;
                          const res = await moveLeadStage(opp.id, targetStage, user.name);
                          if (!res.ok) return toast.error(res.error);
                          toast.success(
                            targetStage === "Won / Customer"
                              ? `${company.companyName} promoted to Active Customer`
                              : `Stage updated to ${targetStage}`
                          );
                        }}
                        className="h-8 px-2.5 rounded-lg text-[12px] bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-100"
                      >
                        {pipelineStages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>

                      {stage !== "Won / Customer" && (
                        <Button
                          variant="outline"
                          size="xs"
                          icon={UserCheck}
                          onClick={async () => {
                            const res = await moveLeadStage(opp.id, "Won / Customer", user.name);
                            if (!res.ok) return toast.error(res.error);
                            toast.success(`${company.companyName} marked Won & updated to Active Customer`);
                          }}
                        >
                          Mark Won / Customer
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {companyOpportunities.length === 0 && (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No commercial opportunities yet. Click &quot;Add Opportunity&quot; above.
              </p>
            )}
          </div>
        )}

        {/* TAB 4: RELATIONSHIP TIMELINE */}
        {activeTab === "timeline" && (
          <div className="space-y-2.5">
            {companyActivities.map((act) => {
              const isMatch = selection.highlightId === act.id;
              return (
                <div
                  key={act.id}
                  ref={
                    isMatch
                      ? (el) => {
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                      : undefined
                  }
                  className={`p-3.5 rounded-xl border transition-colors ${
                    isMatch
                      ? "bg-[#EFF6FF]/85 dark:bg-blue-950/45 border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/20"
                      : "bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={act.type === "Conversion" ? "success" : "info"} size="sm">
                        {act.type}
                      </Badge>
                      <h4 className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                        <HighlightText text={act.title} query={selection.highlightQuery} />
                      </h4>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {act.createdAt}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#475569] dark:text-slate-300 leading-relaxed">
                    <HighlightText text={act.description} query={selection.highlightQuery} />
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#64748B] dark:text-slate-400">
                    <span>Assigned: {act.assignedTo}</span>
                    {act.contactName && <span>Contact: {act.contactName}</span>}
                  </div>
                </div>
              );
            })}
            {companyActivities.length === 0 && (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No relationship activities recorded yet.
              </p>
            )}
          </div>
        )}

        {/* TAB 5: FOLLOW-UPS */}
        {activeTab === "followups" && (
          <div className="space-y-2.5">
            {companyFollowUps.map((f) => {
              const effStatus = normalizeFollowUpStatus(f.column, f.dueDate, today);
              const isOverdue = effStatus === "Overdue";
              const isMatch = selection.highlightId === f.id;
              return (
                <div
                  key={f.id}
                  ref={
                    isMatch
                      ? (el) => {
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                      : undefined
                  }
                  className={`p-3.5 rounded-xl border space-y-2 text-[12px] transition-colors ${
                    isMatch
                      ? "bg-[#EFF6FF]/85 dark:bg-blue-950/45 border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/20"
                      : isOverdue
                      ? "border-[#FECACA] dark:border-rose-900/80 bg-[#FEF2F2]/40 dark:bg-rose-950/15"
                      : "border-[#E2E8F0] dark:border-slate-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="info" size="sm">{f.followUpType}</Badge>
                      <StatusBadge status={effStatus} />
                      <Badge variant={f.priority === "Urgent" || f.priority === "High" ? "warning" : "default"} size="sm">
                        {f.priority}
                      </Badge>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-red-400 font-semibold text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Overdue
                        </span>
                      )}
                    </div>

                    {!isViewer && effStatus !== "Completed" && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          icon={CheckCircle2}
                          onClick={() => {
                            setCompletingFollowUpId(f.id);
                            setCompletionNotesInput("");
                          }}
                        >
                          Complete
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          icon={Clock}
                          onClick={() => {
                            setReschedulingId(f.id);
                            setRescheduleDate(f.dueDate);
                            setRescheduleTime(f.dueTime || "11:00");
                          }}
                        >
                          Reschedule
                        </Button>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="font-semibold text-[#172033] dark:text-slate-100">
                      <HighlightText
                        text={f.title || `${f.followUpType} — ${f.companyName}`}
                        query={selection.highlightQuery}
                      />
                    </p>
                    <p className="text-[#475569] dark:text-slate-300 mt-0.5">
                      <HighlightText text={f.description} query={selection.highlightQuery} />
                    </p>
                    {f.completionNotes && (
                      <p className="text-[11px] text-[#15803D] dark:text-emerald-400 mt-1">
                        Completion notes: <HighlightText text={f.completionNotes} query={selection.highlightQuery} />
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-slate-400 pt-1.5 border-t border-[#F1F5F9] dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono">
                        Due: {f.dueDate}{f.dueTime ? ` ${f.dueTime}` : ""}
                      </span>
                      <span>Contact: {f.contactName || f.relatedEntityName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isViewer && effStatus !== "Completed" && (
                        <>
                          <select
                            aria-label="Follow-up Status"
                            value={effStatus}
                            onChange={async (e) => {
                              const nextSt = e.target.value as FollowUpColumn;
                              const res = await moveFollowUpColumn(f.id, nextSt, user.name);
                              if (!res.ok) return toast.error(res.error);
                              toast.success(`Follow-up updated to ${nextSt}`);
                            }}
                            className="h-6 px-1.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          >
                            {COMPANY_FOLLOW_UP_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                          <select
                            aria-label="Reassign Employee"
                            value={f.assignedEmployee}
                            onChange={async (e) => {
                              const res = await reassignFollowUp(f.id, e.target.value, user.name);
                              if (!res.ok) return toast.error(res.error);
                              toast.success(`Reassigned to ${e.target.value}`);
                            }}
                            className="h-6 px-1.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          >
                            {Array.from(new Set([f.assignedEmployee, "Dakhani Usman", "Rohan Varma", "Priya Nair"])).map(
                              (emp) => (
                                <option key={emp} value={emp}>{emp}</option>
                              )
                            )}
                          </select>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId((prev) => (prev === f.id ? null : f.id))
                        }
                        className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <History className="w-3 h-3" /> History ({f.history.length})
                      </button>
                    </div>
                  </div>

                  {completingFollowUpId === f.id && (
                    <div className="p-2.5 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/30 border border-[#BBF7D0] dark:border-emerald-800 space-y-2">
                      <Input
                        label="Completion Notes"
                        placeholder="Summary of call/meeting outcome..."
                        value={completionNotesInput}
                        onChange={(e) => setCompletionNotesInput(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="xs" onClick={() => setCompletingFollowUpId(null)}>
                          Cancel
                        </Button>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={async () => {
                            const res = await completeFollowUp(
                              f.id,
                              user.name,
                              completionNotesInput.trim() || undefined
                            );
                            if (!res.ok) return toast.error(res.error);
                            toast.success("Follow-up completed & timeline updated");
                            setCompletingFollowUpId(null);
                          }}
                        >
                          Save & Complete
                        </Button>
                      </div>
                    </div>
                  )}

                  {reschedulingId === f.id && (
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="New Due Date"
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                        />
                        <Input
                          label="Time"
                          type="time"
                          value={rescheduleTime}
                          onChange={(e) => setRescheduleTime(e.target.value)}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="xs" onClick={() => setReschedulingId(null)}>
                          Cancel
                        </Button>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={async () => {
                            const res = await rescheduleFollowUp(
                              f.id,
                              rescheduleDate,
                              user.name,
                              undefined,
                              rescheduleTime
                            );
                            if (!res.ok) return toast.error(res.error);
                            toast.success(`Rescheduled to ${rescheduleDate}`);
                            setReschedulingId(null);
                          }}
                        >
                          Save Reschedule
                        </Button>
                      </div>
                    </div>
                  )}

                  {expandedHistoryId === f.id && (
                    <div className="pt-2 space-y-1 border-t border-[#E2E8F0] dark:border-slate-800 text-[11px]">
                      {f.history.map((h) => (
                        <div key={h.id} className="flex justify-between text-[#64748B] dark:text-slate-400">
                          <span>
                            <strong>{h.action}</strong> ({h.actor}){h.note ? ` — ${h.note}` : ""}
                          </span>
                          <span className="font-mono">{h.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {companyFollowUps.length === 0 && (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No follow-ups scheduled for {company.companyName} yet.
              </p>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
