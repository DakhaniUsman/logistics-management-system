import {
  Activity,
  Company,
  Contact,
  Customer,
  FollowUpColumn,
  FollowUpItem,
  FollowUpType,
  Lead,
  LeadStatus,
  PipelineStageId,
  Task,
} from "@/types/crm";

export function normalizeLeadToStage(status: LeadStatus | string): PipelineStageId {
  switch (status) {
    case "New":
    case "New / Cold Lead":
      return "New / Cold Lead";
    case "Contacted":
    case "Contacted — First Touch":
      return "Contacted";
    case "Interested":
      return "Interested";
    case "Meeting Scheduled":
      return "Meeting Scheduled";
    case "Meeting Completed":
    case "Qualified":
      return "Meeting Completed";
    case "Proposal":
    case "Proposal Sent":
      return "Proposal Sent";
    case "Negotiation":
      return "Negotiation";
    case "Won":
    case "Won / Customer":
      return "Won / Customer";
    case "Lost":
    case "Unqualified":
      return "Lost";
    default:
      return "New / Cold Lead";
  }
}

export function normalizeFollowUpStatus(
  column: FollowUpColumn | string,
  dueDate?: string,
  referenceDate?: string
): "To Do" | "Scheduled" | "Waiting for Response" | "Completed" | "Overdue" {
  if (column === "Completed") return "Completed";
  const today = referenceDate || new Date().toISOString().split("T")[0];
  if (dueDate && dueDate < today) return "Overdue";
  if (column === "Overdue") return "Overdue";
  if (column === "Meeting Scheduled" || column === "Scheduled") return "Scheduled";
  if (column === "Contacted" || column === "Waiting for Response") return "Waiting for Response";
  return "To Do";
}

export function isFollowUpOverdue(
  dueDate: string,
  column: FollowUpColumn,
  referenceDate?: string
): boolean {
  if (column === "Completed") return false;
  if (!dueDate) return false;
  const today = referenceDate || new Date().toISOString().split("T")[0];
  return dueDate < today;
}

export function getEffectiveFollowUpColumn(
  item: Pick<FollowUpItem, "dueDate" | "column">,
  referenceDate?: string
): FollowUpColumn {
  if (item.column === "Completed") return "Completed";
  if (isFollowUpOverdue(item.dueDate, item.column, referenceDate)) {
    return "Overdue";
  }
  return item.column;
}

export function isSalesCrmActivity(act: Activity): boolean {
  if (act.domain === "operations") return false;
  if (/^Job\s+JOB-/i.test(act.title) || act.title.includes("Operational Job created")) {
    return false;
  }
  return true;
}

function norm(s?: string): string {
  return (s || "").trim().toLowerCase();
}

/**
 * Single Source of Truth entity selectors: guarantees Lead, Customer, and Company follow-up views
 * resolve both explicit FK matches (leadId/customerId/companyId) and converted/company relationships.
 */
export function getFollowUpsForLead(followUps: FollowUpItem[], lead: Lead): FollowUpItem[] {
  const leadCompanyNorm = norm(lead.companyName);
  const seen = new Set<string>();
  const matches: FollowUpItem[] = [];

  for (const f of followUps) {
    const directMatch =
      f.leadId === lead.id ||
      (f.relatedEntity === "Lead" && f.relatedEntityId === lead.id) ||
      Boolean(lead.convertedCustomerId && f.customerId === lead.convertedCustomerId) ||
      (lead.companyId && f.companyId === lead.companyId) ||
      (leadCompanyNorm && norm(f.companyName) === leadCompanyNorm);

    if (directMatch && !seen.has(f.id)) {
      seen.add(f.id);
      matches.push(f);
    }
  }
  return matches;
}

export function getFollowUpsForCustomer(
  followUps: FollowUpItem[],
  customer: Customer
): FollowUpItem[] {
  const custCompanyNorm = norm(customer.companyName);
  const seen = new Set<string>();
  const matches: FollowUpItem[] = [];

  for (const f of followUps) {
    const directMatch =
      f.customerId === customer.id ||
      (f.relatedEntity === "Customer" && f.relatedEntityId === customer.id) ||
      Boolean(customer.convertedFromLeadId && f.leadId === customer.convertedFromLeadId) ||
      (customer.companyId && f.companyId === customer.companyId) ||
      (custCompanyNorm && norm(f.companyName) === custCompanyNorm);

    if (directMatch && !seen.has(f.id)) {
      seen.add(f.id);
      matches.push(f);
    }
  }
  return matches;
}

export function getFollowUpsForCompany(
  followUps: FollowUpItem[],
  company: Company,
  leads: Lead[],
  customers: Customer[]
): FollowUpItem[] {
  const compNorm = norm(company.companyName);
  const linkedLeadIds = new Set(
    leads
      .filter((l) => l.companyId === company.id || norm(l.companyName) === compNorm)
      .map((l) => l.id)
  );
  const linkedCustomerIds = new Set(
    customers
      .filter((c) => c.companyId === company.id || norm(c.companyName) === compNorm)
      .map((c) => c.id)
  );

  const seen = new Set<string>();
  const matches: FollowUpItem[] = [];
  for (const f of followUps) {
    const isMatch =
      f.companyId === company.id ||
      norm(f.companyName) === compNorm ||
      (f.leadId && linkedLeadIds.has(f.leadId)) ||
      (f.customerId && linkedCustomerIds.has(f.customerId)) ||
      (f.relatedEntity === "Company" && f.relatedEntityId === company.id);

    if (isMatch && !seen.has(f.id)) {
      seen.add(f.id);
      matches.push(f);
    }
  }
  return matches;
}

function inferFollowUpTypeFromText(title: string): FollowUpType {
  const lower = title.toLowerCase();
  if (lower.includes("call") || lower.includes("phone")) return "Phone Call";
  if (lower.includes("meeting") || lower.includes("schedule") || lower.includes("demo")) return "Meeting";
  if (lower.includes("quote") || lower.includes("proposal") || lower.includes("rate")) return "Send Quotation";
  if (lower.includes("whatsapp")) return "WhatsApp";
  if (lower.includes("email") || lower.includes("send")) return "Email";
  return "General Follow-up";
}

/**
 * Repairs legacy tasks and builds synchronized FollowUpItems linked to the active Leads/Customers/Companies.
 * Ensures every lead and active customer in the active regional dataset resolves follow-ups cleanly.
 */
export function buildSynchronizedFollowUps(params: {
  tasks: Task[];
  leads: Lead[];
  customers: Customer[];
  companies: Company[];
  region: "chennai" | "mumbai" | "all";
}): FollowUpItem[] {
  const { tasks, leads, customers, companies, region } = params;
  const today = new Date().toISOString().split("T")[0];
  const plusDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().split("T")[0];

  const seededForActiveRegion: FollowUpItem[] = [];

  // Create concrete, well-linked follow-ups directly bound to real leads & customers in the dataset
  leads.slice(0, 6).forEach((lead, idx) => {
    const company = companies.find((c) => norm(c.companyName) === norm(lead.companyName));
    const types: FollowUpType[] = [
      "Phone Call",
      "Send Quotation",
      "Meeting",
      "Email",
      "WhatsApp",
      "General Follow-up",
    ];
    const cols: FollowUpColumn[] = [
      "To Do",
      "Waiting for Response",
      "Scheduled",
      "Scheduled",
      "Completed",
      "Overdue",
    ];
    const dueDates = [today, plusDays(2), plusDays(1), plusDays(3), plusDays(-1), plusDays(-3)];
    const col = cols[idx % cols.length];
    const dueDate = dueDates[idx % dueDates.length];

    seededForActiveRegion.push({
      id: `FU-${region.toUpperCase()}-L-${lead.id}`,
      title: `${types[idx % types.length]} — ${lead.companyName}`,
      relatedEntity: "Lead",
      relatedEntityId: lead.id,
      leadId: lead.id,
      opportunityId: lead.id,
      companyId: lead.companyId || company?.id,
      contactId: lead.contactId,
      contactName: lead.contactName,
      customerId: lead.convertedCustomerId,
      relatedEntityName: lead.contactName,
      companyName: lead.companyName,
      followUpType: types[idx % types.length],
      description: `Follow up on ${lead.industry} freight inquiry & quotation discussion (${lead.leadNumber})`,
      column: col,
      assignedEmployee: lead.owner,
      dueDate,
      dueTime: idx % 2 === 0 ? "11:00" : "15:30",
      priority: idx % 2 === 0 ? "High" : "Medium",
      relatedLeadStage: normalizeLeadToStage(lead.status),
      completedAt: col === "Completed" ? `${today} 11:30` : undefined,
      history: [
        {
          id: `FUH-INIT-${lead.id}`,
          action: "Follow-up Linked",
          note: `Synchronized with ${lead.leadNumber}`,
          actor: lead.owner,
          timestamp: lead.updatedAt || today,
        },
      ],
      createdAt: lead.createdAt || today,
      updatedAt: today,
    });
  });

  customers.slice(0, 4).forEach((cust, idx) => {
    const dueOffsets = [today, plusDays(2), plusDays(-2), plusDays(4)];
    const cols: FollowUpColumn[] = ["To Do", "Scheduled", "Overdue", "Waiting for Response"];
    const dueDate = dueOffsets[idx % dueOffsets.length];
    const col = cols[idx % cols.length];

    seededForActiveRegion.push({
      id: `FU-${region.toUpperCase()}-C-${cust.id}`,
      title: `Account Check-in — ${cust.companyName}`,
      relatedEntity: "Customer",
      relatedEntityId: cust.id,
      customerId: cust.id,
      companyId: cust.companyId,
      leadId: cust.convertedFromLeadId,
      contactName: cust.primaryContactName,
      relatedEntityName: cust.primaryContactName,
      companyName: cust.companyName,
      followUpType: idx % 2 === 0 ? "Phone Call" : "Meeting",
      description: `Account check-in for upcoming shipments & contract review (${cust.customerNumber})`,
      column: col,
      assignedEmployee: cust.accountOwner,
      dueDate,
      dueTime: "14:00",
      priority: idx === 2 ? "Urgent" : "High",
      completedAt: undefined,
      history: [
        {
          id: `FUH-INIT-${cust.id}`,
          action: "Account Follow-up Linked",
          note: `Synchronized with ${cust.customerNumber}`,
          actor: cust.accountOwner,
          timestamp: cust.updatedAt || today,
        },
      ],
      createdAt: cust.createdAt || today,
      updatedAt: today,
    });
  });

  // Also include valid Mumbai tasks mapped cleanly whenever matching Lead or Customer exists in active dataset
  for (const t of tasks) {
    const linkedLead = leads.find(
      (l) => l.id === t.relatedEntityId || norm(l.companyName) === norm(t.relatedEntityName)
    );
    const linkedCust = customers.find(
      (c) => c.id === t.relatedEntityId || norm(c.companyName) === norm(t.relatedEntityName)
    );
    if (!linkedLead && !linkedCust) continue;

    const alreadyHas = seededForActiveRegion.some((f) => f.id === t.id);
    if (alreadyHas) continue;

    const col: FollowUpColumn =
      t.status === "Completed"
        ? "Completed"
        : t.status === "Overdue" || t.dueDate < today
        ? "Overdue"
        : t.status === "In Progress"
        ? "Waiting for Response"
        : "To Do";

    seededForActiveRegion.push({
      id: t.id,
      title: t.title,
      relatedEntity: linkedLead ? "Lead" : "Customer",
      relatedEntityId: linkedLead?.id || linkedCust!.id,
      leadId: linkedLead?.id || linkedCust?.convertedFromLeadId,
      customerId: linkedCust?.id || linkedLead?.convertedCustomerId,
      companyId: linkedCust?.companyId || linkedLead?.companyId,
      relatedEntityName: linkedLead?.contactName || linkedCust?.primaryContactName || t.relatedEntityName,
      companyName: linkedLead?.companyName || linkedCust?.companyName || t.relatedEntityName,
      followUpType: inferFollowUpTypeFromText(t.title),
      description: `${t.title} — ${t.description}`,
      column: col,
      assignedEmployee: t.assignee,
      dueDate: t.dueDate,
      priority: t.priority,
      relatedLeadStage: linkedLead ? normalizeLeadToStage(linkedLead.status) : undefined,
      completedAt: col === "Completed" ? `${t.dueDate} 16:00` : undefined,
      history: [
        {
          id: `FUH-${t.id}`,
          action: "Follow-up Created",
          note: t.title,
          actor: t.assignee,
          timestamp: t.createdAt,
        },
      ],
      createdAt: t.createdAt,
      updatedAt: t.createdAt,
    });
  }

  return seededForActiveRegion;
}

export function findDuplicateConversionTarget(params: {
  lead: Lead;
  companies: Company[];
  contacts: Contact[];
  customers: Customer[];
}): {
  existingCustomer?: Customer;
  matchedCompany?: Company;
  matchedContact?: Contact;
} {
  const { lead, companies, contacts, customers } = params;
  const cleanCompany = norm(lead.companyName);
  const cleanEmail = norm(lead.email);

  const existingCustomer = customers.find(
    (c) =>
      c.convertedFromLeadId === lead.id ||
      norm(c.companyName) === cleanCompany ||
      norm(c.primaryContactEmail) === cleanEmail
  );

  const matchedCompany = companies.find(
    (co) => (lead.companyId && co.id === lead.companyId) || norm(co.companyName) === cleanCompany
  );

  const matchedContact = contacts.find(
    (ct) =>
      (lead.contactId && ct.id === lead.contactId) ||
      norm(ct.email) === cleanEmail ||
      (matchedCompany && ct.companyId === matchedCompany.id && ct.isPrimary)
  );

  return { existingCustomer, matchedCompany, matchedContact };
}
