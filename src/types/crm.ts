export type PipelineStageId =
  | "New / Cold Lead"
  | "Contacted"
  | "Interested"
  | "Meeting Scheduled"
  | "Meeting Completed"
  | "Proposal Sent"
  | "Negotiation"
  | "Won / Customer"
  | "Lost";

export type LegacyLeadStatus =
  | "New"
  | "Contacted — First Touch"
  | "Qualified"
  | "Proposal"
  | "Won"
  | "Unqualified";

export type LeadStatus = PipelineStageId | LegacyLeadStatus;

export interface PipelineStageConfig {
  id: PipelineStageId;
  label: string;
  shortLabel: string;
  order: number;
  tone: "neutral" | "info" | "warning" | "success" | "danger";
}

export const DEFAULT_PIPELINE_STAGES: PipelineStageConfig[] = [
  { id: "New / Cold Lead", label: "New / Cold Lead", shortLabel: "Cold Lead", order: 1, tone: "neutral" },
  { id: "Contacted", label: "Contacted", shortLabel: "Contacted", order: 2, tone: "info" },
  { id: "Interested", label: "Interested", shortLabel: "Interested", order: 3, tone: "info" },
  { id: "Meeting Scheduled", label: "Meeting Scheduled", shortLabel: "Meeting Sched.", order: 4, tone: "warning" },
  { id: "Meeting Completed", label: "Meeting Completed", shortLabel: "Meeting Done", order: 5, tone: "info" },
  { id: "Proposal Sent", label: "Proposal Sent", shortLabel: "Proposal", order: 6, tone: "warning" },
  { id: "Negotiation", label: "Negotiation", shortLabel: "Negotiation", order: 7, tone: "warning" },
  { id: "Won / Customer", label: "Won / Customer", shortLabel: "Won / Customer", order: 8, tone: "success" },
  { id: "Lost", label: "Lost", shortLabel: "Lost", order: 9, tone: "danger" },
];

export type LeadSource =
  | "Website"
  | "Referral"
  | "Email"
  | "Phone"
  | "LinkedIn"
  | "Advertisement"
  | "Trade Show"
  | "Partner"
  | "Other";

export type LeadPriority = "Low" | "Medium" | "High" | "Urgent";

export type CompanyRelationshipStatus =
  | "Prospect"
  | "Active Customer"
  | "Inactive Customer"
  | "Former Customer"
  | "Archived";

export type CustomerCategory =
  | "VIP Enterprise"
  | "Key Account"
  | "Standard"
  | "Prospect";

export type CustomerStatus =
  | "Active"
  | "On Hold"
  | "Inactive"
  | "Prospect";

export type ActivityType =
  | "Call"
  | "Email"
  | "Meeting"
  | "Follow-up"
  | "Note"
  | "Task"
  | "Stage Change"
  | "Proposal"
  | "Quotation"
  | "Conversion"
  | "Relationship Update";

export type ActivityStatus =
  | "Upcoming"
  | "In Progress"
  | "Completed"
  | "Overdue";

export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export type TaskStatus = "Pending" | "In Progress" | "Completed" | "Overdue";

export type FollowUpColumn =
  | "To Do"
  | "Scheduled"
  | "Contacted"
  | "Meeting Scheduled"
  | "Waiting for Response"
  | "Completed"
  | "Overdue";

export type CompanyFollowUpStatus =
  | "To Do"
  | "Scheduled"
  | "Waiting for Response"
  | "Completed"
  | "Overdue";

export const COMPANY_FOLLOW_UP_STATUSES: CompanyFollowUpStatus[] = [
  "To Do",
  "Scheduled",
  "Waiting for Response",
  "Completed",
  "Overdue",
];

export type FollowUpType =
  | "Phone Call"
  | "Email"
  | "WhatsApp"
  | "Meeting"
  | "Send Quotation"
  | "General Follow-up";

export const FOLLOW_UP_COLUMNS: {
  id: FollowUpColumn;
  label: string;
  tone: "neutral" | "info" | "warning" | "success" | "danger";
}[] = [
  { id: "To Do", label: "To Do", tone: "neutral" },
  { id: "Scheduled", label: "Scheduled", tone: "info" },
  { id: "Waiting for Response", label: "Waiting for Response", tone: "warning" },
  { id: "Completed", label: "Completed", tone: "success" },
  { id: "Overdue", label: "Overdue", tone: "danger" },
];

export const FOLLOW_UP_TYPES: FollowUpType[] = [
  "Phone Call",
  "Email",
  "WhatsApp",
  "Meeting",
  "Send Quotation",
  "General Follow-up",
];

export interface LeadStageTransition {
  id: string;
  fromStage: PipelineStageId;
  toStage: PipelineStageId;
  movedBy: string;
  movedAt: string;
  note?: string;
}

export interface Lead {
  id: string;
  leadNumber: string; // e.g. LEAD-2026-001 / OPP-2026-001
  title?: string; // Opportunity title when managed under company workspace
  companyId?: string;
  companyName: string;
  contactId?: string;
  contactName: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: LeadStatus;
  priority?: LeadPriority;
  owner: string; // Sales agent name
  industry: string;
  location: string;
  estimatedValue: number;
  expectedCloseDate: string;
  lastContactedDate?: string;
  nextFollowUpDate?: string;
  notes?: string;
  convertedCustomerId?: string; // Link to customer if converted
  stageHistory?: LeadStageTransition[];
  createdAt: string;
  updatedAt: string;
}

export type Opportunity = Lead;

export interface Company {
  id: string;
  companyName: string;
  industry: string;
  email: string;
  phone: string;
  website?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  taxId?: string;
  primaryContactId?: string;
  primaryContactName?: string;
  status: "Active Prospect" | "Customer" | "Inactive";
  relationshipStatus?: CompanyRelationshipStatus;
  notes?: string;
  owner: string;
  archivedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  designation: string;
  email: string;
  phone: string;
  companyId: string;
  companyName: string;
  department: string;
  assignedEmployee?: string;
  isPrimary: boolean;
  status?: "Active" | "Inactive";
  notes?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  customerNumber: string; // e.g. CUS-2026-001
  companyId: string;
  companyName: string;
  industry: string;
  status: CustomerStatus;
  category: CustomerCategory;
  accountOwner: string;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactPhone: string;
  country: string;
  city: string;
  stateName?: string;
  stateCode?: string;
  gstin?: string;
  legalName?: string;
  billingAddress?: string;
  sezUnit?: boolean;
  creditLimit: number;
  paymentTerms: string;
  convertedFromLeadId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  relatedEntity: "Lead" | "Company" | "Customer" | "Contact";
  relatedEntityId: string;
  relatedEntityName: string;
  companyId?: string;
  contactId?: string;
  contactName?: string;
  opportunityId?: string;
  assignedTo: string;
  dueDate?: string;
  completedAt?: string;
  status: ActivityStatus;
  domain?: "crm" | "operations";
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  relatedEntity: "Lead" | "Company" | "Customer" | "Contact";
  relatedEntityId: string;
  relatedEntityName: string;
  createdAt: string;
}

export interface FollowUpHistoryEntry {
  id: string;
  action: string;
  note?: string;
  actor: string;
  timestamp: string;
}

export interface FollowUpItem {
  id: string;
  title?: string;
  relatedEntity: "Lead" | "Customer" | "Company";
  relatedEntityId: string;
  leadId?: string;
  opportunityId?: string;
  customerId?: string;
  companyId?: string;
  contactId?: string;
  contactName?: string;
  relatedEntityName: string;
  companyName: string;
  followUpType: FollowUpType;
  description: string;
  column: FollowUpColumn;
  assignedEmployee: string;
  dueDate: string;
  dueTime?: string;
  priority: TaskPriority;
  relatedLeadStage?: PipelineStageId;
  completedAt?: string;
  completionNotes?: string;
  notes?: string;
  syncNote?: string;
  history: FollowUpHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
