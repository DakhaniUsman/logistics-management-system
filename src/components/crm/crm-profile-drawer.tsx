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
  FOLLOW_UP_TYPES,
  FollowUpType,
  PipelineStageId,
  TaskPriority,
} from "@/types/crm";
import {
  findDuplicateConversionTarget,
  getEffectiveFollowUpColumn,
  getFollowUpsForCompany,
  getFollowUpsForCustomer,
  getFollowUpsForLead,
  isSalesCrmActivity,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import { formatCurrency } from "@/lib/utils";
import {
  Building2,
  Mail,
  Phone,
  UserCheck,
  Plus,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  User,
} from "lucide-react";
import { toast } from "sonner";

export interface CrmProfileSelection {
  entityType: "Lead" | "Company" | "Contact" | "Customer";
  entityId: string;
  initialTab?: "overview" | "followups" | "timeline" | "related";
  highlightId?: string;
  highlightQuery?: string;
}

interface CrmProfileDrawerProps {
  selection: CrmProfileSelection | null;
  onClose: () => void;
  onSwitchProfile: (next: CrmProfileSelection) => void;
}

export function CrmProfileDrawer({
  selection,
  onClose,
  onSwitchProfile,
}: CrmProfileDrawerProps) {
  if (!selection) return null;
  return (
    <CrmProfileModalInner
      key={`${selection.entityType}-${selection.entityId}-${selection.initialTab || "overview"}-${selection.highlightId || ""}-${selection.highlightQuery || ""}`}
      selection={selection}
      onClose={onClose}
      onSwitchProfile={onSwitchProfile}
    />
  );
}

function CrmProfileModalInner({
  selection,
  onClose,
  onSwitchProfile,
}: {
  selection: CrmProfileSelection;
  onClose: () => void;
  onSwitchProfile: (next: CrmProfileSelection) => void;
}) {
  const {
    leads,
    companies,
    contacts,
    customers,
    activities,
    followUps,
    pipelineStages,
    addActivity,
    addFollowUp,
    completeFollowUp,
    moveLeadStage,
    convertLeadToCustomer,
  } = useCrmStore();
  const { user } = useAppStore();
  const { enquiries } = useEnquiryStore();
  const { quotations } = useQuotationStore();
  const { shipments } = useShipmentStore();

  const [activeTab, setActiveTab] = useState<string>(selection.initialTab || "overview");
  const [showLogActivity, setShowLogActivity] = useState(false);
  const [showNewFollowUp, setShowNewFollowUp] = useState(false);

  const [actForm, setActForm] = useState({
    type: "Call" as ActivityType,
    title: "",
    description: "",
  });

  const [fuForm, setFuForm] = useState({
    followUpType: "Phone Call" as FollowUpType,
    description: "",
    dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    priority: "High" as TaskPriority,
  });

  const lead =
    selection.entityType === "Lead"
      ? leads.find((l) => l.id === selection.entityId)
      : undefined;
  const customer =
    selection.entityType === "Customer"
      ? customers.find((c) => c.id === selection.entityId)
      : undefined;
  const contact =
    selection.entityType === "Contact"
      ? contacts.find((ct) => ct.id === selection.entityId)
      : undefined;
  const company =
    selection.entityType === "Company"
      ? companies.find((co) => co.id === selection.entityId)
      : companies.find(
          (co) =>
            (lead?.companyId && co.id === lead.companyId) ||
            (customer?.companyId && co.id === customer.companyId) ||
            (contact?.companyId && co.id === contact.companyId) ||
            co.companyName.toLowerCase() ===
              (lead?.companyName || customer?.companyName || contact?.companyName || "").toLowerCase()
        );

  const titleName =
    contact
      ? `${contact.firstName} ${contact.lastName}`
      : lead?.companyName || customer?.companyName || company?.companyName || "CRM Relationship";
  const subtitleMeta =
    contact
      ? `${contact.designation} • ${contact.companyName}`
      : lead
      ? `${lead.leadNumber} • ${lead.contactName}`
      : customer
      ? `${customer.customerNumber} • ${customer.primaryContactName}`
      : `${company?.industry || "Company"} • ${company?.city || ""}`;

  // Use Single Source of Truth relationship selectors
  const entityFollowUps = lead
    ? getFollowUpsForLead(followUps, lead)
    : customer
    ? getFollowUpsForCustomer(followUps, customer)
    : company
    ? getFollowUpsForCompany(followUps, company, leads, customers)
    : [];

  const matchCompanyName = (
    lead?.companyName ||
    customer?.companyName ||
    company?.companyName ||
    contact?.companyName ||
    ""
  ).toLowerCase();

  const entityActivities = activities
    .filter(isSalesCrmActivity)
    .filter(
      (a) =>
        a.relatedEntityId === selection.entityId ||
        a.relatedEntityName.toLowerCase() === titleName.toLowerCase() ||
        (matchCompanyName && a.relatedEntityName.toLowerCase() === matchCompanyName)
    );

  const relatedContacts = contacts.filter(
    (ct) =>
      (company && ct.companyId === company.id) ||
      (matchCompanyName && ct.companyName.toLowerCase() === matchCompanyName)
  );

  const relatedLeads = leads.filter(
    (l) => matchCompanyName && l.companyName.toLowerCase() === matchCompanyName
  );

  const relatedEnquiries = enquiries.filter(
    (e) =>
      (customer && e.customerId === customer.id) ||
      (matchCompanyName && e.customerName.toLowerCase() === matchCompanyName)
  );

  const relatedQuotations = quotations.filter(
    (q) =>
      (customer && q.customerId === customer.id) ||
      (matchCompanyName && q.customerName.toLowerCase() === matchCompanyName)
  );

  const relatedShipments = shipments.filter(
    (s) => matchCompanyName && s.customerName?.toLowerCase() === matchCompanyName
  );

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.title.trim()) return;
    addActivity({
      type: actForm.type,
      title: actForm.title.trim(),
      description: actForm.description.trim() || actForm.title.trim(),
      relatedEntity: selection.entityType,
      relatedEntityId: selection.entityId,
      relatedEntityName: lead?.companyName || customer?.companyName || company?.companyName || titleName,
      assignedTo: user.name,
      status: "Completed",
      domain: "crm",
    });
    toast.success(`${actForm.type} logged to relationship timeline`);
    setShowLogActivity(false);
    setActForm({ type: "Call", title: "", description: "" });
  };

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuForm.description.trim()) return;
    const res = await addFollowUp({
      relatedEntity: selection.entityType === "Contact" ? "Company" : selection.entityType,
      relatedEntityId: selection.entityType === "Contact" && company ? company.id : selection.entityId,
      followUpType: fuForm.followUpType,
      description: fuForm.description.trim(),
      dueDate: fuForm.dueDate,
      assignedEmployee: lead?.owner || customer?.accountOwner || contact?.assignedEmployee || user.name,
      priority: fuForm.priority,
      actor: user.name,
    });
    if (!res.ok) return toast.error(res.error || "Failed to create follow-up");
    toast.success("Follow-up scheduled & linked");
    setShowNewFollowUp(false);
    setFuForm({ ...fuForm, description: "" });
  };

  const handleConvertLead = () => {
    if (!lead) return;
    const dupCheck = findDuplicateConversionTarget({ lead, companies, contacts, customers });
    const { customer: converted, reusedExisting } = convertLeadToCustomer(lead.id, user.name);
    toast.success(
      reusedExisting || dupCheck.existingCustomer
        ? `Linked to existing Customer ${converted.customerNumber}`
        : `Converted ${lead.companyName} to Customer ${converted.customerNumber}`
    );
    onSwitchProfile({ entityType: "Customer", entityId: converted.id });
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <Dialog
      isOpen={Boolean(selection)}
      onClose={onClose}
      title={titleName}
      description={subtitleMeta}
      size="large"
    >
      <div className="space-y-4 text-[13px]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge variant="info">{selection.entityType}</Badge>
            {lead && <StatusBadge status={normalizeLeadToStage(lead.status)} />}
            {customer && <StatusBadge status={customer.status} />}
            {company && !lead && !customer && <StatusBadge status={company.status} />}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="xs"
              icon={CalendarClock}
              onClick={() => {
                setShowNewFollowUp((v) => !v);
                setShowLogActivity(false);
              }}
            >
              Schedule Follow-up
            </Button>
            <Button
              variant="outline"
              size="xs"
              icon={Plus}
              onClick={() => {
                setShowLogActivity((v) => !v);
                setShowNewFollowUp(false);
              }}
            >
              Log Interaction
            </Button>
            {lead && !lead.convertedCustomerId && (
              <Button variant="primary" size="xs" icon={UserCheck} onClick={handleConvertLead}>
                Convert to Customer
              </Button>
            )}
          </div>
        </div>

        {showLogActivity && (
          <form
            onSubmit={handleAddActivity}
            className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Select
                label="Interaction Type"
                value={actForm.type}
                onChange={(e) => setActForm({ ...actForm, type: e.target.value as ActivityType })}
                options={[
                  { label: "Call", value: "Call" },
                  { label: "Email", value: "Email" },
                  { label: "Meeting", value: "Meeting" },
                  { label: "Note", value: "Note" },
                  { label: "Quotation Shared", value: "Quotation" },
                ]}
              />
              <Input
                label="Summary Title *"
                value={actForm.title}
                onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                placeholder="Discussed Q4 Ocean Contract"
                required
              />
            </div>
            <Input
              label="Notes"
              value={actForm.description}
              onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
              placeholder="Client requested transit time SLA under 22 days..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setShowLogActivity(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="xs" type="submit">
                Save Interaction
              </Button>
            </div>
          </form>
        )}

        {showNewFollowUp && (
          <form
            onSubmit={handleScheduleFollowUp}
            className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Select
                label="Type"
                value={fuForm.followUpType}
                onChange={(e) =>
                  setFuForm({ ...fuForm, followUpType: e.target.value as FollowUpType })
                }
                options={FOLLOW_UP_TYPES.map((t) => ({ label: t, value: t }))}
              />
              <Input
                label="Due Date *"
                type="date"
                value={fuForm.dueDate}
                onChange={(e) => setFuForm({ ...fuForm, dueDate: e.target.value })}
                required
              />
              <Select
                label="Priority"
                value={fuForm.priority}
                onChange={(e) =>
                  setFuForm({ ...fuForm, priority: e.target.value as TaskPriority })
                }
                options={[
                  { label: "Low", value: "Low" },
                  { label: "Medium", value: "Medium" },
                  { label: "High", value: "High" },
                  { label: "Urgent", value: "Urgent" },
                ]}
              />
            </div>
            <Input
              label="Follow-up Description *"
              value={fuForm.description}
              onChange={(e) => setFuForm({ ...fuForm, description: e.target.value })}
              placeholder="Share FCL freight tariff and follow up on booking schedule"
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="xs" type="button" onClick={() => setShowNewFollowUp(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="xs" type="submit">
                Add Follow-up
              </Button>
            </div>
          </form>
        )}

        <Tabs
          tabs={[
            { id: "overview", label: "Overview" },
            { id: "followups", label: "Follow-ups", count: entityFollowUps.length },
            { id: "timeline", label: "Activity Timeline", count: entityActivities.length },
            {
              id: "related",
              label: "Related",
              count:
                relatedContacts.length +
                relatedLeads.length +
                relatedEnquiries.length +
                relatedQuotations.length +
                relatedShipments.length,
            },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === "overview" && (
          <div className="space-y-4">
            {contact && (
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#2563EB]" /> Contact Profile
                  </span>
                  <div className="flex items-center gap-1.5">
                    {contact.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
                    {company && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onSwitchProfile({ entityType: "Company", entityId: company.id })}
                      >
                        Open {company.companyName}
                      </Button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400 block">Email</span>
                    <strong className="text-[#172033] dark:text-slate-100">
                      <HighlightText text={contact.email} query={selection.highlightQuery} />
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400 block">Phone</span>
                    <strong className="font-mono text-[#172033] dark:text-slate-100">
                      <HighlightText text={contact.phone} query={selection.highlightQuery} />
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400 block">Department</span>
                    <strong>{contact.department}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] dark:text-slate-400 block">Assigned Employee</span>
                    <strong>{contact.assignedEmployee || company?.owner || "Dakhani Usman"}</strong>
                  </div>
                </div>
              </div>
            )}

            {lead && (
              <>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                      Pipeline Stage
                    </span>
                    <select
                      aria-label="Move Lead Pipeline Stage"
                      value={normalizeLeadToStage(lead.status)}
                      onChange={async (e) => {
                        const res = await moveLeadStage(
                          lead.id,
                          e.target.value as PipelineStageId,
                          user.name
                        );
                        if (!res.ok) return toast.error(res.error);
                        toast.success(`Stage updated to ${e.target.value}`);
                      }}
                      className="h-7 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] font-semibold"
                    >
                      {pipelineStages.map((s) => (
                        <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900">
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-[12px]">
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Est. Deal Value</span>
                      <strong className="font-mono text-[14px]">
                        {formatCurrency(lead.estimatedValue)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Salesperson</span>
                      <strong>{lead.owner}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Source</span>
                      <strong>{lead.source}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] dark:text-slate-400 block">Expected Close</span>
                      <strong>{lead.expectedCloseDate}</strong>
                    </div>
                  </div>
                </div>

                {lead.notes && (
                  <p className="text-[12px] text-[#475569] dark:text-slate-300 p-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                    {lead.notes}
                  </p>
                )}

                {lead.stageHistory && lead.stageHistory.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[12px] font-semibold text-[#64748B] dark:text-slate-400 block">
                      Stage Transition Log
                    </span>
                    <div className="space-y-1 text-[11px]">
                      {lead.stageHistory.slice(0, 5).map((t) => (
                        <div
                          key={t.id}
                          className="px-2.5 py-1.5 rounded border border-[#E2E8F0] dark:border-slate-800 flex justify-between"
                        >
                          <span>
                            {t.fromStage} → <strong>{t.toStage}</strong> ({t.movedBy})
                          </span>
                          <span className="font-mono text-[#64748B]">{t.movedAt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {customer && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Category</span>
                  <strong>{customer.category}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Credit Limit</span>
                  <strong className="font-mono">{formatCurrency(customer.creditLimit)}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Payment Terms</span>
                  <strong>{customer.paymentTerms}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Account Owner</span>
                  <strong>{customer.accountOwner}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">GSTIN</span>
                  <strong className="font-mono text-[#2563EB] dark:text-blue-400">
                    {customer.gstin || company?.taxId || "Not Set"}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block">Location</span>
                  <strong>{customer.city}, {customer.country}</strong>
                </div>
              </div>
            )}

            {company && (
              <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-1.5 text-[12px]">
                <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#2563EB]" /> Company Details
                </span>
                <p className="text-[#64748B] dark:text-slate-400">
                  {company.address}, {company.city}, {company.state}
                </p>
                <div className="flex flex-wrap gap-4 text-[#64748B] dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" /> {lead?.email || company.email}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> {lead?.phone || company.phone}
                  </span>
                </div>
              </div>
            )}

            <div className="pt-1 flex items-center gap-2">
              <Link href="/sales/quotations/builder" className="w-full">
                <Button variant="outline" size="sm" icon={FileSpreadsheet} className="w-full">
                  Create Quotation
                </Button>
              </Link>
            </div>
          </div>
        )}

        {activeTab === "followups" && (
          <div className="space-y-2.5">
            {entityFollowUps.map((f) => {
              const effCol = getEffectiveFollowUpColumn(f, today);
              const overdue = effCol === "Overdue";
              const isHighlighted = selection.highlightId === f.id;
              return (
                <div
                  key={f.id}
                  ref={
                    isHighlighted
                      ? (el) => {
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                      : undefined
                  }
                  className={`p-3 rounded-xl border space-y-1.5 text-[12px] transition-colors ${
                    isHighlighted
                      ? "bg-[#EFF6FF]/80 dark:bg-blue-950/40 border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/20"
                      : "border-[#E2E8F0] dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="info" size="sm">{f.followUpType}</Badge>
                      <StatusBadge status={effCol} />
                      {overdue && (
                        <span className="text-[#B91C1C] dark:text-red-400 font-semibold flex items-center gap-0.5 text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Overdue
                        </span>
                      )}
                    </div>
                    {f.column !== "Completed" && (
                      <Button
                        variant="outline"
                        size="xs"
                        icon={CheckCircle2}
                        onClick={async () => {
                          const res = await completeFollowUp(f.id, user.name);
                          if (!res.ok) return toast.error(res.error);
                          toast.success("Follow-up completed");
                        }}
                      >
                        Done
                      </Button>
                    )}
                  </div>
                  <p className="text-[#172033] dark:text-slate-200 font-medium">
                    <HighlightText text={f.description} query={selection.highlightQuery} />
                  </p>
                  {f.notes && (
                    <p className="text-[11px] text-[#475569] dark:text-slate-300">
                      <HighlightText text={f.notes} query={selection.highlightQuery} />
                    </p>
                  )}
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Due {f.dueDate} • Assigned: {f.assignedEmployee}
                  </p>
                </div>
              );
            })}
            {entityFollowUps.length === 0 && (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No follow-ups scheduled for this record yet. Click &quot;Schedule Follow-up&quot; above.
              </p>
            )}
          </div>
        )}

        {activeTab === "timeline" && (
          <div className="space-y-3">
            {entityActivities.length > 0 ? (
              <div className="space-y-2.5">
                {entityActivities.map((a) => {
                  const isHighlighted = selection.highlightId === a.id;
                  return (
                    <div
                      key={a.id}
                      ref={
                        isHighlighted
                          ? (el) => {
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                            }
                          : undefined
                      }
                      className={`p-3 rounded-xl border transition-colors ${
                        isHighlighted
                          ? "bg-[#EFF6FF]/85 dark:bg-blue-950/45 border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/25"
                          : "bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={a.type === "Conversion" ? "success" : "info"} size="sm">
                            {a.type}
                          </Badge>
                          <h4 className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                            <HighlightText text={a.title} query={selection.highlightQuery} />
                          </h4>
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                          {a.createdAt}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#475569] dark:text-slate-300 leading-relaxed">
                        <HighlightText text={a.description} query={selection.highlightQuery} />
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1">
                        Recorded by {a.assignedTo}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-[#64748B] dark:text-slate-400">
                No CRM interactions logged yet. Click &quot;Log Interaction&quot; above.
              </p>
            )}
          </div>
        )}

        {activeTab === "related" && (
          <div className="space-y-4 text-[12px]">
            <div className="space-y-1.5">
              <span className="font-semibold text-[#64748B] dark:text-slate-400 block">
                Contacts ({relatedContacts.length})
              </span>
              {relatedContacts.map((ct) => (
                <div key={ct.id} className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 flex justify-between">
                  <div>
                    <strong className="text-[#172033] dark:text-slate-100">{ct.firstName} {ct.lastName}</strong>
                    <span className="block text-[#64748B] dark:text-slate-400">{ct.designation} • {ct.email}</span>
                  </div>
                  {ct.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="font-semibold text-[#64748B] dark:text-slate-400 block">
                Quotations ({relatedQuotations.length})
              </span>
              {relatedQuotations.map((q) => (
                <Link
                  key={q.id}
                  href={`/sales/quotations/${q.id}`}
                  className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex justify-between items-center"
                >
                  <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                    {q.quotationNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{formatCurrency(q.grandTotal)}</span>
                    <StatusBadge status={q.status} />
                  </div>
                </Link>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="font-semibold text-[#64748B] dark:text-slate-400 block">
                Enquiries ({relatedEnquiries.length}) & Shipments ({relatedShipments.length})
              </span>
              {relatedEnquiries.map((e) => (
                <Link
                  key={e.id}
                  href={`/sales/enquiries/${e.id}`}
                  className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex justify-between items-center"
                >
                  <span className="font-mono font-semibold text-[#2563EB]">{e.enquiryNumber}</span>
                  <StatusBadge status={e.status} />
                </Link>
              ))}
              {relatedShipments.map((s) => (
                <Link
                  key={s.id}
                  href={`/operations/shipments/${s.id}`}
                  className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] flex justify-between items-center"
                >
                  <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {s.shipmentNumber} ({s.transportMode})
                  </span>
                  <StatusBadge status={s.status} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
