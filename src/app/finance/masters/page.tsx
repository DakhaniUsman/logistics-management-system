"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { DataTable } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { INDIAN_STATES } from "@/lib/gst/validators";
import { HSNSACMaster, TaxRuleMaster, TaxTreatmentType } from "@/types/gst";
import { TableColumn } from "@/types/common";
import { Plus, UploadCloud } from "lucide-react";
import { toast } from "sonner";

export default function GSTMastersPage() {
  const { activeOrgId, registrations, hsnMasters, taxRules, addHsnMaster, addTaxRule } = useGSTStore();
  const orgHsn = hsnMasters.filter((m) => m.organizationId === activeOrgId);
  const orgRules = taxRules.filter((r) => r.organizationId === activeOrgId);
  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);

  const [activeTab, setActiveTab] = useState("hsn");
  const [isHsnModalOpen, setIsHsnModalOpen] = useState(false);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);

  const [hsnForm, setHsnForm] = useState({
    code: "",
    type: "SAC" as "HSN" | "SAC",
    description: "",
    taxCategory: "Taxable" as TaxTreatmentType,
    igstRate: 18,
    cessRate: 0,
    reverseChargeApplicable: false,
    exemptionNotification: "",
    effectiveFrom: new Date().toISOString().split("T")[0],
    source: "Manual Entry",
  });

  const [ruleForm, setRuleForm] = useState({
    ruleName: "",
    supplyType: "B2B" as TaxRuleMaster["supplyType"],
    placeOfSupplyRule: "",
    taxTreatment: "Taxable" as TaxTreatmentType,
    defaultRate: 18,
    reverseCharge: false,
    effectiveFrom: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const filteredHsn = orgHsn;

  const hsnColumns: TableColumn<HSNSACMaster>[] = [
    {
      key: "code",
      header: "Code & Type",
      sortable: true,
      accessor: (m) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">{m.code}</span>
          <Badge variant="default">{m.type}</Badge>
        </div>
      ),
    },
    {
      key: "description",
      header: "Service / Goods Description",
      accessor: (m) => (
        <div className="max-w-md">
          <span className="text-[#172033] dark:text-slate-200 block">{m.description}</span>
          {m.exemptionNotification && (
            <span className="text-[11px] text-[#64748B] dark:text-slate-400">
              Ref: {m.exemptionNotification}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "taxCategory",
      header: "Category",
      accessor: (m) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant={m.taxCategory === "Exempt" ? "warning" : "info"}>{m.taxCategory}</Badge>
          {m.reverseChargeApplicable && <Badge variant="danger">RCM</Badge>}
        </div>
      ),
    },
    {
      key: "igstRate",
      header: "GST Rates",
      accessor: (m) => (
        <span className="font-mono text-[12px] text-[#172033] dark:text-slate-100">
          IGST {m.igstRate}% (CGST {m.cgstRate}% + SGST {m.sgstRate}%)
        </span>
      ),
    },
    {
      key: "effectiveFrom",
      header: "Effective & Source",
      accessor: (m) => (
        <div className="text-[11px] text-[#64748B] dark:text-slate-400">
          <span>From {m.effectiveFrom} • v{m.version}</span>
          <span className="block truncate max-w-[180px]">{m.source}</span>
        </div>
      ),
    },
  ];

  const handleHsnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(hsnForm.igstRate) || 0;
    const res = addHsnMaster({
      code: hsnForm.code.trim(),
      type: hsnForm.type,
      description: hsnForm.description.trim(),
      taxCategory: hsnForm.taxCategory,
      igstRate: rate,
      cgstRate: Number((rate / 2).toFixed(2)),
      sgstRate: Number((rate / 2).toFixed(2)),
      cessRate: Number(hsnForm.cessRate) || 0,
      reverseChargeApplicable: hsnForm.reverseChargeApplicable,
      exemptionNotification: hsnForm.exemptionNotification || undefined,
      effectiveFrom: hsnForm.effectiveFrom,
      source: hsnForm.source,
      isActive: true,
    });
    if (!res.ok) {
      toast.error(res.error || "Failed to add HSN/SAC");
      return;
    }
    toast.success(`Added ${hsnForm.type} ${hsnForm.code}`);
    setIsHsnModalOpen(false);
    setHsnForm({ ...hsnForm, code: "", description: "" });
  };

  const handleRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addTaxRule({ ...ruleForm, isActive: true });
    if (!res.ok) {
      toast.error(res.error || "Failed to add Tax Rule");
      return;
    }
    toast.success(`Added rule "${ruleForm.ruleName}"`);
    setIsRuleModalOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title="GST Master Data & Tax Rules"
        subtitle="Configure SAC/HSN rates, Indian state codes, RCM rules, exemptions, and document series."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "GST Masters" }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/finance/imports">
              <Button variant="outline" size="sm" icon={UploadCloud}>
                Import CSV/XLSX/JSON
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => (activeTab === "rules" ? setIsRuleModalOpen(true) : setIsHsnModalOpen(true))}
            >
              {activeTab === "rules" ? "Add Tax Rule" : "Add HSN / SAC"}
            </Button>
          </div>
        }
      />

      <GSTContextBanner />

      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "hsn", label: "HSN / SAC Codes & Tax Rates", count: orgHsn.length },
              { id: "rules", label: "POS, Exemptions & RCM Rules", count: orgRules.length },
              { id: "states", label: "Indian States & TIN Codes", count: INDIAN_STATES.length },
              { id: "series", label: "Document Types & Series", count: orgRegs.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-4">
          {activeTab === "hsn" && (
            <DataTable
              data={filteredHsn}
              columns={hsnColumns}
              searchKey={(m) => `${m.code} ${m.description}`}
              searchPlaceholder="Search HSN/SAC code or freight service..."
              pageSize={10}
            />
          )}

          {activeTab === "rules" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {orgRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2 text-[13px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#172033] dark:text-slate-100">
                      {rule.ruleName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="info">{rule.supplyType}</Badge>
                      {rule.reverseCharge && <Badge variant="danger">RCM</Badge>}
                    </div>
                  </div>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    POS Rule: {rule.placeOfSupplyRule}
                  </p>
                  <div className="flex items-center justify-between text-[12px] pt-1 border-t border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                    <span>Treatment: <strong className="text-[#172033] dark:text-slate-200">{rule.taxTreatment} ({rule.defaultRate}%)</strong></span>
                    <span>Effective: {rule.effectiveFrom}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "states" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-[12px]">
              {INDIAN_STATES.map((st) => (
                <div
                  key={st.code}
                  className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between"
                >
                  <span className="font-medium text-[#172033] dark:text-slate-100 truncate pr-2">
                    {st.name}
                  </span>
                  <span className="font-mono font-bold text-[#2563EB] dark:text-blue-400 shrink-0">
                    {st.code}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "series" && (
            <div className="space-y-4 text-[13px]">
              {orgRegs.map((reg) => (
                <div key={reg.id} className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 space-y-2">
                  <div className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                    {reg.gstin} — {reg.tradeName}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {reg.invoiceSeries.map((ser) => (
                      <div key={ser.id} className="p-2.5 rounded bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 text-[12px]">
                        <span className="text-[#64748B] dark:text-slate-400 block">{ser.documentType}</span>
                        <span className="font-mono font-semibold text-[#172033] dark:text-slate-100">
                          {ser.prefix} ({ser.nextSequence})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Add HSN/SAC Modal */}
      <Dialog isOpen={isHsnModalOpen} onClose={() => setIsHsnModalOpen(false)} title="Add HSN / SAC Master Record" maxWidth="md">
        <form onSubmit={handleHsnSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Code Type *"
              value={hsnForm.type}
              onChange={(e) => setHsnForm({ ...hsnForm, type: e.target.value as "HSN" | "SAC" })}
              options={[{ label: "SAC (Services)", value: "SAC" }, { label: "HSN (Goods)", value: "HSN" }]}
            />
            <Input
              label="HSN / SAC Code *"
              value={hsnForm.code}
              onChange={(e) => setHsnForm({ ...hsnForm, code: e.target.value })}
              placeholder="996541"
              required
            />
          </div>
          <Input
            label="Description *"
            value={hsnForm.description}
            onChange={(e) => setHsnForm({ ...hsnForm, description: e.target.value })}
            required
          />
          <div className="grid grid-cols-3 gap-3">
            <Select
              label="Tax Category *"
              value={hsnForm.taxCategory}
              onChange={(e) => setHsnForm({ ...hsnForm, taxCategory: e.target.value as TaxTreatmentType })}
              options={[
                { label: "Taxable", value: "Taxable" },
                { label: "Exempt", value: "Exempt" },
                { label: "Nil-Rated", value: "Nil-Rated" },
                { label: "Non-GST", value: "Non-GST" },
                { label: "Zero-Rated Export", value: "Zero-Rated Export" },
                { label: "SEZ", value: "SEZ" },
              ]}
            />
            <Input
              label="IGST Rate (%) *"
              type="number"
              step="0.5"
              value={hsnForm.igstRate}
              onChange={(e) => setHsnForm({ ...hsnForm, igstRate: Number(e.target.value) })}
            />
            <Input
              label="Effective From *"
              type="date"
              value={hsnForm.effectiveFrom}
              onChange={(e) => setHsnForm({ ...hsnForm, effectiveFrom: e.target.value })}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-[12px] text-[#172033] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={hsnForm.reverseChargeApplicable}
              onChange={(e) => setHsnForm({ ...hsnForm, reverseChargeApplicable: e.target.checked })}
            />
            Reverse Charge Mechanism (RCM) applicable
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsHsnModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Code</Button>
          </div>
        </form>
      </Dialog>

      {/* Add Tax Rule Modal */}
      <Dialog isOpen={isRuleModalOpen} onClose={() => setIsRuleModalOpen(false)} title="Add Place of Supply / Tax Rule" maxWidth="md">
        <form onSubmit={handleRuleSubmit} className="space-y-3.5">
          <Input
            label="Rule Name *"
            value={ruleForm.ruleName}
            onChange={(e) => setRuleForm({ ...ruleForm, ruleName: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Supply Type *"
              value={ruleForm.supplyType}
              onChange={(e) => setRuleForm({ ...ruleForm, supplyType: e.target.value as TaxRuleMaster["supplyType"] })}
              options={[
                { label: "B2B", value: "B2B" },
                { label: "B2C", value: "B2C" },
                { label: "Export", value: "Export" },
                { label: "SEZ", value: "SEZ" },
                { label: "GTA Reverse Charge", value: "GTA Reverse Charge" },
                { label: "Import of Services", value: "Import of Services" },
              ]}
            />
            <Input
              label="Default GST Rate (%) *"
              type="number"
              value={ruleForm.defaultRate}
              onChange={(e) => setRuleForm({ ...ruleForm, defaultRate: Number(e.target.value) })}
            />
          </div>
          <Input
            label="Place of Supply Rule Description *"
            value={ruleForm.placeOfSupplyRule}
            onChange={(e) => setRuleForm({ ...ruleForm, placeOfSupplyRule: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsRuleModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" type="submit">Save Rule</Button>
          </div>
        </form>
      </Dialog>
    </PageContainer>
  );
}
