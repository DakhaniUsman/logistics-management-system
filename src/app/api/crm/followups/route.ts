import { NextRequest, NextResponse } from "next/server";

const globalForFollowups = globalThis as unknown as {
  __floqFollowUpEvents?: Array<Record<string, unknown>>;
};

const followUpEventsStore = globalForFollowups.__floqFollowUpEvents || [];
globalForFollowups.__floqFollowUpEvents = followUpEventsStore;

export async function GET() {
  return NextResponse.json({
    ok: true,
    events: followUpEventsStore.slice(0, 100),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      followUpId,
      action,
      column,
      dueDate,
      assignedEmployee,
      actor,
      actorRole,
      note,
      simulateFailure,
    } = body;

    if (simulateFailure) {
      return NextResponse.json(
        { error: "Simulated follow-up API failure — rolling back column move." },
        { status: 500 }
      );
    }

    if (actorRole === "Viewer") {
      return NextResponse.json(
        { error: "Permission denied: Viewer role cannot modify follow-ups." },
        { status: 403 }
      );
    }

    if (!followUpId || !action) {
      return NextResponse.json(
        { error: "followUpId and action are required." },
        { status: 400 }
      );
    }

    const event = {
      id: `FUE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      followUpId,
      action,
      column,
      dueDate,
      assignedEmployee,
      actor: actor || "Dakhani Usman",
      note: note || "",
      timestamp: new Date().toISOString().replace("T", " ").slice(0, 16),
    };

    followUpEventsStore.unshift(event);
    return NextResponse.json({ ok: true, event });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
