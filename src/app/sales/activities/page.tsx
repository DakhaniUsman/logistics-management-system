"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { TableColumn } from "@/types/common";
import { Activity, ActivityType } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { isSalesCrmActivity } from "@/lib/crm/pipeline-helpers";
import { Plus, Phone, Mail, Users, Clock, FileText } from "lucide-react";
import { toast } from "sonner";

export default function ActivitiesPage() {
  const { activities, leads, addActivity, updateActivityStatus } = useCrmStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState("all");

  const [formData, setFormData] = useState({
    type: "Call" as ActivityType,
    title: "",
    description: "",
    relatedEntity: "Lead" as const,
    relatedEntityId: leads[0]?.id || "LEAD-2026-001",
    relatedEntityName: leads[0]?.companyName || "SunRise Solar Energy Corp",
    assignedTo: "Dakhani Usman",
    dueDate: new Date().toISOString().split("T")[0],
    status: "Upcoming" as const,
  });

  const salesActivities = activities.filter(isSalesCrmActivity);

  const filteredActivities = salesActivities.filter((a) => {
    if (typeFilter !== "ALL" && a.type !== typeFilter) return false;
    if (activeTab === "pending" && a.status === "Completed") return false;
    if (activeTab === "completed" && a.status !== "Completed") return false;
    return true;
  });

  const columns: TableColumn<Activity>[] = [
    {
      key: "type",
      header: "Type",
      sortable: true,
      accessor: (act) => (
        <Badge variant="secondary" className="gap-1.5">
          {act.type === "Call" && <Phone className="w-3 h-3" />}
          {act.type === "Email" && <Mail className="w-3 h-3" />}
          {act.type === "Meeting" && <Users className="w-3 h-3" />}
          {act.type === "Follow-up" && <Clock className="w-3 h-3" />}
          {(act.type === "Note" || act.type === "Stage Change" || act.type === "Conversion" || act.type === "Quotation") && (
            <FileText className="w-3 h-3" />
          )}
          <span>{act.type}</span>
        </Badge>
      ),
    },
    {
      key: "title",
      header: "Activity",
      accessor: (act) => (
        <div className="max-w-xs">
          <div className="font-medium text-[#172033] dark:text-slate-100 truncate">{act.title}</div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">{act.description}</div>
        </div>
      ),
    },
    {
      key: "relatedEntityName",
      header: "Account",
      accessor: (act) => (
        <div>
          <div className="font-medium text-[#172033] dark:text-slate-200">{act.relatedEntityName}</div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400">
            {act.relatedEntity} ({act.relatedEntityId})
          </div>
        </div>
      ),
    },
    {
      key: "assignedTo",
      header: "Owner",
      accessor: (act) => <span className="text-[#64748B] dark:text-slate-400">{act.assignedTo}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (act) => <StatusBadge status={act.status} />,
    },
    {
      key: "actions",
      header: "Action",
      accessor: (act) => (
        <Button
          variant={act.status === "Completed" ? "ghost" : "outline"}
          size="xs"
          disabled={act.status === "Completed"}
          onClick={() => {
            updateActivityStatus(act.id, "Completed");
            toast.success("Activity marked as completed");
          }}
        >
          {act.status === "Completed" ? "Completed" : "Mark Complete"}
        </Button>
      ),
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newAct = addActivity({ ...formData, domain: "crm" });
    toast.success(`Logged ${newAct.type} activity for ${newAct.relatedEntityName}`);
    setIsCreateOpen(false);
    setFormData({ ...formData, title: "", description: "" });
  };

  return (
    <PageContainer>
      <PageHeader
        title="Activities"
        subtitle="Log and track calls, meetings, emails, and account interactions."
        breadcrumbs={[{ label: "Commercial", href: "/sales/crm" }, { label: "Activities" }]}
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
            Log Activity
          </Button>
        }
      />

      <Tabs
        tabs={[
          { id: "all", label: "All Activities", count: salesActivities.length },
          {
            id: "pending",
            label: "Open",
            count: salesActivities.filter((a) => a.status !== "Completed").length,
          },
          {
            id: "completed",
            label: "Completed",
            count: salesActivities.filter((a) => a.status === "Completed").length,
          },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <DataTable
          data={filteredActivities}
          columns={columns}
          searchPlaceholder="Search activities by title, account, or owner..."
          searchKey={(a) => `${a.title} ${a.description} ${a.relatedEntityName} ${a.assignedTo}`}
          emptyMessage="No activities found."
          filters={
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { label: "All Types", value: "ALL" },
                { label: "Call", value: "Call" },
                { label: "Email", value: "Email" },
                { label: "Meeting", value: "Meeting" },
                { label: "Follow-up", value: "Follow-up" },
                { label: "Note", value: "Note" },
              ]}
            />
          }
        />
      </div>

      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Log Activity"
        description="Record a call, meeting, or email interaction."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Select
            label="Activity Type"
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as ActivityType })}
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
            placeholder="e.g. Q3 Rate Negotiation Meeting"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
          <Input
            label="Description"
            required
            placeholder="Key discussion points..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <Input
            label="Related Account"
            required
            value={formData.relatedEntityName}
            onChange={(e) => setFormData({ ...formData, relatedEntityName: e.target.value })}
          />
          <Input
            label="Assigned To"
            required
            value={formData.assignedTo}
            onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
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
