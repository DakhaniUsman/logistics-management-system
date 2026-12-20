"use client";

import React, { useMemo, useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import {
  buildCompanyDirectoryRow,
  CompanyDirectoryRow,
} from "@/lib/crm/company-crm";
import {
  getFollowUpsForCompany,
  normalizeFollowUpStatus,
} from "@/lib/crm/pipeline-helpers";
import { Company, CompanyRelationshipStatus } from "@/types/crm";
import { TableColumn } from "@/types/common";
import { formatCurrency } from "@/lib/utils";
import {
  Plus,
  Pencil,
  Archive,
  Download,
  Columns3,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";

type OptionalColumnKey =
  | "phone"
  | "email"
  | "industry"
  | "lastInteraction"
  | "nextFollowUp";

interface MasterCompanyDirectoryProps {
  stageFilter: string;
  onStageFilterChange: (stage: string) => void;
  relationshipFilter: string;
  onRelationshipFilterChange: (status: string) => void;
  followUpAlertFilter: "ALL" | "DUE_TODAY" | "OVERDUE";
  onFollowUpAlertFilterChange: (val: "ALL" | "DUE_TODAY" | "OVERDUE") => void;
  onOpenCompany: (companyId: string) => void;
  externalAddOpen?: boolean;
  onCloseExternalAdd?: () => void;
}

const RELATIONSHIP_STATUS_OPTIONS: Array<{
  label: string;
  value: CompanyRelationshipStatus;
}> = [
  { label: "Prospect", value: "Prospect" },
  { label: "Active Customer", value: "Active Customer" },
  { label: "Inactive Customer", value: "Inactive Customer" },
  { label: "Former Customer", value: "Former Customer" },
  { label: "Archived", value: "Archived" },
];

export function MasterCompanyDirectory({
  stageFilter,
  onStageFilterChange,
  relationshipFilter,
  onRelationshipFilterChange,
  followUpAlertFilter,
  onFollowUpAlertFilterChange,
  onOpenCompany,
  externalAddOpen = false,
  onCloseExternalAdd,
}: MasterCompanyDirectoryProps) {
  const {
    companies,
    contacts,
    leads,
    customers,
    followUps,
    activities,
    pipelineStages,
    addCompany,
    saveCompanyProfile,
    archiveCompany,
  } = useCrmStore();
  const { user } = useAppStore();
  const isViewer = user.role === "Viewer";

  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [industryFilter, setIndustryFilter] = useState("ALL");
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<OptionalColumnKey, boolean>>({
    phone: true,
    email: false,
    industry: true,
    lastInteraction: false,
    nextFollowUp: true,
  });

  const [internalAddOpen, setInternalAddOpen] = useState(false);
  const isAddOpen = internalAddOpen || externalAddOpen;
  const closeAddModal = () => {
    setInternalAddOpen(false);
    onCloseExternalAdd?.();
  };

  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [archivingCompany, setArchivingCompany] = useState<Company | null>(null);

  const [addForm, setAddForm] = useState({
    companyName: "",
    industry: "Automotive & Manufacturing",
    website: "",
    email: "",
    phone: "",
    address: "",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    taxId: "",
    primaryContactName: "",
    relationshipStatus: "Prospect" as CompanyRelationshipStatus,
    owner: user.name || "Dakhani Usman",
    notes: "",
  });

  const [editForm, setEditForm] = useState({
    companyName: "",
    industry: "",
    website: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    taxId: "",
    owner: "",
    relationshipStatus: "Prospect" as CompanyRelationshipStatus,
    notes: "",
  });

  const today = new Date().toISOString().split("T")[0];

  const rows: CompanyDirectoryRow[] = useMemo(() => {
    return companies.map((company) =>
      buildCompanyDirectoryRow({
        company,
        contacts,
        leads,
        customers,
        followUps,
        activities,
      })
    );
  }, [companies, contacts, leads, customers, followUps, activities]);

  const owners = useMemo(
    () => Array.from(new Set(rows.map((r) => r.assignedSalesperson).filter(Boolean))),
    [rows]
  );

  const industries = useMemo(
    () => Array.from(new Set(rows.map((r) => r.industry).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (relationshipFilter === "ALL") {
        if (row.relationshipStatus === "Archived") return false;
      } else if (row.relationshipStatus !== relationshipFilter) {
        return false;
      }

      if (stageFilter === "OPEN") {
        if (
          row.relationshipStage === "Won / Customer" ||
          row.relationshipStage === "Lost" ||
          row.relationshipStage === "No Opportunity"
        ) {
          return false;
        }
      } else if (stageFilter !== "ALL" && row.relationshipStage !== stageFilter) {
        return false;
      }

      if (ownerFilter !== "ALL" && row.assignedSalesperson !== ownerFilter) return false;
      if (industryFilter !== "ALL" && row.industry !== industryFilter) return false;

      if (followUpAlertFilter !== "ALL") {
        const compFUs = getFollowUpsForCompany(followUps, row.company, leads, customers);
        const hasMatch = compFUs.some((f) => {
          const eff = normalizeFollowUpStatus(f.column, f.dueDate, today);
          if (eff === "Completed") return false;
          if (followUpAlertFilter === "DUE_TODAY") return f.dueDate === today;
          return eff === "Overdue";
        });
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [
    rows,
    relationshipFilter,
    stageFilter,
    ownerFilter,
    industryFilter,
    followUpAlertFilter,
    followUps,
    leads,
    customers,
    today,
  ]);

  const openEditModal = (company: Company) => {
    setEditForm({
      companyName: company.companyName,
      industry: company.industry,
      website: company.website || "",
      email: company.email,
      phone: company.phone,
      address: company.address,
      city: company.city,
      state: company.state,
      taxId: company.taxId || "",
      owner: company.owner,
      relationshipStatus: company.relationshipStatus || "Prospect",
      notes: company.notes || "",
    });
    setEditingCompany(company);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addCompany({
      companyName: addForm.companyName.trim(),
      industry: addForm.industry.trim(),
      website: addForm.website.trim() || undefined,
      email: addForm.email.trim(),
      phone: addForm.phone.trim(),
      address: addForm.address.trim() || `${addForm.city}, ${addForm.state}`,
      city: addForm.city.trim(),
      state: addForm.state.trim(),
      country: addForm.country.trim() || "India",
      taxId: addForm.taxId.trim() || undefined,
      primaryContactName: addForm.primaryContactName.trim() || undefined,
      status: addForm.relationshipStatus === "Active Customer" ? "Customer" : "Active Prospect",
      relationshipStatus: addForm.relationshipStatus,
      owner: addForm.owner,
      notes: addForm.notes.trim() || undefined,
    });
    toast.success(`Created company ${created.companyName}`);
    closeAddModal();
    setAddForm({
      ...addForm,
      companyName: "",
      website: "",
      email: "",
      phone: "",
      address: "",
      taxId: "",
      primaryContactName: "",
      notes: "",
    });
    onOpenCompany(created.id);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;
    const res = await saveCompanyProfile(
      editingCompany.id,
      {
        companyName: editForm.companyName.trim(),
        industry: editForm.industry.trim(),
        website: editForm.website.trim() || undefined,
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        address: editForm.address.trim(),
        city: editForm.city.trim(),
        state: editForm.state.trim(),
        taxId: editForm.taxId.trim() || undefined,
        owner: editForm.owner.trim(),
        relationshipStatus: editForm.relationshipStatus,
        notes: editForm.notes.trim() || undefined,
      },
      user.name
    );
    if (!res.ok) {
      toast.error(res.error || "Unable to update company");
      return;
    }
    toast.success(`Updated ${editForm.companyName}`);
    setEditingCompany(null);
  };

  const handleExportCsv = () => {
    const headers = [
      "Company Name",
      "Primary Contact",
      "Phone",
      "Email",
      "Industry",
      "Relationship Stage",
      "Relationship Status",
      "Assigned Salesperson",
      "Est. Opportunity Value",
      "Last Interaction",
      "Next Follow-up",
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const lines = [
      headers.map(escapeCsv).join(","),
      ...filteredRows.map((r) =>
        [
          r.companyName,
          r.primaryContactName,
          r.phone,
          r.email,
          r.industry,
          r.relationshipStage,
          r.relationshipStatus,
          r.assignedSalesperson,
          r.estimatedOpportunityValue,
          r.lastInteraction,
          r.nextFollowUp,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `floq-crm-companies-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredRows.length} company records to CSV`);
  };

  const allColumns: TableColumn<CompanyDirectoryRow>[] = [
    {
      key: "companyName",
      header: "Company Name",
      sortable: true,
      accessor: (r) => (
        <div>
          <span className="font-semibold text-[#172033] dark:text-slate-100 block">
            {r.companyName}
          </span>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
            {r.company.city}, {r.company.state}
            {r.company.taxId ? ` • ${r.company.taxId}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "primaryContactName",
      header: "Primary Contact",
      sortable: true,
      accessor: (r) => (
        <div>
          <span className="font-medium text-[#172033] dark:text-slate-200 block">
            {r.primaryContactName}
          </span>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
            {r.contactCount} contact(s)
          </span>
        </div>
      ),
    },
    ...(visibleCols.phone
      ? [
          {
            key: "phone",
            header: "Phone",
            accessor: (r: CompanyDirectoryRow) => (
              <span className="font-mono text-[12px] text-[#475569] dark:text-slate-300 whitespace-nowrap">
                {r.phone}
              </span>
            ),
          },
        ]
      : []),
    ...(visibleCols.email
      ? [
          {
            key: "email",
            header: "Email Address",
            accessor: (r: CompanyDirectoryRow) => (
              <span className="text-[12px] text-[#64748B] dark:text-slate-400">{r.email}</span>
            ),
          },
        ]
      : []),
    ...(visibleCols.industry
      ? [
          {
            key: "industry",
            header: "Industry",
            sortable: true,
            accessor: (r: CompanyDirectoryRow) => (
              <span className="text-[12px] text-[#475569] dark:text-slate-300">{r.industry}</span>
            ),
          },
        ]
      : []),
    {
      key: "relationshipStage",
      header: "Stage",
      sortable: true,
      accessor: (r) => <StatusBadge status={r.relationshipStage} />,
    },
    {
      key: "relationshipStatus",
      header: "Relationship Status",
      sortable: true,
      accessor: (r) => <StatusBadge status={r.relationshipStatus} />,
    },
    {
      key: "assignedSalesperson",
      header: "Salesperson",
      sortable: true,
      accessor: (r) => <span className="text-[12px]">{r.assignedSalesperson}</span>,
    },
    {
      key: "estimatedOpportunityValue",
      header: "Est. Opportunity",
      sortable: true,
      accessor: (r) => (
        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
          {formatCurrency(r.estimatedOpportunityValue)}
        </span>
      ),
    },
    ...(visibleCols.lastInteraction
      ? [
          {
            key: "lastInteraction",
            header: "Last Interaction",
            accessor: (r: CompanyDirectoryRow) => (
              <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                {r.lastInteraction}
              </span>
            ),
          },
        ]
      : []),
    ...(visibleCols.nextFollowUp
      ? [
          {
            key: "nextFollowUp",
            header: "Next Follow-up",
            accessor: (r: CompanyDirectoryRow) => (
              <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                {r.nextFollowUp}
              </span>
            ),
          },
        ]
      : []),
    {
      key: "actions",
      header: "Actions",
      accessor: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="xs"
            icon={FolderOpen}
            title="Open Company Workspace"
            onClick={() => onOpenCompany(r.company.id)}
          >
            Open
          </Button>
          {!isViewer && (
            <>
              <Button
                variant="ghost"
                size="xs"
                icon={Pencil}
                title="Edit Company"
                onClick={() => openEditModal(r.company)}
              />
              {r.relationshipStatus !== "Archived" && (
                <Button
                  variant="ghost"
                  size="xs"
                  icon={Archive}
                  title="Archive Company"
                  onClick={() => setArchivingCompany(r.company)}
                />
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilter =
    stageFilter !== "ALL" ||
    relationshipFilter !== "ALL" ||
    ownerFilter !== "ALL" ||
    industryFilter !== "ALL" ||
    followUpAlertFilter !== "ALL";

  return (
    <div className="space-y-4">
      {/* Master Directory Filter & Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-48">
            <Select
              aria-label="Filter by Relationship Stage"
              value={stageFilter}
              onChange={(e) => onStageFilterChange(e.target.value)}
              options={[
                { label: "All Stages", value: "ALL" },
                { label: "Open Opportunities", value: "OPEN" },
                ...pipelineStages.map((s) => ({ label: s.label, value: s.id })),
              ]}
            />
          </div>

          <div className="w-48">
            <Select
              aria-label="Filter by Relationship Status"
              value={relationshipFilter}
              onChange={(e) => onRelationshipFilterChange(e.target.value)}
              options={[
                { label: "Active Relationships", value: "ALL" },
                ...RELATIONSHIP_STATUS_OPTIONS,
              ]}
            />
          </div>

          <div className="w-40">
            <Select
              aria-label="Filter by Assigned Salesperson"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              options={[
                { label: "All Salespeople", value: "ALL" },
                ...owners.map((o) => ({ label: o, value: o })),
              ]}
            />
          </div>

          <div className="w-44">
            <Select
              aria-label="Filter by Industry"
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              options={[
                { label: "All Industries", value: "ALL" },
                ...industries.map((ind) => ({ label: ind, value: ind })),
              ]}
            />
          </div>

          {hasActiveFilter && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                onStageFilterChange("ALL");
                onRelationshipFilterChange("ALL");
                setOwnerFilter("ALL");
                setIndustryFilter("ALL");
                onFollowUpAlertFilterChange("ALL");
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 relative">
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              icon={Columns3}
              className="rounded-[9px]"
              onClick={() => setShowColumnMenu((v) => !v)}
            >
              Columns
            </Button>
            {showColumnMenu && (
              <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl shadow-lg p-3 z-20 space-y-2 text-[12px]">
                <p className="font-semibold text-[#172033] dark:text-slate-100">
                  Optional Columns
                </p>
                {(
                  [
                    { key: "phone", label: "Phone Number" },
                    { key: "email", label: "Email Address" },
                    { key: "industry", label: "Industry" },
                    { key: "lastInteraction", label: "Last Interaction" },
                    { key: "nextFollowUp", label: "Next Follow-up" },
                  ] as const
                ).map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center gap-2 cursor-pointer text-[#475569] dark:text-slate-300"
                  >
                    <input
                      type="checkbox"
                      checked={visibleCols[col.key]}
                      onChange={(e) =>
                        setVisibleCols((prev) => ({
                          ...prev,
                          [col.key]: e.target.checked,
                        }))
                      }
                      className="rounded border-[#CBD5E1] text-[#2563EB]"
                    />
                    {col.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            icon={Download}
            className="rounded-[9px]"
            onClick={handleExportCsv}
          >
            Export
          </Button>

          {!isViewer && (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              className="rounded-[9px]"
              onClick={() => setInternalAddOpen(true)}
            >
              Add Company
            </Button>
          )}
        </div>
      </div>

      {/* Canonical Master Company Table */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <DataTable
          data={filteredRows}
          columns={allColumns}
          searchKey={(r) =>
            `${r.companyName} ${r.primaryContactName} ${r.phone} ${r.email} ${r.industry} ${r.company.notes || ""} ${r.assignedSalesperson}`
          }
          searchPlaceholder="Filter master companies by name, contact, phone, email, or notes..."
          onRowClick={(r) => onOpenCompany(r.company.id)}
        />
      </div>

      {/* Add Company Centered Dialog */}
      <Dialog
        isOpen={isAddOpen}
        onClose={closeAddModal}
        title="Add Company"
        description="Create one canonical company workspace to manage contacts, opportunities, follow-ups, and timeline history."
        size="standard"
      >
        <form onSubmit={handleCreateCompany} className="space-y-3.5">
          <Input
            label="Company Name *"
            value={addForm.companyName}
            onChange={(e) => setAddForm({ ...addForm, companyName: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Industry *"
              value={addForm.industry}
              onChange={(e) => setAddForm({ ...addForm, industry: e.target.value })}
              required
            />
            <Input
              label="Website"
              placeholder="https://company.com"
              value={addForm.website}
              onChange={(e) => setAddForm({ ...addForm, website: e.target.value })}
            />
            <Input
              label="Primary Contact Name"
              value={addForm.primaryContactName}
              onChange={(e) => setAddForm({ ...addForm, primaryContactName: e.target.value })}
            />
            <Input
              label="GSTIN / Tax ID"
              value={addForm.taxId}
              onChange={(e) => setAddForm({ ...addForm, taxId: e.target.value.toUpperCase() })}
            />
            <Input
              label="Email *"
              type="email"
              value={addForm.email}
              onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
              required
            />
            <Input
              label="Phone *"
              value={addForm.phone}
              onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
              required
            />
            <Input
              label="City *"
              value={addForm.city}
              onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
              required
            />
            <Select
              label="Relationship Status"
              value={addForm.relationshipStatus}
              onChange={(e) =>
                setAddForm({
                  ...addForm,
                  relationshipStatus: e.target.value as CompanyRelationshipStatus,
                })
              }
              options={RELATIONSHIP_STATUS_OPTIONS.filter((o) => o.value !== "Archived")}
            />
          </div>
          <Input
            label="Address *"
            value={addForm.address}
            onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
            required
          />
          <Input
            label="Notes"
            value={addForm.notes}
            onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
            placeholder="Freight requirements, key trade lanes, or commercial background"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={closeAddModal}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create Company
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Company Centered Dialog */}
      <Dialog
        isOpen={Boolean(editingCompany)}
        onClose={() => setEditingCompany(null)}
        title={`Edit Company — ${editingCompany?.companyName || ""}`}
        description="Update canonical company profile details across FLOQ CRM."
        size="standard"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <Input
            label="Company Name *"
            value={editForm.companyName}
            onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Industry *"
              value={editForm.industry}
              onChange={(e) => setEditForm({ ...editForm, industry: e.target.value })}
              required
            />
            <Input
              label="Website"
              value={editForm.website}
              onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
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
              label="Assigned Salesperson *"
              value={editForm.owner}
              onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })}
              required
            />
            <Select
              label="Relationship Status"
              value={editForm.relationshipStatus}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  relationshipStatus: e.target.value as CompanyRelationshipStatus,
                })
              }
              options={RELATIONSHIP_STATUS_OPTIONS}
            />
            <Input
              label="City *"
              value={editForm.city}
              onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
              required
            />
            <Input
              label="GSTIN / Tax ID"
              value={editForm.taxId}
              onChange={(e) => setEditForm({ ...editForm, taxId: e.target.value.toUpperCase() })}
            />
          </div>
          <Input
            label="Address *"
            value={editForm.address}
            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            required
          />
          <Input
            label="Notes"
            value={editForm.notes}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setEditingCompany(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Archive Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(archivingCompany)}
        onClose={() => setArchivingCompany(null)}
        onConfirm={async () => {
          if (!archivingCompany) return;
          const res = await archiveCompany(archivingCompany.id, user.name);
          if (!res.ok) {
            toast.error(res.error || "Failed to archive company");
            return;
          }
          toast.success(`${archivingCompany.companyName} archived — historical records preserved`);
          setArchivingCompany(null);
        }}
        title={`Archive ${archivingCompany?.companyName}?`}
        description="Archived relationships are hidden from the default directory while preserving all contacts, opportunities, quotations, follow-ups, and timeline logs."
        confirmLabel="Archive Company"
        variant="danger"
      />
    </div>
  );
}
