export type GSTEnvironment = "DEMO" | "SANDBOX" | "PRODUCTION";

export type FinanceRole =
  | "Admin"
  | "Finance Manager"
  | "GST Compliance Officer"
  | "Operations Manager"
  | "Viewer";

export interface FinancePermissionSet {
  canManageRegistrations: boolean;
  canManageMasters: boolean;
  canImportData: boolean;
  canCreateInvoices: boolean;
  canApproveInvoices: boolean;
  canIssueOrCancelInvoices: boolean;
  canGenerateDemoIrnOrEwb: boolean;
  canApproveItc: boolean;
  canRecordPayments: boolean;
  canPrepareReturns: boolean;
}

export interface FinanceOrganization {
  id: string;
  name: string;
  code: string;
  pan: string;
  baseCurrency: "INR";
  defaultFyStartMonth: number; // 4 = April
}

export type GSTRegistrationType =
  | "Regular"
  | "Composition"
  | "SEZ Developer"
  | "SEZ Unit"
  | "ISD"
  | "Casual";

export interface AdditionalBusinessLocation {
  id: string;
  label: string;
  address: string;
  city: string;
  pincode: string;
  natureOfBusiness: string;
}

export interface InvoiceSeriesConfig {
  id: string;
  documentType: "Sales Invoice" | "Purchase Voucher" | "Credit Note" | "Debit Note" | "Delivery Challan";
  prefix: string;
  financialYear: string;
  nextSequence: number;
  active: boolean;
}

export interface GSTRegistrationDocument {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  certificateNumber?: string;
}

export interface GSTRegistration {
  id: string;
  organizationId: string;
  gstin: string;
  legalName: string;
  tradeName: string;
  stateName: string;
  stateCode: string; // 2 digits e.g. "33"
  registrationType: GSTRegistrationType;
  registeredAddress: string;
  city: string;
  pincode: string;
  financialYear: string; // e.g. "2026-27"
  invoiceSeries: InvoiceSeriesConfig[];
  additionalLocations: AdditionalBusinessLocation[];
  certificates: GSTRegistrationDocument[];
  isActive: boolean;
  isDefault?: boolean;
  effectiveFrom: string;
  createdAt: string;
  updatedAt: string;
}

export interface IndianStateMaster {
  code: string;
  name: string;
  tinPrefix: string;
  isUnionTerritory: boolean;
}

export type TaxTreatmentType =
  | "Taxable"
  | "Exempt"
  | "Nil-Rated"
  | "Non-GST"
  | "Zero-Rated Export"
  | "SEZ";

export interface HSNSACMaster {
  id: string;
  organizationId: string;
  code: string;
  type: "HSN" | "SAC";
  description: string;
  taxCategory: TaxTreatmentType;
  igstRate: number;
  cgstRate: number;
  sgstRate: number;
  cessRate: number;
  reverseChargeApplicable: boolean;
  exemptionNotification?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  source: string;
  version: number;
  importedBy?: string;
  importedAt?: string;
  isActive: boolean;
}

export interface TaxRuleMaster {
  id: string;
  organizationId: string;
  ruleName: string;
  supplyType: "B2B" | "B2C" | "Export" | "SEZ" | "Import of Services" | "GTA Reverse Charge";
  placeOfSupplyRule: string;
  taxTreatment: TaxTreatmentType;
  defaultRate: number;
  reverseCharge: boolean;
  effectiveFrom: string;
  notes?: string;
  isActive: boolean;
}

export type InvoiceDirection = "Sales" | "Purchase";
export type GSTDocumentKind = "Tax Invoice" | "Purchase Bill" | "Credit Note" | "Debit Note" | "Bill of Supply";
export type SupplyCategory = "B2B" | "B2CL" | "B2CS" | "EXPWP" | "EXPWOP" | "SEZWP" | "SEZWOP" | "RCM";

export type InvoiceLifecycleStatus =
  | "Draft"
  | "Pending Approval"
  | "Approved"
  | "Issued"
  | "Partially Paid"
  | "Paid"
  | "Cancelled";

export interface GSTInvoiceLineItem {
  id: string;
  description: string;
  hsnSacCode: string;
  hsnSacType: "HSN" | "SAC";
  chargeCategory:
    | "Freight"
    | "Transport"
    | "Customs"
    | "Documentation"
    | "Warehousing"
    | "Demurrage"
    | "Other";
  quantity: number;
  unit: string;
  ratePaise: number; // integer paise (or minor units in currency)
  discountPaise: number;
  taxableValuePaise: number;
  taxTreatment: TaxTreatmentType;
  gstRatePercent: number;
  cgstRatePercent: number;
  sgstRatePercent: number;
  igstRatePercent: number;
  cessRatePercent: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  cessPaise: number;
  totalPaise: number;
  sourceChargeKey?: string; // Prevents duplicate job billing
}

export interface InvoicePaymentRecord {
  id: string;
  invoiceId: string;
  paymentDate: string;
  amountPaise: number;
  tdsDeductedPaise: number;
  mode: "NEFT" | "RTGS" | "IMPS" | "UPI" | "Cheque" | "Bank Transfer";
  referenceNumber: string;
  notes?: string;
  recordedBy: string;
  recordedAt: string;
}

export interface InvoiceSnapshot {
  snapshotAt: string;
  snapshotBy: string;
  invoiceNumber: string;
  supplierGstin: string;
  recipientGstin?: string;
  placeOfSupplyCode: string;
  taxableTotalPaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  cessTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  items: GSTInvoiceLineItem[];
}

export interface GSTInvoice {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  direction: InvoiceDirection;
  documentKind: GSTDocumentKind;
  supplyCategory: SupplyCategory;
  invoiceNumber: string;
  financialYear: string;
  invoiceDate: string;
  dueDate: string;
  supplierGstin: string;
  supplierLegalName: string;
  supplierStateCode: string;
  supplierStateName: string;
  supplierAddress: string;
  counterpartyId?: string;
  counterpartyName: string;
  counterpartyGstin?: string;
  billingAddress: string;
  shippingAddress?: string;
  placeOfSupplyStateCode: string;
  placeOfSupplyStateName: string;
  isIntraState: boolean;
  reverseCharge: boolean;
  exportLutNumber?: string;
  currency: "INR" | "USD" | "EUR" | "AED" | "SGD";
  exchangeRate: number; // 1 for INR
  linkedJobId?: string;
  linkedJobNumber?: string;
  linkedShipmentId?: string;
  linkedShipmentNumber?: string;
  originalInvoiceId?: string; // For Credit / Debit Note
  originalInvoiceNumber?: string;
  adjustmentReason?: string;
  items: GSTInvoiceLineItem[];
  subtotalPaise: number;
  totalDiscountPaise: number;
  taxableValuePaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  cessTotalPaise: number;
  taxTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  paidAmountPaise: number;
  balanceDuePaise: number;
  requiresFinanceApproval: boolean;
  approvalFlagReason?: string;
  status: InvoiceLifecycleStatus;
  issuedSnapshot?: InvoiceSnapshot;
  payments: InvoicePaymentRecord[];
  eInvoiceId?: string;
  eWayBillId?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  notes?: string;
  createdBy: string;
  approvedBy?: string;
  issuedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobBillableCharge {
  chargeKey: string;
  jobId: string;
  jobNumber: string;
  shipmentId?: string;
  shipmentNumber?: string;
  chargeCategory: GSTInvoiceLineItem["chargeCategory"];
  description: string;
  hsnSacCode: string;
  hsnSacType: "HSN" | "SAC";
  quantity: number;
  unit: string;
  ratePaise: number;
  defaultGstRate: number;
  alreadyBilledInvoiceId?: string;
  alreadyBilledInvoiceNumber?: string;
  // NOTE: Internal cost is strictly excluded when constructing customer invoices
}

export interface DemoEInvoiceRecord {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  invoiceId: string;
  invoiceNumber: string;
  counterpartyName: string;
  counterpartyGstin?: string;
  invoiceDate: string;
  grandTotalPaise: number;
  environment: GSTEnvironment;
  isSimulated: true; // Always explicit DEMO flag
  providerName: string;
  irn: string;
  ackNo: string;
  ackDt: string;
  signedQrPayload: string;
  status: "DEMO IRN Generated" | "Cancelled";
  cancelReason?: string;
  cancelledAt?: string;
  idempotencyKey: string;
  createdBy: string;
  createdAt: string;
}

export type TransportModeCode = "1 - Road" | "2 - Rail" | "3 - Air" | "4 - Ship";

export interface EWayBillVehicleUpdate {
  id: string;
  updatedAt: string;
  updatedBy: string;
  vehicleNumber: string;
  transportMode: TransportModeCode;
  fromPlace: string;
  reasonCode: string;
  remarks?: string;
}

export interface EWayBillRecord {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  ewbNumber: string;
  source: "DEMO Simulation" | "Manual / External Entry";
  isSimulated: boolean;
  invoiceId?: string;
  invoiceNumber?: string;
  shipmentId?: string;
  shipmentNumber?: string;
  supplierGstin: string;
  recipientGstin?: string;
  recipientName: string;
  hsnCode: string;
  taxableValuePaise: number;
  transporterName: string;
  transporterId?: string;
  transportMode: TransportModeCode;
  vehicleNumber: string;
  vehicleType: "Regular" | "ODC";
  dispatchFrom: string;
  dispatchPincode: string;
  deliverTo: string;
  deliveryPincode: string;
  distanceKm: number;
  generatedAt: string;
  validUpto: string;
  status: "DEMO EWB Generated" | "Manual / External" | "Cancelled";
  vehicleHistory: EWayBillVehicleUpdate[];
  cancelReason?: string;
  cancelledAt?: string;
  createdBy: string;
}

export type GSTR2BMatchStatus =
  | "Exact Match"
  | "Partial Match"
  | "Tax Mismatch"
  | "Date Mismatch"
  | "Missing in Books"
  | "Missing in 2B"
  | "Duplicate";

export type ITCDecisionStatus =
  | "Pending Review"
  | "ITC Approved"
  | "ITC On Hold"
  | "Ineligible"
  | "Reversed";

export interface GSTR2BRecord {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  returnPeriod: string; // e.g. "082026"
  supplierGstin: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  taxableValuePaise: number;
  igstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  cessPaise: number;
  itcAvailableByRule: boolean;
  importBatchId: string;
  importedAt: string;
}

export interface ReconciliationItem {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  returnPeriod: string;
  matchStatus: GSTR2BMatchStatus;
  discrepancyNote?: string;
  purchaseInvoiceId?: string;
  purchaseInvoiceNumber?: string;
  gstr2bRecordId?: string;
  supplierGstin: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: string;
  booksTaxablePaise: number;
  booksTaxPaise: number;
  portalTaxablePaise: number;
  portalTaxPaise: number;
  variancePaise: number;
  itcDecision: ITCDecisionStatus;
  itcDecisionBy?: string;
  itcDecisionAt?: string;
  itcDecisionNotes?: string;
}

export interface TaxChallanPayment {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  returnPeriod: string;
  challanNumber: string; // CPIN / DEMO-CPIN
  paymentDate: string;
  paymentMode: "Online NEFT/RTGS" | "Over the Counter" | "Net Banking";
  igstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  cessPaise: number;
  interestPaise: number;
  lateFeePaise: number;
  totalPaidPaise: number;
  status: "Verified" | "Recorded Locally";
  recordedBy: string;
  createdAt: string;
}

export interface GSTPreparedReturnSnapshot {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  gstin: string;
  returnType: "GSTR-1" | "GSTR-3B";
  returnPeriod: string; // MMYYYY e.g. "082026"
  status: "Prepared Locally"; // Never claim Filed on GST portal
  isFiledOnPortal: false;
  totalTaxablePaise: number;
  totalOutputTaxPaise: number;
  totalEligibleItcPaise: number;
  netPayablePaise: number;
  validationWarnings: string[];
  preparedBy: string;
  preparedAt: string;
}

export type ImportCategory =
  | "HSN/SAC Masters"
  | "Tax Rates & Rules"
  | "GSTR-2B Purchase Data"
  | "Purchase Invoices"
  | "GSTIN Verification List";

export interface ImportBatchRecord {
  id: string;
  organizationId: string;
  gstRegistrationId: string;
  category: ImportCategory;
  fileName: string;
  format: "CSV" | "XLSX" | "JSON" | "PDF (Manual Verified)";
  source: string;
  effectiveDate: string;
  version: number;
  totalRows: number;
  importedRows: number;
  duplicateRows: number;
  errorRows: number;
  validationSummary: string[];
  importedBy: string;
  importedAt: string;
}

export interface GSTAuditLog {
  id: string;
  organizationId: string;
  gstRegistrationId?: string;
  entityType:
    | "Organization"
    | "GSTRegistration"
    | "MasterData"
    | "Import"
    | "Invoice"
    | "CreditDebitNote"
    | "EInvoice"
    | "EWayBill"
    | "Return"
    | "Reconciliation"
    | "TaxPayment"
    | "ProviderCall";
  entityId: string;
  action: string;
  description: string;
  actorName: string;
  actorRole: FinanceRole;
  timestamp: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface GSTProviderCallLog {
  id: string;
  providerName: string;
  environment: GSTEnvironment;
  operation:
    | "VERIFY_GSTIN"
    | "GENERATE_IRN"
    | "CANCEL_IRN"
    | "GET_IRN_BY_DOC"
    | "GENERATE_EWB"
    | "UPDATE_EWB_VEHICLE"
    | "CANCEL_EWB"
    | "EXPORT_RETURN";
  idempotencyKey: string;
  status: "SUCCESS" | "FAILED" | "STATUS_CHECKED_BEFORE_RETRY";
  httpStatus: number;
  latencyMs: number;
  requestSummary: string;
  responseSummary: string;
  timestamp: string;
}
