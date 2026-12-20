import { NextRequest, NextResponse } from "next/server";

const globalForCompaniesApi = globalThis as unknown as {
  __floqCompanyMutations?: Array<Record<string, unknown>>;
};

const companyMutationsLog = globalForCompaniesApi.__floqCompanyMutations || [];
globalForCompaniesApi.__floqCompanyMutations = companyMutationsLog;

export async function GET() {
  return NextResponse.json({
    ok: true,
    mutations: companyMutationsLog.slice(0, 100),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { entityType, action, companyId, payload, actor, actorRole, simulateFailure } = body;

    if (simulateFailure) {
      return NextResponse.json(
        { error: "Simulated CRM persistence failure — changes rolled back." },
        { status: 500 }
      );
    }

    if (actorRole === "Viewer" || actorRole === "Guest" || actorRole === "Unauthorized") {
      return NextResponse.json(
        { error: `Permission denied: ${actorRole} role cannot modify CRM records.` },
        { status: 403 }
      );
    }

    if (!entityType || !action || !companyId) {
      return NextResponse.json(
        { error: "entityType, action, and companyId are required." },
        { status: 400 }
      );
    }

    const record = {
      id: `CRMM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entityType,
      action,
      companyId,
      payload: payload || {},
      actor: actor || "Dakhani Usman",
      timestamp: new Date().toISOString().replace("T", " ").slice(0, 16),
    };

    companyMutationsLog.unshift(record);

    return NextResponse.json({
      ok: true,
      mutation: record,
    });
  } catch {
    return NextResponse.json({ error: "Invalid CRM mutation payload" }, { status: 400 });
  }
}
