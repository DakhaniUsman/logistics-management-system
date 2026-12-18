import {
  GSTInvoiceLineItem,
  GSTRegistration,
  HSNSACMaster,
  SupplyCategory,
  TaxTreatmentType,
} from "@/types/gst";

export interface TaxLineInput {
  id: string;
  description: string;
  hsnSacCode: string;
  hsnSacType: "HSN" | "SAC";
  chargeCategory: GSTInvoiceLineItem["chargeCategory"];
  quantity: number;
  unit: string;
  ratePaise: number;
  discountPaise?: number;
  taxTreatment?: TaxTreatmentType;
  gstRatePercent?: number;
  cessRatePercent?: number;
  sourceChargeKey?: string;
}

export interface TaxCalculationContext {
  supplierRegistration: Pick<GSTRegistration, "stateCode" | "registrationType">;
  placeOfSupplyStateCode: string;
  supplyCategory: SupplyCategory;
  reverseCharge: boolean;
  invoiceDate: string;
  hsnMasters?: HSNSACMaster[];
  applyRounding?: boolean;
}

export interface TaxCalculationResult {
  items: GSTInvoiceLineItem[];
  isIntraState: boolean;
  subtotalPaise: number;
  totalDiscountPaise: number;
  taxableValuePaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  cessTotalPaise: number;
  taxTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  requiresFinanceApproval: boolean;
  approvalFlagReasons: string[];
}

function isEffectiveOnDate(master: HSNSACMaster, dateStr: string): boolean {
  if (!master.isActive) return false;
  if (master.effectiveFrom && dateStr < master.effectiveFrom) return false;
  if (master.effectiveTo && dateStr > master.effectiveTo) return false;
  return true;
}

function pctOfPaise(amountPaise: number, ratePercent: number): number {
  if (!amountPaise || !ratePercent) return 0;
  // Exact integer division rounded half-up via Math.round using basis points (rate * 100)
  const basisPoints = Math.round(ratePercent * 100);
  return Math.round((amountPaise * basisPoints) / 10000);
}

/**
 * Pure, deterministic integer-paise GST Tax Engine.
 * Zero floating-point currency accumulation.
 */
export function calculateInvoiceTaxes(
  lines: TaxLineInput[],
  ctx: TaxCalculationContext
): TaxCalculationResult {
  const approvalFlagReasons: string[] = [];

  const isExportOrSez =
    ctx.supplyCategory === "EXPWP" ||
    ctx.supplyCategory === "EXPWOP" ||
    ctx.supplyCategory === "SEZWP" ||
    ctx.supplyCategory === "SEZWOP";

  const isZeroRatedWithoutTax =
    ctx.supplyCategory === "EXPWOP" || ctx.supplyCategory === "SEZWOP";

  // Exports and SEZ supplies are always treated as Inter-State (IGST or 0% LUT) under Sec 7(5) IGST Act
  const isIntraState =
    !isExportOrSez &&
    ctx.supplierRegistration.stateCode === ctx.placeOfSupplyStateCode;

  if (!ctx.placeOfSupplyStateCode || ctx.placeOfSupplyStateCode.length !== 2) {
    approvalFlagReasons.push("Place of Supply state code is missing or invalid.");
  }

  if (ctx.supplierRegistration.registrationType === "Composition") {
    approvalFlagReasons.push("Composition taxpayer cannot collect GST on Tax Invoice.");
  }

  let subtotalPaise = 0;
  let totalDiscountPaise = 0;
  let taxableValuePaise = 0;
  let cgstTotalPaise = 0;
  let sgstTotalPaise = 0;
  let igstTotalPaise = 0;
  let cessTotalPaise = 0;

  const computedItems: GSTInvoiceLineItem[] = lines.map((line) => {
    const qty = Math.max(0, Number.isFinite(line.quantity) ? line.quantity : 0);
    const rate = Math.max(0, Math.round(line.ratePaise || 0));
    const lineGrossPaise = Math.round(qty * rate);
    const discountPaise = Math.min(lineGrossPaise, Math.max(0, Math.round(line.discountPaise || 0)));
    const lineTaxablePaise = lineGrossPaise - discountPaise;

    // Match HSN/SAC master for effective-date & rate validation
    const matchingMaster = ctx.hsnMasters?.find(
      (m) => m.code === line.hsnSacCode.trim() && isEffectiveOnDate(m, ctx.invoiceDate)
    );

    if (ctx.hsnMasters && ctx.hsnMasters.length > 0 && !matchingMaster) {
      approvalFlagReasons.push(
        `HSN/SAC ${line.hsnSacCode || "(missing)"} has no active tax master on ${ctx.invoiceDate}.`
      );
    }

    const treatment: TaxTreatmentType = isZeroRatedWithoutTax
      ? ctx.supplyCategory === "EXPWOP"
        ? "Zero-Rated Export"
        : "SEZ"
      : line.taxTreatment || matchingMaster?.taxCategory || "Taxable";

    const isNonTaxable =
      treatment === "Exempt" ||
      treatment === "Nil-Rated" ||
      treatment === "Non-GST" ||
      isZeroRatedWithoutTax ||
      ctx.supplierRegistration.registrationType === "Composition";

    const resolvedGstRate = isNonTaxable
      ? 0
      : line.gstRatePercent !== undefined
      ? line.gstRatePercent
      : matchingMaster?.igstRate ?? 18;

    const resolvedCessRate = isNonTaxable
      ? 0
      : line.cessRatePercent !== undefined
      ? line.cessRatePercent
      : matchingMaster?.cessRate ?? 0;

    if (
      matchingMaster &&
      !isNonTaxable &&
      line.gstRatePercent !== undefined &&
      line.gstRatePercent !== matchingMaster.igstRate
    ) {
      approvalFlagReasons.push(
        `Line "${line.description}" overrides master GST rate (${matchingMaster.igstRate}% -> ${line.gstRatePercent}%).`
      );
    }

    let cgstRatePercent = 0;
    let sgstRatePercent = 0;
    let igstRatePercent = 0;
    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;

    if (!isNonTaxable && resolvedGstRate > 0) {
      if (isIntraState) {
        // Split evenly without losing half-rates (e.g. 5% -> 2.5% + 2.5%)
        cgstRatePercent = Number((resolvedGstRate / 2).toFixed(2));
        sgstRatePercent = Number((resolvedGstRate / 2).toFixed(2));
        cgstPaise = pctOfPaise(lineTaxablePaise, cgstRatePercent);
        sgstPaise = pctOfPaise(lineTaxablePaise, sgstRatePercent);
      } else {
        igstRatePercent = resolvedGstRate;
        igstPaise = pctOfPaise(lineTaxablePaise, igstRatePercent);
      }
    }

    const cessPaise = !isNonTaxable ? pctOfPaise(lineTaxablePaise, resolvedCessRate) : 0;

    // Under Reverse Charge, recipient deposits tax directly to government; payable on invoice is taxable value
    const lineTaxPaise = cgstPaise + sgstPaise + igstPaise + cessPaise;
    const lineTotalPaise = ctx.reverseCharge ? lineTaxablePaise : lineTaxablePaise + lineTaxPaise;

    subtotalPaise += lineGrossPaise;
    totalDiscountPaise += discountPaise;
    taxableValuePaise += lineTaxablePaise;
    cgstTotalPaise += cgstPaise;
    sgstTotalPaise += sgstPaise;
    igstTotalPaise += igstPaise;
    cessTotalPaise += cessPaise;

    return {
      id: line.id,
      description: line.description,
      hsnSacCode: line.hsnSacCode,
      hsnSacType: line.hsnSacType,
      chargeCategory: line.chargeCategory,
      quantity: qty,
      unit: line.unit,
      ratePaise: rate,
      discountPaise,
      taxableValuePaise: lineTaxablePaise,
      taxTreatment: treatment,
      gstRatePercent: resolvedGstRate,
      cgstRatePercent,
      sgstRatePercent,
      igstRatePercent,
      cessRatePercent: resolvedCessRate,
      cgstPaise,
      sgstPaise,
      igstPaise,
      cessPaise,
      totalPaise: lineTotalPaise,
      sourceChargeKey: line.sourceChargeKey,
    };
  });

  const taxTotalPaise = cgstTotalPaise + sgstTotalPaise + igstTotalPaise + cessTotalPaise;
  const rawPayablePaise = ctx.reverseCharge ? taxableValuePaise : taxableValuePaise + taxTotalPaise;

  let roundOffPaise = 0;
  let grandTotalPaise = rawPayablePaise;

  if (ctx.applyRounding !== false) {
    const roundedRupeesPaise = Math.round(rawPayablePaise / 100) * 100;
    roundOffPaise = roundedRupeesPaise - rawPayablePaise;
    grandTotalPaise = roundedRupeesPaise;
  }

  return {
    items: computedItems,
    isIntraState,
    subtotalPaise,
    totalDiscountPaise,
    taxableValuePaise,
    cgstTotalPaise,
    sgstTotalPaise,
    igstTotalPaise,
    cessTotalPaise,
    taxTotalPaise,
    roundOffPaise,
    grandTotalPaise,
    requiresFinanceApproval: approvalFlagReasons.length > 0,
    approvalFlagReasons,
  };
}
