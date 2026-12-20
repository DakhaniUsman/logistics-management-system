"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CrmGlobalSearchBar } from "@/components/crm/crm-global-search";
import {
  CrmOverviewTab,
  CompanyDirectoryFilterIntent,
} from "@/components/crm/crm-overview-tab";
import { CompanyPipelineKanban } from "@/components/crm/company-pipeline-kanban";
import { MasterCompanyDirectory } from "@/components/crm/company-directory";
import {
  CompanyWorkspaceDialog,
  CompanyWorkspaceSelection,
} from "@/components/crm/company-workspace-dialog";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import {
  isSalesCrmActivity,
  normalizeFollowUpStatus,
} from "@/lib/crm/pipeline-helpers";
import {
  FOLLOW_UP_TYPES,
  FollowUpType,
  TaskPriority,
} from "@/types/crm";
import {
  Plus,
  Briefcase,
  CalendarClock,
  FileQuestion,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";

function UnifiedCompanyCrmInner() {
  const searchParams = useSearchParams();
  const {
    companies,
    contacts,
    leads,
    customers,
    followUps,
    activities,
    addFollowUp,
    completeFollowUp,
  } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";

  const [workspaceSelection, setWorkspaceSelection] = useState<CompanyWorkspaceSelection | null>(() => {
    const compId = searchParams.get("companyId");
    if (compId) return { companyId: compId };
    const legacyId = searchParams.get("profileId");
    if (legacyId) {
      const matchedLead = leads.find((l) => l.id === legacyId);
      const matchedCust = customers.find((c) => c.id === legacyId);
      const matchedComp = companies.find((co) => co.id === legacyId);
      const resolvedId = matchedComp?.id || matchedLead?.companyId || matchedCust?.companyId;
      if (resolvedId) return { companyId: resolvedId };
    }
    return null;
  });

  const [stageFilter, setStageFilter] = useState("ALL");
  const [relationshipFilter, setRelationshipFilter] = useState("ALL");
  const [followUpAlertFilter, setFollowUpAlertFilter] = useState<
    "ALL" | "DUE_TODAY" | "OVERDUE"
  >("ALL");

  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [isAddOppOpen, setIsAddOppOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const [fuForm, setFuForm] = useState({
    companyId: companies[0]?.id || "",
    contactId: "",
    title: "",
    followUpType: "Phone Call" as FollowUpType,
    description: "",
    dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    dueTime: "11:00",
    assignedEmployee: user.name || "Dakhani Usman",
    priority: "High" as TaskPriority,
  });

  const openCompanyWorkspace = (
    companyId: string,
    opts?: {
      initialTab?: "overview" | "contacts" | "opportunities" | "timeline" | "followups";
      highlightId?: string;
    }
  ) => {
    setWorkspaceSelection({
      companyId,
      initialTab: opts?.initialTab,
      highlightId: opts?.highlightId,
    });
  };

  const handleFilterDirectory = (intent: CompanyDirectoryFilterIntent) => {
    if (intent.relationshipStatus !== undefined) {
      setRelationshipFilter(intent.relationshipStatus);
    }
    if (intent.stage !== undefined) {
      setStageFilter(intent.stage);
    }
    if (intent.followUpAlert !== undefined) {
      setFollowUpAlertFilter(intent.followUpAlert);
    }
    const dirEl = document.getElementById("crm-company-directory");
    if (dirEl) {
      dirEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const today = new Date().toISOString().split("T")[0];
  const upcomingFollowUps = followUps
    .filter((f) => normalizeFollowUpStatus(f.column, f.dueDate, today) !== "Completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  const recentCrmActivities = activities.filter(isSalesCrmActivity).slice(0, 8);

  const selectedModalContacts = contacts.filter(
    (ct) => ct.companyId === fuForm.companyId && ct.status !== "Inactive"
  );

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const company = companies.find((c) => c.id === fuForm.companyId);
    if (!company || !fuForm.description.trim()) return;
    const contact = selectedModalContacts.find((c) => c.id === fuForm.contactId);
    const res = await addFollowUp({
      title: fuForm.title.trim() || `${fuForm.followUpType} — ${company.companyName}`,
      relatedEntity: "Company",
      relatedEntityId: company.id,
      contactId: contact?.id,
      contactName: contact ? `${contact.firstName} ${contact.lastName}` : undefined,
      followUpType: fuForm.followUpType,
      description: fuForm.description.trim(),
      dueDate: fuForm.dueDate,
      dueTime: fuForm.dueTime,
      assignedEmployee: fuForm.assignedEmployee,
      priority: fuForm.priority,
      actor: user.name,
    });
    if (!res.ok) {
      toast.error(res.error || "Unable to schedule follow-up");
      return;
    }
    toast.success(`Follow-up scheduled for ${company.companyName}`);
    setIsScheduleOpen(false);
    setFuForm({ ...fuForm, title: "", description: "" });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 1. HEADER + GLOBAL CRM SEARCH BAR */}
      <div className="space-y-4">
        <PageHeader
          title="CRM | Company Relationship Management"
          subtitle="Manage prospective companies, commercial opportunities, contacts, customers, follow-ups, and conversations in one canonical workspace."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {!isViewer && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Plus}
                    className="rounded-[9px]"
                    onClick={() => setIsAddCompanyOpen(true)}
                  >
                    Add Company
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Briefcase}
                    className="rounded-[9px]"
                    onClick={() => setIsAddOppOpen(true)}
                  >
                    Add Opportunity
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={CalendarClock}
                    className="rounded-[9px]"
                    onClick={() => {
                      if (!fuForm.companyId && companies[0]) {
                        setFuForm((f) => ({ ...f, companyId: companies[0].id }));
                      }
                      setIsScheduleOpen(true);
                    }}
                  >
                    Schedule Follow-up
                  </Button>
                </>
              )}
              <Link href="/sales/enquiries">
                <Button variant="outline" size="sm" icon={FileQuestion} className="rounded-[9px]">
                  Enquiries
                </Button>
              </Link>
            </div>
          }
        />

        <CrmGlobalSearchBar onSelectTarget={(sel) => setWorkspaceSelection(sel)} />
      </div>

      {/* 2. SIMPLIFIED CRM OVERVIEW (Clicking any card filters the Master Company Directory) */}
      <section aria-label="CRM Overview Metrics">
        <CrmOverviewTab onFilterDirectory={handleFilterDirectory} />
      </section>

      {/* 3. ONE UNIFIED COMPANY PIPELINE KANBAN */}
      <section id="crm-pipeline" className="scroll-mt-20 space-y-4">
        <SectionHeader
          title="Unified Company Pipeline"
          description="Track every company opportunity across the sales journey. Drag cards to update stages or click any card to open the full company relationship workspace."
          actions={
            <Badge variant="info" size="sm">
              {leads.length} opportunities across {companies.length} companies
            </Badge>
          }
        />
        <CompanyPipelineKanban
          onOpenCompany={openCompanyWorkspace}
          externalCreateTrigger={isAddOppOpen}
          onCloseExternalCreate={() => setIsAddOppOpen(false)}
        />
      </section>

      {/* 4. MASTER COMPANY DIRECTORY */}
      <section id="crm-company-directory" className="scroll-mt-20 space-y-4">
        <SectionHeader
          title="Master Company Directory"
          description="One canonical record per organization spanning prospects, opportunities, active customers, and archived relationships."
          actions={
            <Badge variant="default" size="sm">
              {companies.length} canonical companies
            </Badge>
          }
        />
        <MasterCompanyDirectory
          stageFilter={stageFilter}
          onStageFilterChange={setStageFilter}
          relationshipFilter={relationshipFilter}
          onRelationshipFilterChange={setRelationshipFilter}
          followUpAlertFilter={followUpAlertFilter}
          onFollowUpAlertFilterChange={setFollowUpAlertFilter}
          onOpenCompany={(companyId) => openCompanyWorkspace(companyId)}
          externalAddOpen={isAddCompanyOpen}
          onCloseExternalAdd={() => setIsAddCompanyOpen(false)}
        />
      </section>

      {/* 5. UPCOMING FOLLOW-UPS & RECENT CRM ACTIVITY */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <SectionHeader
            title="Upcoming Follow-ups"
            description="Next company-linked follow-up actions across the team."
            actions={
              <Link
                href="/sales/tasks"
                className="text-[12px] font-medium text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                All Follow-ups <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] divide-y divide-[#E2E8F0] dark:divide-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            {upcomingFollowUps.map((f) => {
              const effStatus = normalizeFollowUpStatus(f.column, f.dueDate, today);
              const isOverdue = effStatus === "Overdue";
              const targetCompany =
                companies.find(
                  (co) =>
                    co.id === f.companyId ||
                    co.companyName.toLowerCase() === f.companyName.toLowerCase()
                )?.id || f.companyId || "";

              return (
                <div
                  key={f.id}
                  onClick={() => {
                    if (targetCompany) {
                      openCompanyWorkspace(targetCompany, {
                        initialTab: "followups",
                        highlightId: f.id,
                      });
                    }
                  }}
                  className="p-3.5 flex items-center justify-between gap-3 text-[12px] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="info" size="sm">{f.followUpType}</Badge>
                      <StatusBadge status={effStatus} />
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-red-400 font-semibold text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Overdue ({f.dueDate})
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-[#172033] dark:text-slate-100 truncate">
                      {f.companyName} — {f.title || f.description}
                    </p>
                    <p className="text-[#64748B] dark:text-slate-400 truncate">
                      {f.contactName || f.relatedEntityName} • Due {f.dueDate}{f.dueTime ? ` ${f.dueTime}` : ""} • {f.assignedEmployee}
                    </p>
                  </div>

                  {!isViewer && (
                    <Button
                      variant="outline"
                      size="xs"
                      icon={CheckCircle2}
                      className="rounded-[9px] shrink-0"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const res = await completeFollowUp(f.id, user.name);
                        if (!res.ok) return toast.error(res.error);
                        toast.success("Follow-up completed & logged to company timeline");
                      }}
                    >
                      Complete
                    </Button>
                  )}
                </div>
              );
            })}
            {upcomingFollowUps.length === 0 && (
              <p className="p-8 text-center text-[13px] text-[#64748B] dark:text-slate-400">
                No pending follow-ups scheduled.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <SectionHeader
            title="Recent CRM Activity"
            description="Latest company conversations, stage transitions, quotations, and follow-up milestones."
            actions={
              <Link
                href="/sales/activities"
                className="text-[12px] font-medium text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                Full Log <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] divide-y divide-[#E2E8F0] dark:divide-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
            {recentCrmActivities.map((act) => {
              const targetCompany =
                act.companyId ||
                companies.find(
                  (co) => co.companyName.toLowerCase() === act.relatedEntityName.toLowerCase()
                )?.id ||
                "";

              return (
                <div
                  key={act.id}
                  onClick={() => {
                    if (targetCompany) {
                      openCompanyWorkspace(targetCompany, {
                        initialTab: "timeline",
                        highlightId: act.id,
                      });
                    }
                  }}
                  className="p-3.5 text-[12px] space-y-1 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={act.type === "Conversion" ? "success" : "info"} size="sm">
                      {act.type}
                    </Badge>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {act.createdAt}
                    </span>
                  </div>
                  <p className="font-semibold text-[#172033] dark:text-slate-100">{act.title}</p>
                  <p className="text-[#64748B] dark:text-slate-400 line-clamp-1">{act.description}</p>
                  <p className="text-[11px] text-[#94A3B8] dark:text-slate-500">
                    {act.relatedEntityName} • {act.assignedTo}
                  </p>
                </div>
              );
            })}
            {recentCrmActivities.length === 0 && (
              <p className="p-8 text-center text-[13px] text-[#64748B] dark:text-slate-400">
                No CRM activities logged yet.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Schedule Follow-up Centered Modal */}
      <Dialog
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        title="Schedule Company Follow-up"
        description="Assign a company-linked follow-up action and synchronize with the relationship timeline."
        size="standard"
      >
        <form onSubmit={handleScheduleFollowUp} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Canonical Company *"
              value={fuForm.companyId}
              onChange={(e) => setFuForm({ ...fuForm, companyId: e.target.value, contactId: "" })}
              options={companies.map((c) => ({
                label: c.companyName,
                value: c.id,
              }))}
            />
            <Select
              label="Related Contact"
              value={fuForm.contactId}
              onChange={(e) => setFuForm({ ...fuForm, contactId: e.target.value })}
              options={[
                { label: "Primary Contact", value: "" },
                ...selectedModalContacts.map((ct) => ({
                  label: `${ct.firstName} ${ct.lastName} (${ct.designation})`,
                  value: ct.id,
                })),
              ]}
            />
          </div>

          <Input
            label="Follow-up Title *"
            placeholder="FCL Contract Tariff Follow-up"
            value={fuForm.title}
            onChange={(e) => setFuForm({ ...fuForm, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Follow-up Type"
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
            <Input
              label="Due Time"
              type="time"
              value={fuForm.dueTime}
              onChange={(e) => setFuForm({ ...fuForm, dueTime: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Assigned Employee *"
              value={fuForm.assignedEmployee}
              onChange={(e) => setFuForm({ ...fuForm, assignedEmployee: e.target.value })}
              required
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
            placeholder="Confirm Q1 ocean container volumes and send final rate sheet"
            value={fuForm.description}
            onChange={(e) => setFuForm({ ...fuForm, description: e.target.value })}
            required
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsScheduleOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Schedule Follow-up
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Canonical Company Relationship Workspace Centered Modal */}
      <CompanyWorkspaceDialog
        selection={workspaceSelection}
        onClose={() => setWorkspaceSelection(null)}
      />
    </div>
  );
}

export default function UnifiedCrmWorkspacePage() {
  return (
    <Suspense fallback={null}>
      <UnifiedCompanyCrmInner />
    </Suspense>
  );
}
