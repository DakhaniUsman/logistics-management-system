"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Activity,
  Company,
  CompanyRelationshipStatus,
  Contact,
  Customer,
  DEFAULT_PIPELINE_STAGES,
  FollowUpColumn,
  FollowUpItem,
  FollowUpType,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PipelineStageConfig,
  PipelineStageId,
  Task,
  TaskPriority,
} from "@/types/crm";
import {
  MOCK_LEADS,
  MOCK_COMPANIES,
  MOCK_CONTACTS,
  MOCK_CUSTOMERS,
  MOCK_ACTIVITIES,
  MOCK_TASKS,
} from "@/data/mock/crm-data";
import {
  CHENNAI_LEADS,
  CHENNAI_COMPANIES,
  CHENNAI_CONTACTS,
  CHENNAI_CUSTOMERS,
} from "@/data/mock/chennai-data";
import {
  buildSynchronizedFollowUps,
  findDuplicateConversionTarget,
  normalizeLeadToStage,
} from "@/lib/crm/pipeline-helpers";
import {
  getCompanyStatusLegacyFlag,
  reconcileCompanyCrmGraph,
} from "@/lib/crm/company-crm";
import { useGSTStore } from "./use-gst-store";

interface CrmStoreState {
  activeRegion: "chennai" | "mumbai" | "all";
  leads: Lead[];
  companies: Company[];
  contacts: Contact[];
  customers: Customer[];
  activities: Activity[];
  tasks: Task[];
  followUps: FollowUpItem[];
  pipelineStages: PipelineStageConfig[];
  potentialDuplicateGroups: Array<{ normalizedName: string; companyIds: string[] }>;

  setRegion: (region: "chennai" | "mumbai" | "all") => void;

  // Opportunity / Lead & Pipeline actions
  addLead: (lead: Omit<Lead, "id" | "leadNumber" | "createdAt" | "updatedAt">) => Lead;
  addOpportunity: (params: {
    companyId: string;
    title: string;
    contactId?: string;
    estimatedValue: number;
    source: LeadSource;
    priority?: LeadPriority;
    stage?: PipelineStageId;
    owner?: string;
    expectedCloseDate: string;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string; opportunity?: Lead }>;
  updateLead: (id: string, data: Partial<Lead>) => void;
  updateLeadStatus: (id: string, status: LeadStatus, actor?: string, note?: string) => Promise<{ ok: boolean; error?: string }>;
  moveLeadStage: (
    leadId: string,
    targetStage: PipelineStageId,
    actor: string,
    note?: string,
    options?: { simulateFailure?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  convertLeadToCustomer: (
    leadId: string,
    actor?: string
  ) => { customer: Customer; reusedExisting: boolean };

  // Canonical Company actions
  addCompany: (company: Omit<Company, "id" | "createdAt">) => Company;
  updateCompany: (id: string, data: Partial<Company>) => void;
  saveCompanyProfile: (
    companyId: string,
    data: Partial<Company>,
    actor?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateCompanyRelationshipStatus: (
    companyId: string,
    relationshipStatus: CompanyRelationshipStatus,
    actor?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  archiveCompany: (companyId: string, actor?: string) => Promise<{ ok: boolean; error?: string }>;

  // Company-scoped Contact actions
  addContact: (contact: Omit<Contact, "id" | "createdAt">) => Contact;
  updateContact: (id: string, data: Partial<Contact>) => void;
  setPrimaryContact: (companyId: string, contactId: string) => void;
  toggleContactActive: (contactId: string, active: boolean) => void;

  // Customer actions (preserved for Quotations, Enquiries, Billing, Operations compatibility)
  addCustomer: (customer: Omit<Customer, "id" | "customerNumber" | "createdAt" | "updatedAt">) => Customer;
  updateCustomer: (id: string, data: Partial<Customer>) => void;

  // Activity actions
  addActivity: (activity: Omit<Activity, "id" | "createdAt">) => Activity;
  updateActivityStatus: (id: string, status: Activity["status"]) => void;

  // Synchronized Task & Follow-up actions (Single Source of Truth)
  addTask: (task: Omit<Task, "id" | "createdAt">) => Task;
  toggleTaskStatus: (id: string) => void;
  addFollowUp: (params: {
    title?: string;
    relatedEntity: FollowUpItem["relatedEntity"];
    relatedEntityId: string;
    opportunityId?: string;
    contactId?: string;
    contactName?: string;
    followUpType: FollowUpType;
    description: string;
    dueDate: string;
    dueTime?: string;
    assignedEmployee: string;
    priority: TaskPriority;
    column?: FollowUpColumn;
    actor?: string;
  }) => Promise<{ ok: boolean; error?: string; item?: FollowUpItem }>;
  moveFollowUpColumn: (
    followUpId: string,
    targetColumn: FollowUpColumn,
    actor: string,
    note?: string,
    options?: { simulateFailure?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  completeFollowUp: (
    followUpId: string,
    actor: string,
    completionNotes?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  rescheduleFollowUp: (
    followUpId: string,
    newDueDate: string,
    actor: string,
    note?: string,
    newDueTime?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  reassignFollowUp: (
    followUpId: string,
    assignedEmployee: string,
    actor: string
  ) => Promise<{ ok: boolean; error?: string }>;
  addFollowUpNote: (followUpId: string, note: string, actor: string) => void;
}

function nowIsoStamp(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 16);
}

function todayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function currentRole(): string {
  try {
    return useGSTStore.getState().currentRole || "Admin";
  } catch {
    return "Admin";
  }
}

async function postJsonWithCheck(
  url: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return { ok: true };
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: json.error || `Server error (${resp.status})` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network failure while persisting to server." };
  }
}

function buildRegionGraph(
  region: "chennai" | "mumbai" | "all",
  extraFollowUps: FollowUpItem[] = []
) {
  const rawLeads =
    region === "chennai"
      ? CHENNAI_LEADS
      : region === "mumbai"
      ? MOCK_LEADS
      : [...CHENNAI_LEADS, ...MOCK_LEADS];
  const rawCompanies =
    region === "chennai"
      ? CHENNAI_COMPANIES
      : region === "mumbai"
      ? MOCK_COMPANIES
      : [...CHENNAI_COMPANIES, ...MOCK_COMPANIES];
  const rawContacts =
    region === "chennai"
      ? CHENNAI_CONTACTS
      : region === "mumbai"
      ? MOCK_CONTACTS
      : [...CHENNAI_CONTACTS, ...MOCK_CONTACTS];
  const rawCustomers =
    region === "chennai"
      ? CHENNAI_CUSTOMERS
      : region === "mumbai"
      ? MOCK_CUSTOMERS
      : [...CHENNAI_CUSTOMERS, ...MOCK_CUSTOMERS];

  const reconciledBase = reconcileCompanyCrmGraph({
    companies: rawCompanies,
    contacts: rawContacts,
    leads: rawLeads,
    customers: rawCustomers,
    followUps: [],
    activities: MOCK_ACTIVITIES.map((a) => ({ ...a, domain: a.domain || "crm" })),
  });

  const seededFollowUps = buildSynchronizedFollowUps({
    tasks: MOCK_TASKS,
    leads: reconciledBase.leads,
    customers: reconciledBase.customers,
    companies: reconciledBase.companies,
    region,
  });

  const finalGraph = reconcileCompanyCrmGraph({
    companies: reconciledBase.companies,
    contacts: reconciledBase.contacts,
    leads: reconciledBase.leads,
    customers: reconciledBase.customers,
    followUps: [...extraFollowUps, ...seededFollowUps],
    activities: reconciledBase.activities,
  });

  return finalGraph;
}

const initialChennaiGraph = buildRegionGraph("chennai");

export const useCrmStore = create<CrmStoreState>()(
  persist(
    (set, get) => ({
      activeRegion: "chennai",
      leads: initialChennaiGraph.leads,
      companies: initialChennaiGraph.companies,
      contacts: initialChennaiGraph.contacts,
      customers: initialChennaiGraph.customers,
      activities: initialChennaiGraph.activities,
      tasks: MOCK_TASKS,
      followUps: initialChennaiGraph.followUps,
      pipelineStages: DEFAULT_PIPELINE_STAGES,
      potentialDuplicateGroups: initialChennaiGraph.potentialDuplicateGroups,

      setRegion: (region) => {
        const userCreatedFollowUps = get().followUps.filter((f) => f.id.startsWith("FU-USER-"));
        const graph = buildRegionGraph(region, userCreatedFollowUps);
        set({
          activeRegion: region,
          leads: graph.leads,
          companies: graph.companies,
          contacts: graph.contacts,
          customers: graph.customers,
          activities: graph.activities,
          followUps: graph.followUps,
          potentialDuplicateGroups: graph.potentialDuplicateGroups,
        });
      },

      addLead: (data) => {
        const state = get();
        const nextNum = state.leads.length + 1;
        let matchedCo = state.companies.find(
          (c) =>
            (data.companyId && c.id === data.companyId) ||
            c.companyName.trim().toLowerCase() === data.companyName.trim().toLowerCase()
        );
        const canonicalStage = normalizeLeadToStage(data.status);

        if (!matchedCo) {
          matchedCo = get().addCompany({
            companyName: data.companyName,
            industry: data.industry || "Logistics & Manufacturing",
            email: data.email,
            phone: data.phone,
            address: data.location || "India",
            city: data.location?.split(",")[0]?.trim() || "Chennai",
            state: data.location?.split(",")[1]?.trim() || "Tamil Nadu",
            country: "India",
            primaryContactName: data.contactName,
            status: canonicalStage === "Won / Customer" ? "Customer" : "Active Prospect",
            relationshipStatus: canonicalStage === "Won / Customer" ? "Active Customer" : "Prospect",
            owner: data.owner,
          });
        }

        const matchedContact = get().contacts.find(
          (ct) =>
            ct.companyId === matchedCo!.id &&
            (ct.id === data.contactId ||
              ct.email.toLowerCase() === data.email.toLowerCase() ||
              `${ct.firstName} ${ct.lastName}`.trim().toLowerCase() ===
                data.contactName.trim().toLowerCase())
        );

        let contactId = matchedContact?.id;
        if (!contactId && data.contactName.trim()) {
          const parts = data.contactName.trim().split(/\s+/);
          const createdContact = get().addContact({
            firstName: parts[0] || data.contactName,
            lastName: parts.slice(1).join(" ") || "Contact",
            designation: "Primary Contact",
            email: data.email,
            phone: data.phone,
            companyId: matchedCo.id,
            companyName: matchedCo.companyName,
            department: "Supply Chain",
            assignedEmployee: data.owner,
            isPrimary: !get().contacts.some((ct) => ct.companyId === matchedCo!.id && ct.isPrimary),
            status: "Active",
          });
          contactId = createdContact.id;
        }

        const newLead: Lead = {
          ...data,
          title: data.title || `${data.industry || "Commercial"} Opportunity`,
          status: canonicalStage,
          companyId: matchedCo.id,
          companyName: matchedCo.companyName,
          contactId,
          id: `LEAD-2026-${nextNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          leadNumber: `OPP-2026-${nextNum.toString().padStart(3, "0")}`,
          priority: data.priority || "Medium",
          lastContactedDate: data.lastContactedDate || todayStr(),
          stageHistory: [
            {
              id: `STG-${Date.now()}`,
              fromStage: canonicalStage,
              toStage: canonicalStage,
              movedBy: data.owner,
              movedAt: nowIsoStamp(),
              note: "Opportunity created",
            },
          ],
          createdAt: todayStr(),
          updatedAt: todayStr(),
        };

        set((s) => ({ leads: [newLead, ...s.leads] }));

        get().addActivity({
          type: "Note",
          title: `Opportunity ${newLead.leadNumber} Created`,
          description: `${newLead.title} created for ${matchedCo.companyName} by ${newLead.owner}.`,
          relatedEntity: "Company",
          relatedEntityId: matchedCo.id,
          relatedEntityName: matchedCo.companyName,
          companyId: matchedCo.id,
          contactId,
          contactName: newLead.contactName,
          opportunityId: newLead.id,
          assignedTo: newLead.owner,
          status: "Completed",
          domain: "crm",
        });

        return newLead;
      },

      addOpportunity: async (params) => {
        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot create opportunities." };
        }
        const company = get().companies.find((c) => c.id === params.companyId);
        if (!company) {
          return { ok: false, error: "Canonical company record not found." };
        }
        const companyContacts = get().contacts.filter(
          (ct) => ct.companyId === company.id && ct.status !== "Inactive"
        );
        const contact =
          companyContacts.find((ct) => ct.id === params.contactId) ||
          companyContacts.find((ct) => ct.isPrimary) ||
          companyContacts[0];

        const prevLeads = get().leads;
        const prevActivities = get().activities;
        const stage = params.stage || "New / Cold Lead";

        const opp = get().addLead({
          title: params.title.trim(),
          companyId: company.id,
          companyName: company.companyName,
          contactId: contact?.id,
          contactName: contact ? `${contact.firstName} ${contact.lastName}` : company.primaryContactName || "Primary Contact",
          email: contact?.email || company.email,
          phone: contact?.phone || company.phone,
          source: params.source,
          status: stage,
          priority: params.priority || "Medium",
          owner: params.owner || company.owner,
          industry: company.industry,
          location: `${company.city}, ${company.state}`,
          estimatedValue: params.estimatedValue,
          expectedCloseDate: params.expectedCloseDate,
          notes: params.notes,
        });

        const apiRes = await postJsonWithCheck("/api/crm/companies", {
          entityType: "Opportunity",
          action: "CREATE",
          companyId: company.id,
          payload: { opportunityId: opp.id, title: opp.title, stage },
          actor: opp.owner,
          actorRole: role,
        });

        if (!apiRes.ok) {
          set({ leads: prevLeads, activities: prevActivities });
          return { ok: false, error: apiRes.error || "Failed to persist opportunity." };
        }

        return { ok: true, opportunity: opp };
      },

      updateLead: (id, data) => {
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === id ? { ...l, ...data, updatedAt: todayStr() } : l
          ),
        }));
      },

      updateLeadStatus: async (id, status, actor = "Dakhani Usman", note) => {
        const targetStage = normalizeLeadToStage(status);
        return get().moveLeadStage(id, targetStage, actor, note);
      },

      moveLeadStage: async (leadId, targetStage, actor, note, options) => {
        const prevLeads = get().leads;
        const prevCompanies = get().companies;
        const prevCustomers = get().customers;
        const prevFollowUps = get().followUps;
        const prevActivities = get().activities;

        const lead = prevLeads.find((l) => l.id === leadId);
        if (!lead) return { ok: false, error: "Opportunity record not found." };

        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot move pipeline stages." };
        }

        const fromStage = normalizeLeadToStage(lead.status);
        if (fromStage === targetStage && lead.status === targetStage) {
          return { ok: true };
        }

        const transition = {
          id: `TRN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fromStage,
          toStage: targetStage,
          movedBy: actor || lead.owner,
          movedAt: nowIsoStamp(),
          note,
        };

        // Optimistic pipeline stage update (follow-up completion stays independent)
        set({
          leads: prevLeads.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  status: targetStage,
                  lastContactedDate: todayStr(),
                  updatedAt: todayStr(),
                  stageHistory: [transition, ...(l.stageHistory || [])],
                }
              : l
          ),
          followUps: prevFollowUps.map((f) =>
            f.leadId === leadId ||
            f.opportunityId === leadId ||
            (f.relatedEntity === "Lead" && f.relatedEntityId === leadId)
              ? { ...f, relatedLeadStage: targetStage }
              : f
          ),
        });

        const apiRes = await postJsonWithCheck("/api/crm/pipeline", {
          leadId: lead.id,
          fromStage,
          toStage: targetStage,
          movedBy: actor || lead.owner,
          actorRole: role,
          note,
          simulateFailure: options?.simulateFailure,
        });

        if (!apiRes.ok) {
          set({
            leads: prevLeads,
            companies: prevCompanies,
            customers: prevCustomers,
            followUps: prevFollowUps,
            activities: prevActivities,
          });
          return { ok: false, error: apiRes.error || "Failed to save stage transition." };
        }

        get().addActivity({
          type: "Stage Change",
          title: `Pipeline: ${fromStage} → ${targetStage}`,
          description: `${lead.companyName} (${lead.title || lead.leadNumber}) moved from ${fromStage} to ${targetStage} by ${actor || lead.owner}.${note ? ` Note: ${note}` : ""}`,
          relatedEntity: "Company",
          relatedEntityId: lead.companyId || lead.id,
          relatedEntityName: lead.companyName,
          companyId: lead.companyId,
          contactId: lead.contactId,
          contactName: lead.contactName,
          opportunityId: lead.id,
          assignedTo: actor || lead.owner,
          status: "Completed",
          domain: "crm",
        });

        // When opportunity moves to Won / Customer, promote canonical Company relationship without creating duplicates
        if (targetStage === "Won / Customer") {
          get().convertLeadToCustomer(lead.id, actor || lead.owner);
        }

        return { ok: true };
      },

      convertLeadToCustomer: (leadId, actor = "Dakhani Usman") => {
        const state = get();
        const lead = state.leads.find((l) => l.id === leadId);
        if (!lead) throw new Error("Opportunity not found");

        const { existingCustomer, matchedCompany, matchedContact } = findDuplicateConversionTarget({
          lead,
          companies: state.companies,
          contacts: state.contacts,
          customers: state.customers,
        });

        if (existingCustomer) {
          set((s) => ({
            leads: s.leads.map((l) =>
              l.id === leadId
                ? {
                    ...l,
                    status: "Won / Customer",
                    convertedCustomerId: existingCustomer.id,
                    companyId: existingCustomer.companyId,
                    updatedAt: todayStr(),
                  }
                : l
            ),
            companies: s.companies.map((c) =>
              c.id === existingCustomer.companyId
                ? {
                    ...c,
                    status: "Customer",
                    relationshipStatus: "Active Customer",
                    updatedAt: todayStr(),
                  }
                : c
            ),
            followUps: s.followUps.map((f) =>
              f.leadId === leadId || f.opportunityId === leadId
                ? { ...f, customerId: existingCustomer.id, companyId: existingCustomer.companyId }
                : f
            ),
          }));

          get().addActivity({
            type: "Conversion",
            title: `Won Opportunity Linked to Customer ${existingCustomer.customerNumber}`,
            description: `Canonical company ${lead.companyName} preserved (${existingCustomer.customerNumber}); no duplicate company created.`,
            relatedEntity: "Company",
            relatedEntityId: existingCustomer.companyId,
            relatedEntityName: existingCustomer.companyName,
            companyId: existingCustomer.companyId,
            opportunityId: lead.id,
            assignedTo: actor,
            status: "Completed",
            domain: "crm",
          });

          return { customer: existingCustomer, reusedExisting: true };
        }

        let companyId = matchedCompany?.id || lead.companyId;
        if (!matchedCompany && !companyId) {
          const newCo = get().addCompany({
            companyName: lead.companyName,
            industry: lead.industry || "Commercial Freight",
            email: lead.email,
            phone: lead.phone,
            address: lead.location || "Registered Address",
            city: lead.location?.split(",")[0]?.trim() || "Chennai",
            state: lead.location?.split(",")[1]?.trim() || "Tamil Nadu",
            country: "India",
            primaryContactName: lead.contactName,
            status: "Customer",
            relationshipStatus: "Active Customer",
            owner: lead.owner,
          });
          companyId = newCo.id;
        } else if (companyId) {
          get().updateCompany(companyId, {
            status: "Customer",
            relationshipStatus: "Active Customer",
            updatedAt: todayStr(),
          });
        }

        if (!matchedContact && companyId) {
          const nameParts = lead.contactName.trim().split(/\s+/);
          get().addContact({
            firstName: nameParts[0] || lead.contactName,
            lastName: nameParts.slice(1).join(" ") || "-",
            designation: "Primary Contact",
            email: lead.email,
            phone: lead.phone,
            companyId,
            companyName: lead.companyName,
            department: "Logistics",
            assignedEmployee: lead.owner,
            isPrimary: true,
            status: "Active",
          });
        }

        const cusNum = get().customers.length + 1;
        const customerId = `CUS-2026-${cusNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`;

        const newCustomer: Customer = {
          id: customerId,
          customerNumber: `CUS-2026-${cusNum.toString().padStart(3, "0")}`,
          companyId: companyId || `COMP-${cusNum}`,
          companyName: lead.companyName,
          industry: lead.industry || "Commercial Freight",
          status: "Active",
          category: "Standard",
          accountOwner: lead.owner || actor,
          primaryContactName: lead.contactName,
          primaryContactEmail: lead.email,
          primaryContactPhone: lead.phone,
          country: "India",
          city: lead.location?.split(",")[0]?.trim() || "Chennai",
          creditLimit: 5000000,
          paymentTerms: "Net 30 Days",
          convertedFromLeadId: leadId,
          createdAt: todayStr(),
          updatedAt: todayStr(),
        };

        set((s) => ({
          customers: [newCustomer, ...s.customers],
          leads: s.leads.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  status: "Won / Customer",
                  companyId: newCustomer.companyId,
                  convertedCustomerId: newCustomer.id,
                  updatedAt: todayStr(),
                }
              : l
          ),
          followUps: s.followUps.map((f) =>
            f.leadId === leadId || f.opportunityId === leadId
              ? { ...f, customerId: newCustomer.id, companyId: newCustomer.companyId }
              : f
          ),
        }));

        get().addActivity({
          type: "Conversion",
          title: `Converted to Active Customer (${newCustomer.customerNumber})`,
          description: `${newCustomer.companyName} marked Won / Customer; contacts, history, follow-ups, and quotations preserved under ${newCustomer.companyId}.`,
          relatedEntity: "Company",
          relatedEntityId: newCustomer.companyId,
          relatedEntityName: newCustomer.companyName,
          companyId: newCustomer.companyId,
          opportunityId: lead.id,
          assignedTo: actor,
          status: "Completed",
          domain: "crm",
        });

        return { customer: newCustomer, reusedExisting: false };
      },

      addCompany: (data) => {
        const state = get();
        const existing = state.companies.find(
          (c) => c.companyName.trim().toLowerCase() === data.companyName.trim().toLowerCase()
        );
        if (existing) return existing;

        const compNum = state.companies.length + 1;
        const relStatus: CompanyRelationshipStatus =
          data.relationshipStatus ||
          (data.status === "Customer"
            ? "Active Customer"
            : data.status === "Inactive"
            ? "Inactive Customer"
            : "Prospect");

        const newCompany: Company = {
          ...data,
          id: `COMP-${compNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          relationshipStatus: relStatus,
          status: getCompanyStatusLegacyFlag(relStatus),
          createdAt: todayStr(),
          updatedAt: todayStr(),
        };
        set((s) => ({ companies: [newCompany, ...s.companies] }));

        get().addActivity({
          type: "Relationship Update",
          title: `Company Created: ${newCompany.companyName}`,
          description: `Canonical company record added (${relStatus}) by ${newCompany.owner}.`,
          relatedEntity: "Company",
          relatedEntityId: newCompany.id,
          relatedEntityName: newCompany.companyName,
          companyId: newCompany.id,
          assignedTo: newCompany.owner,
          status: "Completed",
          domain: "crm",
        });

        return newCompany;
      },

      updateCompany: (id, data) => {
        set((state) => ({
          companies: state.companies.map((c) => {
            if (c.id !== id) return c;
            const nextRel = data.relationshipStatus || c.relationshipStatus;
            return {
              ...c,
              ...data,
              relationshipStatus: nextRel,
              status: nextRel ? getCompanyStatusLegacyFlag(nextRel) : data.status || c.status,
              updatedAt: todayStr(),
            };
          }),
        }));
      },

      saveCompanyProfile: async (companyId, data, actor = "Dakhani Usman") => {
        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot edit companies." };
        }
        const prevCompanies = get().companies;
        const prevCustomers = get().customers;
        const target = prevCompanies.find((c) => c.id === companyId);
        if (!target) return { ok: false, error: "Company record not found." };

        get().updateCompany(companyId, data);

        // Keep linked Customer projection companyName/industry synced cleanly
        if (data.companyName || data.industry || data.taxId) {
          set((s) => ({
            customers: s.customers.map((cu) =>
              cu.companyId === companyId
                ? {
                    ...cu,
                    companyName: data.companyName || cu.companyName,
                    industry: data.industry || cu.industry,
                    gstin: data.taxId ?? cu.gstin,
                    updatedAt: todayStr(),
                  }
                : cu
            ),
          }));
        }

        const apiRes = await postJsonWithCheck("/api/crm/companies", {
          entityType: "Company",
          action: "UPDATE",
          companyId,
          payload: data,
          actor,
          actorRole: role,
        });

        if (!apiRes.ok) {
          set({ companies: prevCompanies, customers: prevCustomers });
          return { ok: false, error: apiRes.error };
        }

        return { ok: true };
      },

      updateCompanyRelationshipStatus: async (companyId, relationshipStatus, actor = "Dakhani Usman") => {
        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot update relationship status." };
        }
        const prevCompanies = get().companies;
        const prevCustomers = get().customers;
        const target = prevCompanies.find((c) => c.id === companyId);
        if (!target) return { ok: false, error: "Company record not found." };

        const legacyFlag = getCompanyStatusLegacyFlag(relationshipStatus);
        get().updateCompany(companyId, {
          relationshipStatus,
          status: legacyFlag,
          archivedAt: relationshipStatus === "Archived" ? todayStr() : undefined,
        });

        // Update linked Customer status cleanly when relationship shifts
        set((s) => ({
          customers: s.customers.map((cu) =>
            cu.companyId === companyId
              ? {
                  ...cu,
                  status:
                    relationshipStatus === "Active Customer"
                      ? "Active"
                      : relationshipStatus === "Prospect"
                      ? "Prospect"
                      : "Inactive",
                  updatedAt: todayStr(),
                }
              : cu
          ),
        }));

        const apiRes = await postJsonWithCheck("/api/crm/companies", {
          entityType: "Company",
          action: "RELATIONSHIP_STATUS",
          companyId,
          payload: { relationshipStatus },
          actor,
          actorRole: role,
        });

        if (!apiRes.ok) {
          set({ companies: prevCompanies, customers: prevCustomers });
          return { ok: false, error: apiRes.error };
        }

        get().addActivity({
          type: "Relationship Update",
          title: `Relationship Status: ${relationshipStatus}`,
          description: `${target.companyName} updated to ${relationshipStatus} by ${actor}.`,
          relatedEntity: "Company",
          relatedEntityId: companyId,
          relatedEntityName: target.companyName,
          companyId,
          assignedTo: actor,
          status: "Completed",
          domain: "crm",
        });

        return { ok: true };
      },

      archiveCompany: async (companyId, actor = "Dakhani Usman") => {
        return get().updateCompanyRelationshipStatus(companyId, "Archived", actor);
      },

      addContact: (data) => {
        const contNum = get().contacts.length + 1;
        const newContact: Contact = {
          ...data,
          status: data.status || "Active",
          id: `CONT-${contNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          createdAt: todayStr(),
        };
        set((state) => ({
          contacts: [
            newContact,
            ...state.contacts.map((ct) =>
              data.isPrimary && ct.companyId === data.companyId ? { ...ct, isPrimary: false } : ct
            ),
          ],
          companies: state.companies.map((co) =>
            co.id === data.companyId && (data.isPrimary || !co.primaryContactId)
              ? {
                  ...co,
                  primaryContactId: newContact.id,
                  primaryContactName: `${newContact.firstName} ${newContact.lastName}`,
                }
              : co
          ),
        }));
        return newContact;
      },

      updateContact: (id, data) => {
        set((state) => {
          const updatedContacts = state.contacts.map((c) => {
            if (c.id === id) return { ...c, ...data };
            if (data.isPrimary && c.companyId === data.companyId) {
              return { ...c, isPrimary: false };
            }
            return c;
          });
          const target = updatedContacts.find((c) => c.id === id);
          return {
            contacts: updatedContacts,
            companies:
              target && target.isPrimary
                ? state.companies.map((co) =>
                    co.id === target.companyId
                      ? {
                          ...co,
                          primaryContactId: target.id,
                          primaryContactName: `${target.firstName} ${target.lastName}`,
                        }
                      : co
                  )
                : state.companies,
          };
        });
      },

      setPrimaryContact: (companyId, contactId) => {
        const target = get().contacts.find((ct) => ct.id === contactId);
        if (!target) return;
        set((state) => ({
          contacts: state.contacts.map((ct) =>
            ct.companyId === companyId ? { ...ct, isPrimary: ct.id === contactId } : ct
          ),
          companies: state.companies.map((co) =>
            co.id === companyId
              ? {
                  ...co,
                  primaryContactId: contactId,
                  primaryContactName: `${target.firstName} ${target.lastName}`,
                }
              : co
          ),
        }));
      },

      toggleContactActive: (contactId, active) => {
        set((state) => ({
          contacts: state.contacts.map((ct) =>
            ct.id === contactId
              ? { ...ct, status: active ? "Active" : "Inactive", isPrimary: active ? ct.isPrimary : false }
              : ct
          ),
        }));
      },

      addCustomer: (data) => {
        const cusNum = get().customers.length + 1;
        const newCustomer: Customer = {
          ...data,
          id: `CUS-2026-${cusNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          customerNumber: `CUS-2026-${cusNum.toString().padStart(3, "0")}`,
          createdAt: todayStr(),
          updatedAt: todayStr(),
        };
        set((state) => ({ customers: [newCustomer, ...state.customers] }));
        return newCustomer;
      },

      updateCustomer: (id, data) => {
        set((state) => ({
          customers: state.customers.map((c) =>
            c.id === id ? { ...c, ...data, updatedAt: todayStr() } : c
          ),
        }));
      },

      addActivity: (data) => {
        const actNum = get().activities.length + 1;
        const newActivity: Activity = {
          ...data,
          domain: data.domain || "crm",
          id: `ACT-${actNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          createdAt: todayStr(),
        };
        set((state) => ({ activities: [newActivity, ...state.activities] }));
        return newActivity;
      },

      updateActivityStatus: (id, status) => {
        set((state) => ({
          activities: state.activities.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status,
                  completedAt: status === "Completed" ? new Date().toISOString() : a.completedAt,
                }
              : a
          ),
        }));
      },

      addTask: (data) => {
        const taskNum = get().tasks.length + 1;
        const newTask: Task = {
          ...data,
          id: `TASK-${taskNum.toString().padStart(3, "0")}-${Date.now().toString().slice(-4)}`,
          createdAt: todayStr(),
        };
        set((state) => ({ tasks: [newTask, ...state.tasks] }));
        return newTask;
      },

      toggleTaskStatus: (id) => {
        set((state) => {
          const targetTask = state.tasks.find((t) => t.id === id);
          const nextDone = targetTask ? targetTask.status !== "Completed" : true;
          return {
            tasks: state.tasks.map((t) =>
              t.id === id ? { ...t, status: nextDone ? "Completed" : "Pending" } : t
            ),
            followUps: state.followUps.map((f) =>
              f.id === id
                ? {
                    ...f,
                    column: nextDone ? "Completed" : "To Do",
                    completedAt: nextDone ? nowIsoStamp() : undefined,
                  }
                : f
            ),
          };
        });
      },

      addFollowUp: async (params) => {
        const state = get();
        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot create follow-ups." };
        }

        const lead =
          params.relatedEntity === "Lead"
            ? state.leads.find((l) => l.id === params.relatedEntityId)
            : params.opportunityId
            ? state.leads.find((l) => l.id === params.opportunityId)
            : undefined;
        const customer =
          params.relatedEntity === "Customer"
            ? state.customers.find((c) => c.id === params.relatedEntityId)
            : undefined;
        const company =
          params.relatedEntity === "Company"
            ? state.companies.find((co) => co.id === params.relatedEntityId)
            : state.companies.find(
                (co) =>
                  co.id === (lead?.companyId || customer?.companyId) ||
                  co.companyName.toLowerCase() ===
                    (lead?.companyName || customer?.companyName || "").toLowerCase()
              );

        if (!lead && !customer && !company) {
          return {
            ok: false,
            error: "Cannot create orphan follow-up: select an existing Company or Opportunity.",
          };
        }

        const contact = params.contactId
          ? state.contacts.find((ct) => ct.id === params.contactId)
          : undefined;
        const contactFullName =
          params.contactName ||
          (contact ? `${contact.firstName} ${contact.lastName}` : undefined) ||
          lead?.contactName ||
          customer?.primaryContactName ||
          company?.primaryContactName ||
          company?.companyName ||
          "Contact";

        const companyName = company?.companyName || lead?.companyName || customer?.companyName || "Account";
        const actor = params.actor || params.assignedEmployee;

        const initialColumn: FollowUpColumn =
          params.column ||
          (params.dueDate < todayStr()
            ? "Overdue"
            : params.followUpType === "Meeting"
            ? "Scheduled"
            : "To Do");

        const item: FollowUpItem = {
          id: `FU-USER-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`,
          title: params.title?.trim() || `${params.followUpType} — ${companyName}`,
          relatedEntity: params.relatedEntity,
          relatedEntityId: params.relatedEntityId,
          leadId: lead?.id || customer?.convertedFromLeadId,
          opportunityId: params.opportunityId || lead?.id,
          customerId: customer?.id || lead?.convertedCustomerId,
          companyId: company?.id || lead?.companyId || customer?.companyId,
          contactId: params.contactId || lead?.contactId,
          contactName: contactFullName,
          relatedEntityName: contactFullName,
          companyName,
          followUpType: params.followUpType,
          description: params.description,
          column: initialColumn,
          assignedEmployee: params.assignedEmployee,
          dueDate: params.dueDate,
          dueTime: params.dueTime,
          priority: params.priority,
          relatedLeadStage: lead ? normalizeLeadToStage(lead.status) : undefined,
          history: [
            {
              id: `FUH-${Date.now()}`,
              action: "Follow-up Scheduled",
              note: `${params.followUpType}: ${params.description}`,
              actor,
              timestamp: nowIsoStamp(),
            },
          ],
          createdAt: todayStr(),
          updatedAt: todayStr(),
        };

        const prevFollowUps = state.followUps;
        const prevLeads = state.leads;

        set({
          followUps: [item, ...prevFollowUps],
          leads: lead
            ? prevLeads.map((l) =>
                l.id === lead.id ? { ...l, nextFollowUpDate: params.dueDate, updatedAt: todayStr() } : l
              )
            : prevLeads,
        });

        const apiRes = await postJsonWithCheck("/api/crm/followups", {
          followUpId: item.id,
          action: "CREATED",
          column: item.column,
          dueDate: item.dueDate,
          assignedEmployee: item.assignedEmployee,
          actor,
          actorRole: role,
        });

        if (!apiRes.ok) {
          set({ followUps: prevFollowUps, leads: prevLeads });
          return { ok: false, error: apiRes.error || "Failed to persist new follow-up." };
        }

        get().addActivity({
          type: "Follow-up",
          title: `${item.title} Scheduled`,
          description: `${params.description} for ${companyName} (Due ${params.dueDate}${params.dueTime ? ` ${params.dueTime}` : ""}, Assigned: ${params.assignedEmployee}).`,
          relatedEntity: "Company",
          relatedEntityId: item.companyId || params.relatedEntityId,
          relatedEntityName: companyName,
          companyId: item.companyId,
          contactId: item.contactId,
          contactName: contactFullName,
          opportunityId: item.opportunityId,
          assignedTo: params.assignedEmployee,
          dueDate: params.dueDate,
          status: "Upcoming",
          domain: "crm",
        });

        return { ok: true, item };
      },

      moveFollowUpColumn: async (followUpId, targetColumn, actor, note, options) => {
        const prevFollowUps = get().followUps;
        const prevTasks = get().tasks;
        const prevActivities = get().activities;
        const target = prevFollowUps.find((f) => f.id === followUpId);
        if (!target) return { ok: false, error: "Follow-up record not found." };

        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot modify follow-ups." };
        }

        if (target.column === targetColumn && !note) return { ok: true };

        const completedAt = targetColumn === "Completed" ? nowIsoStamp() : undefined;

        set({
          followUps: prevFollowUps.map((f) =>
            f.id === followUpId
              ? {
                  ...f,
                  column: targetColumn,
                  completedAt: targetColumn === "Completed" ? completedAt : f.completedAt,
                  completionNotes:
                    targetColumn === "Completed" && note ? note : f.completionNotes,
                  updatedAt: todayStr(),
                  history: [
                    {
                      id: `FUH-${Date.now()}`,
                      action: `Status updated to ${targetColumn}`,
                      note,
                      actor,
                      timestamp: nowIsoStamp(),
                    },
                    ...f.history,
                  ],
                }
              : f
          ),
          tasks: prevTasks.map((t) =>
            t.id === followUpId
              ? {
                  ...t,
                  status:
                    targetColumn === "Completed"
                      ? "Completed"
                      : targetColumn === "Overdue"
                      ? "Overdue"
                      : "Pending",
                }
              : t
          ),
        });

        const apiRes = await postJsonWithCheck("/api/crm/followups", {
          followUpId,
          action: "MOVED_COLUMN",
          column: targetColumn,
          dueDate: target.dueDate,
          assignedEmployee: target.assignedEmployee,
          actor,
          actorRole: role,
          note,
          simulateFailure: options?.simulateFailure,
        });

        if (!apiRes.ok) {
          set({ followUps: prevFollowUps, tasks: prevTasks, activities: prevActivities });
          return { ok: false, error: apiRes.error || "Failed to update follow-up status." };
        }

        // Only log one clean activity on completion when transitioning into Completed
        if (targetColumn === "Completed" && target.column !== "Completed") {
          get().addActivity({
            type: target.followUpType === "Meeting" ? "Meeting" : "Follow-up",
            title: `${target.title || target.followUpType} Completed`,
            description: `${target.description} (${target.companyName}) completed by ${actor}.${note ? ` Outcome: ${note}` : ""}`,
            relatedEntity: "Company",
            relatedEntityId: target.companyId || target.relatedEntityId,
            relatedEntityName: target.companyName,
            companyId: target.companyId,
            contactId: target.contactId,
            contactName: target.contactName,
            opportunityId: target.opportunityId,
            assignedTo: actor,
            completedAt,
            status: "Completed",
            domain: "crm",
          });
        }

        return { ok: true };
      },

      completeFollowUp: async (followUpId, actor, completionNotes) => {
        return get().moveFollowUpColumn(followUpId, "Completed", actor, completionNotes);
      },

      rescheduleFollowUp: async (followUpId, newDueDate, actor, note, newDueTime) => {
        const prevFollowUps = get().followUps;
        const prevLeads = get().leads;
        const target = prevFollowUps.find((f) => f.id === followUpId);
        if (!target) return { ok: false, error: "Follow-up not found." };

        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot reschedule follow-ups." };
        }

        const nextCol: FollowUpColumn =
          target.column === "Overdue" && newDueDate >= todayStr() ? "Scheduled" : target.column;

        set({
          followUps: prevFollowUps.map((f) =>
            f.id === followUpId
              ? {
                  ...f,
                  dueDate: newDueDate,
                  dueTime: newDueTime || f.dueTime,
                  column: nextCol,
                  updatedAt: todayStr(),
                  history: [
                    {
                      id: `FUH-${Date.now()}`,
                      action: `Rescheduled to ${newDueDate}${newDueTime ? ` ${newDueTime}` : ""}`,
                      note,
                      actor,
                      timestamp: nowIsoStamp(),
                    },
                    ...f.history,
                  ],
                }
              : f
          ),
          leads: target.leadId
            ? prevLeads.map((l) =>
                l.id === target.leadId ? { ...l, nextFollowUpDate: newDueDate } : l
              )
            : prevLeads,
        });

        const apiRes = await postJsonWithCheck("/api/crm/followups", {
          followUpId,
          action: "RESCHEDULED",
          column: nextCol,
          dueDate: newDueDate,
          assignedEmployee: target.assignedEmployee,
          actor,
          actorRole: role,
          note,
        });

        if (!apiRes.ok) {
          set({ followUps: prevFollowUps, leads: prevLeads });
          return { ok: false, error: apiRes.error || "Failed to persist reschedule." };
        }

        get().addActivity({
          type: "Follow-up",
          title: `Follow-up Rescheduled to ${newDueDate}`,
          description: `${target.followUpType} for ${target.companyName} rescheduled by ${actor}.`,
          relatedEntity: "Company",
          relatedEntityId: target.companyId || target.relatedEntityId,
          relatedEntityName: target.companyName,
          companyId: target.companyId,
          contactId: target.contactId,
          contactName: target.contactName,
          opportunityId: target.opportunityId,
          assignedTo: actor,
          dueDate: newDueDate,
          status: "Upcoming",
          domain: "crm",
        });

        return { ok: true };
      },

      reassignFollowUp: async (followUpId, assignedEmployee, actor) => {
        const prevFollowUps = get().followUps;
        const target = prevFollowUps.find((f) => f.id === followUpId);
        if (!target) return { ok: false, error: "Follow-up not found." };

        const role = currentRole();
        if (role === "Viewer") {
          return { ok: false, error: "Permission denied: Viewer role cannot reassign follow-ups." };
        }

        set({
          followUps: prevFollowUps.map((f) =>
            f.id === followUpId
              ? {
                  ...f,
                  assignedEmployee,
                  updatedAt: todayStr(),
                  history: [
                    {
                      id: `FUH-${Date.now()}`,
                      action: `Reassigned to ${assignedEmployee}`,
                      actor,
                      timestamp: nowIsoStamp(),
                    },
                    ...f.history,
                  ],
                }
              : f
          ),
        });

        const apiRes = await postJsonWithCheck("/api/crm/followups", {
          followUpId,
          action: "REASSIGNED",
          column: target.column,
          dueDate: target.dueDate,
          assignedEmployee,
          actor,
          actorRole: role,
        });

        if (!apiRes.ok) {
          set({ followUps: prevFollowUps });
          return { ok: false, error: apiRes.error || "Failed to persist reassignment." };
        }

        return { ok: true };
      },

      addFollowUpNote: (followUpId, note, actor) => {
        const target = get().followUps.find((f) => f.id === followUpId);
        if (!target || !note.trim()) return;
        set((s) => ({
          followUps: s.followUps.map((f) =>
            f.id === followUpId
              ? {
                  ...f,
                  notes: note.trim(),
                  updatedAt: todayStr(),
                  history: [
                    {
                      id: `FUH-${Date.now()}`,
                      action: "Note Added",
                      note: note.trim(),
                      actor,
                      timestamp: nowIsoStamp(),
                    },
                    ...f.history,
                  ],
                }
              : f
          ),
        }));
      },
    }),
    {
      name: "floq-crm-workspace-v3",
      partialize: (state) => ({
        activeRegion: state.activeRegion,
        leads: state.leads,
        companies: state.companies,
        contacts: state.contacts,
        customers: state.customers,
        activities: state.activities,
        tasks: state.tasks,
        followUps: state.followUps,
        pipelineStages: state.pipelineStages,
      }),
    }
  )
);
