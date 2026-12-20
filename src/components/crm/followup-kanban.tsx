"use client";

import React, { useMemo, useState } from "react";
import {
  FOLLOW_UP_COLUMNS,
  FOLLOW_UP_TYPES,
  FollowUpColumn,
  FollowUpItem,
  FollowUpType,
  TaskPriority,
} from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import { useGSTStore } from "@/store/use-gst-store";
import {
  getEffectiveFollowUpColumn,
  getFollowUpsForCustomer,
  getFollowUpsForLead,
  isFollowUpOverdue,
} from "@/lib/crm/pipeline-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Search,
  CheckCircle2,
  CalendarClock,
  AlertTriangle,
  Phone,
  Mail,
  MessageSquare,
  Users,
  FileSpreadsheet,
  Clock,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";

interface FollowUpKanbanProps {
  onOpenEntityProfile?: (entityType: "Lead" | "Customer" | "Company", entityId: string) => void;
  externalScheduleTrigger?: boolean;
  onCloseExternalSchedule?: () => void;
}

export function FollowUpKanban({
  onOpenEntityProfile,
  externalScheduleTrigger,
  onCloseExternalSchedule,
}: FollowUpKanbanProps) {
  const {
    leads,
    customers,
    followUps,
    addFollowUp,
    moveFollowUpColumn,
    completeFollowUp,
    rescheduleFollowUp,
    reassignFollowUp,
    addFollowUpNote,
  } = useCrmStore();
  const { user } = useAppStore();
  const { currentRole } = useGSTStore();
  const canEdit = currentRole !== "Viewer";

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [dueDateFilter, setDueDateFilter] = useState("");
  // Filter by Lead OR Customer using Single Source of Truth selectors
  const [entityFilter, setEntityFilter] = useState<string>("ALL");

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<FollowUpColumn | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const createModalOpen = isCreateOpen || Boolean(externalScheduleTrigger);
  const closeCreateModal = () => {
    setIsCreateOpen(false);
    onCloseExternalSchedule?.();
  };

  const [activeFollowUp, setActiveFollowUp] = useState<FollowUpItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [reassignName, setReassignName] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const [createForm, setCreateForm] = useState({
    relatedEntity: "Lead" as "Lead" | "Customer",
    relatedEntityId: leads[0]?.id || "",
    followUpType: "Phone Call" as FollowUpType,
    description: "",
    dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    assignedEmployee: user.name || "Dakhani Usman",
    priority: "High" as TaskPriority,
  });

  const today = new Date().toISOString().split("T")[0];

  const assignees = useMemo(
    () => Array.from(new Set(followUps.map((f) => f.assignedEmployee).filter(Boolean))),
    [followUps]
  );

  // Build entity-scoped base using real relationship selectors (prevents zero-match bug)
  const entityScopedFollowUps = useMemo(() => {
    if (entityFilter === "ALL") return followUps;
    if (entityFilter.startsWith("LEAD:")) {
      const leadId = entityFilter.slice(5);
      const lead = leads.find((l) => l.id === leadId);
      return lead ? getFollowUpsForLead(followUps, lead) : [];
    }
    if (entityFilter.startsWith("CUST:")) {
      const custId = entityFilter.slice(5);
      const cust = customers.find((c) => c.id === custId);
      return cust ? getFollowUpsForCustomer(followUps, cust) : [];
    }
    return followUps;
  }, [followUps, entityFilter, leads, customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entityScopedFollowUps.filter((f) => {
      if (typeFilter !== "ALL" && f.followUpType !== typeFilter) return false;
      if (assigneeFilter !== "ALL" && f.assignedEmployee !== assigneeFilter) return false;
      if (dueDateFilter && f.dueDate > dueDateFilter) return false;
      if (q) {
        return (
          f.companyName.toLowerCase().includes(q) ||
          f.relatedEntityName.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [entityScopedFollowUps, search, typeFilter, assigneeFilter, dueDateFilter]);

  const executeColumnTransition = async (item: FollowUpItem, col: FollowUpColumn) => {
    if (!canEdit) {
      toast.error("Viewer role has read-only access.");
      return;
    }
    if (item.column === col) return;

    setMovingId(item.id);
    const res = await moveFollowUpColumn(item.id, col, user.name);
    setMovingId(null);

    if (!res.ok) {
      toast.error(res.error || "Could not persist follow-up move — reverted.");
      return;
    }
    toast.success(`Follow-up moved to "${col}"`);
  };

  const handleDropToCol = async (e: React.DragEvent, col: FollowUpColumn) => {
    e.preventDefault();
    setDropCol(null);
    const transferredId = e.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    if (!transferredId) return;

    const target = followUps.find((f) => f.id === transferredId);
    if (!target) return;
    await executeColumnTransition(target, col);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.relatedEntityId || !createForm.description.trim()) {
      return toast.error("Select a Lead or Customer and enter a follow-up description.");
    }
    const res = await addFollowUp({
      relatedEntity: createForm.relatedEntity,
      relatedEntityId: createForm.relatedEntityId,
      followUpType: createForm.followUpType,
      description: createForm.description.trim(),
      dueDate: createForm.dueDate,
      assignedEmployee: createForm.assignedEmployee,
      priority: createForm.priority,
      actor: user.name,
    });
    if (!res.ok) {
      toast.error(res.error || "Failed to save follow-up");
      return;
    }
    toast.success("Follow-up scheduled & synchronized across CRM");
    closeCreateModal();
    setCreateForm({ ...createForm, description: "" });
  };

  const renderTypeIcon = (type: FollowUpType) => {
    switch (type) {
      case "Phone Call":
        return <Phone className="w-3 h-3" />;
      case "Email":
        return <Mail className="w-3 h-3" />;
      case "WhatsApp":
        return <MessageSquare className="w-3 h-3" />;
      case "Meeting":
        return <Users className="w-3 h-3" />;
      case "Send Quotation":
        return <FileSpreadsheet className="w-3 h-3" />;
      default:
        return <Clock className="w-3 h-3" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[190px] max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contact, company, note..."
              className="w-full h-9 pl-9 pr-3 text-[13px] bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 rounded-[9px] outline-none focus:border-[#2563EB] text-[#172033] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400"
            />
          </div>

          <Select
            aria-label="Filter follow-ups by Related Lead or Customer"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            options={[
              { label: `All Leads & Customers (${followUps.length})`, value: "ALL" },
              ...leads.map((l) => ({
                label: `Lead: ${l.companyName} (${getFollowUpsForLead(followUps, l).length})`,
                value: `LEAD:${l.id}`,
              })),
              ...customers.map((c) => ({
                label: `Customer: ${c.companyName} (${getFollowUpsForCustomer(followUps, c).length})`,
                value: `CUST:${c.id}`,
              })),
            ]}
          />

          <Select
            aria-label="Filter by Follow-up Type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { label: "All Types", value: "ALL" },
              ...FOLLOW_UP_TYPES.map((t) => ({ label: t, value: t })),
            ]}
          />

          <Select
            aria-label="Filter by Assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            options={[
              { label: "All Assignees", value: "ALL" },
              ...assignees.map((a) => ({ label: a, value: a })),
            ]}
          />

          <input
            type="date"
            aria-label="Due on or before"
            title="Filter due on or before date"
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
            className="h-9 px-2.5 text-[12px] rounded-[9px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#172033] dark:text-slate-100 outline-none focus:border-[#2563EB]"
          />
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          disabled={!canEdit}
          className="rounded-[9px]"
          onClick={() => setIsCreateOpen(true)}
        >
          Schedule Follow-up
        </Button>
      </div>

      {/* Horizontal 6-column Follow-up Kanban */}
      <div className="overflow-x-auto pb-3 -mx-1 px-1">
        <div className="inline-flex gap-3.5 items-start min-w-full">
          {FOLLOW_UP_COLUMNS.map((col) => {
            const items = filtered.filter((f) => getEffectiveFollowUpColumn(f, today) === col.id);
            const isDrop = dropCol === col.id;

            const dotClass =
              col.tone === "success"
                ? "bg-[#15803D]"
                : col.tone === "danger"
                ? "bg-[#B91C1C]"
                : col.tone === "warning"
                ? "bg-[#B45309]"
                : col.tone === "info"
                ? "bg-[#2563EB]"
                : "bg-[#64748B]";

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropCol !== col.id) setDropCol(col.id);
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDropCol(col.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDropCol(null);
                  }
                }}
                onDrop={(e) => handleDropToCol(e, col.id)}
                className={`w-[285px] shrink-0 rounded-2xl border p-3 flex flex-col gap-2.5 min-h-[410px] transition-colors ${
                  isDrop
                    ? "border-[#2563EB] bg-[#EFF6FF]/75 dark:border-blue-500 dark:bg-blue-950/35 ring-2 ring-[#2563EB]/20"
                    : "border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50"
                }`}
              >
                <div className="px-1 py-1 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                    <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                      {col.label}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200 tabular-nums">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {items.map((item) => {
                    const overdue = isFollowUpOverdue(item.dueDate, item.column, today);
                    const isDraggingThis = draggedId === item.id;
                    return (
                      <div
                        key={item.id}
                        draggable={canEdit}
                        onDragStart={(e) => {
                          if (!canEdit) {
                            e.preventDefault();
                            return;
                          }
                          e.dataTransfer.setData("text/plain", item.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDraggedId(item.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDropCol(null);
                        }}
                        onClick={() => {
                          setActiveFollowUp(item);
                          setRescheduleDate(item.dueDate);
                          setReassignName(item.assignedEmployee);
                          setNoteInput("");
                        }}
                        className={`bg-white dark:bg-slate-900 rounded-[14px] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] border cursor-grab active:cursor-grabbing transition-all space-y-2 ${
                          overdue
                            ? "border-[#FECACA] dark:border-rose-900/80"
                            : "border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/60"
                        } ${isDraggingThis ? "opacity-50 scale-[0.98] ring-2 ring-[#2563EB]/40" : ""} ${
                          movingId === item.id ? "opacity-70" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#172033] dark:text-slate-100 truncate">
                              {item.relatedEntityName}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                              {item.companyName}
                            </p>
                          </div>
                          {canEdit && (
                            <GripVertical className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          )}
                        </div>

                        <p className="text-[12px] text-[#475569] dark:text-slate-300 line-clamp-2">
                          {item.description}
                        </p>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="info" size="sm" className="gap-1">
                            {renderTypeIcon(item.followUpType)}
                            {item.followUpType}
                          </Badge>
                          {overdue && (
                            <Badge variant="danger" size="sm" className="gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" /> Overdue
                            </Badge>
                          )}
                          {item.relatedLeadStage && (
                            <Badge variant="default" size="sm">
                              {item.relatedLeadStage}
                            </Badge>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#F1F5F9] dark:border-slate-800/80 flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                          <span className="truncate">{item.assignedEmployee}</span>
                          <span
                            className={`font-mono font-medium ${
                              overdue
                                ? "text-[#B91C1C] dark:text-red-400"
                                : "text-[#172033] dark:text-slate-200"
                            }`}
                          >
                            {item.dueDate} ({item.priority})
                          </span>
                        </div>

                        {canEdit && (
                          <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                            <select
                              aria-label={`Change follow-up status for ${item.companyName}`}
                              value={col.id}
                              onChange={(e) =>
                                executeColumnTransition(item, e.target.value as FollowUpColumn)
                              }
                              className="w-full h-7 px-2 text-[11px] rounded-[7px] border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 text-[#172033] dark:text-slate-200 outline-none focus:border-[#2563EB]"
                            >
                              {FOLLOW_UP_COLUMNS.map((c) => (
                                <option
                                  key={c.id}
                                  value={c.id}
                                  className="bg-white dark:bg-slate-900"
                                >
                                  Status: {c.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {items.length === 0 && (
                    <div className="py-10 px-3 text-center text-[12px] text-[#64748B] dark:text-slate-500 border border-dashed border-[#E2E8F0] dark:border-slate-800 rounded-[12px]">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Follow-up Global Modal */}
      <Dialog
        isOpen={createModalOpen}
        onClose={closeCreateModal}
        title="Schedule Follow-up"
        description="Assign and link a follow-up directly to an existing Lead or Customer."
        size="standard"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Record Type"
              value={createForm.relatedEntity}
              onChange={(e) => {
                const entityType = e.target.value as "Lead" | "Customer";
                setCreateForm({
                  ...createForm,
                  relatedEntity: entityType,
                  relatedEntityId:
                    entityType === "Lead" ? leads[0]?.id || "" : customers[0]?.id || "",
                });
              }}
              options={[
                { label: "Lead", value: "Lead" },
                { label: "Customer", value: "Customer" },
              ]}
            />
            <Select
              label={createForm.relatedEntity === "Lead" ? "Select Lead *" : "Select Customer *"}
              value={createForm.relatedEntityId}
              onChange={(e) =>
                setCreateForm({ ...createForm, relatedEntityId: e.target.value })
              }
              options={
                createForm.relatedEntity === "Lead"
                  ? leads.map((l) => ({ label: `${l.companyName} (${l.contactName})`, value: l.id }))
                  : customers.map((c) => ({ label: `${c.companyName} (${c.customerNumber})`, value: c.id }))
              }
            />
            <Select
              label="Follow-up Type *"
              value={createForm.followUpType}
              onChange={(e) =>
                setCreateForm({ ...createForm, followUpType: e.target.value as FollowUpType })
              }
              options={FOLLOW_UP_TYPES.map((t) => ({ label: t, value: t }))}
            />
            <Select
              label="Priority"
              value={createForm.priority}
              onChange={(e) =>
                setCreateForm({ ...createForm, priority: e.target.value as TaskPriority })
              }
              options={[
                { label: "Low", value: "Low" },
                { label: "Medium", value: "Medium" },
                { label: "High", value: "High" },
                { label: "Urgent", value: "Urgent" },
              ]}
            />
            <Input
              label="Due Date *"
              type="date"
              value={createForm.dueDate}
              onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
              required
            />
            <Input
              label="Assigned Employee *"
              value={createForm.assignedEmployee}
              onChange={(e) =>
                setCreateForm({ ...createForm, assignedEmployee: e.target.value })
              }
              required
            />
          </div>

          <Input
            label="Follow-up Description *"
            value={createForm.description}
            onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            placeholder="Confirm FCL freight schedule and quotation feedback"
            required
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={closeCreateModal}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Schedule Follow-up
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Follow-up Inspection Global Modal */}
      <Dialog
        isOpen={Boolean(activeFollowUp)}
        onClose={() => setActiveFollowUp(null)}
        title={`Follow-up: ${activeFollowUp?.companyName || ""}`}
        size="standard"
      >
        {activeFollowUp && (
          <div className="space-y-4 text-[13px]">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-semibold text-[#172033] dark:text-slate-100">
                  {activeFollowUp.relatedEntityName} ({activeFollowUp.relatedEntity})
                </span>
                <Badge variant="info">{activeFollowUp.followUpType}</Badge>
              </div>
              <p className="text-[#475569] dark:text-slate-300">{activeFollowUp.description}</p>
              {onOpenEntityProfile && (
                <button
                  type="button"
                  onClick={() => {
                    const targetType = activeFollowUp.relatedEntity;
                    const targetId = activeFollowUp.relatedEntityId;
                    setActiveFollowUp(null);
                    onOpenEntityProfile(targetType, targetId);
                  }}
                  className="text-[12px] font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Open {activeFollowUp.relatedEntity} Profile →
                </button>
              )}
            </div>

            {canEdit && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-end gap-2">
                  <Input
                    label="Reschedule Due Date"
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    icon={CalendarClock}
                    onClick={async () => {
                      const res = await rescheduleFollowUp(activeFollowUp.id, rescheduleDate, user.name);
                      if (!res.ok) return toast.error(res.error);
                      toast.success(`Rescheduled to ${rescheduleDate}`);
                      setActiveFollowUp(null);
                    }}
                  >
                    Save
                  </Button>
                </div>

                <div className="flex items-end gap-2">
                  <Input
                    label="Reassign Employee"
                    value={reassignName}
                    onChange={(e) => setReassignName(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const res = await reassignFollowUp(activeFollowUp.id, reassignName, user.name);
                      if (!res.ok) return toast.error(res.error);
                      toast.success(`Assigned to ${reassignName}`);
                      setActiveFollowUp(null);
                    }}
                  >
                    Assign
                  </Button>
                </div>
              </div>
            )}

            {canEdit && (
              <div className="flex items-end gap-2">
                <Input
                  label="Add Follow-up Note"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Customer requested revised port-to-door quote..."
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addFollowUpNote(activeFollowUp.id, noteInput, user.name);
                    toast.success("Note recorded");
                    setNoteInput("");
                  }}
                >
                  Add Note
                </Button>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[12px] font-semibold text-[#64748B] dark:text-slate-400 block">
                Follow-up History ({activeFollowUp.history.length})
              </span>
              <div className="max-h-36 overflow-y-auto space-y-1.5 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-2.5 text-[12px]">
                {activeFollowUp.history.map((h) => (
                  <div key={h.id} className="flex justify-between gap-2">
                    <span>
                      <strong className="text-[#172033] dark:text-slate-100">{h.action}</strong>
                      {h.note ? ` — ${h.note}` : ""} ({h.actor})
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] shrink-0">
                      {h.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              {canEdit && activeFollowUp.column !== "Completed" ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={CheckCircle2}
                  onClick={async () => {
                    const res = await completeFollowUp(activeFollowUp.id, user.name, noteInput || undefined);
                    if (!res.ok) return toast.error(res.error);
                    toast.success("Follow-up completed & logged to CRM timeline");
                    setActiveFollowUp(null);
                  }}
                >
                  Mark Completed
                </Button>
              ) : (
                <span className="text-[12px] text-[#15803D] dark:text-emerald-400 font-medium">
                  Completed {activeFollowUp.completedAt || ""}
                </span>
              )}
              <Button variant="outline" size="sm" onClick={() => setActiveFollowUp(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
