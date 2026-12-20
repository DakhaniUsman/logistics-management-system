import { NextRequest, NextResponse } from "next/server";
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
import { buildSynchronizedFollowUps } from "@/lib/crm/pipeline-helpers";
import { reconcileCompanyCrmGraph } from "@/lib/crm/company-crm";
import {
  CrmSearchDataset,
  isCrmSearchAuthorized,
  searchCrmRecords,
} from "@/lib/crm/search-engine";

type RegionKey = "chennai" | "mumbai" | "all";

function createSeededDataset(region: RegionKey): CrmSearchDataset {
  const leads =
    region === "mumbai"
      ? MOCK_LEADS
      : region === "all"
      ? [...CHENNAI_LEADS, ...MOCK_LEADS]
      : CHENNAI_LEADS;

  const companies =
    region === "mumbai"
      ? MOCK_COMPANIES
      : region === "all"
      ? [...CHENNAI_COMPANIES, ...MOCK_COMPANIES]
      : CHENNAI_COMPANIES;

  const contacts =
    region === "mumbai"
      ? MOCK_CONTACTS
      : region === "all"
      ? [...CHENNAI_CONTACTS, ...MOCK_CONTACTS]
      : CHENNAI_CONTACTS;

  const customers =
    region === "mumbai"
      ? MOCK_CUSTOMERS
      : region === "all"
      ? [...CHENNAI_CUSTOMERS, ...MOCK_CUSTOMERS]
      : CHENNAI_CUSTOMERS;

  const baseGraph = reconcileCompanyCrmGraph({
    companies,
    contacts,
    leads,
    customers,
    followUps: [],
    activities: MOCK_ACTIVITIES,
  });

  const followUps = buildSynchronizedFollowUps({
    tasks: MOCK_TASKS,
    leads: baseGraph.leads,
    customers: baseGraph.customers,
    companies: baseGraph.companies,
    region,
  });

  const reconciled = reconcileCompanyCrmGraph({
    companies: baseGraph.companies,
    contacts: baseGraph.contacts,
    leads: baseGraph.leads,
    customers: baseGraph.customers,
    followUps,
    activities: baseGraph.activities,
  });

  return {
    leads: reconciled.leads,
    companies: reconciled.companies,
    contacts: reconciled.contacts,
    customers: reconciled.customers,
    followUps: reconciled.followUps,
    activities: reconciled.activities,
  };
}

const globalForCrmSearch = globalThis as unknown as {
  __floqCrmSearchRepo?: Record<RegionKey, CrmSearchDataset>;
};

function getRepo(): Record<RegionKey, CrmSearchDataset> {
  if (!globalForCrmSearch.__floqCrmSearchRepo) {
    globalForCrmSearch.__floqCrmSearchRepo = {
      chennai: createSeededDataset("chennai"),
      mumbai: createSeededDataset("mumbai"),
      all: createSeededDataset("all"),
    };
  }
  return globalForCrmSearch.__floqCrmSearchRepo;
}

function normalizeRegion(raw?: string | null): RegionKey {
  if (raw === "mumbai" || raw === "all") return raw;
  return "chennai";
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item && typeof item.id === "string") {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "";
  const region = normalizeRegion(searchParams.get("region"));
  const limitRaw = Number(searchParams.get("limit") || "8");
  const actorRole = searchParams.get("actorRole") || undefined;
  const actorName = searchParams.get("actorName") || undefined;
  const simulateError = searchParams.get("simulateError") === "true";

  if (simulateError) {
    return NextResponse.json(
      { error: "CRM search service is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }

  if (!isCrmSearchAuthorized(actorRole)) {
    return NextResponse.json(
      { error: "Permission denied: your role does not have access to CRM search." },
      { status: 403 }
    );
  }

  const repo = getRepo();
  const dataset = repo[region];

  const searchResult = searchCrmRecords(dataset, {
    query,
    limitPerCategory: Number.isFinite(limitRaw) ? limitRaw : 8,
    actorRole,
    actorName,
  });

  return NextResponse.json({
    ok: true,
    region,
    ...searchResult,
  });
}

/**
 * Syncs client-side persisted CRM mutations (new leads, logged notes/activities, follow-ups)
 * into the server search repository so GET /api/crm/search stays consistent across refreshes.
 */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const region = normalizeRegion(body?.region);
    const actorRole = typeof body?.actorRole === "string" ? body.actorRole : undefined;

    if (!isCrmSearchAuthorized(actorRole)) {
      return NextResponse.json(
        { error: "Permission denied: unauthorized role cannot sync CRM index." },
        { status: 403 }
      );
    }

    const repo = getRepo();
    const current = repo[region];

    repo[region] = {
      leads: Array.isArray(body?.leads) ? mergeById(current.leads, body.leads) : current.leads,
      companies: Array.isArray(body?.companies)
        ? mergeById(current.companies, body.companies)
        : current.companies,
      contacts: Array.isArray(body?.contacts)
        ? mergeById(current.contacts, body.contacts)
        : current.contacts,
      customers: Array.isArray(body?.customers)
        ? mergeById(current.customers, body.customers)
        : current.customers,
      followUps: Array.isArray(body?.followUps)
        ? mergeById(current.followUps, body.followUps)
        : current.followUps,
      activities: Array.isArray(body?.activities)
        ? mergeById(current.activities, body.activities)
        : current.activities,
    };

    return NextResponse.json({
      ok: true,
      region,
      counts: {
        leads: repo[region].leads.length,
        companies: repo[region].companies.length,
        contacts: repo[region].contacts.length,
        customers: repo[region].customers.length,
        followUps: repo[region].followUps.length,
        activities: repo[region].activities.length,
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid sync payload" }, { status: 400 });
  }
}
