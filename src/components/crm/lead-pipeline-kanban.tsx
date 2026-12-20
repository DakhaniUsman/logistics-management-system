"use client";

import React, { useMemo, useState } from "react";
import {
  Lead,
  LeadPriority,
  LeadSource,
  PipelineStageId,
} from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import { useGSTStore } from "@/store/use-gst-store";
import {
  findDuplicateConversionTarget,
  getFollowUpsForLead,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Search,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";

interface LeadPipelineKanbanProps {
  onOpenLeadProfile: (lead: Lead) => void;
  externalCreateTrigger?: boolean;
  onCloseExternalCreate?: () => void;
}

const SOURCES: LeadSource[] = [
  "Website",
  "Referral",
  "Email",
  "Phone",
  "LinkedIn",
  "Advertisement",
  "Trade Show",
  "Partner",
  "Other",
];

const PRIORITIES: LeadPriority[] = ["Low", "Medium", "High", "Urgent"];

export function LeadPipelineKanban({
  onOpenLeadProfile,
  externalCreateTrigger,
  onCloseExternalCreate,
}: LeadPipelineKanbanProps) {
  const {
    leads,
    followUps,
    companies,
    contacts,
    customers,
    pipelineStages,
    addLead,
    moveLeadStage,
    convertLeadToCustomer,
  } = useCrmStore();
  const { user } = useAppStore();
  const { currentRole } = useGSTStore();
  const canEdit = currentRole !== "Viewer";

  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dropTargetStage, setDropTargetStage] = useState<PipelineStageId | null>(null);
  const [movingLeadId, setMovingLeadId] = useState<string | null>(null);

  const [wonPromptLead, setWonPromptLead] = useState<Lead | null>(null);
  const [lostPromptLead, setLostPromptLead] = useState<Lead | null>(null);
  const [lostReason, setLostReason] = useState("");
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);

  const createModalOpen = isNewLeadOpen || Boolean(externalCreateTrigger);
  const closeCreateModal = () => {
    setIsNewLeadOpen(false);
    onCloseExternalCreate?.();
  };

  const [newLeadForm, setNewLeadForm] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    source: "Website" as LeadSource,
    status: "New / Cold Lead" as PipelineStageId,
    priority: "Medium" as LeadPriority,
    owner: user.name || "Dakhani Usman",
    industry: "Industrial Freight",
    location: "Chennai, Tamil Nadu",
    estimatedValue: 1800000,
    expectedCloseDate: "2026-10-30",
    nextFollowUpDate: new Date(Date.now() + 2 * 86400000).toISOString().split("T")[0],
    notes: "",
  });

  const owners = useMemo(
    () => Array.from(new Set(leads.map((l) => l.owner).filter(Boolean))),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (ownerFilter !== "ALL" && l.owner !== ownerFilter) return false;
      if (sourceFilter !== "ALL" && l.source !== sourceFilter) return false;
      if (priorityFilter !== "ALL" && (l.priority || "Medium") !== priorityFilter) return false;
      if (dateFilter && l.expectedCloseDate > dateFilter) return false;
      if (q) {
        return (
          l.companyName.toLowerCase().includes(q) ||
          l.contactName.toLowerCase().includes(q) ||
          l.leadNumber.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, search, ownerFilter, sourceFilter, priorityFilter, dateFilter]);

  const sortedStages = useMemo(
    () => [...pipelineStages].sort((a, b) => a.order - b.order),
    [pipelineStages]
  );

  const executeStageTransition = async (lead: Lead, targetStage: PipelineStageId) => {
    if (!canEdit) {
      toast.error("Viewer role has read-only access to the pipeline.");
      return;
    }

    const currentStage = normalizeLeadToStage(lead.status);
    if (currentStage === targetStage) return;

    if (targetStage === "Lost") {
      setLostPromptLead(lead);
      setLostReason("");
      return;
    }

    setMovingLeadId(lead.id);
    const res = await moveLeadStage(lead.id, targetStage, user.name);
    setMovingLeadId(null);

    if (!res.ok) {
      toast.error(res.error || "Could not persist pipeline transition — reverted card.");
      return;
    }

    toast.success(`Moved ${lead.companyName} to "${targetStage}"`);

    if (targetStage === "Won / Customer" && !lead.convertedCustomerId) {
      setWonPromptLead({ ...lead, status: "Won / Customer" });
    }
  };

  const handleDropToStage = async (e: React.DragEvent, targetStage: PipelineStageId) => {
    e.preventDefault();
    setDropTargetStage(null);
    const transferredId = e.dataTransfer.getData("text/plain") || draggedLeadId;
    setDraggedLeadId(null);
    if (!transferredId) return;

    const lead = leads.find((l) => l.id === transferredId);
    if (!lead) return;
    await executeStageTransition(lead, targetStage);
  };

  const handleConfirmLost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lostPromptLead) return;
    const res = await moveLeadStage(
      lostPromptLead.id,
      "Lost",
      user.name,
      lostReason.trim() || "Marked Lost from Pipeline"
    );
    if (!res.ok) {
      toast.error(res.error || "Failed to update lead");
      return;
    }
    toast.info(`${lostPromptLead.companyName} moved to Lost`);
    setLostPromptLead(null);
    setLostReason("");
  };

  const handleConvertFromWon = () => {
    if (!wonPromptLead) return;
    const { customer, reusedExisting } = convertLeadToCustomer(wonPromptLead.id, user.name);
    toast.success(
      reusedExisting
        ? `Linked to existing Customer ${customer.customerNumber}`
        : `Converted ${customer.companyName} to Customer ${customer.customerNumber}`
    );
    setWonPromptLead(null);
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return toast.error("Viewer role cannot create leads.");
    const created = addLead(newLeadForm);
    toast.success(`Lead ${created.leadNumber} added to "${created.status}"`);
    closeCreateModal();
    setNewLeadForm({
      ...newLeadForm,
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      notes: "",
    });
  };

  const duplicateCheckForWon = wonPromptLead
    ? findDuplicateConversionTarget({
        lead: wonPromptLead,
        companies,
        contacts,
        customers,
      })
    : null;

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead, company, contact..."
              className="w-full h-9 pl-9 pr-3 text-[13px] bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 rounded-[9px] outline-none focus:border-[#2563EB] text-[#172033] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400"
            />
          </div>

          <Select
            aria-label="Filter pipeline by salesperson"
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            options={[
              { label: "All Salespeople", value: "ALL" },
              ...owners.map((o) => ({ label: o, value: o })),
            ]}
          />

          <Select
            aria-label="Filter pipeline by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            options={[
              { label: "All Sources", value: "ALL" },
              ...SOURCES.map((s) => ({ label: s, value: s })),
            ]}
          />

          <Select
            aria-label="Filter pipeline by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { label: "All Priorities", value: "ALL" },
              ...PRIORITIES.map((p) => ({ label: p, value: p })),
            ]}
          />

          <input
            type="date"
            aria-label="Close by date"
            title="Filter expected close before date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 px-2.5 text-[12px] rounded-[9px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#172033] dark:text-slate-100 outline-none focus:border-[#2563EB]"
          />
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          disabled={!canEdit}
          className="rounded-[9px]"
          onClick={() => setIsNewLeadOpen(true)}
        >
          Add Lead
        </Button>
      </div>

      {/* Horizontal Scrollable Kanban Board */}
      <div className="overflow-x-auto pb-3 -mx-1 px-1">
        <div className="inline-flex gap-3.5 items-start min-w-full">
          {sortedStages.map((stage) => {
            const stageLeads = filteredLeads.filter(
              (l) => normalizeLeadToStage(l.status) === stage.id
            );
            const totalValue = stageLeads.reduce((sum, l) => sum + (l.estimatedValue || 0), 0);
            const isOver = dropTargetStage === stage.id;

            const dotClass =
              stage.tone === "success"
                ? "bg-[#15803D]"
                : stage.tone === "danger"
                ? "bg-[#B91C1C]"
                : stage.tone === "warning"
                ? "bg-[#B45309]"
                : stage.tone === "info"
                ? "bg-[#2563EB]"
                : "bg-[#64748B]";

            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropTargetStage !== stage.id) setDropTargetStage(stage.id);
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDropTargetStage(stage.id);
                }}
                onDragLeave={(e) => {
                  // Only clear highlight when actually leaving the column container, not entering child cards
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDropTargetStage(null);
                  }
                }}
                onDrop={(e) => handleDropToStage(e, stage.id)}
                className={`w-[285px] shrink-0 rounded-2xl border transition-colors p-3 flex flex-col gap-2.5 min-h-[430px] ${
                  isOver
                    ? "border-[#2563EB] bg-[#EFF6FF]/75 dark:border-blue-500 dark:bg-blue-950/35 ring-2 ring-[#2563EB]/20"
                    : "border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50"
                }`}
              >
                <div className="px-1 py-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                    <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100 truncate">
                      {stage.label}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200 tabular-nums shrink-0">
                    {stageLeads.length}
                  </span>
                </div>

                <div className="px-1 pb-1.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                  <span>Pipeline Value</span>
                  <span className="font-mono font-medium text-[#172033] dark:text-slate-200">
                    {formatCurrency(totalValue)}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageLeads.map((lead) => {
                    const isFollowUpPast =
                      lead.nextFollowUpDate &&
                      lead.nextFollowUpDate < today &&
                      stage.id !== "Won / Customer" &&
                      stage.id !== "Lost";
                    const linkedFollowUpCount = getFollowUpsForLead(followUps, lead).length;
                    const isDraggingThis = draggedLeadId === lead.id;

                    return (
                      <div
                        key={lead.id}
                        draggable={canEdit}
                        onDragStart={(e) => {
                          if (!canEdit) {
                            e.preventDefault();
                            return;
                          }
                          e.dataTransfer.setData("text/plain", lead.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDraggedLeadId(lead.id);
                        }}
                        onDragEnd={() => {
                          setDraggedLeadId(null);
                          setDropTargetStage(null);
                        }}
                        onClick={() => onOpenLeadProfile(lead)}
                        className={`group bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/60 dark:hover:border-blue-500/60 rounded-[14px] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] cursor-grab active:cursor-grabbing transition-all space-y-2.5 ${
                          isDraggingThis ? "opacity-50 scale-[0.98] ring-2 ring-[#2563EB]/40" : ""
                        } ${movingLeadId === lead.id ? "opacity-70" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#172033] dark:text-slate-100 truncate">
                              {lead.companyName}
                            </p>
                            <p className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">
                              {lead.contactName}
                            </p>
                          </div>
                          {canEdit && (
                            <GripVertical className="w-3.5 h-3.5 text-[#94A3B8] opacity-60 group-hover:opacity-100 shrink-0 mt-0.5" />
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[13px] font-bold text-[#172033] dark:text-slate-100">
                            {formatCurrency(lead.estimatedValue)}
                          </span>
                          <div className="flex items-center gap-1">
                            {linkedFollowUpCount > 0 && (
                              <Badge variant="info" size="sm">
                                {linkedFollowUpCount} FU
                              </Badge>
                            )}
                            <Badge variant="default" size="sm">
                              {lead.source}
                            </Badge>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#F1F5F9] dark:border-slate-800/80 space-y-1 text-[11px] text-[#64748B] dark:text-slate-400">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1 truncate">
                              <UserCheck className="w-3 h-3 shrink-0" /> {lead.owner}
                            </span>
                            {lead.priority && (
                              <span
                                className={`font-medium ${
                                  lead.priority === "Urgent" || lead.priority === "High"
                                    ? "text-[#B45309] dark:text-amber-400"
                                    : "text-[#64748B] dark:text-slate-400"
                                }`}
                              >
                                {lead.priority}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />{" "}
                              {lead.lastContactedDate || lead.updatedAt}
                            </span>
                            {lead.nextFollowUpDate && (
                              <span
                                className={`flex items-center gap-1 font-medium ${
                                  isFollowUpPast
                                    ? "text-[#B91C1C] dark:text-red-400"
                                    : "text-[#2563EB] dark:text-blue-400"
                                }`}
                              >
                                <Calendar className="w-3 h-3 shrink-0" />
                                {lead.nextFollowUpDate}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Keyboard/Mobile Accessible Quick Stage Selector */}
                        {canEdit && (
                          <div
                            className="pt-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label={`Change pipeline stage for ${lead.companyName}`}
                              value={stage.id}
                              onChange={(e) =>
                                executeStageTransition(lead, e.target.value as PipelineStageId)
                              }
                              className="w-full h-7 px-2 text-[11px] rounded-[7px] border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 text-[#172033] dark:text-slate-200 outline-none focus:border-[#2563EB]"
                            >
                              {sortedStages.map((opt) => (
                                <option
                                  key={opt.id}
                                  value={opt.id}
                                  className="bg-white dark:bg-slate-900"
                                >
                                  Stage: {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {stageLeads.length === 0 && (
                    <div className="py-10 px-3 text-center text-[12px] text-[#64748B] dark:text-slate-500 border border-dashed border-[#E2E8F0] dark:border-slate-800 rounded-[12px]">
                      Drop leads here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Lead Global Centered Modal */}
      <Dialog
        isOpen={createModalOpen}
        onClose={closeCreateModal}
        title="Add New Pipeline Lead"
        description="Register a prospective account and link it directly to the sales pipeline."
        size="standard"
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Company / Lead Name *"
              value={newLeadForm.companyName}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, companyName: e.target.value })}
              required
            />
            <Input
              label="Primary Contact Person *"
              value={newLeadForm.contactName}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, contactName: e.target.value })}
              required
            />
            <Input
              label="Email *"
              type="email"
              value={newLeadForm.email}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={newLeadForm.phone}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
              required
            />
            <Select
              label="Initial Stage"
              value={newLeadForm.status}
              onChange={(e) =>
                setNewLeadForm({ ...newLeadForm, status: e.target.value as PipelineStageId })
              }
              options={sortedStages.map((s) => ({ label: s.label, value: s.id }))}
            />
            <Select
              label="Lead Source"
              value={newLeadForm.source}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, source: e.target.value as LeadSource })}
              options={SOURCES.map((s) => ({ label: s, value: s }))}
            />
            <Input
              label="Estimated Deal Value (₹) *"
              type="number"
              value={newLeadForm.estimatedValue}
              onChange={(e) =>
                setNewLeadForm({ ...newLeadForm, estimatedValue: Number(e.target.value) })
              }
              required
            />
            <Select
              label="Priority"
              value={newLeadForm.priority}
              onChange={(e) =>
                setNewLeadForm({ ...newLeadForm, priority: e.target.value as LeadPriority })
              }
              options={PRIORITIES.map((p) => ({ label: p, value: p }))}
            />
            <Input
              label="Assigned Salesperson *"
              value={newLeadForm.owner}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, owner: e.target.value })}
              required
            />
            <Input
              label="Next Follow-up Date"
              type="date"
              value={newLeadForm.nextFollowUpDate}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, nextFollowUpDate: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={closeCreateModal}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Lead
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Won Conversion Dialog */}
      <Dialog
        isOpen={Boolean(wonPromptLead)}
        onClose={() => setWonPromptLead(null)}
        title={`Lead Won: ${wonPromptLead?.companyName || ""}`}
        size="confirmation"
      >
        <div className="space-y-4 text-[13px]">
          <div className="p-3.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Pipeline Stage Persisted as Won</p>
              <p className="text-[12px] mt-0.5">
                FLOQ preserves relationship integrity and does not create duplicate customers automatically. Convert this lead cleanly below when ready.
              </p>
            </div>
          </div>

          {duplicateCheckForWon?.existingCustomer && (
            <div className="p-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 flex items-start gap-2 text-[12px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Duplicate Guard: Customer <strong>{duplicateCheckForWon.existingCustomer.customerNumber}</strong> already exists for {duplicateCheckForWon.existingCustomer.companyName}. Converting will link cleanly to the existing record.
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setWonPromptLead(null)}>
              Keep as Won Lead Only
            </Button>
            <Button variant="primary" size="sm" onClick={handleConvertFromWon}>
              {duplicateCheckForWon?.existingCustomer
                ? "Link Existing Customer"
                : "Convert to Customer"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Lost Reason Dialog */}
      <Dialog
        isOpen={Boolean(lostPromptLead)}
        onClose={() => setLostPromptLead(null)}
        title={`Mark Lead Lost: ${lostPromptLead?.companyName || ""}`}
        size="confirmation"
      >
        <form onSubmit={handleConfirmLost} className="space-y-3.5">
          <Input
            label="Reason / Competitor Note *"
            value={lostReason}
            onChange={(e) => setLostReason(e.target.value)}
            placeholder="Lost on freight rate / Deferred shipment"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setLostPromptLead(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" type="submit">
              Confirm Lost
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
