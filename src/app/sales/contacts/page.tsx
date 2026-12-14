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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { TableColumn } from "@/types/common";
import { Contact } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { Plus, Mail, Phone } from "lucide-react";
import { toast } from "sonner";

export default function ContactsPage() {
  const { contacts, companies, addContact } = useCrmStore();

  const [selectedContact, setSelectedContact] = useState<Contact | null>(contacts[0] || null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [companyFilter, setCompanyFilter] = useState("ALL");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    designation: "Logistics Manager",
    email: "",
    phone: "",
    companyId: companies[0]?.id || "COMP-001",
    department: "Logistics",
    isPrimary: false,
    notes: "",
  });

  const filteredContacts = contacts.filter((c) => {
    if (companyFilter !== "ALL" && c.companyId !== companyFilter) return false;
    return true;
  });

  const columns: TableColumn<Contact>[] = [
    {
      key: "name",
      header: "Contact",
      sortable: true,
      accessor: (cont) => (
        <div>
          <div className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
            <span>
              {cont.firstName} {cont.lastName}
            </span>
            {cont.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
          </div>
          <div className="text-[12px] text-[#64748B]">{cont.designation}</div>
        </div>
      ),
    },
    {
      key: "companyName",
      header: "Company",
      sortable: true,
      accessor: (cont) => (
        <span className="font-medium text-[#172033] dark:text-slate-200">{cont.companyName}</span>
      ),
    },
    {
      key: "email",
      header: "Email",
      accessor: (cont) => <span className="text-[#64748B] font-mono text-[12px]">{cont.email}</span>,
    },
    {
      key: "phone",
      header: "Phone",
      accessor: (cont) => <span className="text-[#64748B] font-mono text-[12px]">{cont.phone}</span>,
    },
    {
      key: "department",
      header: "Department",
      accessor: (cont) => <Badge variant="secondary" size="sm">{cont.department}</Badge>,
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetComp = companies.find((c) => c.id === formData.companyId);
    const newCont = addContact({
      ...formData,
      companyName: targetComp?.companyName || "Associated Company",
    });
    toast.success(`Added contact ${newCont.firstName} ${newCont.lastName}`);
    setIsCreateOpen(false);
    setSelectedContact(newCont);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Contacts"
        subtitle="Manage commercial contacts, procurement leads, and decision makers."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
            Add Contact
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DataTable
            data={filteredContacts}
            columns={columns}
            searchPlaceholder="Search contacts by name, email, or company..."
            searchKey={(c) => `${c.firstName} ${c.lastName} ${c.email} ${c.companyName} ${c.designation}`}
            onRowClick={(cont) => setSelectedContact(cont)}
            emptyMessage="No contacts found."
            filters={
              <Select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                options={[
                  { label: "All Companies", value: "ALL" },
                  ...companies.slice(0, 12).map((comp) => ({
                    label: comp.companyName,
                    value: comp.id,
                  })),
                ]}
              />
            }
          />
        </div>

        <div>
          {selectedContact ? (
            <Card className="p-5 space-y-4 sticky top-20">
              <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[#64748B]">{selectedContact.id}</span>
                  {selectedContact.isPrimary && <Badge variant="info" size="sm">Primary</Badge>}
                </div>
                <h2 className="text-[17px] font-semibold text-[#172033] dark:text-slate-100 mt-1">
                  {selectedContact.firstName} {selectedContact.lastName}
                </h2>
                <p className="text-[12px] text-[#64748B]">{selectedContact.designation}</p>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-0.5">
                  <span className="text-[12px] text-[#64748B] block">Company</span>
                  <span className="font-semibold text-[#172033] dark:text-slate-100">
                    {selectedContact.companyName}
                  </span>
                  <span className="block text-[12px] text-[#64748B]">
                    Department: {selectedContact.department}
                  </span>
                </div>

                <div className="space-y-2 text-[#64748B] dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedContact.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedContact.phone}</span>
                  </div>
                </div>

                {selectedContact.notes && (
                  <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[12px] text-[#64748B]">
                    {selectedContact.notes}
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-[13px] text-[#64748B]">
              Select a contact to view details.
            </Card>
          )}
        </div>
      </div>

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Contact"
        subtitle="Link a new contact person to an existing company."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Select
            label="Company"
            value={formData.companyId}
            onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
            options={companies.map((c) => ({ label: c.companyName, value: c.id }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First Name"
              required
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
            <Input
              label="Last Name"
              required
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>
          <Input
            label="Designation"
            required
            value={formData.designation}
            onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <Input
            label="Phone"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Input
            label="Department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
          />
          <Checkbox
            checked={formData.isPrimary}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, isPrimary: e.target.checked })
            }
            label="Set as primary contact"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Contact
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
