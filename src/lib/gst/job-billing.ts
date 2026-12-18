import { Job } from "@/types/job";
import { Quotation } from "@/types/quotation";
import { Shipment } from "@/types/shipment";
import { CustomsDeclaration } from "@/types/customs";
import { Trip } from "@/types/transport";
import { GSTInvoice, JobBillableCharge } from "@/types/gst";
import { toPaise } from "./validators";

/**
 * Extracts customer-facing billable charges for a Job across operational modules.
 * STRICT PRIVACY: Excludes quotation.internalCost, internalCostReference, and margin fields.
 * Tracks already-billed charges across non-cancelled Sales Invoices to prevent duplicate billing.
 */
export function extractBillableChargesForJob(params: {
  job: Job;
  quotations: Quotation[];
  shipments: Shipment[];
  customsDeclarations: CustomsDeclaration[];
  transportTrips: Trip[];
  existingInvoices: GSTInvoice[];
}): JobBillableCharge[] {
  const { job, quotations, shipments, customsDeclarations, transportTrips, existingInvoices } = params;
  const charges: JobBillableCharge[] = [];
  const jobNumber = job.jobNumber || job.jobNo || job.id;

  // Map already billed sourceChargeKeys across active sales invoices
  const billedChargeMap = new Map<string, { invoiceId: string; invoiceNumber: string }>();
  for (const inv of existingInvoices) {
    if (inv.direction !== "Sales" || inv.status === "Cancelled" || inv.documentKind === "Credit Note") continue;
    for (const item of inv.items) {
      if (item.sourceChargeKey) {
        billedChargeMap.set(item.sourceChargeKey, {
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
        });
      }
    }
  }

  const matchedShipment = shipments.find(
    (s) =>
      s.jobId?.toLowerCase() === job.id.toLowerCase() ||
      s.jobNumber?.toLowerCase() === jobNumber.toLowerCase()
  );

  // 1. Linked Quotation line items (customer selling prices ONLY; internalCost strictly excluded)
  const linkedQuotation = quotations.find(
    (q) => q.id === job.quotationId || q.quotationNumber === job.quotationNumber
  );

  if (linkedQuotation && linkedQuotation.items.length > 0) {
    linkedQuotation.items.forEach((qi, idx) => {
      const chargeKey = `JOB:${job.id}:QT:${linkedQuotation.id}:ITEM:${qi.id || idx}`;
      const descLower = qi.description.toLowerCase();
      const category: JobBillableCharge["chargeCategory"] = descLower.includes("customs")
        ? "Customs"
        : descLower.includes("doc") || descLower.includes("bl") || descLower.includes("awb")
        ? "Documentation"
        : descLower.includes("warehous") || descLower.includes("storage")
        ? "Warehousing"
        : descLower.includes("transport") || descLower.includes("drayage") || descLower.includes("haulage")
        ? "Transport"
        : "Freight";

      const defaultSac =
        category === "Customs"
          ? "996713"
          : category === "Documentation"
          ? "996719"
          : category === "Warehousing"
          ? "996721"
          : category === "Transport"
          ? "996511"
          : job.transportMode === "Air Freight"
          ? "996531"
          : "996521";

      const billed = billedChargeMap.get(chargeKey);
      charges.push({
        chargeKey,
        jobId: job.id,
        jobNumber,
        shipmentId: matchedShipment?.id,
        shipmentNumber: matchedShipment?.shipmentNumber,
        chargeCategory: category,
        description: qi.description,
        hsnSacCode: defaultSac,
        hsnSacType: "SAC",
        quantity: qi.quantity || 1,
        unit: qi.unit || "Shipment",
        ratePaise: toPaise(qi.unitPrice),
        defaultGstRate: qi.taxPercentage ?? (category === "Freight" && job.transportMode === "Ocean Freight" ? 5 : 18),
        alreadyBilledInvoiceId: billed?.invoiceId,
        alreadyBilledInvoiceNumber: billed?.invoiceNumber,
      });
    });
  } else if ((job.estimatedRevenue || 0) > 0) {
    // Fallback structured customer selling estimate from Job when no itemized Quotation exists
    const baseRevenue = job.estimatedRevenue || 0;
    const freightKey = `JOB:${job.id}:FREIGHT`;
    const docKey = `JOB:${job.id}:DOCS`;
    const freightBilled = billedChargeMap.get(freightKey);
    const docsBilled = billedChargeMap.get(docKey);

    const freightMajor = Math.round(baseRevenue * 0.85);
    const docsMajor = baseRevenue - freightMajor;

    charges.push({
      chargeKey: freightKey,
      jobId: job.id,
      jobNumber,
      shipmentId: matchedShipment?.id,
      shipmentNumber: matchedShipment?.shipmentNumber,
      chargeCategory: "Freight",
      description: `${job.transportMode || "Multimodal"} Freight (${(job.origin || "").split(",")[0]} to ${(job.destination || "").split(",")[0]})`,
      hsnSacCode: job.transportMode === "Air Freight" ? "996531" : "996521",
      hsnSacType: "SAC",
      quantity: 1,
      unit: "Shipment",
      ratePaise: toPaise(freightMajor),
      defaultGstRate: 18,
      alreadyBilledInvoiceId: freightBilled?.invoiceId,
      alreadyBilledInvoiceNumber: freightBilled?.invoiceNumber,
    });

    if (docsMajor > 0) {
      charges.push({
        chargeKey: docKey,
        jobId: job.id,
        jobNumber,
        shipmentId: matchedShipment?.id,
        shipmentNumber: matchedShipment?.shipmentNumber,
        chargeCategory: "Documentation",
        description: "Documentation & Bill of Lading Processing Fee",
        hsnSacCode: "996719",
        hsnSacType: "SAC",
        quantity: 1,
        unit: "Set",
        ratePaise: toPaise(docsMajor),
        defaultGstRate: 18,
        alreadyBilledInvoiceId: docsBilled?.invoiceId,
        alreadyBilledInvoiceNumber: docsBilled?.invoiceNumber,
      });
    }
  }

  // 2. Customs handling agency fee (separate from vendor tax/duty pass-through if customs exists)
  const linkedCustoms = customsDeclarations.filter(
    (c) => c.jobId?.toLowerCase() === job.id.toLowerCase() || c.jobNumber?.toLowerCase() === jobNumber.toLowerCase()
  );
  linkedCustoms.forEach((cus) => {
    const cusKey = `JOB:${job.id}:CUS:${cus.id}`;
    const billed = billedChargeMap.get(cusKey);
    charges.push({
      chargeKey: cusKey,
      jobId: job.id,
      jobNumber,
      shipmentId: matchedShipment?.id,
      shipmentNumber: matchedShipment?.shipmentNumber,
      chargeCategory: "Customs",
      description: `Customs Clearance & CHA Agency Handling (${cus.declarationNumber})`,
      hsnSacCode: "996713",
      hsnSacType: "SAC",
      quantity: 1,
      unit: "Declaration",
      ratePaise: toPaise(7500),
      defaultGstRate: 18,
      alreadyBilledInvoiceId: billed?.invoiceId,
      alreadyBilledInvoiceNumber: billed?.invoiceNumber,
    });
  });

  // 3. Road Transport / Drayage handling fee per linked trip
  const linkedTrips = transportTrips.filter(
    (t) => t.jobId?.toLowerCase() === job.id.toLowerCase()
  );
  linkedTrips.forEach((trip) => {
    const trpKey = `JOB:${job.id}:TRP:${trip.id}`;
    const billed = billedChargeMap.get(trpKey);
    charges.push({
      chargeKey: trpKey,
      jobId: job.id,
      jobNumber,
      shipmentId: matchedShipment?.id,
      shipmentNumber: matchedShipment?.shipmentNumber,
      chargeCategory: "Transport",
      description: `Road Drayage & Haulage (${trip.originLocation} to ${trip.destinationLocation})`,
      hsnSacCode: "996511",
      hsnSacType: "SAC",
      quantity: 1,
      unit: "Trip",
      ratePaise: toPaise(18500),
      defaultGstRate: 12,
      alreadyBilledInvoiceId: billed?.invoiceId,
      alreadyBilledInvoiceNumber: billed?.invoiceNumber,
    });
  });

  // 4. Optional Standard Warehousing & Terminal Handling fee if not already represented
  if (!charges.some((c) => c.chargeCategory === "Warehousing") && charges.length > 0) {
    const whKey = `JOB:${job.id}:WH:HANDLING`;
    const billed = billedChargeMap.get(whKey);
    charges.push({
      chargeKey: whKey,
      jobId: job.id,
      jobNumber,
      shipmentId: matchedShipment?.id,
      shipmentNumber: matchedShipment?.shipmentNumber,
      chargeCategory: "Warehousing",
      description: "Cargo Consolidation, CFS & Terminal Handling Charges",
      hsnSacCode: "996721",
      hsnSacType: "SAC",
      quantity: 1,
      unit: "Lot",
      ratePaise: toPaise(6000),
      defaultGstRate: 18,
      alreadyBilledInvoiceId: billed?.invoiceId,
      alreadyBilledInvoiceNumber: billed?.invoiceNumber,
    });
  }

  return charges;
}
