"use client";

import React, { useMemo, useState } from "react";
import { Lead, LeadPriority, LeadSource, PipelineStageId } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import {
  getFollowUpsForCompany,
  normalizeFollowUpStatus,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  Plus,
  Search,
  GripVertical,
  CalendarClock,
  Briefcase,
} from "lucide-react";
import { toast } from "sonner";

interface CompanyPipelineKanbanProps {
  onOpenCompany: (companyId: string, opts?: { initialTab?: "overview" | "opportunities"; highlightId?: string }) => void;
  externalCreateTrigger?: boolean;
  onCloseExternalCreate?: () => void;
}

export function CompanyPipelineKanban({
  onOpenCompany,
  externalCreateTrigger = false,
  onCloseExternalCreate,
}: CompanyPipelineKanbanProps) {
  const {
    leads,
    companies,
    customers,
    followUps,
    pipelineStages,
    moveLeadStage,
    addOpportunity,
  } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";

  const [searchQuery, setSearchQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [closeDateFilter, setCloseDateFilter] = useState("");

  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStageId | null>(null);
  const [savingOppId, setSavingOppId] = useState<string | null>(null);

  const [pendingTransition, setPendingTransition] = useState<{
    opp: Lead;
    targetStage: PipelineStageId;
  } | null>(null);

  const [internalCreateOpen, setInternalCreateOpen] = useState(false);
  const isCreateOpen = internalCreateOpen || externalCreateTrigger;

  const closeCreateModal = () => {
    setInternalCreateOpen(false);
    onCloseExternalCreate?.();
  };

  const [oppForm, setOppForm] = useState({
    companyId: companies[0]?.id || "",
    title: "",
    estimatedValue: 3500000,
    source: "Website" as LeadSource,
    priority: "Medium" as LeadPriority,
    stage: "New / Cold Lead" as PipelineStageId,
    owner: user.name || "Dakhani Usman",
    expectedCloseDate: new Date(Date.now() + 86400000 * 30).toISOString().split("T")[0],
    notes: "",
  });

  const owners = useMemo(
    () => Array.from(new Set(leads.map((l) => l.owner).filter(Boolean))),
    [leads]
  );

  const today = new Date().toISOString().split("T")[0];

  const filteredOpps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((opp) => {
      if (ownerFilter !== "ALL" && opp.owner !== ownerFilter) return false;
      if (sourceFilter !== "ALL" && opp.source !== sourceFilter) return false;
      if (priorityFilter !== "ALL" && (opp.priority || "Medium") !== priorityFilter) return false;
      if (closeDateFilter && opp.expectedCloseDate > closeDateFilter) return false;
      if (q) {
        const hay = `${opp.companyName} ${opp.title || ""} ${opp.contactName} ${opp.leadNumber} ${opp.email} ${opp.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, searchQuery, ownerFilter, sourceFilter, priorityFilter, closeDateFilter]);

  const executeStageMove = async (opp: Lead, targetStage: PipelineStageId) => {
    const currentStage = normalizeLeadToStage(opp.status);
    if (currentStage === targetStage) return;

    setSavingOppId(opp.id);
    const res = await moveLeadStage(opp.id, targetStage, user.name);
    setSavingOppId(null);

    if (!res.ok) {
      toast.error(res.error || "Stage transition failed — restored previous stage.");
      return;
    }

    toast.success(
      targetStage === "Won / Customer"
        ? `${opp.companyName} marked Won / Customer — canonical company & history preserved`
        : `${opp.companyName} moved to ${targetStage}`
    );
  };

  const handleStageRequest = (opp: Lead, targetStage: PipelineStageId) => {
    const currentStage = normalizeLeadToStage(opp.status);
    if (currentStage === targetStage) return;
    if (isViewer) {
      toast.error("Viewer role has read-only access and cannot move pipeline cards.");
      return;
    }
    if (targetStage === "Won / Customer" || targetStage === "Lost") {
      setPendingTransition({ opp, targetStage });
      return;
    }
    void executeStageMove(opp, targetStage);
  };

  const handleDropOnStage = (e: React.DragEvent, stageId: PipelineStageId) => {
    e.preventDefault();
    const transferId = e.dataTransfer?.getData("text/plain") || draggedOppId;
    setDraggedOppId(null);
    setDragOverStage(null);
    if (!transferId) return;
    const opp = leads.find((l) => l.id === transferId);
    if (!opp) return;
    handleStageRequest(opp, stageId);
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.companyId || !oppForm.title.trim()) return;
    const res = await addOpportunity(oppForm);
    if (!res.ok) {
      toast.error(res.error || "Unable to create opportunity");
      return;
    }
    toast.success(`Opportunity created for company`);
    closeCreateModal();
    setOppForm({
      ...oppForm,
      title: "",
      notes: "",
    });
  };

  return (
    <div className="space-y-4">
      {/* Unified Pipeline Filters */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              aria-label="Search company opportunities in pipeline"
              placeholder="Search companies or opportunities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-40">
            <Select
              aria-label="Filter by Salesperson"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              options={[
                { label: "All Salespeople", value: "ALL" },
                ...owners.map((o) => ({ label: o, value: o })),
              ]}
            />
          </div>

          <div className="w-36">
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

          <div className="w-36">
            <Select
              aria-label="Filter by Priority"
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

          <div className="w-40">
            <Input
              type="date"
              aria-label="Filter close date before"
              title="Close date on or before"
              value={closeDateFilter}
              onChange={(e) => setCloseDateFilter(e.target.value)}
            />
          </div>
        </div>

        {!isViewer && (
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            className="rounded-[9px]"
            onClick={() => {
              if (!oppForm.companyId && companies[0]) {
                setOppForm((f) => ({ ...f, companyId: companies[0].id }));
              }
              setInternalCreateOpen(true);
            }}
          >
            Add Opportunity
          </Button>
        )}
      </div>

      {/* Horizontal Scrollable Unified 9-Stage Company Pipeline Kanban */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-3.5 min-w-max items-start">
          {pipelineStages.map((stage) => {
            const stageOpps = filteredOpps.filter(
              (opp) => normalizeLeadToStage(opp.status) === stage.id
            );
            const totalValue = stageOpps.reduce((sum, opp) => sum + (opp.estimatedValue || 0), 0);
            const isOver = dragOverStage === stage.id;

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
                  if (dragOverStage !== stage.id) setDragOverStage(stage.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStage((prev) => (prev === stage.id ? null : prev));
                  }
                }}
                onDrop={(e) => handleDropOnStage(e, stage.id)}
                className={`w-[272px] shrink-0 rounded-[16px] border transition-colors flex flex-col max-h-[580px] ${
                  isOver
                    ? "bg-[#EFF6FF]/90 dark:bg-blue-950/35 border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/20"
                    : "bg-[#F8FAFC] dark:bg-slate-900/70 border-[#E2E8F0] dark:border-slate-800"
                }`}
              >
                <div className="p-3 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                      <h3 className="text-[12px] font-semibold text-[#172033] dark:text-slate-100 truncate">
                        {stage.label}
                      </h3>
                    </div>
                    <Badge variant="default" size="sm">
                      {stageOpps.length}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 mt-1">
                    {formatCurrency(totalValue)}
                  </p>
                </div>

                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {stageOpps.map((opp) => {
                    const company = companies.find(
                      (c) =>
                        c.id === opp.companyId ||
                        c.companyName.toLowerCase() === opp.companyName.toLowerCase()
                    );
                    const compId = company?.id || opp.companyId || opp.id;
                    const compFollowUps = company
                      ? getFollowUpsForCompany(followUps, company, leads, customers)
                      : [];
                    const pendingFUs = compFollowUps
                      .filter((f) => normalizeFollowUpStatus(f.column, f.dueDate, today) !== "Completed")
                      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
                    const nextFollowUp = pendingFUs[0]?.dueDate || opp.nextFollowUpDate || "—";
                    const isSaving = savingOppId === opp.id;

                    return (
                      <div
                        key={opp.id}
                        draggable={!isViewer && !isSaving}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", opp.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDraggedOppId(opp.id);
                        }}
                        onDragEnd={() => {
                          setDraggedOppId(null);
                          setDragOverStage(null);
                        }}
                        onClick={() =>
                          onOpenCompany(compId, {
                            initialTab: "opportunities",
                            highlightId: opp.id,
                          })
                        }
                        className={`bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/60 rounded-[14px] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer space-y-2 ${
                          draggedOppId === opp.id ? "opacity-50 scale-[0.98]" : ""
                        } ${isSaving ? "opacity-60 pointer-events-none" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100 block truncate">
                              {opp.companyName}
                            </span>
                            <span className="text-[11px] text-[#2563EB] dark:text-blue-400 font-medium block truncate">
                              {opp.title || opp.leadNumber}
                            </span>
                          </div>
                          {!isViewer && (
                            <GripVertical className="w-3.5 h-3.5 text-[#94A3B8] shrink-0 mt-0.5" />
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#64748B] dark:text-slate-400 truncate">
                            {opp.contactName}
                          </span>
                          <span className="font-mono font-bold text-[#172033] dark:text-slate-100 shrink-0">
                            {formatCurrency(opp.estimatedValue)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9] dark:border-slate-800/80 text-[11px] text-[#64748B] dark:text-slate-400">
                          <span className="truncate">{opp.owner}</span>
                          <span className="inline-flex items-center gap-1 font-mono shrink-0">
                            <CalendarClock className="w-3 h-3 text-[#94A3B8]" />
                            {nextFollowUp}
                          </span>
                        </div>

                        {!isViewer && (
                          <div onClick={(e) => e.stopPropagation()} className="pt-0.5">
                            <select
                              aria-label={`Change stage for ${opp.companyName}`}
                              value={normalizeLeadToStage(opp.status)}
                              onChange={(e) =>
                                handleStageRequest(opp, e.target.value as PipelineStageId)
                              }
                              className="w-full h-7 px-2 rounded-lg text-[11px] bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                            >
                              {pipelineStages.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {stageOpps.length === 0 && (
                    <div className="py-6 text-center text-[11px] text-[#94A3B8] dark:text-slate-500 border border-dashed border-[#E2E8F0] dark:border-slate-800 rounded-[12px]">
                      Drop opportunity here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Opportunity Modal */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={closeCreateModal}
        title="Add Commercial Opportunity"
        description="Attach a new sales opportunity to an existing canonical company."
        size="standard"
      >
        <form onSubmit={handleCreateOpportunity} className="space-y-4">
          <Select
            label="Canonical Company *"
            value={oppForm.companyId}
            onChange={(e) => setOppForm({ ...oppForm, companyId: e.target.value })}
            options={companies.map((c) => ({
              label: `${c.companyName} (${c.relationshipStatus || c.status})`,
              value: c.id,
            }))}
          />
          <Input
            label="Opportunity Title *"
            placeholder="Q1 2027 Europe FCL Annual Lane"
            value={oppForm.title}
            onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Pipeline Stage"
              value={oppForm.stage}
              onChange={(e) => setOppForm({ ...oppForm, stage: e.target.value as PipelineStageId })}
              options={pipelineStages.map((s) => ({ label: s.label, value: s.id }))}
            />
            <Input
              label="Estimated Value (₹)"
              type="number"
              value={oppForm.estimatedValue}
              onChange={(e) => setOppForm({ ...oppForm, estimatedValue: Number(e.target.value) })}
              required
            />
            <Select
              label="Lead Source"
              value={oppForm.source}
              onChange={(e) => setOppForm({ ...oppForm, source: e.target.value as LeadSource })}
              options={[
                { label: "Website", value: "Website" },
                { label: "Referral", value: "Referral" },
                { label: "LinkedIn", value: "LinkedIn" },
                { label: "Email", value: "Email" },
                { label: "Phone", value: "Phone" },
                { label: "Trade Show", value: "Trade Show" },
              ]}
            />
            <Select
              label="Priority"
              value={oppForm.priority}
              onChange={(e) => setOppForm({ ...oppForm, priority: e.target.value as LeadPriority })}
              options={[
                { label: "Low", value: "Low" },
                { label: "Medium", value: "Medium" },
                { label: "High", value: "High" },
                { label: "Urgent", value: "Urgent" },
              ]}
            />
            <Input
              label="Assigned Salesperson *"
              value={oppForm.owner}
              onChange={(e) => setOppForm({ ...oppForm, owner: e.target.value })}
              required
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
            placeholder="Cargo scope, volume forecast, or pricing requirements"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={closeCreateModal}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" icon={Briefcase}>
              Save Opportunity
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirmation for Won / Customer or Lost stage moves */}
      <ConfirmationDialog
        isOpen={Boolean(pendingTransition)}
        onClose={() => setPendingTransition(null)}
        onConfirm={() => {
          if (!pendingTransition) return;
          const next = pendingTransition;
          setPendingTransition(null);
          void executeStageMove(next.opp, next.targetStage);
        }}
        title={
          pendingTransition?.targetStage === "Won / Customer"
            ? `Mark Opportunity Won for ${pendingTransition?.opp.companyName}?`
            : `Mark Opportunity Lost for ${pendingTransition?.opp.companyName}?`
        }
        description={
          pendingTransition?.targetStage === "Won / Customer"
            ? "This preserves the canonical company, all contacts, activity history, follow-ups, and quotations, and promotes the company relationship to Active Customer without creating duplicates."
            : "This marks the opportunity as Lost while keeping all historical notes, contacts, and the company record preserved."
        }
        confirmLabel={
          pendingTransition?.targetStage === "Won / Customer"
            ? "Confirm Won & Promote Customer"
            : "Confirm Lost"
        }
        variant={pendingTransition?.targetStage === "Won / Customer" ? "info" : "danger"}
      />
    </div>
  );
}
