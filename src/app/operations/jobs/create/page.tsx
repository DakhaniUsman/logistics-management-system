"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { FormSection } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { JobType, JobPriority } from "@/types/job";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useJobStore } from "@/store/use-job-store";
import { formatCurrency } from "@/lib/utils";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

function CreateJobContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const defaultQuotationId = searchParams.get("quotationId") || "QT-2026-002";

  const { quotations } = useQuotationStore();
  const { createJobFromQuotation, addJob } = useJobStore();

  const [selectedQuotationId, setSelectedQuotationId] = useState(defaultQuotationId);

  const acceptedQuotations = quotations.filter(
    (q) => q.status === "Accepted" || q.id === selectedQuotationId
  );
  const selectedQuotation =
    quotations.find((q) => q.id === selectedQuotationId) || acceptedQuotations[0];

  const [formData, setFormData] = useState({
    jobType: "Freight Forwarding" as JobType,
    priority: "High" as JobPriority,
    assignedTo: "Vikram Mehta (Air Freight Ops)",
    assignedDepartment: "Freight Operations",
    pickupDate: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
    requiredDeliveryDate: new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0],
    specialRequirements: "Verify temperature loggers & export customs NOC documentation.",
    notes: "Initialized from accepted commercial quotation.",
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedQuotation) {
      const newJob = createJobFromQuotation(selectedQuotation);
      toast.success(`Created Job ${newJob.jobNumber}`);
      router.push(`/operations/jobs/${newJob.id}`);
    } else {
      const newJob = addJob({
        customerId: "CUS-2026-001",
        customerName: "ABC Electronics Pvt Ltd",
        companyId: "COMP-001",
        contactName: "Rahul Sharma",
        contactEmail: "rahul.sharma@abcelectronics.com",
        contactPhone: "+91 98200 11223",
        jobType: formData.jobType,
        status: "Active",
        priority: formData.priority,
        assignedTo: formData.assignedTo,
        assignedDepartment: formData.assignedDepartment,
        origin: "Mumbai Port (JNPT)",
        destination: "Jebel Ali Port",
        originCountry: "India",
        destinationCountry: "UAE",
        transportMode: "Ocean Freight",
        serviceType: "Port-to-Port",
        cargoDescription: "Direct Operational Shipment Entry",
        quantity: 1,
        quantityUnit: "Container",
        pickupDate: formData.pickupDate,
        requiredDeliveryDate: formData.requiredDeliveryDate,
        estimatedRevenue: 150000,
        estimatedCost: 110000,
        expectedProfit: 40000,
        expectedMarginPercentage: 26.6,
        currency: "INR",
        paymentTerms: "Net 30 Days",
        incoterm: "FOB",
        specialRequirements: formData.specialRequirements,
        notes: formData.notes,
        createdBy: "Dakhani Usman",
      });

      toast.success(`Created Job ${newJob.jobNumber}`);
      router.push(`/operations/jobs/${newJob.id}`);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Create Job"
        subtitle="Convert an accepted quotation into an active operational job and assign an operator."
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Jobs", href: "/operations/jobs" },
          { label: "Create Job" },
        ]}
      />

      <form onSubmit={handleCreateJob} className="space-y-5 max-w-4xl">
        <FormSection
          title="1. Source Quotation"
          description="Select an accepted commercial quotation to inherit customer, route, and financial details."
        >
          <Select
            label="Accepted Quotation"
            value={selectedQuotationId}
            onChange={(e) => setSelectedQuotationId(e.target.value)}
            options={acceptedQuotations.map((q) => ({
              label: `${q.quotationNumber} (Rev ${q.revisionNumber}) — ${q.customerName} [${formatCurrency(q.grandTotal)}]`,
              value: q.id,
            }))}
          />

          {selectedQuotation && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[13px]">
              <div>
                <span className="text-[12px] text-[#64748B] block">Customer</span>
                <span className="font-semibold text-[#172033] dark:text-slate-100">
                  {selectedQuotation.customerName}
                </span>
                <span className="block text-[12px] text-[#64748B]">{selectedQuotation.contactName}</span>
              </div>
              <div>
                <span className="text-[12px] text-[#64748B] block">Route & Mode</span>
                <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1">
                  <span>{selectedQuotation.origin.split(" ")[0]}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                  <span>{selectedQuotation.destination.split(" ")[0]}</span>
                </span>
                <span className="block text-[12px] text-[#64748B]">
                  {selectedQuotation.transportMode} • {selectedQuotation.incoterm}
                </span>
              </div>
              <div>
                <span className="text-[12px] text-[#64748B] block">Quoted Total</span>
                <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                  {formatCurrency(selectedQuotation.grandTotal)}
                </span>
                <span className="block text-[12px] text-[#64748B]">
                  Est. Cost: {formatCurrency(selectedQuotation.internalCost)}
                </span>
              </div>
            </div>
          )}
        </FormSection>

        <FormSection
          title="2. Assignment & Schedule"
          description="Set the job type, responsible operator, priority, and target dates."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Job Type"
              value={formData.jobType}
              onChange={(e) => setFormData({ ...formData, jobType: e.target.value as JobType })}
              options={[
                { label: "Freight Forwarding", value: "Freight Forwarding" },
                { label: "Transportation", value: "Transportation" },
                { label: "Customs Clearance", value: "Customs Clearance" },
                { label: "Warehousing", value: "Warehousing" },
                { label: "Door-to-Door", value: "Door-to-Door" },
                { label: "Port-to-Port", value: "Port-to-Port" },
              ]}
            />
            <Select
              label="Assigned Operator"
              value={formData.assignedTo}
              onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              options={[
                { label: "Vikram Mehta (Air Freight Ops)", value: "Vikram Mehta (Air Freight Ops)" },
                { label: "Siddharth Rao (Ocean Export Lead)", value: "Siddharth Rao (Ocean Export Lead)" },
                { label: "Neha Kapoor (Customs Clearance)", value: "Neha Kapoor (Customs Clearance)" },
                { label: "Amit Patel (Road Feeder Ops)", value: "Amit Patel (Road Feeder Ops)" },
              ]}
            />
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as JobPriority })}
              options={[
                { label: "Urgent", value: "Urgent" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Pickup Date"
              type="date"
              required
              value={formData.pickupDate}
              onChange={(e) => setFormData({ ...formData, pickupDate: e.target.value })}
            />
            <Input
              label="Expected Completion Date"
              type="date"
              required
              value={formData.requiredDeliveryDate}
              onChange={(e) => setFormData({ ...formData, requiredDeliveryDate: e.target.value })}
            />
          </div>

          <Input
            label="Special Handling Instructions"
            value={formData.specialRequirements}
            onChange={(e) => setFormData({ ...formData, specialRequirements: e.target.value })}
            placeholder="e.g. Temperature loggers, customs NOC, sealing..."
          />
        </FormSection>

        <div className="flex items-center justify-end gap-2.5">
          <Link href="/operations/jobs">
            <Button variant="outline" size="sm" type="button">
              Cancel
            </Button>
          </Link>
          <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
            Create Job
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}

export default function CreateJobPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-[13px] text-[#64748B]">Loading job form...</div>
      }
    >
      <CreateJobContent />
    </Suspense>
  );
}
