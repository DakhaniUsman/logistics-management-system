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
import { Badge } from "@/components/ui/badge";
import { FollowUpKanban } from "@/components/crm/followup-kanban";
import { CrmProfileDrawer, CrmProfileSelection } from "@/components/crm/crm-profile-drawer";
import { TableColumn } from "@/types/common";
import { Task, TaskPriority, TaskStatus } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { Plus, CheckCircle2, Kanban, ListChecks } from "lucide-react";
import { toast } from "sonner";

export default function TasksPage() {
  const { tasks, addTask, toggleTaskStatus } = useCrmStore();

  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [profileSelection, setProfileSelection] = useState<CrmProfileSelection | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState("pending");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assignee: "Dakhani Usman",
    dueDate: new Date().toISOString().split("T")[0],
    priority: "High" as TaskPriority,
    status: "Pending" as TaskStatus,
    relatedEntity: "Lead" as const,
    relatedEntityId: "LEAD-2026-001",
    relatedEntityName: "SunRise Solar Energy Corp",
  });

  const filteredTasks = tasks.filter((t) => {
    if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
    if (activeTab === "pending" && t.status === "Completed") return false;
    if (activeTab === "completed" && t.status !== "Completed") return false;
    return true;
  });

  const columns: TableColumn<Task>[] = [
    {
      key: "statusCheck",
      header: "Done",
      accessor: (task) => {
        const done = task.status === "Completed";
        return (
          <button
            type="button"
            onClick={() => {
              toggleTaskStatus(task.id);
              toast.success("Task status updated");
            }}
            aria-label={`Mark ${task.title} as ${done ? "pending" : "completed"}`}
            className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
              done
                ? "bg-[#15803D] border-[#15803D] text-white"
                : "border-[#CBD5E1] dark:border-slate-600 hover:border-[#2563EB]"
            }`}
          >
            {done && <CheckCircle2 className="w-3 h-3" />}
          </button>
        );
      },
    },
    {
      key: "title",
      header: "Follow-up",
      sortable: true,
      accessor: (task) => (
        <div className="max-w-sm">
          <div
            className={`font-medium ${
              task.status === "Completed"
                ? "line-through text-[#64748B] dark:text-slate-400"
                : "text-[#172033] dark:text-slate-100"
            }`}
          >
            {task.title}
          </div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400 truncate">{task.description}</div>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      sortable: true,
      accessor: (task) => (
        <Badge
          size="sm"
          variant={
            task.priority === "Urgent"
              ? "danger"
              : task.priority === "High"
              ? "warning"
              : task.priority === "Medium"
              ? "info"
              : "default"
          }
        >
          {task.priority}
        </Badge>
      ),
    },
    {
      key: "relatedEntityName",
      header: "Account",
      accessor: (task) => (
        <div>
          <div className="font-medium text-[#172033] dark:text-slate-200">{task.relatedEntityName}</div>
          <div className="text-[12px] text-[#64748B] dark:text-slate-400">
            {task.relatedEntity} ({task.relatedEntityId})
          </div>
        </div>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      accessor: (task) => (
        <span className="font-mono text-[12px] text-[#172033] dark:text-slate-300">{task.dueDate}</span>
      ),
    },
    {
      key: "assignee",
      header: "Assignee",
      accessor: (task) => <span className="text-[#64748B] dark:text-slate-400">{task.assignee}</span>,
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask = addTask(formData);
    toast.success(`Created follow-up task "${newTask.title}"`);
    setIsCreateOpen(false);
    setFormData({ ...formData, title: "", description: "" });
  };

  return (
    <PageContainer>
      <PageHeader
        title="Follow-ups & Tasks"
        subtitle="Manage commercial follow-ups, rate calls, and customer deadlines."
        breadcrumbs={[{ label: "Commercial", href: "/sales/crm" }, { label: "Follow-ups" }]}
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[9px] border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[12px] font-medium cursor-pointer transition-colors ${
                  viewMode === "kanban"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#64748B] dark:text-slate-300 hover:text-[#172033] dark:hover:text-slate-100"
                }`}
              >
                <Kanban className="w-3.5 h-3.5" /> Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[12px] font-medium cursor-pointer transition-colors ${
                  viewMode === "list"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#64748B] dark:text-slate-300 hover:text-[#172033] dark:hover:text-slate-100"
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" /> List
              </button>
            </div>
            {viewMode === "list" && (
              <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
                Create Task
              </Button>
            )}
          </div>
        }
      />

      {viewMode === "kanban" ? (
        <FollowUpKanban
          onOpenEntityProfile={(entityType, entityId) =>
            setProfileSelection({ entityType, entityId })
          }
        />
      ) : (
        <>
          <Tabs
            tabs={[
              {
                id: "pending",
                label: "Pending",
                count: tasks.filter((t) => t.status !== "Completed").length,
              },
              {
                id: "completed",
                label: "Completed",
                count: tasks.filter((t) => t.status === "Completed").length,
              },
              { id: "all", label: "All", count: tasks.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <DataTable
              data={filteredTasks}
              columns={columns}
              searchPlaceholder="Search tasks by title, account, or assignee..."
              searchKey={(t) => `${t.title} ${t.description} ${t.relatedEntityName} ${t.assignee}`}
              emptyMessage="No follow-up tasks found."
              filters={
                <Select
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
              }
            />
          </div>
        </>
      )}

      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Follow-up Task"
        description="Assign a commercial follow-up with due date and priority."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Task Title"
            required
            placeholder="e.g. Call Rahul Sharma regarding rate quotation"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
          <Input
            label="Description"
            required
            placeholder="Context, container specs, or rate notes..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
              options={[
                { label: "Urgent", value: "Urgent" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ]}
            />
            <Input
              label="Due Date"
              type="date"
              required
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />
          </div>
          <Input
            label="Related Account"
            required
            value={formData.relatedEntityName}
            onChange={(e) => setFormData({ ...formData, relatedEntityName: e.target.value })}
          />
          <Input
            label="Assignee"
            required
            value={formData.assignee}
            onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Task
            </Button>
          </div>
        </form>
      </Dialog>

      <CrmProfileDrawer
        selection={profileSelection}
        onClose={() => setProfileSelection(null)}
        onSwitchProfile={(next) => setProfileSelection(next)}
      />
    </PageContainer>
  );
}
