import crypto from "crypto";
import { GSTEnvironment, GSTProviderCallLog } from "@/types/gst";
import { validateGstinFormat, getStateByCode } from "../validators";
import {
  CancelEwbRequest,
  CancelIrnRequest,
  GenerateEwbRequest,
  GenerateEwbResponse,
  GenerateIrnRequest,
  GSTProvider,
  IrnStatusResponse,
  UpdateEwbVehicleRequest,
  VerifyGstinRequest,
  VerifyGstinResponse,
} from "./types";

/**
 * ManualGSTProvider executes deterministic local DEMO simulations.
 * All outputs are explicitly flagged isSimulated: true and prefixed with DEMO identifiers.
 * Never impersonates live government IRP/NIC acknowledgements.
 */
export class ManualGSTProvider implements GSTProvider {
  readonly name = "ManualGSTProvider (Local DEMO Simulation)";
  readonly environment: GSTEnvironment = "DEMO";

  private static irnRegistry = new Map<string, IrnStatusResponse>();
  private static callLogs: GSTProviderCallLog[] = [];

  private recordLog(
    operation: GSTProviderCallLog["operation"],
    idempotencyKey: string,
    status: GSTProviderCallLog["status"],
    httpStatus: number,
    requestSummary: string,
    responseSummary: string
  ) {
    ManualGSTProvider.callLogs = [
      {
        id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        providerName: this.name,
        environment: this.environment,
        operation,
        idempotencyKey,
        status,
        httpStatus,
        latencyMs: 18,
        requestSummary,
        responseSummary,
        timestamp: new Date().toISOString(),
      },
      ...ManualGSTProvider.callLogs.slice(0, 99),
    ];
  }

  getCallLogs(): GSTProviderCallLog[] {
    return ManualGSTProvider.callLogs;
  }

  async verifyGstin(req: VerifyGstinRequest): Promise<VerifyGstinResponse> {
    const validation = validateGstinFormat(req.gstin);
    const state = validation.stateCode ? getStateByCode(validation.stateCode) : undefined;
    const response: VerifyGstinResponse = validation.valid
      ? {
          gstin: req.gstin.toUpperCase(),
          valid: true,
          isSimulated: true,
          stateCode: validation.stateCode,
          registrationStatus: "DEMO Verified Format (Offline)",
          message: `DEMO check passed for ${state?.name || "Unknown State"} (${validation.stateCode}). Connect GSP for live taxpayer lookup.`,
        }
      : {
          gstin: req.gstin,
          valid: false,
          isSimulated: true,
          message: validation.error || "Invalid GSTIN",
        };

    this.recordLog(
      "VERIFY_GSTIN",
      req.idempotencyKey,
      validation.valid ? "SUCCESS" : "FAILED",
      validation.valid ? 200 : 400,
      `GSTIN=${req.gstin}`,
      response.message
    );
    return response;
  }

  async getIrnByDoc(params: {
    invoiceNumber: string;
    supplierGstin: string;
    idempotencyKey: string;
  }): Promise<IrnStatusResponse> {
    const docKey = `${params.supplierGstin}:${params.invoiceNumber}`.toUpperCase();
    const existing = ManualGSTProvider.irnRegistry.get(docKey);
    const res: IrnStatusResponse = existing
      ? { ...existing, found: true }
      : {
          found: false,
          isSimulated: true,
          environment: "DEMO",
          providerName: this.name,
          message: "No DEMO IRN found for this document yet.",
        };

    this.recordLog(
      "GET_IRN_BY_DOC",
      params.idempotencyKey,
      "SUCCESS",
      200,
      `Doc=${docKey}`,
      res.found ? `Found ${res.irn}` : "Not registered yet"
    );
    return res;
  }

  async generateIrn(req: GenerateIrnRequest): Promise<IrnStatusResponse> {
    const docKey = `${req.supplierGstin}:${req.invoiceNumber}`.toUpperCase();

    // Critical safety rule: If a retry occurs or uncertain timeout is simulated, query IRN status first
    const preCheck = await this.getIrnByDoc({
      invoiceNumber: req.invoiceNumber,
      supplierGstin: req.supplierGstin,
      idempotencyKey: `${req.idempotencyKey}:precheck`,
    });

    if (preCheck.found && preCheck.status === "ACTIVE") {
      this.recordLog(
        "GENERATE_IRN",
        req.idempotencyKey,
        "STATUS_CHECKED_BEFORE_RETRY",
        200,
        `Doc=${docKey}`,
        `Returned existing ${preCheck.irn} without duplicate IRN generation`
      );
      return {
        ...preCheck,
        checkedStatusFirst: true,
        message: "Retrieved existing DEMO IRN safely via pre-retry status check.",
      };
    }

    const digest = crypto
      .createHash("sha256")
      .update(`DEMO|${req.supplierGstin}|${req.invoiceNumber}|${req.invoiceDate}`)
      .digest("hex");

    // Prefix clearly shows DEMO simulation rather than mimicking live NIC SHA256 IRNs
    const irn = `DEMO-IRN-${digest.slice(0, 55)}`;
    const ackNo = `DEMO-ACK-${digest.slice(0, 10).toUpperCase()}`;
    const ackDt = new Date().toISOString().replace("T", " ").slice(0, 19);
    const signedQrPayload = JSON.stringify({
      demoMode: true,
      note: "DEMO QR - NOT GOVERNMENT ISSUED",
      SellerGstin: req.supplierGstin,
      BuyerGstin: req.recipientGstin || "URP",
      DocNo: req.invoiceNumber,
      DocDt: req.invoiceDate,
      TotInvVal: (req.grandTotalPaise / 100).toFixed(2),
      Irn: irn,
    });

    const created: IrnStatusResponse = {
      found: true,
      isSimulated: true,
      environment: "DEMO",
      providerName: this.name,
      irn,
      ackNo,
      ackDt,
      signedQrPayload,
      status: "ACTIVE",
      checkedStatusFirst: Boolean(req.simulateUncertainTimeout),
      message: "DEMO IRN generated locally (NOT government-issued).",
    };

    ManualGSTProvider.irnRegistry.set(docKey, created);
    this.recordLog(
      "GENERATE_IRN",
      req.idempotencyKey,
      "SUCCESS",
      200,
      `Doc=${docKey}, Total=${(req.grandTotalPaise / 100).toFixed(2)}`,
      `IRN=${irn}`
    );
    return created;
  }

  async cancelIrn(req: CancelIrnRequest): Promise<{ cancelled: boolean; isSimulated: boolean; message: string }> {
    for (const [key, val] of ManualGSTProvider.irnRegistry.entries()) {
      if (val.irn === req.irn) {
        ManualGSTProvider.irnRegistry.set(key, { ...val, status: "CANCELLED" });
      }
    }
    this.recordLog(
      "CANCEL_IRN",
      req.idempotencyKey,
      "SUCCESS",
      200,
      `IRN=${req.irn}, Reason=${req.cancelReason}`,
      "DEMO IRN marked Cancelled locally"
    );
    return {
      cancelled: true,
      isSimulated: true,
      message: "DEMO IRN cancelled locally (no NIC portal call made).",
    };
  }

  async generateEWayBill(req: GenerateEwbRequest): Promise<GenerateEwbResponse> {
    const hash = crypto
      .createHash("sha256")
      .update(`DEMO-EWB|${req.supplierGstin}|${req.invoiceNumber || ""}|${req.vehicleNumber}|${Date.now()}`)
      .digest("hex")
      .slice(0, 8)
      .toUpperCase();

    const now = new Date();
    const days = Math.max(1, Math.ceil((req.distanceKm || 100) / 200));
    const validUntil = new Date(now.getTime() + days * 86400000).toISOString().split("T")[0];
    const ewbNumber = `DEMO-EWB-${hash}`;

    this.recordLog(
      "GENERATE_EWB",
      req.idempotencyKey,
      "SUCCESS",
      200,
      `Inv=${req.invoiceNumber || "N/A"}, Vehicle=${req.vehicleNumber}, Dist=${req.distanceKm}km`,
      `EWB=${ewbNumber}, ValidUpto=${validUntil}`
    );

    return {
      ewbNumber,
      generatedAt: now.toISOString(),
      validUpto: validUntil,
      isSimulated: true,
      environment: "DEMO",
      providerName: this.name,
      message: "DEMO E-Way Bill created locally (NOT government-issued).",
    };
  }

  async updateEWayBillVehicle(
    req: UpdateEwbVehicleRequest
  ): Promise<{ updated: boolean; isSimulated: boolean; message: string }> {
    this.recordLog(
      "UPDATE_EWB_VEHICLE",
      req.idempotencyKey,
      "SUCCESS",
      200,
      `EWB=${req.ewbNumber}, NewVehicle=${req.vehicleNumber}`,
      "Part-B vehicle detail updated in DEMO registry"
    );
    return {
      updated: true,
      isSimulated: true,
      message: `DEMO Part-B vehicle updated to ${req.vehicleNumber}.`,
    };
  }

  async cancelEWayBill(req: CancelEwbRequest): Promise<{ cancelled: boolean; isSimulated: boolean; message: string }> {
    this.recordLog(
      "CANCEL_EWB",
      req.idempotencyKey,
      "SUCCESS",
      200,
      `EWB=${req.ewbNumber}, Reason=${req.cancelReason}`,
      "DEMO EWB cancelled locally"
    );
    return {
      cancelled: true,
      isSimulated: true,
      message: "DEMO E-Way Bill cancelled locally.",
    };
  }
}
