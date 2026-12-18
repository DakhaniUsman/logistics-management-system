import { IndianStateMaster, FinanceRole, FinancePermissionSet } from "@/types/gst";

export const INDIAN_STATES: IndianStateMaster[] = [
  { code: "01", name: "Jammu and Kashmir", tinPrefix: "01", isUnionTerritory: true },
  { code: "02", name: "Himachal Pradesh", tinPrefix: "02", isUnionTerritory: false },
  { code: "03", name: "Punjab", tinPrefix: "03", isUnionTerritory: false },
  { code: "04", name: "Chandigarh", tinPrefix: "04", isUnionTerritory: true },
  { code: "05", name: "Uttarakhand", tinPrefix: "05", isUnionTerritory: false },
  { code: "06", name: "Haryana", tinPrefix: "06", isUnionTerritory: false },
  { code: "07", name: "Delhi", tinPrefix: "07", isUnionTerritory: true },
  { code: "08", name: "Rajasthan", tinPrefix: "08", isUnionTerritory: false },
  { code: "09", name: "Uttar Pradesh", tinPrefix: "09", isUnionTerritory: false },
  { code: "10", name: "Bihar", tinPrefix: "10", isUnionTerritory: false },
  { code: "11", name: "Sikkim", tinPrefix: "11", isUnionTerritory: false },
  { code: "12", name: "Arunachal Pradesh", tinPrefix: "12", isUnionTerritory: false },
  { code: "13", name: "Nagaland", tinPrefix: "13", isUnionTerritory: false },
  { code: "14", name: "Manipur", tinPrefix: "14", isUnionTerritory: false },
  { code: "15", name: "Mizoram", tinPrefix: "15", isUnionTerritory: false },
  { code: "16", name: "Tripura", tinPrefix: "16", isUnionTerritory: false },
  { code: "17", name: "Meghalaya", tinPrefix: "17", isUnionTerritory: false },
  { code: "18", name: "Assam", tinPrefix: "18", isUnionTerritory: false },
  { code: "19", name: "West Bengal", tinPrefix: "19", isUnionTerritory: false },
  { code: "20", name: "Jharkhand", tinPrefix: "20", isUnionTerritory: false },
  { code: "21", name: "Odisha", tinPrefix: "21", isUnionTerritory: false },
  { code: "22", name: "Chhattisgarh", tinPrefix: "22", isUnionTerritory: false },
  { code: "23", name: "Madhya Pradesh", tinPrefix: "23", isUnionTerritory: false },
  { code: "24", name: "Gujarat", tinPrefix: "24", isUnionTerritory: false },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu", tinPrefix: "26", isUnionTerritory: true },
  { code: "27", name: "Maharashtra", tinPrefix: "27", isUnionTerritory: false },
  { code: "29", name: "Karnataka", tinPrefix: "29", isUnionTerritory: false },
  { code: "30", name: "Goa", tinPrefix: "30", isUnionTerritory: false },
  { code: "31", name: "Lakshadweep", tinPrefix: "31", isUnionTerritory: true },
  { code: "32", name: "Kerala", tinPrefix: "32", isUnionTerritory: false },
  { code: "33", name: "Tamil Nadu", tinPrefix: "33", isUnionTerritory: false },
  { code: "34", name: "Puducherry", tinPrefix: "34", isUnionTerritory: true },
  { code: "35", name: "Andaman and Nicobar Islands", tinPrefix: "35", isUnionTerritory: true },
  { code: "36", name: "Telangana", tinPrefix: "36", isUnionTerritory: false },
  { code: "37", name: "Andhra Pradesh", tinPrefix: "37", isUnionTerritory: false },
  { code: "38", name: "Ladakh", tinPrefix: "38", isUnionTerritory: true },
  { code: "97", name: "Other Territory", tinPrefix: "97", isUnionTerritory: true },
];

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function normalizeGstin(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function validateGstinFormat(gstin: string): { valid: boolean; error?: string; stateCode?: string } {
  const clean = normalizeGstin(gstin);
  if (!clean) return { valid: false, error: "GSTIN is required" };
  if (clean.length !== 15) return { valid: false, error: "GSTIN must be exactly 15 characters" };
  if (!GSTIN_REGEX.test(clean)) {
    return {
      valid: false,
      error: "Invalid GSTIN format (expected e.g. 33AAACE1234F1Z5)",
    };
  }
  const stateCode = clean.slice(0, 2);
  const matchedState = INDIAN_STATES.find((s) => s.code === stateCode);
  if (!matchedState) {
    return { valid: false, error: `Unknown GST state code "${stateCode}"` };
  }
  return { valid: true, stateCode };
}

export function getStateByCode(code: string): IndianStateMaster | undefined {
  return INDIAN_STATES.find((s) => s.code === code.trim().padStart(2, "0"));
}

export function getStateByName(name: string): IndianStateMaster | undefined {
  const lower = name.trim().toLowerCase();
  return INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === lower || s.name.toLowerCase().includes(lower)
  );
}

export function inferStateFromGstinOrName(gstin?: string, stateOrCity?: string): IndianStateMaster {
  if (gstin) {
    const clean = normalizeGstin(gstin);
    if (clean.length >= 2) {
      const byCode = getStateByCode(clean.slice(0, 2));
      if (byCode) return byCode;
    }
  }
  if (stateOrCity) {
    const text = stateOrCity.toLowerCase();
    if (text.includes("chennai") || text.includes("tamil") || text.includes("sriperumbudur")) {
      return INDIAN_STATES.find((s) => s.code === "33")!;
    }
    if (text.includes("mumbai") || text.includes("jnpt") || text.includes("bhiwandi") || text.includes("maharashtra") || text.includes("pune")) {
      return INDIAN_STATES.find((s) => s.code === "27")!;
    }
    if (text.includes("delhi")) return INDIAN_STATES.find((s) => s.code === "07")!;
    if (text.includes("bengaluru") || text.includes("bangalore") || text.includes("karnataka")) {
      return INDIAN_STATES.find((s) => s.code === "29")!;
    }
    if (text.includes("gujarat") || text.includes("mundra") || text.includes("ahmedabad")) {
      return INDIAN_STATES.find((s) => s.code === "24")!;
    }
    const direct = getStateByName(stateOrCity);
    if (direct) return direct;
  }
  return INDIAN_STATES.find((s) => s.code === "33")!;
}

export function formatPaise(paise: number, currency: string = "INR"): string {
  const major = (paise || 0) / 100;
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

export function toPaise(majorAmount: number): number {
  return Math.round((Number.isFinite(majorAmount) ? majorAmount : 0) * 100);
}

export function toMajor(paise: number): number {
  return Number(((paise || 0) / 100).toFixed(2));
}

export function getPermissionsForRole(role: FinanceRole): FinancePermissionSet {
  switch (role) {
    case "Admin":
      return {
        canManageRegistrations: true,
        canManageMasters: true,
        canImportData: true,
        canCreateInvoices: true,
        canApproveInvoices: true,
        canIssueOrCancelInvoices: true,
        canGenerateDemoIrnOrEwb: true,
        canApproveItc: true,
        canRecordPayments: true,
        canPrepareReturns: true,
      };
    case "Finance Manager":
      return {
        canManageRegistrations: false,
        canManageMasters: true,
        canImportData: true,
        canCreateInvoices: true,
        canApproveInvoices: true,
        canIssueOrCancelInvoices: true,
        canGenerateDemoIrnOrEwb: true,
        canApproveItc: true,
        canRecordPayments: true,
        canPrepareReturns: true,
      };
    case "GST Compliance Officer":
      return {
        canManageRegistrations: true,
        canManageMasters: true,
        canImportData: true,
        canCreateInvoices: false,
        canApproveInvoices: true,
        canIssueOrCancelInvoices: false,
        canGenerateDemoIrnOrEwb: true,
        canApproveItc: true,
        canRecordPayments: false,
        canPrepareReturns: true,
      };
    case "Operations Manager":
      return {
        canManageRegistrations: false,
        canManageMasters: false,
        canImportData: false,
        canCreateInvoices: true,
        canApproveInvoices: false,
        canIssueOrCancelInvoices: false,
        canGenerateDemoIrnOrEwb: true,
        canApproveItc: false,
        canRecordPayments: false,
        canPrepareReturns: false,
      };
    case "Viewer":
    default:
      return {
        canManageRegistrations: false,
        canManageMasters: false,
        canImportData: false,
        canCreateInvoices: false,
        canApproveInvoices: false,
        canIssueOrCancelInvoices: false,
        canGenerateDemoIrnOrEwb: false,
        canApproveItc: false,
        canRecordPayments: false,
        canPrepareReturns: false,
      };
  }
}
