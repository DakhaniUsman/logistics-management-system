"use client";

import React, { useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import {
  ImportPreviewResult,
  parseCsvText,
  parseJsonText,
  parseXlsxFile,
  validateAndDetectDuplicates,
} from "@/lib/gst/import-parser";
import { toPaise, getStateByCode } from "@/lib/gst/validators";
import { HSNSACMaster, ImportCategory } from "@/types/gst";
import { UploadCloud, CheckCircle2, AlertTriangle, FileSpreadsheet, History } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES: ImportCategory[] = [
  "HSN/SAC Masters",
  "GSTR-2B Purchase Data",
  "Purchase Invoices",
  "Tax Rates & Rules",
  "GSTIN Verification List",
];

const SAMPLE_HSN_CSV = `code,type,description,taxCategory,igstRate,reverseChargeApplicable,source
996541,SAC,Courier and Multimodal Express Parcel Logistics,Taxable,18,false,CBIC Official PDF Extract
996799,SAC,Other Freight Auxiliary & Demurrage Handling Services,Taxable,18,false,CBIC Official PDF Extract
996511,SAC,Motor transport of goods (Existing duplicate test),Taxable,12,false,CBIC Official PDF Extract`;

const SAMPLE_GSTR2B_JSON = JSON.stringify(
  {
    data: {
      b2b: [
        {
          ctin: "33AAACP9901R1Z3",
          trdnm: "Bay of Bengal Pilots & Port Services",
          inv: [
            {
              inum: "BOBP/26-27/312",
              dt: "2026-08-13",
              txval: 24000,
              cgst: 2160,
              sgst: 2160,
              igst: 0,
              cess: 0,
            },
          ],
        },
      ],
    },
  },
  null,
  2
);

export default function GSTImportCenterPage() {
  const {
    activeOrgId,
    activeRegistrationId,
    registrations,
    hsnMasters,
    taxRules,
    gstr2bRecords,
    importBatches,
    commitImportBatch,
    createInvoice,
  } = useGSTStore();

  const orgRegs = registrations.filter((r) => r.organizationId === activeOrgId);
  const [selectedRegId, setSelectedRegId] = useState(activeRegistrationId || orgRegs[0]?.id || "");
  const [category, setCategory] = useState<ImportCategory>("HSN/SAC Masters");
  const [sourceLabel, setSourceLabel] = useState("Official Portal Offline Export");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [returnPeriod, setReturnPeriod] = useState("082026");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [activeTab, setActiveTab] = useState("structured");

  // Manual PDF-assisted verification state
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfEntry, setPdfEntry] = useState({
    supplierGstin: "",
    supplierName: "",
    invoiceNumber: "",
    invoiceDate: new Date().toISOString().split("T")[0],
    taxableAmount: "",
    gstRate: "18",
  });

  const buildExistingKeySet = (cat: ImportCategory) => {
    const keys = new Set<string>();
    if (cat === "HSN/SAC Masters") {
      hsnMasters.filter((m) => m.organizationId === activeOrgId).forEach((m) => keys.add(m.code.toUpperCase()));
    } else if (cat === "Tax Rates & Rules") {
      taxRules.filter((r) => r.organizationId === activeOrgId).forEach((r) => keys.add(r.ruleName.toUpperCase()));
    } else if (cat === "GSTR-2B Purchase Data") {
      gstr2bRecords
        .filter((g) => g.organizationId === activeOrgId && g.returnPeriod === returnPeriod)
        .forEach((g) => keys.add(`${g.supplierGstin.toUpperCase()}|${g.invoiceNumber.toUpperCase()}`));
    }
    return keys;
  };

  const runPreviewFromParsed = (
    fmt: "CSV" | "XLSX" | "JSON",
    headers: string[],
    records: Record<string, string>[],
    fname: string
  ) => {
    const existingKeys = buildExistingKeySet(category);
    const result = validateAndDetectDuplicates(category, fmt, headers, records, existingKeys);
    setFileName(fname);
    setPreview(result);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";

    try {
      if (ext === "csv") {
        const text = await file.text();
        const { headers, records } = parseCsvText(text);
        runPreviewFromParsed("CSV", headers, records, file.name);
      } else if (ext === "json") {
        const text = await file.text();
        const { headers, records } = parseJsonText(text);
        runPreviewFromParsed("JSON", headers, records, file.name);
      } else if (ext === "xlsx") {
        const buf = await file.arrayBuffer();
        const { headers, records } = await parseXlsxFile(buf);
        runPreviewFromParsed("XLSX", headers, records, file.name);
      } else {
        toast.error("Unsupported file type. Upload CSV, XLSX, or JSON (use PDF tab for PDF verification).");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to parse import file");
    }
  };

  const handleLoadSample = () => {
    if (category === "GSTR-2B Purchase Data") {
      const { headers, records } = parseJsonText(SAMPLE_GSTR2B_JSON);
      runPreviewFromParsed("JSON", headers, records, "sample_gstr2b_082026.json");
    } else {
      setCategory("HSN/SAC Masters");
      const { headers, records } = parseCsvText(SAMPLE_HSN_CSV);
      runPreviewFromParsed("CSV", headers, records, "sample_cbic_sac_tariff.csv");
    }
    toast.success("Loaded preview with duplicate detection check");
  };

  const handleConfirmImport = () => {
    if (!preview) return;
    const validRows = preview.rows.filter((r) => r.errors.length === 0 && !r.isDuplicate);
    if (validRows.length === 0) {
      toast.error("No new valid non-duplicate records to import.");
      return;
    }

    const regId = selectedRegId || orgRegs[0]?.id || "";
    const nextVersion =
      importBatches.filter((b) => b.organizationId === activeOrgId && b.category === category).length + 1;

    if (category === "HSN/SAC Masters") {
      const hsnRows: Omit<HSNSACMaster, "id" | "organizationId" | "version" | "importedAt" | "importedBy">[] =
        validRows.map((r) => {
          const rate = Number(r.raw.igstRate ?? r.raw.rate ?? 18);
          return {
            code: (r.raw.code || r.raw.Code).trim(),
            type: (r.raw.type === "HSN" ? "HSN" : "SAC") as "HSN" | "SAC",
            description: r.raw.description || "Imported Logistics Tariff",
            taxCategory: (r.raw.taxCategory as HSNSACMaster["taxCategory"]) || "Taxable",
            igstRate: rate,
            cgstRate: Number((rate / 2).toFixed(2)),
            sgstRate: Number((rate / 2).toFixed(2)),
            cessRate: Number(r.raw.cessRate || 0),
            reverseChargeApplicable: r.raw.reverseChargeApplicable === "true",
            effectiveFrom: effectiveDate,
            source: r.raw.source || sourceLabel,
            isActive: true,
          };
        });

      const res = commitImportBatch({
        batch: {
          gstRegistrationId: regId,
          category,
          fileName,
          format: preview.format,
          source: sourceLabel,
          effectiveDate,
          version: nextVersion,
          totalRows: preview.rows.length,
          importedRows: hsnRows.length,
          duplicateRows: preview.duplicateCount,
          errorRows: preview.errorCount,
          validationSummary: [
            `Imported ${hsnRows.length} unique HSN/SAC records; skipped ${preview.duplicateCount} duplicate(s).`,
          ],
        },
        hsnRows,
      });

      if (!res.ok) return toast.error(res.error);
      toast.success(`Imported ${hsnRows.length} master rows (v${nextVersion})`);
      setPreview(null);
      return;
    }

    if (category === "GSTR-2B Purchase Data") {
      const gstr2bRows = validRows.map((r) => ({
        gstRegistrationId: regId,
        returnPeriod,
        supplierGstin: (r.raw.supplierGstin || r.raw.gstin).toUpperCase(),
        supplierName: r.raw.supplierName || "Imported Supplier",
        invoiceNumber: r.raw.invoiceNumber || r.raw.inum,
        invoiceDate: r.raw.invoiceDate || r.raw.dt,
        taxableValuePaise: toPaise(Number(r.raw.taxableValue ?? r.raw.txval ?? 0)),
        igstPaise: toPaise(Number(r.raw.igst || 0)),
        cgstPaise: toPaise(Number(r.raw.cgst || 0)),
        sgstPaise: toPaise(Number(r.raw.sgst || 0)),
        cessPaise: toPaise(Number(r.raw.cess || 0)),
        itcAvailableByRule: true,
      }));

      const res = commitImportBatch({
        batch: {
          gstRegistrationId: regId,
          category,
          fileName,
          format: preview.format,
          source: sourceLabel,
          effectiveDate,
          version: nextVersion,
          totalRows: preview.rows.length,
          importedRows: gstr2bRows.length,
          duplicateRows: preview.duplicateCount,
          errorRows: preview.errorCount,
          validationSummary: [`Imported ${gstr2bRows.length} GSTR-2B rows into ${returnPeriod} recon queue.`],
        },
        gstr2bRows,
        returnPeriod,
      });
      if (!res.ok) return toast.error(res.error);
      toast.success(`Imported ${gstr2bRows.length} GSTR-2B records and re-ran reconciliation`);
      setPreview(null);
      return;
    }

    if (category === "Purchase Invoices") {
      const reg = orgRegs.find((r) => r.id === regId) || orgRegs[0];
      if (!reg) return toast.error("No active GST registration selected.");
      validRows.forEach((r) => {
        const supGstin = (r.raw.supplierGstin || "").toUpperCase();
        createInvoice({
          direction: "Purchase",
          documentKind: "Purchase Bill",
          supplyCategory: "B2B",
          gstRegistrationId: reg.id,
          invoiceDate: r.raw.invoiceDate || effectiveDate,
          dueDate: effectiveDate,
          counterpartyName: r.raw.supplierName || "Imported Vendor",
          counterpartyGstin: supGstin,
          billingAddress: reg.registeredAddress,
          placeOfSupplyStateCode: reg.stateCode,
          reverseCharge: false,
          currency: "INR",
          lines: [
            {
              id: `IMP-LINE-${Date.now()}`,
              description: r.raw.description || `Vendor Bill ${r.raw.invoiceNumber}`,
              hsnSacCode: r.raw.hsnSacCode || "996511",
              hsnSacType: "SAC",
              chargeCategory: "Transport",
              quantity: 1,
              unit: "Bill",
              ratePaise: toPaise(Number(r.raw.taxableValue || 0)),
              gstRatePercent: Number(r.raw.gstRate || 18),
            },
          ],
          notes: `Imported via ${fileName}`,
          submitForApproval: true,
        });
      });
      commitImportBatch({
        batch: {
          gstRegistrationId: reg.id,
          category,
          fileName,
          format: preview.format,
          source: sourceLabel,
          effectiveDate,
          version: nextVersion,
          totalRows: preview.rows.length,
          importedRows: validRows.length,
          duplicateRows: preview.duplicateCount,
          errorRows: preview.errorCount,
          validationSummary: [`Created ${validRows.length} verified Purchase Vouchers pending approval.`],
        },
      });
      toast.success(`Imported ${validRows.length} Purchase Invoices`);
      setPreview(null);
      return;
    }

    // GSTIN Verification List or Tax Rules batch audit commit
    const res = commitImportBatch({
      batch: {
        gstRegistrationId: regId,
        category,
        fileName,
        format: preview.format,
        source: sourceLabel,
        effectiveDate,
        version: nextVersion,
        totalRows: preview.rows.length,
        importedRows: validRows.length,
        duplicateRows: preview.duplicateCount,
        errorRows: preview.errorCount,
        validationSummary: [`Validated ${validRows.length} records cleanly.`],
      },
    });
    if (!res.ok) return toast.error(res.error);
    toast.success(`Logged ${validRows.length} validated records (v${nextVersion})`);
    setPreview(null);
  };

  const handlePdfManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const reg = orgRegs.find((r) => r.id === (selectedRegId || orgRegs[0]?.id));
    if (!reg) return toast.error("Select an active GST registration first.");
    const amount = Number(pdfEntry.taxableAmount);
    if (!pdfEntry.supplierGstin || !pdfEntry.invoiceNumber || !amount) {
      return toast.error("Complete verified supplier GSTIN, invoice number, and taxable amount.");
    }
    const supState = getStateByCode(pdfEntry.supplierGstin.slice(0, 2));
    const created = createInvoice({
      direction: "Purchase",
      documentKind: "Purchase Bill",
      supplyCategory: "B2B",
      gstRegistrationId: reg.id,
      invoiceDate: pdfEntry.invoiceDate,
      dueDate: pdfEntry.invoiceDate,
      counterpartyName: pdfEntry.supplierName || "PDF Verified Supplier",
      counterpartyGstin: pdfEntry.supplierGstin.toUpperCase(),
      billingAddress: `${supState?.name || reg.stateName}`,
      placeOfSupplyStateCode: reg.stateCode,
      reverseCharge: false,
      currency: "INR",
      lines: [
        {
          id: `PDF-LI-${Date.now()}`,
          description: `PDF Verified Vendor Bill ${pdfEntry.invoiceNumber}`,
          hsnSacCode: "996719",
          hsnSacType: "SAC",
          chargeCategory: "Other",
          quantity: 1,
          unit: "Bill",
          ratePaise: toPaise(amount),
          gstRatePercent: Number(pdfEntry.gstRate),
        },
      ],
      notes: `Manually verified from PDF: ${pdfFileName || "uploaded-bill.pdf"}`,
      submitForApproval: true,
    });
    if (!created.ok) return toast.error(created.error);
    commitImportBatch({
      batch: {
        gstRegistrationId: reg.id,
        category: "Purchase Invoices",
        fileName: pdfFileName || "manual-pdf-entry.pdf",
        format: "PDF (Manual Verified)",
        source: "User-Verified PDF Vendor Invoice",
        effectiveDate: pdfEntry.invoiceDate,
        version: 1,
        totalRows: 1,
        importedRows: 1,
        duplicateRows: 0,
        errorRows: 0,
        validationSummary: [`Manual PDF verification created voucher ${created.invoice?.invoiceNumber}`],
      },
    });
    toast.success(`Verified PDF entry recorded as ${created.invoice?.invoiceNumber}`);
    setPdfEntry({
      supplierGstin: "",
      supplierName: "",
      invoiceNumber: "",
      invoiceDate: new Date().toISOString().split("T")[0],
      taxableAmount: "",
      gstRate: "18",
    });
    setPdfFileName("");
  };

  const orgBatches = importBatches.filter((b) => b.organizationId === activeOrgId);

  return (
    <PageContainer>
      <PageHeader
        title="Manual GST Data Import Center"
        subtitle="Import CSV, XLSX, JSON offline portal files or verify PDF vendor bills with full duplicate & schema checks."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "Import Center" }]}
      />

      <GSTContextBanner />

      <Card className="p-0 overflow-hidden">
        <div className="px-4 pt-2 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-[#E2E8F0] dark:border-slate-800">
          <Tabs
            tabs={[
              { id: "structured", label: "CSV / XLSX / JSON Import" },
              { id: "pdf", label: "PDF Manual Entry & Verification" },
              { id: "history", label: "Import Audit History", count: orgBatches.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <div className="p-5">
          {activeTab === "structured" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
                <Select
                  label="1. Target GSTIN *"
                  value={selectedRegId}
                  onChange={(e) => setSelectedRegId(e.target.value)}
                  options={orgRegs.map((r) => ({ label: `${r.gstin} (${r.stateName})`, value: r.id }))}
                />
                <Select
                  label="2. Import Category *"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as ImportCategory);
                    setPreview(null);
                  }}
                  options={CATEGORIES.map((c) => ({ label: c, value: c }))}
                />
                <Input
                  label="Data Source"
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Effective Date"
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                  />
                  <Input
                    label="Return Period"
                    value={returnPeriod}
                    onChange={(e) => setReturnPeriod(e.target.value)}
                    placeholder="082026"
                  />
                </div>
              </div>

              <div className="p-5 rounded-lg border-2 border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[#172033] dark:text-slate-100">
                    <UploadCloud className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                    3. Select CSV, XLSX, or JSON File
                  </div>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                    Automatic format detection, schema validation, and duplicate prevention (never silently overwrites existing masters).
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button variant="outline" size="sm" type="button" onClick={handleLoadSample}>
                    Load Demo Sample
                  </Button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-medium cursor-pointer transition-colors">
                    <FileSpreadsheet className="w-4 h-4" />
                    Choose File
                    <input type="file" accept=".csv,.xlsx,.json" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {preview && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap text-[12px]">
                      <Badge variant="info">Format: {preview.format}</Badge>
                      <Badge variant="success">Valid New: {preview.validCount}</Badge>
                      <Badge variant="warning">Duplicates Skipped: {preview.duplicateCount}</Badge>
                      <Badge variant="danger">Errors: {preview.errorCount}</Badge>
                      <span className="text-[#64748B] dark:text-slate-400 font-mono">{fileName}</span>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={CheckCircle2}
                      disabled={preview.validCount === 0}
                      onClick={handleConfirmImport}
                    >
                      Confirm Import ({preview.validCount} valid rows)
                    </Button>
                  </div>

                  <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
                    <table className="w-full text-left text-[12px] logistics-table">
                      <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
                        <tr>
                          <th className="py-2 px-3">Row</th>
                          <th className="py-2 px-3">Validation</th>
                          {preview.headers.slice(0, 6).map((h) => (
                            <th key={h} className="py-2 px-3">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {preview.rows.slice(0, 25).map((r) => (
                          <tr key={r.rowNumber}>
                            <td className="py-2 px-3 font-mono text-[#64748B] dark:text-slate-400">#{r.rowNumber}</td>
                            <td className="py-2 px-3">
                              {r.errors.length > 0 ? (
                                <span className="text-[#B91C1C] dark:text-red-400 font-medium flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {r.errors.join("; ")}
                                </span>
                              ) : r.isDuplicate ? (
                                <span className="text-[#B45309] dark:text-amber-400 font-medium">
                                  Duplicate: {r.duplicateReason}
                                </span>
                              ) : (
                                <span className="text-[#15803D] dark:text-emerald-400 font-medium">
                                  Ready to import
                                </span>
                              )}
                            </td>
                            {preview.headers.slice(0, 6).map((h) => (
                              <td key={h} className="py-2 px-3 text-[#172033] dark:text-slate-200 max-w-[200px] truncate">
                                {r.raw[h] || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "pdf" && (
            <form onSubmit={handlePdfManualSave} className="space-y-4 max-w-2xl">
              <div className="p-3.5 rounded-md bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900 text-[12px] text-[#1D4ED8] dark:text-blue-300">
                Attach a vendor/GST PDF and verify extracted fields before posting to your Purchase Ledger.
              </div>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setPdfFileName(e.target.files?.[0]?.name || "")}
                className="block w-full text-[12px] text-[#64748B] dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#E2E8F0] dark:file:border-slate-700 file:bg-white dark:file:bg-slate-800 file:text-[12px] file:font-medium file:text-[#172033] dark:file:text-slate-100 cursor-pointer"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Supplier GSTIN *"
                  value={pdfEntry.supplierGstin}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, supplierGstin: e.target.value.toUpperCase() })}
                  placeholder="33AAACR4321D1Z9"
                  required
                />
                <Input
                  label="Supplier Name *"
                  value={pdfEntry.supplierName}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, supplierName: e.target.value })}
                  required
                />
                <Input
                  label="Invoice Number *"
                  value={pdfEntry.invoiceNumber}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, invoiceNumber: e.target.value })}
                  required
                />
                <Input
                  label="Invoice Date *"
                  type="date"
                  value={pdfEntry.invoiceDate}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, invoiceDate: e.target.value })}
                  required
                />
                <Input
                  label="Verified Taxable Value (INR) *"
                  type="number"
                  step="0.01"
                  value={pdfEntry.taxableAmount}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, taxableAmount: e.target.value })}
                  required
                />
                <Select
                  label="GST Rate (%)"
                  value={pdfEntry.gstRate}
                  onChange={(e) => setPdfEntry({ ...pdfEntry, gstRate: e.target.value })}
                  options={[
                    { label: "5%", value: "5" },
                    { label: "12%", value: "12" },
                    { label: "18%", value: "18" },
                    { label: "28%", value: "28" },
                    { label: "0% Exempt", value: "0" },
                  ]}
                />
              </div>
              <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
                Verify & Post Purchase Bill
              </Button>
            </form>
          )}

          {activeTab === "history" && (
            <div className="space-y-2.5">
              {orgBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 font-semibold text-[#172033] dark:text-slate-100">
                      <History className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                      <span>{batch.fileName}</span>
                      <Badge variant="info">{batch.format}</Badge>
                      <Badge variant="default">v{batch.version}</Badge>
                    </div>
                    <p className="text-[#64748B] dark:text-slate-400">
                      {batch.category} • Source: {batch.source} • By {batch.importedBy} on {batch.importedAt}
                    </p>
                    <p className="text-[#64748B] dark:text-slate-400">{batch.validationSummary.join(" ")}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="success">{batch.importedRows} imported</Badge>
                    {batch.duplicateRows > 0 && <Badge variant="warning">{batch.duplicateRows} dup skipped</Badge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </PageContainer>
  );
}
