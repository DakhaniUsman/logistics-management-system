import { NextRequest, NextResponse } from "next/server";

const globalForCrm = globalThis as unknown as {
  __floqPipelineTransitions?: Array<Record<string, unknown>>;
};

const transitionsStore = globalForCrm.__floqPipelineTransitions || [];
globalForCrm.__floqPipelineTransitions = transitionsStore;

export async function GET() {
  return NextResponse.json({
    ok: true,
    transitions: transitionsStore.slice(0, 100),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { leadId, fromStage, toStage, movedBy, actorRole, note, simulateFailure } = body;

    if (simulateFailure) {
      return NextResponse.json(
        { error: "Simulated pipeline persistence failure — rolling back card position." },
        { status: 500 }
      );
    }

    if (actorRole === "Viewer") {
      return NextResponse.json(
        { error: "Permission denied: Viewer role cannot modify pipeline stages." },
        { status: 403 }
      );
    }

    if (!leadId || !toStage) {
      return NextResponse.json(
        { error: "leadId and target stage are required." },
        { status: 400 }
      );
    }

    const record = {
      id: `TRN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      leadId,
      fromStage: fromStage || "New / Cold Lead",
      toStage,
      movedBy: movedBy || "Dakhani Usman",
      movedAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      note: note || "",
    };

    transitionsStore.unshift(record);
    return NextResponse.json({ ok: true, transition: record });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
