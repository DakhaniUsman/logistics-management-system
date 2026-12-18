"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Timeline } from "@/components/ui/timeline";
import { TableColumn } from "@/types/common";
import { Customer } from "@/types/crm";
import { useCrmStore } from "@/store/use-crm-store";
import { useEnquiryStore } from "@/store/use-enquiry-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useJobStore } from "@/store/use-job-store";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export default function CustomersPage() {
  const { customers, contacts, activities, addCustomer } = useCrmStore();
  const { enquiries } = useEnquiryStore();
  const { quotations } = useQuotationStore();
  const { jobs } = useJobStore();

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(customers[0] || null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const [formData, setFormData] = useState({
    companyName: "",
    industry: "Consumer Electronics",
    status: "Active" as const,
    category: "Standard" as const,
    accountOwner: "Dakhani Usman",
    primaryContactName: "Rahul Sharma",
    primaryContactEmail: "rahul@company.com",
    primaryContactPhone: "+91 98200 11223",
    country: "India",
    city: "Mumbai",
    creditLimit: 5000000,
    paymentTerms: "Net 30 Days",
    companyId: "COMP-001",
    gstin: "",
    stateName: "Tamil Nadu",
    stateCode: "33",
    billingAddress: "",
    sezUnit: false,
  });

  const columns: TableColumn<Customer>[] = [
    {
      key: "customerNumber",
      header: "Customer",
      sortable: true,
      accessor: (cus) => (
        <div>
          <div className="font-mono font-semibold text-[#172033] dark:text-slate-100">
            {cus.customerNumber}
          </div>
          <div className="text-[12px] text-[#64748B]">{cus.companyName}</div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Tier",
      sortable: true,
      accessor: (cus) => (
        <Badge
          variant={
            cus.category === "VIP Enterprise"
              ? "success"
              : cus.category === "Key Account"
              ? "info"
              : "default"
          }
        >
          {cus.category}
        </Badge>
      ),
    },
    {
      key: "primaryContactName",
      header: "Primary Contact",
      accessor: (cus) => (
        <div>
          <div className="font-medium text-[#172033] dark:text-slate-200">{cus.primaryContactName}</div>
          <div className="text-[12px] text-[#64748B]">{cus.primaryContactEmail}</div>
        </div>
      ),
    },
    {
      key: "creditLimit",
      header: "Credit Limit",
      sortable: true,
      accessor: (cus) => (
        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
          {formatCurrency(cus.creditLimit)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (cus) => <StatusBadge status={cus.status} />,
    },
  ];

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newCus = addCustomer(formData);
    toast.success(`Created customer ${newCus.customerNumber}`);
    setIsCreateOpen(false);
    setSelectedCustomer(newCus);
  };

  const customerContacts = contacts.filter((c) => c.companyId === selectedCustomer?.companyId);
  const customerActivities = activities
    .filter((a) => a.relatedEntity === "Customer" && a.relatedEntityId === selectedCustomer?.id)
    .map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      timestamp: a.createdAt,
      completed: a.status === "Completed",
    }));

  const linkedEnquiries = selectedCustomer
    ? enquiries.filter(
        (e) => e.customerId === selectedCustomer.id || e.customerName === selectedCustomer.companyName
      )
    : [];
  const linkedQuots = selectedCustomer
    ? quotations.filter(
        (q) => q.customerId === selectedCustomer.id || q.customerName === selectedCustomer.companyName
      )
    : [];
  const linkedJobs = selectedCustomer
    ? jobs.filter(
        (j) => j.customerId === selectedCustomer.id || j.customerName === selectedCustomer.companyName
      )
    : [];

  return (
    <PageContainer>
      <PageHeader
        title="Customers"
        subtitle="Manage shipper accounts, credit terms, contacts, and linked operations."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
            Add Customer
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DataTable
            data={customers}
            columns={columns}
            searchPlaceholder="Search customers by ID, company, or contact..."
            searchKey={(c) => `${c.customerNumber} ${c.companyName} ${c.primaryContactName} ${c.city}`}
            onRowClick={(cus) => setSelectedCustomer(cus)}
            emptyMessage="No customer accounts found."
          />
        </div>

        <div>
          {selectedCustomer ? (
            <Card className="p-5 space-y-4 sticky top-20">
              <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-semibold text-[#2563EB] dark:text-blue-400">
                    {selectedCustomer.customerNumber}
                  </span>
                  <StatusBadge status={selectedCustomer.status} />
                </div>
                <h2 className="text-[17px] font-semibold text-[#172033] dark:text-slate-100 mt-1">
                  {selectedCustomer.companyName}
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  {selectedCustomer.industry} • {selectedCustomer.city}, {selectedCustomer.country}
                </p>
              </div>

              <Tabs
                tabs={[
                  { id: "overview", label: "Overview" },
                  { id: "contacts", label: "Contacts", count: customerContacts.length },
                  {
                    id: "records",
                    label: "Records",
                    count: linkedEnquiries.length + linkedQuots.length + linkedJobs.length,
                  },
                  { id: "timeline", label: "History", count: customerActivities.length },
                ]}
                activeTab={activeTab}
                onChange={setActiveTab}
              />

              {activeTab === "overview" && (
                <div className="space-y-3 text-[13px]">
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800">
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Credit Limit</span>
                      <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                        {formatCurrency(selectedCustomer.creditLimit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Payment Terms</span>
                      <span className="font-medium text-[#172033] dark:text-slate-200">
                        {selectedCustomer.paymentTerms}
                      </span>
                    </div>
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Category</span>
                      <span className="font-medium text-[#172033] dark:text-slate-200">
                        {selectedCustomer.category}
                      </span>
                    </div>
                    <div>
                      <span className="text-[12px] text-[#64748B] block">Account Manager</span>
                      <span className="font-medium text-[#172033] dark:text-slate-200">
                        {selectedCustomer.accountOwner}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                    <span className="text-[12px] text-[#64748B] dark:text-slate-400 block">Primary Contact</span>
                    <p className="font-semibold text-[#172033] dark:text-slate-100">
                      {selectedCustomer.primaryContactName}
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                      {selectedCustomer.primaryContactEmail} • {selectedCustomer.primaryContactPhone}
                    </p>
                  </div>

                  <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                    <span className="text-[12px] text-[#64748B] dark:text-slate-400 block">GST & Tax Profile</span>
                    <p className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 text-[12px]">
                      {selectedCustomer.gstin || "GSTIN not configured (use linked Company Tax ID)"}
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                      State: {selectedCustomer.stateName || selectedCustomer.city} {selectedCustomer.stateCode ? `(${selectedCustomer.stateCode})` : ""} {selectedCustomer.sezUnit ? "• SEZ Unit" : ""}
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "contacts" && (
                <div className="space-y-2 text-[13px]">
                  {customerContacts.length > 0 ? (
                    customerContacts.map((cont) => (
                      <div key={cont.id} className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800">
                        <span className="font-semibold text-[#172033] dark:text-slate-100 block">
                          {cont.firstName} {cont.lastName}
                        </span>
                        <span className="text-[12px] text-[#64748B]">
                          {cont.designation} • {cont.email}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[13px] text-[#64748B] py-4 text-center">No additional contacts linked.</p>
                  )}
                </div>
              )}

              {activeTab === "records" && (
                <div className="space-y-4 text-[13px]">
                  {/* Enquiries */}
                  <div className="space-y-1.5">
                    <span className="text-[12px] font-semibold text-[#64748B] block">
                      Enquiries ({linkedEnquiries.length})
                    </span>
                    {linkedEnquiries.length > 0 ? (
                      linkedEnquiries.slice(0, 3).map((enq) => (
                        <Link
                          key={enq.id}
                          href={`/sales/enquiries/${enq.id}`}
                          className="block p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#2563EB]">{enq.enquiryNumber}</span>
                            <StatusBadge status={enq.status} />
                          </div>
                          <p className="text-[12px] text-[#64748B] mt-1">
                            {enq.origin} → {enq.destination}
                          </p>
                        </Link>
                      ))
                    ) : (
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400">No linked enquiries.</p>
                    )}
                  </div>

                  {/* Quotations */}
                  <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <span className="text-[12px] font-semibold text-[#64748B] block">
                      Quotations ({linkedQuots.length})
                    </span>
                    {linkedQuots.length > 0 ? (
                      linkedQuots.slice(0, 3).map((q) => (
                        <Link
                          key={q.id}
                          href={`/sales/quotations/${q.id}`}
                          className="block p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#2563EB]">{q.quotationNumber}</span>
                            <StatusBadge status={q.status} />
                          </div>
                          <div className="flex items-center justify-between text-[12px] text-[#64748B] mt-1">
                            <span>{q.origin.split(" ")[0]} → {q.destination.split(" ")[0]}</span>
                            <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                              {formatCurrency(q.grandTotal)}
                            </span>
                          </div>
                        </Link>
                      ))
                    ) : (
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400">No linked quotations.</p>
                    )}
                  </div>

                  {/* Jobs */}
                  <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <span className="text-[12px] font-semibold text-[#64748B] block">
                      Jobs ({linkedJobs.length})
                    </span>
                    {linkedJobs.length > 0 ? (
                      linkedJobs.slice(0, 3).map((j) => (
                        <Link
                          key={j.id}
                          href={`/operations/jobs/${j.id}`}
                          className="block p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#2563EB]">{j.jobNumber || j.jobNo}</span>
                            <StatusBadge status={j.status} />
                          </div>
                          <p className="text-[12px] text-[#64748B] mt-1">
                            {(j.origin || "").split(" ")[0]} → {(j.destination || "").split(" ")[0]}
                          </p>
                        </Link>
                      ))
                    ) : (
                      <p className="text-[12px] text-[#64748B] dark:text-slate-400">No operational jobs yet.</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "timeline" && <Timeline events={customerActivities} />}
            </Card>
          ) : (
            <Card className="p-8 text-center text-[13px] text-[#64748B]">
              Select a customer to view their profile.
            </Card>
          )}
        </div>
      </div>

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Customer Account"
        subtitle="Create a new shipper account with credit and payment terms."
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
            label="Account Category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
            options={[
              { label: "VIP Enterprise", value: "VIP Enterprise" },
              { label: "Key Account", value: "Key Account" },
              { label: "Standard Account", value: "Standard" },
            ]}
          />
          <Input
            label="Primary Contact Name"
            required
            value={formData.primaryContactName}
            onChange={(e) => setFormData({ ...formData, primaryContactName: e.target.value })}
          />
          <Input
            label="Contact Email"
            type="email"
            required
            value={formData.primaryContactEmail}
            onChange={(e) => setFormData({ ...formData, primaryContactEmail: e.target.value })}
          />
          <Input
            label="Contact Phone"
            required
            value={formData.primaryContactPhone}
            onChange={(e) => setFormData({ ...formData, primaryContactPhone: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Credit Limit (₹)"
              type="number"
              value={formData.creditLimit}
              onChange={(e) => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
            />
            <Input
              label="Payment Terms"
              value={formData.paymentTerms}
              onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customer GSTIN (Optional)"
              value={formData.gstin}
              placeholder="33AAACA7821K1Z4"
              onChange={(e) => {
                const g = e.target.value.toUpperCase();
                setFormData({
                  ...formData,
                  gstin: g,
                  stateCode: g.length >= 2 ? g.slice(0, 2) : formData.stateCode,
                });
              }}
            />
            <Input
              label="Billing State & Address"
              value={formData.billingAddress}
              placeholder="Sriperumbudur, Chennai, TN"
              onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-[12px] text-[#172033] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.sezUnit}
              onChange={(e) => setFormData({ ...formData, sezUnit: e.target.checked })}
            />
            Customer is an authorized SEZ Unit / Developer
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Customer
            </Button>
          </div>
        </form>
      </Drawer>
    </PageContainer>
  );
}
