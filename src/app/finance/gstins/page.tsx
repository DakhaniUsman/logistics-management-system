"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { INDIAN_STATES, validateGstinFormat, getStateByCode } from "@/lib/gst/validators";
import { GSTRegistration, GSTRegistrationType } from "@/types/gst";
import { Plus, ShieldCheck, Building2, FileUp, CheckCircle2, MapPin, Hash } from "lucide-react";
import { toast } from "sonner";

export default function GSTRegistrationsPage() {
  const {
    organizations,
    activeOrgId,
    registrations,
    addOrganization,
    addRegistration,
    toggleRegistrationStatus,
    addCertificateToRegistration,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const currentOrg = organizations.find((o) => o.id === activeOrgId);

  const [isAddGstinOpen, setIsAddGstinOpen] = useState(false);
  const [isAddOrgOpen, setIsAddOrgOpen] = useState(false);
  const [certTargetReg, setCertTargetReg] = useState<GSTRegistration | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [gstForm, setGstForm] = useState({
    gstin: "",
    legalName: currentOrg?.name || "",
    tradeName: "",
    stateCode: "33",
    registrationType: "Regular" as GSTRegistrationType,
    registeredAddress: "",
    city: "",
    pincode: "",
    financialYear: "2026-27",
    salesPrefix: "INV/26-27/",
    nextSequence: 1,
    locationLabel: "",
    locationAddress: "",
  });

  const [orgForm, setOrgForm] = useState({
    name: "",
    code: "",
    pan: "",
  });

  const [certForm, setCertForm] = useState({
    title: "GST Registration Certificate (REG-06)",
    fileName: "",
    certificateNumber: "",
  });

  const handleGstinChange = (val: string) => {
    const clean = val.toUpperCase();
    const prefixCode = clean.slice(0, 2);
    const matched = INDIAN_STATES.some((s) => s.code === prefixCode);
    setGstForm((prev) => ({
      ...prev,
      gstin: clean,
      stateCode: matched ? prefixCode : prev.stateCode,
      salesPrefix: matched ? `INV/${prefixCode}/26-27/` : prev.salesPrefix,
    }));
  };

  const handleCreateGstin = (e: React.FormEvent) => {
    e.preventDefault();
    const stateObj = getStateByCode(gstForm.stateCode);
    const res = addRegistration({
      gstin: gstForm.gstin,
      legalName: gstForm.legalName || currentOrg?.name || "Legal Entity",
      tradeName: gstForm.tradeName || gstForm.legalName,
      stateCode: gstForm.stateCode,
      stateName: stateObj?.name || "Unknown State",
      registrationType: gstForm.registrationType,
      registeredAddress: gstForm.registeredAddress,
      city: gstForm.city,
      pincode: gstForm.pincode,
      financialYear: gstForm.financialYear,
      invoiceSeries: [
        {
          id: `SER-${Date.now()}-INV`,
          documentType: "Sales Invoice",
          prefix: gstForm.salesPrefix,
          financialYear: gstForm.financialYear,
          nextSequence: Number(gstForm.nextSequence) || 1,
          active: true,
        },
        {
          id: `SER-${Date.now()}-CN`,
          documentType: "Credit Note",
          prefix: `CN/${gstForm.stateCode}/26-27/`,
          financialYear: gstForm.financialYear,
          nextSequence: 1,
          active: true,
        },
      ],
      additionalLocations: gstForm.locationLabel
        ? [
            {
              id: `LOC-${Date.now()}`,
              label: gstForm.locationLabel,
              address: gstForm.locationAddress || gstForm.registeredAddress,
              city: gstForm.city,
              pincode: gstForm.pincode,
              natureOfBusiness: "Additional Warehouse / Branch",
            },
          ]
        : [],
      certificates: [],
      isActive: true,
      effectiveFrom: new Date().toISOString().split("T")[0],
    });

    if (!res.ok) {
      toast.error(res.error || "Could not register GSTIN");
      return;
    }

    toast.success(`Registered ${res.data?.gstin} under ${currentOrg?.name}`);
    setIsAddGstinOpen(false);
  };

  const handleCreateOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgForm.name.trim() || !orgForm.pan.trim()) {
      toast.error("Organization Name and PAN are required");
      return;
    }
    const created = addOrganization({
      name: orgForm.name.trim(),
      code: orgForm.code.trim().toUpperCase() || "ORG",
      pan: orgForm.pan.trim().toUpperCase(),
      baseCurrency: "INR",
      defaultFyStartMonth: 4,
    });
    toast.success(`Switched to isolated organization: ${created.name}`);
    setIsAddOrgOpen(false);
    setOrgForm({ name: "", code: "", pan: "" });
  };

  const handleVerifyDemoGstin = async (reg: GSTRegistration) => {
    setVerifyingId(reg.id);
    try {
      const resp = await fetch("/api/gst/provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY_GSTIN",
          payload: { gstin: reg.gstin, idempotencyKey: `VERIFY-${reg.gstin}-${Date.now()}` },
        }),
      });
      const json = await resp.json();
      if (json.result?.valid) {
        toast.success(`DEMO Verification: ${reg.gstin}`, { description: json.result.message });
      } else {
        toast.error(json.result?.message || "Verification failed");
      }
    } catch {
      toast.error("Failed to call server GST verification adapter");
    } finally {
      setVerifyingId(null);
    }
  };

  const handleCertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTargetReg || !certForm.fileName) {
      toast.error("Please select or enter a certificate document filename.");
      return;
    }
    addCertificateToRegistration(certTargetReg.id, certForm);
    toast.success(`Attached ${certForm.fileName} to ${certTargetReg.gstin}`);
    setCertTargetReg(null);
    setCertForm({ title: "GST Registration Certificate (REG-06)", fileName: "", certificateNumber: "" });
  };

  const liveGstinValidation = gstForm.gstin ? validateGstinFormat(gstForm.gstin) : null;

  return (
    <PageContainer>
      <PageHeader
        title="Multi-GSTIN & Organization Management"
        subtitle="Manage branch GST registrations, invoice numbering series, certificates, and organization-level data isolation."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "GST Registrations" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" icon={Building2} onClick={() => setIsAddOrgOpen(true)}>
              New Organization
            </Button>
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddGstinOpen(true)}>
              Register GSTIN
            </Button>
          </div>
        }
      />

      <GSTContextBanner />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {orgRegs.map((reg) => (
          <Card key={reg.id} className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[15px] font-bold text-[#172033] dark:text-slate-100">
                    {reg.gstin}
                  </span>
                  <Badge variant="info">{reg.registrationType}</Badge>
                  <StatusBadge status={reg.isActive ? "Active" : "Archived"} />
                </div>
                <p className="text-[13px] font-medium text-[#172033] dark:text-slate-200">
                  {reg.tradeName}
                </p>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                  Legal Name: {reg.legalName} • State: {reg.stateName} ({reg.stateCode}) • FY {reg.financialYear}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="xs"
                  isLoading={verifyingId === reg.id}
                  onClick={() => handleVerifyDemoGstin(reg)}
                >
                  Verify (DEMO)
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => toggleRegistrationStatus(reg.id)}
                >
                  {reg.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 text-[12px] space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-[#172033] dark:text-slate-200">
                <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                Principal Place of Business
              </div>
              <p className="text-[#64748B] dark:text-slate-400">
                {reg.registeredAddress}, {reg.city} - {reg.pincode}
              </p>
              {reg.additionalLocations.length > 0 && (
                <p className="text-[#64748B] dark:text-slate-400 pt-1">
                  + {reg.additionalLocations.length} additional location(s):{" "}
                  <span className="text-[#172033] dark:text-slate-200 font-medium">
                    {reg.additionalLocations.map((l) => l.label).join(", ")}
                  </span>
                </p>
              )}
            </div>

            {/* Numbering Series */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#64748B] dark:text-slate-400">
                <Hash className="w-3.5 h-3.5" /> Configured Document Numbering Series
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {reg.invoiceSeries.map((ser) => (
                  <div
                    key={ser.id}
                    className="px-2.5 py-1.5 rounded border border-[#E2E8F0] dark:border-slate-800 text-[12px] flex items-center justify-between"
                  >
                    <span className="text-[#64748B] dark:text-slate-400">{ser.documentType}</span>
                    <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                      {ser.prefix}
                      {ser.nextSequence}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Uploaded Certificates */}
            <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[12px] text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
                {reg.certificates.length} Registration Certificate(s) attached
              </div>
              <Button
                variant="outline"
                size="xs"
                icon={FileUp}
                onClick={() => setCertTargetReg(reg)}
              >
                Attach Certificate
              </Button>
            </div>
          </Card>
        ))}

        {orgRegs.length === 0 && (
          <Card className="lg:col-span-2 p-8 text-center space-y-3">
            <ShieldCheck className="w-8 h-8 text-[#64748B] mx-auto" />
            <p className="text-[14px] font-semibold text-[#172033] dark:text-slate-100">
              No GSTINs registered under {currentOrg?.name}
            </p>
            <p className="text-[12px] text-[#64748B] dark:text-slate-400">
              Organization isolation ensures other organizations&apos; GST registrations remain hidden. Add your first GSTIN to start issuing compliant invoices.
            </p>
            <div>
              <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddGstinOpen(true)}>
                Register First GSTIN
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Register GSTIN Modal */}
      <Dialog
        isOpen={isAddGstinOpen}
        onClose={() => setIsAddGstinOpen(false)}
        title={`Register GSTIN — ${currentOrg?.name}`}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateGstin} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="15-Digit GSTIN *"
              value={gstForm.gstin}
              onChange={(e) => handleGstinChange(e.target.value)}
              placeholder="33AAACE1234F1Z5"
              error={gstForm.gstin && liveGstinValidation && !liveGstinValidation.valid ? liveGstinValidation.error : undefined}
              helperText={liveGstinValidation?.valid ? "Valid 15-character GSTIN format" : undefined}
              required
            />
            <Select
              label="Registration Type *"
              value={gstForm.registrationType}
              onChange={(e) => setGstForm({ ...gstForm, registrationType: e.target.value as GSTRegistrationType })}
              options={[
                { label: "Regular Taxpayer", value: "Regular" },
                { label: "SEZ Unit", value: "SEZ Unit" },
                { label: "SEZ Developer", value: "SEZ Developer" },
                { label: "Composition", value: "Composition" },
                { label: "ISD", value: "ISD" },
              ]}
            />
            <Input
              label="Legal Name *"
              value={gstForm.legalName}
              onChange={(e) => setGstForm({ ...gstForm, legalName: e.target.value })}
              placeholder="Eclipse Logistics Limited"
              required
            />
            <Input
              label="Trade Name / Branch Label *"
              value={gstForm.tradeName}
              onChange={(e) => setGstForm({ ...gstForm, tradeName: e.target.value })}
              placeholder="Eclipse Logistics - Mundra Desk"
              required
            />
            <Select
              label="State & Code *"
              value={gstForm.stateCode}
              onChange={(e) => setGstForm({ ...gstForm, stateCode: e.target.value })}
              options={INDIAN_STATES.map((s) => ({ label: `${s.code} - ${s.name}`, value: s.code }))}
            />
            <Input
              label="Financial Year *"
              value={gstForm.financialYear}
              onChange={(e) => setGstForm({ ...gstForm, financialYear: e.target.value })}
              required
            />
            <Input
              label="Registered Address *"
              value={gstForm.registeredAddress}
              onChange={(e) => setGstForm({ ...gstForm, registeredAddress: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="City *"
                value={gstForm.city}
                onChange={(e) => setGstForm({ ...gstForm, city: e.target.value })}
                required
              />
              <Input
                label="Pincode *"
                value={gstForm.pincode}
                onChange={(e) => setGstForm({ ...gstForm, pincode: e.target.value })}
                required
              />
            </div>
            <Input
              label="Sales Invoice Series Prefix *"
              value={gstForm.salesPrefix}
              onChange={(e) => setGstForm({ ...gstForm, salesPrefix: e.target.value })}
              required
            />
            <Input
              label="Starting Sequence"
              type="number"
              value={gstForm.nextSequence}
              onChange={(e) => setGstForm({ ...gstForm, nextSequence: Number(e.target.value) })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddGstinOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Registration
            </Button>
          </div>
        </form>
      </Dialog>

      {/* New Isolated Organization Modal */}
      <Dialog
        isOpen={isAddOrgOpen}
        onClose={() => setIsAddOrgOpen(false)}
        title="Create Organization Entity"
        maxWidth="md"
      >
        <form onSubmit={handleCreateOrg} className="space-y-4">
          <Input
            label="Legal Organization Name *"
            value={orgForm.name}
            onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
            placeholder="Atlas Multimodal Logistics Ltd"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Short Code *"
              value={orgForm.code}
              onChange={(e) => setOrgForm({ ...orgForm, code: e.target.value })}
              placeholder="ATLAS"
              required
            />
            <Input
              label="Corporate PAN *"
              value={orgForm.pan}
              onChange={(e) => setOrgForm({ ...orgForm, pan: e.target.value.toUpperCase() })}
              placeholder="AAACA5566K"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddOrgOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Create & Switch
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Attach Certificate Modal */}
      <Dialog
        isOpen={Boolean(certTargetReg)}
        onClose={() => setCertTargetReg(null)}
        title={`Attach Certificate: ${certTargetReg?.gstin || ""}`}
        maxWidth="md"
      >
        <form onSubmit={handleCertSubmit} className="space-y-4">
          <Input
            label="Certificate Title *"
            value={certForm.title}
            onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
            required
          />
          <Input
            label="Registration / LUT Reference No"
            value={certForm.certificateNumber}
            onChange={(e) => setCertForm({ ...certForm, certificateNumber: e.target.value })}
            placeholder="REG-06 / AD-33-2026-LUT"
          />
          <div className="space-y-1.5">
            <label className="block text-[12px] font-medium text-[#172033] dark:text-slate-200">
              Upload Supporting Document (PDF / Image) *
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setCertForm({ ...certForm, fileName: file.name });
              }}
              className="block w-full text-[12px] text-[#64748B] dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#E2E8F0] dark:file:border-slate-700 file:bg-white dark:file:bg-slate-800 file:text-[12px] file:font-medium file:text-[#172033] dark:file:text-slate-100 hover:file:bg-[#F8FAFC] dark:hover:file:bg-slate-700 cursor-pointer"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setCertTargetReg(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Attach Document
            </Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
