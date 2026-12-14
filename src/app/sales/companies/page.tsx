"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { TableColumn } from "@/types/common";
import { Company } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { Plus, Mail, Phone, Globe, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function CompaniesPage() {
  const { companies, contacts, addCompany } = useCrmStore();

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(companies[0] || null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState("overview");

  const [formData, setFormData] = useState({
    companyName: "",
    industry: "Consumer Electronics",
    email: "",
    phone: "",
    website: "",
    address: "",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    taxId: "27AAACB1234K1Z0",
    status: "Active Prospect" as const,
    owner: "Dakhani Usman",
  });

  const columns: TableColumn<Company>[] = [
    {
      key: "companyName",
      header: "Company",
      sortable: true,
      accessor: (comp) => (
        <div>
          <div className="font-semibold text-[#172033] dark:text-slate-100">{comp.companyName}</div>
          <div className="text-[12px] text-[#64748B] font-mono">{comp.taxId || "No Tax ID"}</div>
        </div>
      ),
    },
    {
      key: "industry",
      header: "Industry",
      sortable: true,
      accessor: (comp) => <span className="text-[#172033] dark:text-slate-300">{comp.industry}</span>,
    },
    {
      key: "location",
      header: "Location",
      accessor: (comp) => (
        <span className="text-[#64748B] dark:text-slate-400">
          {comp.city}, {comp.country}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (comp) => (
        <Badge variant={comp.status === "Customer" ? "success" : "info"}>{comp.status}</Badge>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      accessor: (comp) => <span className="text-[#64748B] dark:text-slate-400">{comp.owner}</span>,
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newComp = addCompany(formData);
    toast.success(`Registered company ${newComp.companyName}`);
    setIsCreateOpen(false);
    setSelectedCompany(newComp);
  };

  const companyContacts = contacts.filter((c) => c.companyId === selectedCompany?.id);

  return (
    <PageContainer>
      <PageHeader
        title="Companies"
        subtitle="Manage shipper organizations, suppliers, and corporate prospects."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
            Add Company
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DataTable
            data={companies}
            columns={columns}
            searchPlaceholder="Search companies by name, industry, or location..."
            searchKey={(c) => `${c.companyName} ${c.industry} ${c.city} ${c.country}`}
            onRowClick={(comp) => setSelectedCompany(comp)}
            emptyMessage="No companies registered."
          />
        </div>

        <div>
          {selectedCompany ? (
            <Card className="p-5 space-y-4 sticky top-20">
              <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[#64748B]">{selectedCompany.id}</span>
                  <Badge variant={selectedCompany.status === "Customer" ? "success" : "info"}>
                    {selectedCompany.status}
                  </Badge>
                </div>
                <h2 className="text-[17px] font-semibold text-[#172033] dark:text-slate-100 mt-1">
                  {selectedCompany.companyName}
                </h2>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">{selectedCompany.industry}</p>
              </div>

              <Tabs
                tabs={[
                  { id: "overview", label: "Overview" },
                  { id: "contacts", label: "Contacts", count: companyContacts.length },
                ]}
                activeTab={activeDetailTab}
                onChange={setActiveDetailTab}
              />

              {activeDetailTab === "overview" && (
                <div className="space-y-3 text-[13px]">
                  <div className="space-y-2 text-[#64748B] dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedCompany.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedCompany.phone}</span>
                    </div>
                    {selectedCompany.website && (
                      <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <a
                          href={selectedCompany.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#2563EB] hover:underline"
                        >
                          {selectedCompany.website}
                        </a>
                      </div>
                    )}
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        {selectedCompany.address}, {selectedCompany.city}, {selectedCompany.country}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                    <span className="text-[12px] text-[#64748B] block">GST / Tax ID</span>
                    <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                      {selectedCompany.taxId || "Not registered"}
                    </span>
                  </div>

                  <p className="text-[12px] text-[#64748B]">
                    Account Owner: <strong className="text-[#172033] dark:text-slate-200">{selectedCompany.owner}</strong>
                  </p>
                </div>
              )}

              {activeDetailTab === "contacts" && (
                <div className="space-y-2.5 text-[13px]">
                  {companyContacts.length > 0 ? (
                    companyContacts.map((cont) => (
                      <div
                        key={cont.id}
                        className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#172033] dark:text-slate-100">
                            {cont.firstName} {cont.lastName}
                          </span>
                          {cont.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
                        </div>
                        <p className="text-[12px] text-[#64748B]">{cont.designation}</p>
                        <p className="text-[12px] text-[#64748B]">
                          {cont.email} • {cont.phone}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-[13px] text-[#64748B] py-4 text-center">
                      No contacts linked to this company yet.
                    </p>
                  )}
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-8 text-center text-[13px] text-[#64748B]">
              Select a company to view details.
            </Card>
          )}
        </div>
      </div>

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Company"
        subtitle="Register a commercial organization in FLOQ."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Company Name"
            required
            placeholder="e.g. ABC Electronics Pvt Ltd"
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
          />
          <Select
            label="Industry"
            value={formData.industry}
            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            options={[
              { label: "Consumer Electronics", value: "Consumer Electronics" },
              { label: "Pharmaceuticals", value: "Pharmaceuticals" },
              { label: "Industrial Machinery", value: "Industrial Machinery" },
              { label: "Automotive Parts", value: "Automotive Parts" },
              { label: "Renewable Energy", value: "Renewable Energy" },
              { label: "Specialty Chemicals", value: "Specialty Chemicals" },
            ]}
          />
          <Input
            label="Corporate Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <Input
            label="Phone Number"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Input
            label="Address"
            required
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="City"
              required
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
            <Input
              label="Country"
              required
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
            />
          </div>
          <Input
            label="GST / Tax ID"
            value={formData.taxId}
            onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Company
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
