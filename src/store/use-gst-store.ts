"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DemoEInvoiceRecord,
  EWayBillRecord,
  EWayBillVehicleUpdate,
  FinanceOrganization,
  FinanceRole,
  GSTAuditLog,
  GSTInvoice,
  GSTInvoiceLineItem,
  GSTPreparedReturnSnapshot,
  GSTProviderCallLog,
  GSTR2BRecord,
  GSTRegistration,
  HSNSACMaster,
  ImportBatchRecord,
  InvoicePaymentRecord,
  ITCDecisionStatus,
  ReconciliationItem,
  SupplyCategory,
  TaxChallanPayment,
  TaxRuleMaster,
} from "@/types/gst";
import {
  MOCK_DEMO_E_INVOICES,
  MOCK_EWAY_BILLS,
  MOCK_FINANCE_ORGS,
  MOCK_GST_AUDIT_LOGS,
  MOCK_GST_INVOICES,
  MOCK_GST_REGISTRATIONS,
  MOCK_GSTR2B_RECORDS,
  MOCK_HSN_SAC_MASTERS,
  MOCK_IMPORT_BATCHES,
  MOCK_TAX_PAYMENTS,
  MOCK_TAX_RULES,
} from "@/data/mock/gst-data";
import { runGstr2bReconciliation } from "@/lib/gst/reconciliation";
import { calculateInvoiceTaxes, TaxLineInput } from "@/lib/gst/tax-engine";
import { getPermissionsForRole, getStateByCode, validateGstinFormat } from "@/lib/gst/validators";
import { useAppStore } from "./use-app-store";

interface GSTStoreState {
  // Active Organization & RBAC context (strict organization isolation)
  organizations: FinanceOrganization[];
  activeOrgId: string;
  activeRegistrationId: string;
  currentRole: FinanceRole;

  // Core Domain Collections
  registrations: GSTRegistration[];
  hsnMasters: HSNSACMaster[];
  taxRules: TaxRuleMaster[];
  invoices: GSTInvoice[];
  eInvoices: DemoEInvoiceRecord[];
  eWayBills: EWayBillRecord[];
  gstr2bRecords: GSTR2BRecord[];
  reconciliationItems: ReconciliationItem[];
  preparedReturns: GSTPreparedReturnSnapshot[];
  taxPayments: TaxChallanPayment[];
  importBatches: ImportBatchRecord[];
  auditLogs: GSTAuditLog[];
  providerLogs: GSTProviderCallLog[];

  // Organization & Role Switchers
  setActiveOrganization: (orgId: string) => void;
  setActiveRegistration: (regId: string) => void;
  setCurrentRole: (role: FinanceRole) => void;
  addOrganization: (org: Omit<FinanceOrganization, "id">) => FinanceOrganization;

  // Multi-GSTIN Management
  addRegistration: (reg: Omit<GSTRegistration, "id" | "organizationId" | "createdAt" | "updatedAt">) => {
    ok: boolean;
    error?: string;
    data?: GSTRegistration;
  };
  toggleRegistrationStatus: (id: string) => void;
  addCertificateToRegistration: (
    regId: string,
    cert: { title: string; fileName: string; certificateNumber?: string }
  ) => void;

  // Master Data & Imports
  addHsnMaster: (
    item: Omit<HSNSACMaster, "id" | "organizationId" | "version" | "importedAt" | "importedBy">
  ) => { ok: boolean; error?: string };
  addTaxRule: (rule: Omit<TaxRuleMaster, "id" | "organizationId">) => { ok: boolean; error?: string };
  commitImportBatch: (params: {
    batch: Omit<ImportBatchRecord, "id" | "organizationId" | "importedAt" | "importedBy">;
    hsnRows?: Omit<HSNSACMaster, "id" | "organizationId" | "version" | "importedAt" | "importedBy">[];
    ruleRows?: Omit<TaxRuleMaster, "id" | "organizationId">[];
    gstr2bRows?: Omit<GSTR2BRecord, "id" | "organizationId" | "importBatchId" | "importedAt">[];
    returnPeriod?: string;
  }) => { ok: boolean; error?: string; batch?: ImportBatchRecord };

  // Invoices & Notes
  createInvoice: (params: {
    direction: GSTInvoice["direction"];
    documentKind: GSTInvoice["documentKind"];
    supplyCategory: SupplyCategory;
    gstRegistrationId: string;
    invoiceDate: string;
    dueDate: string;
    counterpartyId?: string;
    counterpartyName: string;
    counterpartyGstin?: string;
    billingAddress: string;
    shippingAddress?: string;
    placeOfSupplyStateCode: string;
    reverseCharge: boolean;
    exportLutNumber?: string;
    currency: GSTInvoice["currency"];
    exchangeRate?: number;
    linkedJobId?: string;
    linkedJobNumber?: string;
    linkedShipmentId?: string;
    linkedShipmentNumber?: string;
    originalInvoiceId?: string;
    originalInvoiceNumber?: string;
    adjustmentReason?: string;
    lines: TaxLineInput[];
    notes?: string;
    submitForApproval?: boolean;
  }) => { ok: boolean; error?: string; invoice?: GSTInvoice };

  updateDraftInvoice: (invoiceId: string, lines: TaxLineInput[], notes?: string) => {
    ok: boolean;
    error?: string;
  };
  approveInvoice: (invoiceId: string) => { ok: boolean; error?: string };
  issueInvoice: (invoiceId: string) => { ok: boolean; error?: string };
  cancelInvoice: (invoiceId: string, reason: string) => { ok: boolean; error?: string };
  recordPayment: (params: {
    invoiceId: string;
    paymentDate: string;
    amountPaise: number;
    tdsDeductedPaise?: number;
    mode: InvoicePaymentRecord["mode"];
    referenceNumber: string;
    notes?: string;
  }) => { ok: boolean; error?: string };

  // E-Invoice (DEMO) & E-Way Bill (DEMO + Manual)
  saveDemoEInvoice: (record: Omit<DemoEInvoiceRecord, "id" | "organizationId" | "createdBy" | "createdAt">, callLogs?: GSTProviderCallLog[]) => {
    ok: boolean;
    error?: string;
    data?: DemoEInvoiceRecord;
  };
  cancelDemoEInvoice: (eInvoiceId: string, reason: string, callLogs?: GSTProviderCallLog[]) => void;

  addEWayBill: (
    record: Omit<EWayBillRecord, "id" | "organizationId" | "vehicleHistory" | "createdBy">,
    callLogs?: GSTProviderCallLog[]
  ) => { ok: boolean; error?: string; data?: EWayBillRecord };
  updateEWayBillVehicle: (
    ewbId: string,
    update: Omit<EWayBillVehicleUpdate, "id" | "updatedAt" | "updatedBy">,
    callLogs?: GSTProviderCallLog[]
  ) => void;
  cancelEWayBill: (ewbId: string, reason: string, callLogs?: GSTProviderCallLog[]) => void;

  // Reconciliation & ITC
  recomputeReconciliation: (gstRegistrationId: string, returnPeriod: string) => void;
  decideItcEligibility: (
    reconItemId: string,
    decision: ITCDecisionStatus,
    notes?: string
  ) => { ok: boolean; error?: string };

  // Returns & Tax Payments
  savePreparedReturn: (
    snapshot: Omit<GSTPreparedReturnSnapshot, "id" | "organizationId" | "preparedBy" | "preparedAt" | "isFiledOnPortal">
  ) => { ok: boolean; error?: string };
  recordTaxPayment: (
    payment: Omit<TaxChallanPayment, "id" | "organizationId" | "recordedBy" | "createdAt" | "status">
  ) => { ok: boolean; error?: string };
  appendProviderLogs: (logs: GSTProviderCallLog[]) => void;
}

function nowStamp(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 16);
}

function todayDate(): string {
  return new Date().toISOString().split("T")[0];
}

function makeAudit(
  state: Pick<GSTStoreState, "activeOrgId" | "currentRole">,
  actorName: string,
  entry: Omit<GSTAuditLog, "id" | "organizationId" | "actorName" | "actorRole" | "timestamp">
): GSTAuditLog {
  return {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    organizationId: state.activeOrgId,
    actorName,
    actorRole: state.currentRole,
    timestamp: nowStamp(),
    ...entry,
  };
}

const initialRecon = runGstr2bReconciliation({
  organizationId: "org-eclipse",
  gstRegistrationId: "GSTREG-ECLIPSE-TN",
  returnPeriod: "082026",
  purchaseInvoices: MOCK_GST_INVOICES,
  gstr2bRecords: MOCK_GSTR2B_RECORDS,
});

export const useGSTStore = create<GSTStoreState>()(
  persist(
    (set, get) => ({
      organizations: MOCK_FINANCE_ORGS,
      activeOrgId: "org-eclipse",
      activeRegistrationId: "GSTREG-ECLIPSE-TN",
      currentRole: "Admin",

      registrations: MOCK_GST_REGISTRATIONS,
      hsnMasters: MOCK_HSN_SAC_MASTERS,
      taxRules: MOCK_TAX_RULES,
      invoices: MOCK_GST_INVOICES,
      eInvoices: MOCK_DEMO_E_INVOICES,
      eWayBills: MOCK_EWAY_BILLS,
      gstr2bRecords: MOCK_GSTR2B_RECORDS,
      reconciliationItems: initialRecon,
      preparedReturns: [],
      taxPayments: MOCK_TAX_PAYMENTS,
      importBatches: MOCK_IMPORT_BATCHES,
      auditLogs: MOCK_GST_AUDIT_LOGS,
      providerLogs: [],

      setActiveOrganization: (orgId) => {
        const state = get();
        const firstReg = state.registrations.find((r) => r.organizationId === orgId && r.isActive);
        set({
          activeOrgId: orgId,
          activeRegistrationId: firstReg?.id || "",
        });
      },

      setActiveRegistration: (regId) => {
        const reg = get().registrations.find((r) => r.id === regId);
        // Enforce strict org isolation: cannot activate a registration outside activeOrgId
        if (!reg || reg.organizationId !== get().activeOrgId) return;
        set({ activeRegistrationId: regId });
      },

      setCurrentRole: (role) => set({ currentRole: role }),

      addOrganization: (orgData) => {
        const newOrg: FinanceOrganization = {
          ...orgData,
          id: `org-${orgData.code.toLowerCase().replace(/[^a-z0-9]/g, "")}-${Date.now().toString().slice(-4)}`,
        };
        const actor = useAppStore.getState().user.name;
        set((state) => ({
          organizations: [...state.organizations, newOrg],
          activeOrgId: newOrg.id,
          activeRegistrationId: "",
          auditLogs: [
            makeAudit(state, actor, {
              entityType: "Organization",
              entityId: newOrg.id,
              action: "ORGANIZATION_CREATED",
              description: `Created Finance Organization ${newOrg.name} (PAN: ${newOrg.pan}).`,
            }),
            ...state.auditLogs,
          ],
        }));
        return newOrg;
      },

      addRegistration: (regData) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canManageRegistrations) {
          return { ok: false, error: `Role "${state.currentRole}" lacks GST Registration permission.` };
        }
        const check = validateGstinFormat(regData.gstin);
        if (!check.valid) return { ok: false, error: check.error };

        const duplicate = state.registrations.some(
          (r) => r.gstin.toUpperCase() === regData.gstin.toUpperCase() && r.organizationId === state.activeOrgId
        );
        if (duplicate) return { ok: false, error: "GSTIN already exists in this organization." };

        const actor = useAppStore.getState().user.name;
        const newReg: GSTRegistration = {
          ...regData,
          gstin: regData.gstin.toUpperCase(),
          id: `GSTREG-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          createdAt: todayDate(),
          updatedAt: todayDate(),
        };

        set((s) => ({
          registrations: [newReg, ...s.registrations],
          activeRegistrationId: s.activeRegistrationId || newReg.id,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: newReg.id,
              entityType: "GSTRegistration",
              entityId: newReg.id,
              action: "GSTIN_REGISTERED",
              description: `Registered GSTIN ${newReg.gstin} (${newReg.stateName}).`,
            }),
            ...s.auditLogs,
          ],
        }));

        return { ok: true, data: newReg };
      },

      toggleRegistrationStatus: (id) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canManageRegistrations) return;
        const target = state.registrations.find((r) => r.id === id && r.organizationId === state.activeOrgId);
        if (!target) return;
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          registrations: s.registrations.map((r) =>
            r.id === id ? { ...r, isActive: !r.isActive, updatedAt: todayDate() } : r
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: id,
              entityType: "GSTRegistration",
              entityId: id,
              action: target.isActive ? "GSTIN_DEACTIVATED" : "GSTIN_ACTIVATED",
              description: `${target.isActive ? "Deactivated" : "Activated"} GSTIN ${target.gstin}.`,
            }),
            ...s.auditLogs,
          ],
        }));
      },

      addCertificateToRegistration: (regId, cert) => {
        const state = get();
        const reg = state.registrations.find((r) => r.id === regId && r.organizationId === state.activeOrgId);
        if (!reg) return;
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          registrations: s.registrations.map((r) =>
            r.id === regId
              ? {
                  ...r,
                  certificates: [
                    {
                      id: `CERT-${Date.now()}`,
                      title: cert.title,
                      fileName: cert.fileName,
                      certificateNumber: cert.certificateNumber,
                      uploadedAt: todayDate(),
                      uploadedBy: actor,
                    },
                    ...r.certificates,
                  ],
                  updatedAt: todayDate(),
                }
              : r
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: regId,
              entityType: "GSTRegistration",
              entityId: regId,
              action: "CERTIFICATE_UPLOADED",
              description: `Attached document "${cert.fileName}" to GSTIN ${reg.gstin}.`,
            }),
            ...s.auditLogs,
          ],
        }));
      },

      addHsnMaster: (item) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canManageMasters) {
          return { ok: false, error: `Role "${state.currentRole}" cannot modify GST Masters.` };
        }
        const actor = useAppStore.getState().user.name;
        const exists = state.hsnMasters.some(
          (m) => m.organizationId === state.activeOrgId && m.code.toUpperCase() === item.code.toUpperCase()
        );
        if (exists) {
          return { ok: false, error: `Code ${item.code} already exists. Create a new effective version instead of overwriting.` };
        }
        const newMaster: HSNSACMaster = {
          ...item,
          id: `HSN-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          version: 1,
          importedBy: actor,
          importedAt: todayDate(),
        };
        set((s) => ({
          hsnMasters: [newMaster, ...s.hsnMasters],
          auditLogs: [
            makeAudit(s, actor, {
              entityType: "MasterData",
              entityId: newMaster.id,
              action: "HSN_MASTER_ADDED",
              description: `Added ${newMaster.type} ${newMaster.code} (${newMaster.igstRate}% GST).`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      addTaxRule: (rule) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canManageMasters) {
          return { ok: false, error: `Role "${state.currentRole}" cannot modify Tax Rules.` };
        }
        const actor = useAppStore.getState().user.name;
        const newRule: TaxRuleMaster = {
          ...rule,
          id: `RULE-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
        };
        set((s) => ({
          taxRules: [newRule, ...s.taxRules],
          auditLogs: [
            makeAudit(s, actor, {
              entityType: "MasterData",
              entityId: newRule.id,
              action: "TAX_RULE_ADDED",
              description: `Added Tax Rule "${newRule.ruleName}".`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      commitImportBatch: ({ batch, hsnRows, ruleRows, gstr2bRows, returnPeriod }) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canImportData) {
          return { ok: false, error: `Role "${state.currentRole}" lacks Data Import permission.` };
        }
        const actor = useAppStore.getState().user.name;
        const newBatch: ImportBatchRecord = {
          ...batch,
          id: `IMP-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          importedBy: actor,
          importedAt: nowStamp(),
        };

        const addedHsn: HSNSACMaster[] = (hsnRows || []).map((h, i) => ({
          ...h,
          id: `HSN-IMP-${Date.now()}-${i}`,
          organizationId: state.activeOrgId,
          version: batch.version,
          importedBy: actor,
          importedAt: todayDate(),
        }));

        const addedRules: TaxRuleMaster[] = (ruleRows || []).map((r, i) => ({
          ...r,
          id: `RULE-IMP-${Date.now()}-${i}`,
          organizationId: state.activeOrgId,
        }));

        const added2b: GSTR2BRecord[] = (gstr2bRows || []).map((g, i) => ({
          ...g,
          id: `G2B-IMP-${Date.now()}-${i}`,
          organizationId: state.activeOrgId,
          importBatchId: newBatch.id,
          importedAt: nowStamp(),
        }));

        set((s) => ({
          importBatches: [newBatch, ...s.importBatches],
          hsnMasters: [...addedHsn, ...s.hsnMasters],
          taxRules: [...addedRules, ...s.taxRules],
          gstr2bRecords: [...added2b, ...s.gstr2bRecords],
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: batch.gstRegistrationId,
              entityType: "Import",
              entityId: newBatch.id,
              action: "IMPORT_COMMITTED",
              description: `Imported ${newBatch.importedRows} ${newBatch.category} rows from ${newBatch.fileName} (v${newBatch.version}).`,
            }),
            ...s.auditLogs,
          ],
        }));

        if (added2b.length > 0 && returnPeriod) {
          get().recomputeReconciliation(batch.gstRegistrationId, returnPeriod);
        }

        return { ok: true, batch: newBatch };
      },

      createInvoice: (params) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canCreateInvoices) {
          return { ok: false, error: `Role "${state.currentRole}" lacks permission to create invoices.` };
        }
        const reg = state.registrations.find(
          (r) => r.id === params.gstRegistrationId && r.organizationId === state.activeOrgId
        );
        if (!reg) return { ok: false, error: "Selected GST Registration does not belong to active organization." };

        const orgMasters = state.hsnMasters.filter((m) => m.organizationId === state.activeOrgId);
        const calc = calculateInvoiceTaxes(params.lines, {
          supplierRegistration:
            params.direction === "Sales"
              ? reg
              : {
                  stateCode: (params.counterpartyGstin || reg.stateCode).slice(0, 2),
                  registrationType: "Regular",
                },
          placeOfSupplyStateCode: params.placeOfSupplyStateCode,
          supplyCategory: params.supplyCategory,
          reverseCharge: params.reverseCharge,
          invoiceDate: params.invoiceDate,
          hsnMasters: orgMasters,
        });

        const posState = getStateByCode(params.placeOfSupplyStateCode);
        const seriesDocType =
          params.documentKind === "Credit Note"
            ? "Credit Note"
            : params.documentKind === "Debit Note"
            ? "Debit Note"
            : params.direction === "Purchase"
            ? "Purchase Voucher"
            : "Sales Invoice";

        const series =
          reg.invoiceSeries.find((s) => s.documentType === seriesDocType && s.active) ||
          reg.invoiceSeries[0];
        const seqNum = series ? series.nextSequence : state.invoices.length + 100;
        const prefix = series ? series.prefix : `INV/${reg.stateCode}/26-27/`;
        const invoiceNumber = `${prefix}${seqNum}`;

        const actor = useAppStore.getState().user.name;
        const newInv: GSTInvoice = {
          id: `${params.direction === "Purchase" ? "PINV" : "INV"}-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          gstRegistrationId: reg.id,
          direction: params.direction,
          documentKind: params.documentKind,
          supplyCategory: params.supplyCategory,
          invoiceNumber,
          financialYear: reg.financialYear,
          invoiceDate: params.invoiceDate,
          dueDate: params.dueDate,
          supplierGstin:
            params.direction === "Sales" ? reg.gstin : (params.counterpartyGstin || "URP").toUpperCase(),
          supplierLegalName: params.direction === "Sales" ? reg.legalName : params.counterpartyName,
          supplierStateCode:
            params.direction === "Sales" ? reg.stateCode : (params.counterpartyGstin || reg.stateCode).slice(0, 2),
          supplierStateName: params.direction === "Sales" ? reg.stateName : posState?.name || reg.stateName,
          supplierAddress:
            params.direction === "Sales"
              ? `${reg.registeredAddress}, ${reg.city} - ${reg.pincode}`
              : params.billingAddress,
          counterpartyId: params.counterpartyId,
          counterpartyName: params.counterpartyName,
          counterpartyGstin: params.counterpartyGstin ? params.counterpartyGstin.toUpperCase() : undefined,
          billingAddress: params.billingAddress,
          shippingAddress: params.shippingAddress,
          placeOfSupplyStateCode: params.placeOfSupplyStateCode,
          placeOfSupplyStateName: posState?.name || reg.stateName,
          isIntraState: calc.isIntraState,
          reverseCharge: params.reverseCharge,
          exportLutNumber: params.exportLutNumber,
          currency: params.currency,
          exchangeRate: params.exchangeRate || 1,
          linkedJobId: params.linkedJobId,
          linkedJobNumber: params.linkedJobNumber,
          linkedShipmentId: params.linkedShipmentId,
          linkedShipmentNumber: params.linkedShipmentNumber,
          originalInvoiceId: params.originalInvoiceId,
          originalInvoiceNumber: params.originalInvoiceNumber,
          adjustmentReason: params.adjustmentReason,
          items: calc.items,
          subtotalPaise: calc.subtotalPaise,
          totalDiscountPaise: calc.totalDiscountPaise,
          taxableValuePaise: calc.taxableValuePaise,
          cgstTotalPaise: calc.cgstTotalPaise,
          sgstTotalPaise: calc.sgstTotalPaise,
          igstTotalPaise: calc.igstTotalPaise,
          cessTotalPaise: calc.cessTotalPaise,
          taxTotalPaise: calc.taxTotalPaise,
          roundOffPaise: calc.roundOffPaise,
          grandTotalPaise: calc.grandTotalPaise,
          paidAmountPaise: 0,
          balanceDuePaise: calc.grandTotalPaise,
          requiresFinanceApproval: calc.requiresFinanceApproval,
          approvalFlagReason: calc.approvalFlagReasons.join(" "),
          status: params.submitForApproval || calc.requiresFinanceApproval ? "Pending Approval" : "Draft",
          payments: [],
          notes: params.notes,
          createdBy: actor,
          createdAt: todayDate(),
          updatedAt: todayDate(),
        };

        set((s) => ({
          invoices: [newInv, ...s.invoices],
          registrations: s.registrations.map((r) =>
            r.id === reg.id
              ? {
                  ...r,
                  invoiceSeries: r.invoiceSeries.map((ser) =>
                    series && ser.id === series.id
                      ? { ...ser, nextSequence: ser.nextSequence + 1 }
                      : ser
                  ),
                }
              : r
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: reg.id,
              entityType:
                params.documentKind === "Credit Note" || params.documentKind === "Debit Note"
                  ? "CreditDebitNote"
                  : "Invoice",
              entityId: newInv.id,
              action: "INVOICE_CREATED",
              description: `Created ${newInv.documentKind} ${newInv.invoiceNumber} for ${newInv.counterpartyName} (${newInv.status}).`,
            }),
            ...s.auditLogs,
          ],
        }));

        return { ok: true, invoice: newInv };
      },

      updateDraftInvoice: (invoiceId, lines, notes) => {
        const state = get();
        const inv = state.invoices.find(
          (i) => i.id === invoiceId && i.organizationId === state.activeOrgId
        );
        if (!inv) return { ok: false, error: "Invoice not found in active organization." };
        if (inv.status !== "Draft" && inv.status !== "Pending Approval") {
          return {
            ok: false,
            error: `Immutable Guard: Invoice ${inv.invoiceNumber} is ${inv.status}. Issued or settled invoices cannot be edited directly — create a Credit/Debit Note or cancel.`,
          };
        }

        const reg = state.registrations.find((r) => r.id === inv.gstRegistrationId);
        if (!reg) return { ok: false, error: "Supplier registration missing." };

        const orgMasters = state.hsnMasters.filter((m) => m.organizationId === state.activeOrgId);
        const calc = calculateInvoiceTaxes(lines, {
          supplierRegistration: reg,
          placeOfSupplyStateCode: inv.placeOfSupplyStateCode,
          supplyCategory: inv.supplyCategory,
          reverseCharge: inv.reverseCharge,
          invoiceDate: inv.invoiceDate,
          hsnMasters: orgMasters,
        });

        const actor = useAppStore.getState().user.name;
        set((s) => ({
          invoices: s.invoices.map((i) =>
            i.id === invoiceId
              ? {
                  ...i,
                  items: calc.items,
                  subtotalPaise: calc.subtotalPaise,
                  totalDiscountPaise: calc.totalDiscountPaise,
                  taxableValuePaise: calc.taxableValuePaise,
                  cgstTotalPaise: calc.cgstTotalPaise,
                  sgstTotalPaise: calc.sgstTotalPaise,
                  igstTotalPaise: calc.igstTotalPaise,
                  cessTotalPaise: calc.cessTotalPaise,
                  taxTotalPaise: calc.taxTotalPaise,
                  roundOffPaise: calc.roundOffPaise,
                  grandTotalPaise: calc.grandTotalPaise,
                  balanceDuePaise: Math.max(0, calc.grandTotalPaise - i.paidAmountPaise),
                  requiresFinanceApproval: calc.requiresFinanceApproval,
                  approvalFlagReason: calc.approvalFlagReasons.join(" "),
                  notes: notes !== undefined ? notes : i.notes,
                  updatedAt: todayDate(),
                }
              : i
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: inv.gstRegistrationId,
              entityType: "Invoice",
              entityId: inv.id,
              action: "DRAFT_UPDATED",
              description: `Updated draft ${inv.invoiceNumber}.`,
            }),
            ...s.auditLogs,
          ],
        }));

        return { ok: true };
      },

      approveInvoice: (invoiceId) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canApproveInvoices) {
          return { ok: false, error: `Role "${state.currentRole}" cannot approve invoices.` };
        }
        const inv = state.invoices.find(
          (i) => i.id === invoiceId && i.organizationId === state.activeOrgId
        );
        if (!inv) return { ok: false, error: "Invoice not found." };
        if (inv.status !== "Draft" && inv.status !== "Pending Approval") {
          return { ok: false, error: `Cannot approve invoice in status ${inv.status}.` };
        }
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          invoices: s.invoices.map((i) =>
            i.id === invoiceId
              ? { ...i, status: "Approved", approvedBy: actor, updatedAt: todayDate() }
              : i
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: inv.gstRegistrationId,
              entityType: "Invoice",
              entityId: inv.id,
              action: "INVOICE_APPROVED",
              description: `Approved ${inv.documentKind} ${inv.invoiceNumber}.`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      issueInvoice: (invoiceId) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canIssueOrCancelInvoices) {
          return { ok: false, error: `Role "${state.currentRole}" lacks permission to issue invoices.` };
        }
        const inv = state.invoices.find(
          (i) => i.id === invoiceId && i.organizationId === state.activeOrgId
        );
        if (!inv) return { ok: false, error: "Invoice not found." };
        if (inv.requiresFinanceApproval && inv.status !== "Approved") {
          return {
            ok: false,
            error: "Tax treatment flagged for review. Finance approval is required before issuing.",
          };
        }
        if (inv.status !== "Approved" && inv.status !== "Draft") {
          return { ok: false, error: `Invoice ${inv.invoiceNumber} is already ${inv.status}.` };
        }

        const actor = useAppStore.getState().user.name;
        const snapshot = {
          snapshotAt: nowStamp(),
          snapshotBy: actor,
          invoiceNumber: inv.invoiceNumber,
          supplierGstin: inv.supplierGstin,
          recipientGstin: inv.counterpartyGstin,
          placeOfSupplyCode: inv.placeOfSupplyStateCode,
          taxableTotalPaise: inv.taxableValuePaise,
          cgstTotalPaise: inv.cgstTotalPaise,
          sgstTotalPaise: inv.sgstTotalPaise,
          igstTotalPaise: inv.igstTotalPaise,
          cessTotalPaise: inv.cessTotalPaise,
          roundOffPaise: inv.roundOffPaise,
          grandTotalPaise: inv.grandTotalPaise,
          items: inv.items,
        };

        set((s) => ({
          invoices: s.invoices.map((i) =>
            i.id === invoiceId
              ? {
                  ...i,
                  status: "Issued",
                  issuedBy: actor,
                  approvedBy: i.approvedBy || actor,
                  issuedSnapshot: snapshot,
                  updatedAt: todayDate(),
                }
              : i
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: inv.gstRegistrationId,
              entityType: "Invoice",
              entityId: inv.id,
              action: "INVOICE_ISSUED",
              description: `Issued ${inv.documentKind} ${inv.invoiceNumber} with immutable snapshot lock.`,
            }),
            ...s.auditLogs,
          ],
        }));

        return { ok: true };
      },

      cancelInvoice: (invoiceId, reason) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canIssueOrCancelInvoices) {
          return { ok: false, error: `Role "${state.currentRole}" lacks cancellation permission.` };
        }
        const inv = state.invoices.find(
          (i) => i.id === invoiceId && i.organizationId === state.activeOrgId
        );
        if (!inv) return { ok: false, error: "Invoice not found." };
        if (inv.paidAmountPaise > 0) {
          return { ok: false, error: "Cannot cancel an invoice with recorded payments. Issue a Credit Note instead." };
        }
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          invoices: s.invoices.map((i) =>
            i.id === invoiceId
              ? {
                  ...i,
                  status: "Cancelled",
                  cancellationReason: reason,
                  cancelledAt: nowStamp(),
                  cancelledBy: actor,
                  updatedAt: todayDate(),
                }
              : i
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: inv.gstRegistrationId,
              entityType: "Invoice",
              entityId: inv.id,
              action: "INVOICE_CANCELLED",
              description: `Cancelled ${inv.invoiceNumber}. Reason: ${reason}`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      recordPayment: (params) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canRecordPayments) {
          return { ok: false, error: `Role "${state.currentRole}" cannot record payments.` };
        }
        const inv = state.invoices.find(
          (i) => i.id === params.invoiceId && i.organizationId === state.activeOrgId
        );
        if (!inv) return { ok: false, error: "Invoice not found." };
        if (inv.status === "Draft" || inv.status === "Cancelled") {
          return { ok: false, error: `Cannot record payment for ${inv.status} invoice.` };
        }
        const totalSettled = params.amountPaise + (params.tdsDeductedPaise || 0);
        if (totalSettled <= 0) return { ok: false, error: "Payment amount must be positive." };

        const actor = useAppStore.getState().user.name;
        const payment: InvoicePaymentRecord = {
          id: `PAY-${Date.now().toString().slice(-6)}`,
          invoiceId: inv.id,
          paymentDate: params.paymentDate,
          amountPaise: params.amountPaise,
          tdsDeductedPaise: params.tdsDeductedPaise || 0,
          mode: params.mode,
          referenceNumber: params.referenceNumber,
          notes: params.notes,
          recordedBy: actor,
          recordedAt: nowStamp(),
        };

        const nextPaid = Math.min(inv.grandTotalPaise, inv.paidAmountPaise + totalSettled);
        const nextDue = Math.max(0, inv.grandTotalPaise - nextPaid);
        const nextStatus = nextDue === 0 ? "Paid" : "Partially Paid";

        set((s) => ({
          invoices: s.invoices.map((i) =>
            i.id === inv.id
              ? {
                  ...i,
                  paidAmountPaise: nextPaid,
                  balanceDuePaise: nextDue,
                  status: nextStatus,
                  payments: [payment, ...i.payments],
                  updatedAt: todayDate(),
                }
              : i
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: inv.gstRegistrationId,
              entityType: "Invoice",
              entityId: inv.id,
              action: "PAYMENT_RECORDED",
              description: `Recorded payment ref ${payment.referenceNumber} for ${inv.invoiceNumber} (${nextStatus}).`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      saveDemoEInvoice: (record, callLogs) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canGenerateDemoIrnOrEwb) {
          return { ok: false, error: `Role "${state.currentRole}" cannot trigger DEMO E-Invoice generation.` };
        }
        const actor = useAppStore.getState().user.name;
        const created: DemoEInvoiceRecord = {
          ...record,
          id: `EINV-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          createdBy: actor,
          createdAt: nowStamp(),
        };
        set((s) => ({
          eInvoices: [created, ...s.eInvoices.filter((e) => e.invoiceId !== record.invoiceId)],
          invoices: s.invoices.map((i) =>
            i.id === record.invoiceId ? { ...i, eInvoiceId: created.id } : i
          ),
          providerLogs: callLogs ? [...callLogs, ...s.providerLogs].slice(0, 120) : s.providerLogs,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: record.gstRegistrationId,
              entityType: "EInvoice",
              entityId: created.id,
              action: "DEMO_IRN_GENERATED",
              description: `Generated simulated DEMO IRN (${created.irn.slice(0, 22)}...) for ${record.invoiceNumber}.`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true, data: created };
      },

      cancelDemoEInvoice: (eInvoiceId, reason, callLogs) => {
        const state = get();
        const target = state.eInvoices.find(
          (e) => e.id === eInvoiceId && e.organizationId === state.activeOrgId
        );
        if (!target) return;
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          eInvoices: s.eInvoices.map((e) =>
            e.id === eInvoiceId
              ? { ...e, status: "Cancelled", cancelReason: reason, cancelledAt: nowStamp() }
              : e
          ),
          providerLogs: callLogs ? [...callLogs, ...s.providerLogs].slice(0, 120) : s.providerLogs,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: target.gstRegistrationId,
              entityType: "EInvoice",
              entityId: eInvoiceId,
              action: "DEMO_IRN_CANCELLED",
              description: `Cancelled DEMO IRN for ${target.invoiceNumber}. Reason: ${reason}`,
            }),
            ...s.auditLogs,
          ],
        }));
      },

      addEWayBill: (record, callLogs) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canGenerateDemoIrnOrEwb) {
          return { ok: false, error: `Role "${state.currentRole}" lacks E-Way Bill permission.` };
        }
        const actor = useAppStore.getState().user.name;
        const newEwb: EWayBillRecord = {
          ...record,
          id: `EWB-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          vehicleHistory: [
            {
              id: `VH-${Date.now()}`,
              updatedAt: nowStamp(),
              updatedBy: actor,
              vehicleNumber: record.vehicleNumber,
              transportMode: record.transportMode,
              fromPlace: record.dispatchFrom,
              reasonCode: "Initial Part-B Entry",
            },
          ],
          createdBy: actor,
        };
        set((s) => ({
          eWayBills: [newEwb, ...s.eWayBills],
          invoices: record.invoiceId
            ? s.invoices.map((i) => (i.id === record.invoiceId ? { ...i, eWayBillId: newEwb.id } : i))
            : s.invoices,
          providerLogs: callLogs ? [...callLogs, ...s.providerLogs].slice(0, 120) : s.providerLogs,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: record.gstRegistrationId,
              entityType: "EWayBill",
              entityId: newEwb.id,
              action: record.isSimulated ? "DEMO_EWB_GENERATED" : "MANUAL_EWB_RECORDED",
              description: `Recorded ${newEwb.source} E-Way Bill ${newEwb.ewbNumber} (Vehicle ${newEwb.vehicleNumber}).`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true, data: newEwb };
      },

      updateEWayBillVehicle: (ewbId, update, callLogs) => {
        const state = get();
        const target = state.eWayBills.find(
          (e) => e.id === ewbId && e.organizationId === state.activeOrgId
        );
        if (!target) return;
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          eWayBills: s.eWayBills.map((e) =>
            e.id === ewbId
              ? {
                  ...e,
                  vehicleNumber: update.vehicleNumber,
                  transportMode: update.transportMode,
                  vehicleHistory: [
                    {
                      id: `VH-${Date.now()}`,
                      updatedAt: nowStamp(),
                      updatedBy: actor,
                      ...update,
                    },
                    ...e.vehicleHistory,
                  ],
                }
              : e
          ),
          providerLogs: callLogs ? [...callLogs, ...s.providerLogs].slice(0, 120) : s.providerLogs,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: target.gstRegistrationId,
              entityType: "EWayBill",
              entityId: ewbId,
              action: "EWB_VEHICLE_UPDATED",
              description: `Updated EWB ${target.ewbNumber} vehicle to ${update.vehicleNumber}.`,
            }),
            ...s.auditLogs,
          ],
        }));
      },

      cancelEWayBill: (ewbId, reason, callLogs) => {
        const state = get();
        const target = state.eWayBills.find(
          (e) => e.id === ewbId && e.organizationId === state.activeOrgId
        );
        if (!target) return;
        const actor = useAppStore.getState().user.name;
        set((s) => ({
          eWayBills: s.eWayBills.map((e) =>
            e.id === ewbId ? { ...e, status: "Cancelled", cancelReason: reason, cancelledAt: nowStamp() } : e
          ),
          providerLogs: callLogs ? [...callLogs, ...s.providerLogs].slice(0, 120) : s.providerLogs,
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: target.gstRegistrationId,
              entityType: "EWayBill",
              entityId: ewbId,
              action: "EWB_CANCELLED",
              description: `Cancelled E-Way Bill ${target.ewbNumber}. Reason: ${reason}`,
            }),
            ...s.auditLogs,
          ],
        }));
      },

      recomputeReconciliation: (gstRegistrationId, returnPeriod) => {
        const state = get();
        const existingDecisions = new Map<string, Partial<ReconciliationItem>>();
        state.reconciliationItems
          .filter(
            (r) =>
              r.organizationId === state.activeOrgId &&
              r.gstRegistrationId === gstRegistrationId &&
              r.returnPeriod === returnPeriod
          )
          .forEach((r) => {
            const key = `${r.supplierGstin.toUpperCase()}|${r.invoiceNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, "")}`;
            existingDecisions.set(key, {
              itcDecision: r.itcDecision,
              itcDecisionBy: r.itcDecisionBy,
              itcDecisionAt: r.itcDecisionAt,
              itcDecisionNotes: r.itcDecisionNotes,
            });
          });

        const period2b = state.gstr2bRecords.filter(
          (g) =>
            g.organizationId === state.activeOrgId &&
            g.gstRegistrationId === gstRegistrationId &&
            g.returnPeriod === returnPeriod
        );

        const nextPeriodItems = runGstr2bReconciliation({
          organizationId: state.activeOrgId,
          gstRegistrationId,
          returnPeriod,
          purchaseInvoices: state.invoices,
          gstr2bRecords: period2b,
          existingDecisions,
        });

        const others = state.reconciliationItems.filter(
          (r) =>
            !(
              r.organizationId === state.activeOrgId &&
              r.gstRegistrationId === gstRegistrationId &&
              r.returnPeriod === returnPeriod
            )
        );

        set({ reconciliationItems: [...nextPeriodItems, ...others] });
      },

      decideItcEligibility: (reconItemId, decision, notes) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canApproveItc) {
          return { ok: false, error: `Role "${state.currentRole}" lacks ITC Eligibility approval permission.` };
        }
        const target = state.reconciliationItems.find(
          (r) => r.id === reconItemId && r.organizationId === state.activeOrgId
        );
        if (!target) return { ok: false, error: "Reconciliation record not found." };
        const actor = useAppStore.getState().user.name;

        set((s) => ({
          reconciliationItems: s.reconciliationItems.map((r) =>
            r.id === reconItemId
              ? {
                  ...r,
                  itcDecision: decision,
                  itcDecisionBy: actor,
                  itcDecisionAt: nowStamp(),
                  itcDecisionNotes: notes,
                }
              : r
          ),
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: target.gstRegistrationId,
              entityType: "Reconciliation",
              entityId: reconItemId,
              action: "ITC_DECISION_RECORDED",
              description: `Set ITC status "${decision}" for supplier invoice ${target.invoiceNumber} (${target.supplierName}).`,
            }),
            ...s.auditLogs,
          ],
        }));

        return { ok: true };
      },

      savePreparedReturn: (snapshot) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canPrepareReturns) {
          return { ok: false, error: `Role "${state.currentRole}" lacks Return Preparation permission.` };
        }
        const actor = useAppStore.getState().user.name;
        const created: GSTPreparedReturnSnapshot = {
          ...snapshot,
          id: `RET-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          isFiledOnPortal: false,
          preparedBy: actor,
          preparedAt: nowStamp(),
        };
        set((s) => ({
          preparedReturns: [created, ...s.preparedReturns],
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: snapshot.gstRegistrationId,
              entityType: "Return",
              entityId: created.id,
              action: "RETURN_PREPARED_LOCALLY",
              description: `Prepared local ${snapshot.returnType} summary for ${snapshot.gstin} (${snapshot.returnPeriod}). NOT filed on GST portal.`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      recordTaxPayment: (payment) => {
        const state = get();
        const perms = getPermissionsForRole(state.currentRole);
        if (!perms.canRecordPayments) {
          return { ok: false, error: `Role "${state.currentRole}" cannot record tax challan payments.` };
        }
        const actor = useAppStore.getState().user.name;
        const created: TaxChallanPayment = {
          ...payment,
          id: `CHAL-${Date.now().toString().slice(-6)}`,
          organizationId: state.activeOrgId,
          status: "Recorded Locally",
          recordedBy: actor,
          createdAt: nowStamp(),
        };
        set((s) => ({
          taxPayments: [created, ...s.taxPayments],
          auditLogs: [
            makeAudit(s, actor, {
              gstRegistrationId: payment.gstRegistrationId,
              entityType: "TaxPayment",
              entityId: created.id,
              action: "TAX_CHALLAN_RECORDED",
              description: `Recorded local tax payment challan ${created.challanNumber} for period ${created.returnPeriod}.`,
            }),
            ...s.auditLogs,
          ],
        }));
        return { ok: true };
      },

      appendProviderLogs: (logs) =>
        set((s) => ({ providerLogs: [...logs, ...s.providerLogs].slice(0, 120) })),
    }),
    {
      name: "floq-gst-finance-store-v1",
      partialize: (state) => ({
        organizations: state.organizations,
        activeOrgId: state.activeOrgId,
        activeRegistrationId: state.activeRegistrationId,
        currentRole: state.currentRole,
        registrations: state.registrations,
        hsnMasters: state.hsnMasters,
        taxRules: state.taxRules,
        invoices: state.invoices,
        eInvoices: state.eInvoices,
        eWayBills: state.eWayBills,
        gstr2bRecords: state.gstr2bRecords,
        reconciliationItems: state.reconciliationItems,
        preparedReturns: state.preparedReturns,
        taxPayments: state.taxPayments,
        importBatches: state.importBatches,
        auditLogs: state.auditLogs,
        providerLogs: state.providerLogs,
      }),
    }
  )
);
