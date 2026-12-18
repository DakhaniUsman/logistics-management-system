import { GSTEnvironment, GSTProviderCallLog } from "@/types/gst";
import {
  CancelEwbRequest,
  CancelIrnRequest,
  GenerateEwbRequest,
  GenerateIrnRequest,
  GSTProvider,
  UpdateEwbVehicleRequest,
  VerifyGstinRequest,
} from "./types";

/**
 * Future GSP (GST Suvidha Provider) integration adapter placeholder.
 * Credentials are read strictly from server-side environment variables when enabled.
 */
export class GSPGSTProvider implements GSTProvider {
  readonly name = "GSPGSTProvider (Interface Ready - Not Enabled)";
  readonly environment: GSTEnvironment;

  constructor(env: GSTEnvironment = "SANDBOX") {
    this.environment = env;
  }

  private unconfigured(): never {
    throw new Error(
      `GSP integration is disabled in prototype mode (${this.environment}). Switch GST_PROVIDER_MODE=DEMO to use ManualGSTProvider.`
    );
  }

  getCallLogs(): GSTProviderCallLog[] {
    return [];
  }

  async verifyGstin(_req: VerifyGstinRequest) {
    return this.unconfigured();
  }
  async generateIrn(_req: GenerateIrnRequest) {
    return this.unconfigured();
  }
  async getIrnByDoc(_params: { invoiceNumber: string; supplierGstin: string; idempotencyKey: string }) {
    return this.unconfigured();
  }
  async cancelIrn(_req: CancelIrnRequest) {
    return this.unconfigured();
  }
  async generateEWayBill(_req: GenerateEwbRequest) {
    return this.unconfigured();
  }
  async updateEWayBillVehicle(_req: UpdateEwbVehicleRequest) {
    return this.unconfigured();
  }
  async cancelEWayBill(_req: CancelEwbRequest) {
    return this.unconfigured();
  }
}

/**
 * Future Direct NIC/GSTN API integration adapter placeholder.
 */
export class DirectGSTProvider implements GSTProvider {
  readonly name = "DirectGSTProvider (Interface Ready - Not Enabled)";
  readonly environment: GSTEnvironment;

  constructor(env: GSTEnvironment = "PRODUCTION") {
    this.environment = env;
  }

  private unconfigured(): never {
    throw new Error(
      `Direct GSTN API integration is not configured (${this.environment}). Use ManualGSTProvider for DEMO operations.`
    );
  }

  getCallLogs(): GSTProviderCallLog[] {
    return [];
  }

  async verifyGstin(_req: VerifyGstinRequest) {
    return this.unconfigured();
  }
  async generateIrn(_req: GenerateIrnRequest) {
    return this.unconfigured();
  }
  async getIrnByDoc(_params: { invoiceNumber: string; supplierGstin: string; idempotencyKey: string }) {
    return this.unconfigured();
  }
  async cancelIrn(_req: CancelIrnRequest) {
    return this.unconfigured();
  }
  async generateEWayBill(_req: GenerateEwbRequest) {
    return this.unconfigured();
  }
  async updateEWayBillVehicle(_req: UpdateEwbVehicleRequest) {
    return this.unconfigured();
  }
  async cancelEWayBill(_req: CancelEwbRequest) {
    return this.unconfigured();
  }
}
