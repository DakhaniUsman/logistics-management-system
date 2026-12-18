import { MockBaseRepository } from "./base.repository";
import { GSTInvoice, GSTRegistration, HSNSACMaster } from "@/types/gst";
import {
  MOCK_GST_INVOICES,
  MOCK_GST_REGISTRATIONS,
  MOCK_HSN_SAC_MASTERS,
} from "@/data/mock/gst-data";

export class GSTRegistrationRepository extends MockBaseRepository<GSTRegistration> {
  constructor() {
    super(MOCK_GST_REGISTRATIONS, 80);
  }
}

export class GSTInvoiceRepository extends MockBaseRepository<GSTInvoice> {
  constructor() {
    super(MOCK_GST_INVOICES, 80);
  }
}

export class HSNMasterRepository extends MockBaseRepository<HSNSACMaster> {
  constructor() {
    super(MOCK_HSN_SAC_MASTERS, 60);
  }
}

export const gstRegistrationRepository = new GSTRegistrationRepository();
export const gstInvoiceRepository = new GSTInvoiceRepository();
export const hsnMasterRepository = new HSNMasterRepository();
