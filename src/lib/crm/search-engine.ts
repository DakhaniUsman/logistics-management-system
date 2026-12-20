import {
  Activity,
  Company,
  Contact,
  Customer,
  FollowUpItem,
  Lead,
} from "@/types/crm";
import {
  getEffectiveFollowUpColumn,
  isSalesCrmActivity,
  normalizeLeadToStage,
} from "./pipeline-helpers";

export type CrmSearchCategory =
  | "Leads"
  | "Companies"
  | "Contacts"
  | "Customers"
  | "Follow-ups"
  | "Activities and Notes";

export interface CrmSearchResultItem {
  id: string;
  recordId: string;
  category: CrmSearchCategory;
  primaryName: string;
  companyName?: string;
  contactInfo?: string;
  snippet?: string;
  matchedField: string;
  status: string;
  score: number;
  target: {
    companyId: string;
    entityType: "Lead" | "Company" | "Contact" | "Customer";
    entityId: string;
    initialTab?: "overview" | "contacts" | "opportunities" | "timeline" | "followups";
    highlightId?: string;
  };
}

export interface CrmSearchDataset {
  leads: Lead[];
  companies: Company[];
  contacts: Contact[];
  customers: Customer[];
  followUps: FollowUpItem[];
  activities: Activity[];
}

export interface CrmSearchOptions {
  query: string;
  limitPerCategory?: number;
  actorRole?: string;
  actorName?: string;
}

export interface CrmSearchResponse {
  query: string;
  normalizedPhoneQuery: string;
  totalCount: number;
  results: CrmSearchResultItem[];
  grouped: Record<CrmSearchCategory, CrmSearchResultItem[]>;
}

const RESTRICTED_ROLES = new Set(["guest", "unauthorized", "warehouse only"]);

export function isCrmSearchAuthorized(role?: string): boolean {
  if (!role) return true;
  return !RESTRICTED_ROLES.has(role.trim().toLowerCase());
}

/**
 * Strips spaces, hyphens, parentheses, dots, and leading '+' / country code prefixes
 * so formatted phone numbers match partial or unformatted numeric queries reliably.
 */
export function normalizePhoneDigits(value?: string): string {
  if (!value) return "";
  return value.replace(/[\s\-().+]/g, "").replace(/\D/g, "");
}

export function isPhoneLikeQuery(query: string): boolean {
  const digits = normalizePhoneDigits(query);
  // Treat as phone query when at least 4 digits exist and majority is phone formatting/digits
  return digits.length >= 4 && /^[\d\s\-().+]+$/.test(query.trim());
}

function phoneVariants(raw?: string): string[] {
  const digits = normalizePhoneDigits(raw);
  if (!digits) return [];
  const variants = new Set<string>([digits]);
  if (digits.startsWith("91") && digits.length > 10) {
    variants.add(digits.slice(2));
  }
  if (digits.startsWith("0") && digits.length > 10) {
    variants.add(digits.slice(1));
  }
  if (digits.length >= 10) {
    variants.add(digits.slice(-10));
  }
  return Array.from(variants);
}

function matchPhone(stored?: string, queryDigits?: string): boolean {
  if (!stored || !queryDigits || queryDigits.length < 3) return false;
  const queryStripped =
    queryDigits.startsWith("91") && queryDigits.length > 10
      ? queryDigits.slice(2)
      : queryDigits.startsWith("0") && queryDigits.length > 10
      ? queryDigits.slice(1)
      : queryDigits;
  return phoneVariants(stored).some(
    (v) => v.includes(queryDigits) || v.includes(queryStripped)
  );
}

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractSnippet(text: string | undefined, queryLower: string, maxLen = 120): string | undefined {
  if (!text) return undefined;
  const idx = text.toLowerCase().indexOf(queryLower);
  if (idx === -1) return text.length > maxLen ? `${text.slice(0, maxLen - 3)}...` : text;
  const start = Math.max(0, idx - 36);
  const end = Math.min(text.length, idx + queryLower.length + 68);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

function findTextMatch(
  fields: Array<{ label: string; value?: string; weight: number }>,
  queryLower: string,
  phoneQueryDigits: string,
  phoneFields: Array<{ label: string; value?: string; weight: number }> = []
): { matchedField: string; snippet?: string; score: number } | null {
  let best: { matchedField: string; snippet?: string; score: number } | null = null;

  for (const field of fields) {
    const val = field.value?.trim();
    if (!val) continue;
    const lower = val.toLowerCase();
    const idx = lower.indexOf(queryLower);
    if (idx !== -1) {
      const exactBonus = lower === queryLower ? 30 : idx === 0 ? 15 : 0;
      const score = field.weight + exactBonus;
      if (!best || score > best.score) {
        best = {
          matchedField: field.label,
          snippet: extractSnippet(val, queryLower),
          score,
        };
      }
    }
  }

  if (phoneQueryDigits.length >= 3) {
    for (const pf of phoneFields) {
      if (matchPhone(pf.value, phoneQueryDigits)) {
        const score = pf.weight + 20;
        if (!best || score > best.score) {
          best = {
            matchedField: pf.label,
            snippet: pf.value,
            score,
          };
        }
      }
    }
  }

  return best;
}

function resolveCompanyIdForRecord(
  dataset: CrmSearchDataset,
  hintCompanyId?: string,
  hintCompanyName?: string
): string {
  if (hintCompanyId && dataset.companies.some((co) => co.id === hintCompanyId)) {
    return hintCompanyId;
  }
  const lower = (hintCompanyName || "").trim().toLowerCase();
  if (lower) {
    const matched = dataset.companies.find((co) => co.companyName.toLowerCase() === lower);
    if (matched) return matched.id;
  }
  return hintCompanyId || dataset.companies[0]?.id || "";
}

function resolveActivityTarget(
  act: Activity,
  dataset: CrmSearchDataset
): CrmSearchResultItem["target"] {
  const idLower = (act.relatedEntityId || "").trim();
  const nameLower = (act.relatedEntityName || "").trim().toLowerCase();

  const resolvedCompanyId =
    (act.companyId && dataset.companies.some((c) => c.id === act.companyId)
      ? act.companyId
      : undefined) ||
    dataset.companies.find((c) => c.id === idLower || c.companyName.toLowerCase() === nameLower)?.id ||
    dataset.leads.find((l) => l.id === idLower || l.companyName.toLowerCase() === nameLower)?.companyId ||
    dataset.customers.find((c) => c.id === idLower || c.companyName.toLowerCase() === nameLower)?.companyId ||
    resolveCompanyIdForRecord(dataset, act.companyId, act.relatedEntityName);

  return {
    companyId: resolvedCompanyId,
    entityType: "Company",
    entityId: resolvedCompanyId,
    initialTab: "timeline",
    highlightId: act.id,
  };
}

function resolveFollowUpTarget(
  fu: FollowUpItem,
  dataset: CrmSearchDataset
): CrmSearchResultItem["target"] {
  const resolvedCompanyId = resolveCompanyIdForRecord(dataset, fu.companyId, fu.companyName);
  return {
    companyId: resolvedCompanyId,
    entityType: "Company",
    entityId: resolvedCompanyId,
    initialTab: "followups",
    highlightId: fu.id,
  };
}

export function searchCrmRecords(
  dataset: CrmSearchDataset,
  options: CrmSearchOptions
): CrmSearchResponse {
  const rawQuery = (options.query || "").trim();
  const emptyGrouped: Record<CrmSearchCategory, CrmSearchResultItem[]> = {
    Leads: [],
    Companies: [],
    Contacts: [],
    Customers: [],
    "Follow-ups": [],
    "Activities and Notes": [],
  };

  if (rawQuery.length < 2) {
    return {
      query: rawQuery,
      normalizedPhoneQuery: "",
      totalCount: 0,
      results: [],
      grouped: emptyGrouped,
    };
  }

  const queryLower = rawQuery.toLowerCase();
  const phoneDigits = isPhoneLikeQuery(rawQuery)
    ? normalizePhoneDigits(rawQuery)
    : rawQuery.replace(/\D/g, "").length >= 4
    ? normalizePhoneDigits(rawQuery)
    : "";
  const limit = Math.min(Math.max(options.limitPerCategory ?? 8, 1), 25);

  const isScopedAgent =
    options.actorRole?.trim().toLowerCase() === "sales agent" &&
    Boolean(options.actorName?.trim());
  const actorLower = (options.actorName || "").trim().toLowerCase();

  // Track company names owned by scoped sales agent so associated company/contacts respect scope
  const scopedCompanyNames = new Set<string>();
  if (isScopedAgent) {
    dataset.leads
      .filter((l) => l.owner.toLowerCase() === actorLower)
      .forEach((l) => scopedCompanyNames.add(l.companyName.toLowerCase()));
    dataset.customers
      .filter((c) => c.accountOwner.toLowerCase() === actorLower)
      .forEach((c) => scopedCompanyNames.add(c.companyName.toLowerCase()));
    dataset.companies
      .filter((co) => co.owner.toLowerCase() === actorLower)
      .forEach((co) => scopedCompanyNames.add(co.companyName.toLowerCase()));
  }

  // 1. Leads
  const leadResults: CrmSearchResultItem[] = [];
  for (const lead of dataset.leads) {
    if (isScopedAgent && lead.owner.toLowerCase() !== actorLower) continue;

    const hit = findTextMatch(
      [
        { label: "Lead Company", value: lead.companyName, weight: 95 },
        { label: "Lead Contact", value: lead.contactName, weight: 92 },
        { label: "Lead Number", value: lead.leadNumber, weight: 88 },
        { label: "Email", value: lead.email, weight: 82 },
        { label: "Phone", value: lead.phone, weight: 80 },
        { label: "Lead Notes", value: lead.notes, weight: 74 },
        { label: "Lead Source", value: lead.source, weight: 65 },
        { label: "Industry & Location", value: `${lead.industry} ${lead.location}`, weight: 60 },
        { label: "Salesperson", value: lead.owner, weight: 58 },
      ],
      queryLower,
      phoneDigits,
      [{ label: "Phone", value: lead.phone, weight: 85 }]
    );

    if (hit) {
      leadResults.push({
        id: `search-lead-${lead.id}`,
        recordId: lead.id,
        category: "Leads",
        primaryName: lead.contactName,
        companyName: lead.companyName,
        contactInfo: `${lead.phone} • ${lead.email}`,
        snippet:
          hit.matchedField === "Lead Notes"
            ? hit.snippet
            : lead.notes
            ? `${hit.matchedField}: ${hit.snippet || ""} — ${lead.notes}`.slice(0, 125)
            : `${hit.matchedField}: ${hit.snippet || ""}`,
        matchedField: hit.matchedField,
        status: normalizeLeadToStage(lead.status),
        score: hit.score,
        target: {
          companyId: resolveCompanyIdForRecord(dataset, lead.companyId, lead.companyName),
          entityType: "Lead",
          entityId: lead.id,
          initialTab: "opportunities",
          highlightId: lead.id,
        },
      });
    }
  }

  // 2. Companies (also match associated contacts so searching company or its contact surfaces the company!)
  const companyResults: CrmSearchResultItem[] = [];
  for (const company of dataset.companies) {
    if (
      isScopedAgent &&
      company.owner.toLowerCase() !== actorLower &&
      !scopedCompanyNames.has(company.companyName.toLowerCase())
    ) {
      continue;
    }

    const assocContacts = dataset.contacts.filter(
      (ct) =>
        ct.companyId === company.id ||
        ct.companyName.toLowerCase() === company.companyName.toLowerCase()
    );
    const assocContactText = assocContacts
      .map((ct) => `${ct.firstName} ${ct.lastName} ${ct.email} ${ct.phone}`)
      .join(" | ");

    const hit = findTextMatch(
      [
        { label: "Company Name", value: company.companyName, weight: 98 },
        { label: "GSTIN", value: company.taxId, weight: 90 },
        { label: "Industry", value: company.industry, weight: 76 },
        { label: "Location", value: `${company.address} ${company.city} ${company.state} ${company.country}`, weight: 72 },
        { label: "Website", value: company.website, weight: 70 },
        { label: "Email", value: company.email, weight: 68 },
        { label: "Associated Contact", value: assocContactText, weight: 62 },
      ],
      queryLower,
      phoneDigits,
      [
        { label: "Company Phone", value: company.phone, weight: 82 },
        ...assocContacts.map((ct) => ({
          label: `Contact Phone (${ct.firstName} ${ct.lastName})`,
          value: ct.phone,
          weight: 70,
        })),
      ]
    );

    if (hit) {
      companyResults.push({
        id: `search-company-${company.id}`,
        recordId: company.id,
        category: "Companies",
        primaryName: company.companyName,
        companyName: `${company.city}, ${company.state || company.country}`,
        contactInfo: `${company.phone} • ${company.email}`,
        snippet:
          hit.matchedField === "Company Name"
            ? `${company.industry}${company.taxId ? ` • GSTIN ${company.taxId}` : ""}`
            : `${hit.matchedField}: ${hit.snippet || ""}`,
        matchedField: hit.matchedField,
        status: company.relationshipStatus || company.status,
        score: hit.score,
        target: {
          companyId: company.id,
          entityType: "Company",
          entityId: company.id,
          initialTab: "overview",
        },
      });
    }
  }

  // 3. Contacts
  const contactResults: CrmSearchResultItem[] = [];
  for (const ct of dataset.contacts) {
    if (
      isScopedAgent &&
      (ct.assignedEmployee || "").toLowerCase() !== actorLower &&
      !scopedCompanyNames.has(ct.companyName.toLowerCase())
    ) {
      continue;
    }

    const fullName = `${ct.firstName} ${ct.lastName}`.trim();
    const hit = findTextMatch(
      [
        { label: "Contact Name", value: fullName, weight: 96 },
        { label: "Email", value: ct.email, weight: 86 },
        { label: "Company", value: ct.companyName, weight: 82 },
        { label: "Designation", value: ct.designation, weight: 74 },
        { label: "Phone", value: ct.phone, weight: 80 },
        { label: "Notes", value: ct.notes, weight: 70 },
      ],
      queryLower,
      phoneDigits,
      [{ label: "Phone", value: ct.phone, weight: 90 }]
    );

    if (hit) {
      contactResults.push({
        id: `search-contact-${ct.id}`,
        recordId: ct.id,
        category: "Contacts",
        primaryName: fullName,
        companyName: ct.companyName,
        contactInfo: `${ct.phone} • ${ct.email}`,
        snippet: `${ct.designation} • ${hit.matchedField}: ${hit.snippet || ""}`,
        matchedField: hit.matchedField,
        status: ct.isPrimary ? "Primary Contact" : "Contact",
        score: hit.score,
        target: {
          companyId: resolveCompanyIdForRecord(dataset, ct.companyId, ct.companyName),
          entityType: "Contact",
          entityId: ct.id,
          initialTab: "contacts",
          highlightId: ct.id,
        },
      });
    }
  }

  // 4. Customers
  const customerResults: CrmSearchResultItem[] = [];
  for (const cust of dataset.customers) {
    if (isScopedAgent && cust.accountOwner.toLowerCase() !== actorLower) continue;

    const hit = findTextMatch(
      [
        { label: "Customer Company", value: cust.companyName, weight: 96 },
        { label: "Legal Name", value: cust.legalName, weight: 90 },
        { label: "Customer Number", value: cust.customerNumber, weight: 90 },
        { label: "Primary Contact", value: cust.primaryContactName, weight: 86 },
        { label: "Contact Email", value: cust.primaryContactEmail, weight: 82 },
        { label: "GSTIN", value: cust.gstin, weight: 84 },
        { label: "Location & Terms", value: `${cust.city} ${cust.industry} ${cust.paymentTerms} ${cust.billingAddress || ""}`, weight: 68 },
      ],
      queryLower,
      phoneDigits,
      [{ label: "Phone", value: cust.primaryContactPhone, weight: 88 }]
    );

    if (hit) {
      customerResults.push({
        id: `search-customer-${cust.id}`,
        recordId: cust.id,
        category: "Customers",
        primaryName: cust.companyName,
        companyName: `${cust.customerNumber} • ${cust.primaryContactName}`,
        contactInfo: `${cust.primaryContactPhone} • ${cust.primaryContactEmail}`,
        snippet: `${hit.matchedField}: ${hit.snippet || ""}`,
        matchedField: hit.matchedField,
        status: cust.status,
        score: hit.score,
        target: {
          companyId: resolveCompanyIdForRecord(dataset, cust.companyId, cust.companyName),
          entityType: "Customer",
          entityId: cust.id,
          initialTab: "overview",
        },
      });
    }
  }

  // 5. Follow-ups
  const today = new Date().toISOString().split("T")[0];
  const followUpResults: CrmSearchResultItem[] = [];
  for (const fu of dataset.followUps) {
    if (isScopedAgent && fu.assignedEmployee.toLowerCase() !== actorLower) continue;

    const historyText = (fu.history || [])
      .map((h) => `${h.action} ${h.note || ""}`)
      .join(" | ");

    const hit = findTextMatch(
      [
        { label: "Follow-up Description", value: fu.description, weight: 92 },
        { label: "Follow-up Notes", value: fu.notes || historyText, weight: 88 },
        { label: "Related Record", value: `${fu.relatedEntityName} ${fu.companyName}`, weight: 82 },
        { label: "Follow-up Type", value: fu.followUpType, weight: 74 },
        { label: "Assigned Employee", value: fu.assignedEmployee, weight: 68 },
      ],
      queryLower,
      phoneDigits
    );

    if (hit) {
      const effStatus = getEffectiveFollowUpColumn(fu, today);
      followUpResults.push({
        id: `search-followup-${fu.id}`,
        recordId: fu.id,
        category: "Follow-ups",
        primaryName: `${fu.followUpType}: ${fu.relatedEntityName}`,
        companyName: fu.companyName,
        contactInfo: `Due ${fu.dueDate} • ${fu.assignedEmployee}`,
        snippet: hit.snippet || fu.description,
        matchedField: hit.matchedField,
        status: effStatus,
        score: hit.score,
        target: resolveFollowUpTarget(fu, dataset),
      });
    }
  }

  // 6. Conversations, Meetings, Calls & CRM Activities
  const activityResults: CrmSearchResultItem[] = [];
  for (const act of dataset.activities) {
    if (!isSalesCrmActivity(act)) continue;
    if (isScopedAgent && act.assignedTo.toLowerCase() !== actorLower) continue;

    const hit = findTextMatch(
      [
        { label: "Conversation / Note", value: act.description, weight: 94 },
        { label: `${act.type} Summary`, value: act.title, weight: 90 },
        { label: "Related Record", value: act.relatedEntityName, weight: 80 },
        { label: "Activity Type", value: act.type, weight: 70 },
        { label: "Performed By", value: act.assignedTo, weight: 65 },
      ],
      queryLower,
      phoneDigits
    );

    if (hit) {
      activityResults.push({
        id: `search-activity-${act.id}`,
        recordId: act.id,
        category: "Activities and Notes",
        primaryName: `${act.type}: ${act.title}`,
        companyName: act.relatedEntityName,
        contactInfo: `${act.createdAt} • ${act.assignedTo}`,
        snippet: hit.snippet || act.description,
        matchedField: hit.matchedField,
        status: act.status,
        score: hit.score,
        target: resolveActivityTarget(act, dataset),
      });
    }
  }

  const sortByScore = (arr: CrmSearchResultItem[]) =>
    arr.sort((a, b) => b.score - a.score).slice(0, limit);

  const grouped: Record<CrmSearchCategory, CrmSearchResultItem[]> = {
    Leads: sortByScore(leadResults),
    Companies: sortByScore(companyResults),
    Contacts: sortByScore(contactResults),
    Customers: sortByScore(customerResults),
    "Follow-ups": sortByScore(followUpResults),
    "Activities and Notes": sortByScore(activityResults),
  };

  const results = [
    ...grouped.Leads,
    ...grouped.Companies,
    ...grouped.Contacts,
    ...grouped.Customers,
    ...grouped["Follow-ups"],
    ...grouped["Activities and Notes"],
  ];

  return {
    query: rawQuery,
    normalizedPhoneQuery: phoneDigits,
    totalCount: results.length,
    results,
    grouped,
  };
}
