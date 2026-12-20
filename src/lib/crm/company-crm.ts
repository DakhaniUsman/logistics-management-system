import {
  Activity,
  Company,
  CompanyRelationshipStatus,
  Contact,
  Customer,
  FollowUpItem,
  Lead,
  PipelineStageId,
} from "@/types/crm";
import {
  getFollowUpsForCompany,
  isSalesCrmActivity,
  normalizeFollowUpStatus,
  normalizeLeadToStage,
} from "./pipeline-helpers";

function norm(s?: string): string {
  return (s || "").trim().toLowerCase();
}

export function resolveCompanyRelationshipStatus(
  company: Company,
  customers: Customer[] = [],
  leads: Lead[] = []
): CompanyRelationshipStatus {
  if (company.relationshipStatus) return company.relationshipStatus;
  if (company.archivedAt) return "Archived";

  const linkedCustomer = customers.find(
    (c) => c.companyId === company.id || norm(c.companyName) === norm(company.companyName)
  );
  if (linkedCustomer) {
    if (linkedCustomer.status === "Active") return "Active Customer";
    if (linkedCustomer.status === "Inactive" || linkedCustomer.status === "On Hold") {
      return "Inactive Customer";
    }
  }

  if (company.status === "Customer") return "Active Customer";
  if (company.status === "Inactive") return "Inactive Customer";

  const hasWonLead = leads.some(
    (l) =>
      (l.companyId === company.id || norm(l.companyName) === norm(company.companyName)) &&
      (normalizeLeadToStage(l.status) === "Won / Customer" || Boolean(l.convertedCustomerId))
  );
  if (hasWonLead) return "Active Customer";

  return "Prospect";
}

export function getCompanyStatusLegacyFlag(
  relationshipStatus: CompanyRelationshipStatus
): Company["status"] {
  if (relationshipStatus === "Active Customer") return "Customer";
  if (
    relationshipStatus === "Inactive Customer" ||
    relationshipStatus === "Former Customer" ||
    relationshipStatus === "Archived"
  ) {
    return "Inactive";
  }
  return "Active Prospect";
}

/**
 * Reconciles existing Companies, Contacts, Leads (Opportunities), Customers, Follow-ups, and Activities
 * into one non-duplicative, company-centric graph without erasing historical data.
 */
export function reconcileCompanyCrmGraph(params: {
  companies: Company[];
  contacts: Contact[];
  leads: Lead[];
  customers: Customer[];
  followUps: FollowUpItem[];
  activities: Activity[];
}): {
  companies: Company[];
  contacts: Contact[];
  leads: Lead[];
  customers: Customer[];
  followUps: FollowUpItem[];
  activities: Activity[];
  potentialDuplicateGroups: Array<{ normalizedName: string; companyIds: string[] }>;
} {
  const companyMap = new Map<string, Company>();
  const nameToCompanyId = new Map<string, string>();
  const duplicateNames = new Map<string, string[]>();

  const nextCompanies: Company[] = params.companies.map((c) => {
    const key = norm(c.companyName);
    const list = duplicateNames.get(key) || [];
    list.push(c.id);
    duplicateNames.set(key, list);

    const relStatus = resolveCompanyRelationshipStatus(c, params.customers, params.leads);
    const normalized: Company = {
      ...c,
      relationshipStatus: relStatus,
      status: getCompanyStatusLegacyFlag(relStatus),
    };
    companyMap.set(normalized.id, normalized);
    if (!nameToCompanyId.has(key)) {
      nameToCompanyId.set(key, normalized.id);
    }
    return normalized;
  });

  const nextContacts: Contact[] = params.contacts.map((ct) => {
    const resolvedCompanyId =
      (ct.companyId && companyMap.has(ct.companyId) ? ct.companyId : undefined) ||
      nameToCompanyId.get(norm(ct.companyName)) ||
      ct.companyId;
    return {
      ...ct,
      companyId: resolvedCompanyId,
      status: ct.status || "Active",
    };
  });

  // Materialize a canonical Company + Primary Contact only when a Customer/Lead has NO existing Company record
  const nextCustomers: Customer[] = params.customers.map((cust) => {
    let compId =
      (cust.companyId && companyMap.has(cust.companyId) ? cust.companyId : undefined) ||
      nameToCompanyId.get(norm(cust.companyName));

    if (!compId) {
      compId = `COMP-CANON-${cust.id}`;
      const relStatus: CompanyRelationshipStatus =
        cust.status === "Active"
          ? "Active Customer"
          : cust.status === "Prospect"
          ? "Prospect"
          : "Inactive Customer";
      const createdCompany: Company = {
        id: compId,
        companyName: cust.companyName,
        industry: cust.industry,
        email: cust.primaryContactEmail,
        phone: cust.primaryContactPhone,
        address: cust.billingAddress || `${cust.city}, ${cust.country}`,
        city: cust.city,
        state: cust.stateName || "Tamil Nadu",
        country: cust.country,
        taxId: cust.gstin,
        primaryContactName: cust.primaryContactName,
        status: getCompanyStatusLegacyFlag(relStatus),
        relationshipStatus: relStatus,
        owner: cust.accountOwner,
        createdAt: cust.createdAt,
        updatedAt: cust.updatedAt,
      };
      companyMap.set(compId, createdCompany);
      nameToCompanyId.set(norm(cust.companyName), compId);
      nextCompanies.push(createdCompany);
    }

    return {
      ...cust,
      companyId: compId,
    };
  });

  const nextLeads: Lead[] = params.leads.map((lead) => {
    let compId =
      (lead.companyId && companyMap.has(lead.companyId) ? lead.companyId : undefined) ||
      nameToCompanyId.get(norm(lead.companyName));

    if (!compId) {
      compId = `COMP-CANON-${lead.id}`;
      const stage = normalizeLeadToStage(lead.status);
      const relStatus: CompanyRelationshipStatus =
        stage === "Won / Customer" || lead.convertedCustomerId ? "Active Customer" : "Prospect";
      const locParts = (lead.location || "Chennai, Tamil Nadu").split(",");
      const createdCompany: Company = {
        id: compId,
        companyName: lead.companyName,
        industry: lead.industry || "Freight & Logistics",
        email: lead.email,
        phone: lead.phone,
        address: lead.location || "India",
        city: locParts[0]?.trim() || "Chennai",
        state: locParts[1]?.trim() || "Tamil Nadu",
        country: "India",
        primaryContactName: lead.contactName,
        status: getCompanyStatusLegacyFlag(relStatus),
        relationshipStatus: relStatus,
        notes: lead.notes,
        owner: lead.owner,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
      };
      companyMap.set(compId, createdCompany);
      nameToCompanyId.set(norm(lead.companyName), compId);
      nextCompanies.push(createdCompany);
    }

    // Ensure contact exists under canonical company if absent
    let contactId = lead.contactId;
    if (!contactId) {
      const existingContact = nextContacts.find(
        (ct) =>
          (ct.companyId === compId || norm(ct.companyName) === norm(lead.companyName)) &&
          (norm(`${ct.firstName} ${ct.lastName}`) === norm(lead.contactName) ||
            norm(ct.email) === norm(lead.email))
      );
      if (existingContact) {
        contactId = existingContact.id;
      } else if (lead.contactName) {
        const nameParts = lead.contactName.trim().split(/\s+/);
        const firstName = nameParts[0] || lead.contactName;
        const lastName = nameParts.slice(1).join(" ") || "Contact";
        contactId = `CONT-CANON-${lead.id}`;
        nextContacts.push({
          id: contactId,
          firstName,
          lastName,
          designation: "Commercial Contact",
          email: lead.email,
          phone: lead.phone,
          companyId: compId,
          companyName: lead.companyName,
          department: "Procurement & Logistics",
          assignedEmployee: lead.owner,
          isPrimary: !nextContacts.some((ct) => ct.companyId === compId && ct.isPrimary),
          status: "Active",
          notes: lead.notes,
          createdAt: lead.createdAt,
        });
      }
    }

    // Backfill primaryContactId if company did not have one
    const comp = companyMap.get(compId);
    if (comp && !comp.primaryContactId && contactId) {
      comp.primaryContactId = contactId;
      comp.primaryContactName = comp.primaryContactName || lead.contactName;
    }

    return {
      ...lead,
      title: lead.title || `${lead.industry || "Freight"} Opportunity (${lead.leadNumber})`,
      companyId: compId,
      contactId,
    };
  });

  const nextFollowUps: FollowUpItem[] = params.followUps.map((f) => {
    const linkedLead = f.leadId ? nextLeads.find((l) => l.id === f.leadId) : undefined;
    const linkedCust = f.customerId ? nextCustomers.find((c) => c.id === f.customerId) : undefined;
    const compId =
      (f.companyId && companyMap.has(f.companyId) ? f.companyId : undefined) ||
      linkedLead?.companyId ||
      linkedCust?.companyId ||
      nameToCompanyId.get(norm(f.companyName));

    return {
      ...f,
      companyId: compId || f.companyId,
      opportunityId: f.opportunityId || f.leadId,
      contactName: f.contactName || f.relatedEntityName,
    };
  });

  const nextActivities: Activity[] = params.activities.map((a) => {
    const compId =
      (a.companyId && companyMap.has(a.companyId) ? a.companyId : undefined) ||
      (a.relatedEntity === "Company" && companyMap.has(a.relatedEntityId)
        ? a.relatedEntityId
        : undefined) ||
      nextLeads.find((l) => l.id === a.relatedEntityId)?.companyId ||
      nextCustomers.find((c) => c.id === a.relatedEntityId)?.companyId ||
      nameToCompanyId.get(norm(a.relatedEntityName));

    return {
      ...a,
      companyId: compId,
    };
  });

  const potentialDuplicateGroups = Array.from(duplicateNames.entries())
    .filter(([, ids]) => ids.length > 1)
    .map(([normalizedName, companyIds]) => ({ normalizedName, companyIds }));

  return {
    companies: nextCompanies,
    contacts: nextContacts,
    leads: nextLeads,
    customers: nextCustomers,
    followUps: nextFollowUps,
    activities: nextActivities,
    potentialDuplicateGroups,
  };
}

export interface CompanyDirectoryRow {
  id: string;
  company: Company;
  companyName: string;
  primaryContactName: string;
  phone: string;
  email: string;
  industry: string;
  relationshipStage: PipelineStageId | "No Opportunity";
  relationshipStatus: CompanyRelationshipStatus;
  assignedSalesperson: string;
  estimatedOpportunityValue: number;
  lastInteraction: string;
  nextFollowUp: string;
  openOpportunityCount: number;
  pendingFollowUpCount: number;
  contactCount: number;
}

export function buildCompanyDirectoryRow(params: {
  company: Company;
  contacts: Contact[];
  leads: Lead[];
  customers: Customer[];
  followUps: FollowUpItem[];
  activities: Activity[];
}): CompanyDirectoryRow {
  const { company, contacts, leads, customers, followUps, activities } = params;
  const compNorm = norm(company.companyName);

  const compContacts = contacts.filter(
    (ct) =>
      ct.status !== "Inactive" &&
      (ct.companyId === company.id || norm(ct.companyName) === compNorm)
  );
  const primaryContact =
    compContacts.find((ct) => ct.id === company.primaryContactId || ct.isPrimary) || compContacts[0];

  const compOpportunities = leads.filter(
    (l) => l.companyId === company.id || norm(l.companyName) === compNorm
  );
  const activeOpps = compOpportunities.filter((l) => {
    const st = normalizeLeadToStage(l.status);
    return st !== "Lost";
  });

  // Highest-priority / most recent opportunity defines current pipeline stage
  const openOpps = compOpportunities.filter((l) => {
    const st = normalizeLeadToStage(l.status);
    return st !== "Won / Customer" && st !== "Lost";
  });
  const representativeOpp = openOpps[0] || compOpportunities[0];

  const relationshipStatus = resolveCompanyRelationshipStatus(company, customers, leads);
  const relationshipStage: PipelineStageId | "No Opportunity" = representativeOpp
    ? normalizeLeadToStage(representativeOpp.status)
    : relationshipStatus === "Active Customer"
    ? "Won / Customer"
    : "No Opportunity";

  const compFollowUps = getFollowUpsForCompany(followUps, company, leads, customers);
  const today = new Date().toISOString().split("T")[0];
  const pendingFollowUps = compFollowUps
    .filter((f) => normalizeFollowUpStatus(f.column, f.dueDate, today) !== "Completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const compActivities = activities
    .filter(isSalesCrmActivity)
    .filter(
      (a) =>
        a.companyId === company.id ||
        a.relatedEntityId === company.id ||
        norm(a.relatedEntityName) === compNorm
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    id: company.id,
    company,
    companyName: company.companyName,
    primaryContactName: primaryContact
      ? `${primaryContact.firstName} ${primaryContact.lastName}`
      : company.primaryContactName || "Unassigned",
    phone: primaryContact?.phone || company.phone,
    email: primaryContact?.email || company.email,
    industry: company.industry,
    relationshipStage,
    relationshipStatus,
    assignedSalesperson: company.owner || representativeOpp?.owner || "Dakhani Usman",
    estimatedOpportunityValue: activeOpps.reduce((sum, l) => sum + (l.estimatedValue || 0), 0),
    lastInteraction: compActivities[0]?.createdAt || representativeOpp?.lastContactedDate || "—",
    nextFollowUp: pendingFollowUps[0]
      ? `${pendingFollowUps[0].dueDate}${pendingFollowUps[0].dueTime ? ` ${pendingFollowUps[0].dueTime}` : ""}`
      : "—",
    openOpportunityCount: openOpps.length,
    pendingFollowUpCount: pendingFollowUps.length,
    contactCount: compContacts.length,
  };
}
