import { NextRequest, NextResponse } from "next/server";
import { getServerGSTProvider } from "@/lib/gst/providers";

export async function GET() {
  const { provider, configuredEnv, adapterType, credentialsPresent } = getServerGSTProvider();
  return NextResponse.json({
    providerName: provider.name,
    environment: configuredEnv,
    adapterType,
    credentialsPresent,
    isSimulated: adapterType === "MANUAL",
    callLogs: provider.getCallLogs(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload } = body as { action: string; payload: Record<string, any> };
    const { provider } = getServerGSTProvider();
    const idempotencyKey =
      (payload?.idempotencyKey as string) || `IDEM-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    switch (action) {
      case "VERIFY_GSTIN": {
        const result = await provider.verifyGstin({
          gstin: payload.gstin || "",
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "GENERATE_IRN": {
        const result = await provider.generateIrn({
          invoiceId: payload.invoiceId,
          invoiceNumber: payload.invoiceNumber,
          supplierGstin: payload.supplierGstin,
          recipientGstin: payload.recipientGstin,
          invoiceDate: payload.invoiceDate,
          documentKind: payload.documentKind || "Tax Invoice",
          grandTotalPaise: Number(payload.grandTotalPaise || 0),
          idempotencyKey,
          simulateUncertainTimeout: Boolean(payload.simulateUncertainTimeout),
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "GET_IRN_BY_DOC": {
        const result = await provider.getIrnByDoc({
          invoiceNumber: payload.invoiceNumber,
          supplierGstin: payload.supplierGstin,
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "CANCEL_IRN": {
        const result = await provider.cancelIrn({
          irn: payload.irn,
          cancelReason: payload.cancelReason || "Data Entry Error",
          cancelRemarks: payload.cancelRemarks,
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "GENERATE_EWB": {
        const result = await provider.generateEWayBill({
          invoiceId: payload.invoiceId,
          invoiceNumber: payload.invoiceNumber,
          supplierGstin: payload.supplierGstin,
          recipientGstin: payload.recipientGstin,
          vehicleNumber: payload.vehicleNumber,
          transportMode: payload.transportMode,
          distanceKm: Number(payload.distanceKm || 100),
          taxableValuePaise: Number(payload.taxableValuePaise || 0),
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "UPDATE_EWB_VEHICLE": {
        const result = await provider.updateEWayBillVehicle({
          ewbNumber: payload.ewbNumber,
          vehicleNumber: payload.vehicleNumber,
          transportMode: payload.transportMode,
          fromPlace: payload.fromPlace,
          reasonCode: payload.reasonCode || "Break Down / Transshipment",
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      case "CANCEL_EWB": {
        const result = await provider.cancelEWayBill({
          ewbNumber: payload.ewbNumber,
          cancelReason: payload.cancelReason || "Order Cancelled",
          idempotencyKey,
        });
        return NextResponse.json({ result, callLogs: provider.getCallLogs().slice(0, 10) });
      }
      default:
        return NextResponse.json({ error: `Unsupported provider action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server GST provider error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
