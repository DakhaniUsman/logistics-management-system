import { GSTEnvironment, GSTProviderCallLog } from "@/types/gst";

export interface GSTProviderCredentialsConfig {
  environment: GSTEnvironment;
  providerType: "MANUAL" | "GSP" | "DIRECT";
  // Credentials remain strictly server-side from process.env and are NEVER returned to client
  clientId?: string;
  clientSecret?: string;
  gspEndpoint?: string;
}

export interface VerifyGstinRequest {
  gstin: string;
  idempotencyKey: string;
}

export interface VerifyGstinResponse {
  gstin: string;
  valid: boolean;
  isSimulated: boolean;
  legalName?: string;
  tradeName?: string;
  stateCode?: string;
  registrationStatus?: string;
  message: string;
}

export interface GenerateIrnRequest {
  invoiceId: string;
  invoiceNumber: string;
  supplierGstin: string;
  recipientGstin?: string;
  invoiceDate: string;
  documentKind: string;
  grandTotalPaise: number;
  idempotencyKey: string;
  simulateUncertainTimeout?: boolean;
}

export interface IrnStatusResponse {
  found: boolean;
  isSimulated: boolean;
  environment: GSTEnvironment;
  providerName: string;
  irn?: string;
  ackNo?: string;
  ackDt?: string;
  signedQrPayload?: string;
  status?: "ACTIVE" | "CANCELLED";
  checkedStatusFirst?: boolean;
  message: string;
}

export interface CancelIrnRequest {
  irn: string;
  cancelReason: string;
  cancelRemarks?: string;
  idempotencyKey: string;
}

export interface GenerateEwbRequest {
  invoiceId?: string;
  invoiceNumber?: string;
  supplierGstin: string;
  recipientGstin?: string;
  vehicleNumber: string;
  transportMode: string;
  distanceKm: number;
  taxableValuePaise: number;
  idempotencyKey: string;
}

export interface GenerateEwbResponse {
  ewbNumber: string;
  generatedAt: string;
  validUpto: string;
  isSimulated: boolean;
  environment: GSTEnvironment;
  providerName: string;
  message: string;
}

export interface UpdateEwbVehicleRequest {
  ewbNumber: string;
  vehicleNumber: string;
  transportMode: string;
  fromPlace: string;
  reasonCode: string;
  idempotencyKey: string;
}

export interface CancelEwbRequest {
  ewbNumber: string;
  cancelReason: string;
  idempotencyKey: string;
}

export interface GSTProvider {
  readonly name: string;
  readonly environment: GSTEnvironment;
  verifyGstin(req: VerifyGstinRequest): Promise<VerifyGstinResponse>;
  generateIrn(req: GenerateIrnRequest): Promise<IrnStatusResponse>;
  getIrnByDoc(params: { invoiceNumber: string; supplierGstin: string; idempotencyKey: string }): Promise<IrnStatusResponse>;
  cancelIrn(req: CancelIrnRequest): Promise<{ cancelled: boolean; isSimulated: boolean; message: string }>;
  generateEWayBill(req: GenerateEwbRequest): Promise<GenerateEwbResponse>;
  updateEWayBillVehicle(req: UpdateEwbVehicleRequest): Promise<{ updated: boolean; isSimulated: boolean; message: string }>;
  cancelEWayBill(req: CancelEwbRequest): Promise<{ cancelled: boolean; isSimulated: boolean; message: string }>;
  getCallLogs(): GSTProviderCallLog[];
}
