import {
  GSTInvoice,
  GSTR2BMatchStatus,
  GSTR2BRecord,
  GSTRegistration,
  ReconciliationItem,
} from "@/types/gst";
import { toMajor } from "./validators";

function normalizeInvoiceRef(inv: string): string {
  return inv.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Deterministic GSTR-2B vs Purchase Register reconciliation engine.
 * Never marks ITC automatically eligible on match — leaves ITCDecisionStatus as "Pending Review".
 */
export function runGstr2bReconciliation(params: {
  organizationId: string;
  gstRegistrationId: string;
  returnPeriod: string;
  purchaseInvoices: GSTInvoice[];
  gstr2bRecords: GSTR2BRecord[];
  existingDecisions?: Map<string, Partial<ReconciliationItem>>;
}): ReconciliationItem[] {
  const { organizationId, gstRegistrationId, returnPeriod, purchaseInvoices, gstr2bRecords, existingDecisions } =
    params;

  const issuedPurchases = purchaseInvoices.filter(
    (inv) =>
      inv.organizationId === organizationId &&
      inv.gstRegistrationId === gstRegistrationId &&
      inv.direction === "Purchase" &&
      inv.status !== "Cancelled" &&
      inv.status !== "Draft"
  );

  // Detect duplicates in Purchase Register & GSTR-2B
  const bookKeyCounts = new Map<string, number>();
  for (const inv of issuedPurchases) {
    const key = `${(inv.counterpartyGstin || "").toUpperCase()}|${normalizeInvoiceRef(inv.invoiceNumber)}`;
    bookKeyCounts.set(key, (bookKeyCounts.get(key) || 0) + 1);
  }

  const portalKeyCounts = new Map<string, number>();
  for (const rec of gstr2bRecords) {
    const key = `${rec.supplierGstin.toUpperCase()}|${normalizeInvoiceRef(rec.invoiceNumber)}`;
    portalKeyCounts.set(key, (portalKeyCounts.get(key) || 0) + 1);
  }

  const matchedBookIds = new Set<string>();
  const results: ReconciliationItem[] = [];

  for (const portalRec of gstr2bRecords) {
    const key = `${portalRec.supplierGstin.toUpperCase()}|${normalizeInvoiceRef(portalRec.invoiceNumber)}`;
    const portalTaxPaise =
      portalRec.igstPaise + portalRec.cgstPaise + portalRec.sgstPaise + portalRec.cessPaise;

    const bookMatch = issuedPurchases.find(
      (inv) =>
        `${(inv.counterpartyGstin || "").toUpperCase()}|${normalizeInvoiceRef(inv.invoiceNumber)}` === key &&
        !matchedBookIds.has(inv.id)
    );

    const prior = existingDecisions?.get(key);

    if (!bookMatch) {
      results.push({
        id: `REC-2B-${portalRec.id}`,
        organizationId,
        gstRegistrationId,
        returnPeriod,
        matchStatus: "Missing in Books",
        discrepancyNote: "Present in imported GSTR-2B but not recorded in Purchase Invoices.",
        gstr2bRecordId: portalRec.id,
        supplierGstin: portalRec.supplierGstin,
        supplierName: portalRec.supplierName,
        invoiceNumber: portalRec.invoiceNumber,
        invoiceDate: portalRec.invoiceDate,
        booksTaxablePaise: 0,
        booksTaxPaise: 0,
        portalTaxablePaise: portalRec.taxableValuePaise,
        portalTaxPaise,
        variancePaise: portalTaxPaise,
        itcDecision: prior?.itcDecision || "Pending Review",
        itcDecisionBy: prior?.itcDecisionBy,
        itcDecisionAt: prior?.itcDecisionAt,
        itcDecisionNotes: prior?.itcDecisionNotes,
      });
      continue;
    }

    matchedBookIds.add(bookMatch.id);
    const booksTaxPaise = bookMatch.taxTotalPaise;
    const taxDiff = Math.abs(booksTaxPaise - portalTaxPaise);
    const taxableDiff = Math.abs(bookMatch.taxableValuePaise - portalRec.taxableValuePaise);
    const dateMatches = bookMatch.invoiceDate === portalRec.invoiceDate;
    const isDuplicate = (bookKeyCounts.get(key) || 0) > 1 || (portalKeyCounts.get(key) || 0) > 1;

    let matchStatus: GSTR2BMatchStatus = "Exact Match";
    let discrepancyNote: string | undefined;

    if (isDuplicate) {
      matchStatus = "Duplicate";
      discrepancyNote = "Multiple records detected for same Supplier GSTIN + Invoice Number.";
    } else if (taxDiff > 100 || taxableDiff > 100) {
      // > ₹1 variance
      matchStatus = "Tax Mismatch";
      discrepancyNote = `Tax/Taxable variance detected (Books vs 2B difference: ₹${toMajor(
        Math.max(taxDiff, taxableDiff)
      ).toFixed(2)}).`;
    } else if (!dateMatches) {
      matchStatus = "Date Mismatch";
      discrepancyNote = `Books date ${bookMatch.invoiceDate} vs GSTR-2B date ${portalRec.invoiceDate}.`;
    } else if (taxDiff > 0 || taxableDiff > 0) {
      matchStatus = "Partial Match";
      discrepancyNote = "Minor rounding difference within ₹1 tolerance.";
    }

    results.push({
      id: `REC-${portalRec.id}-${bookMatch.id}`,
      organizationId,
      gstRegistrationId,
      returnPeriod,
      matchStatus,
      discrepancyNote,
      purchaseInvoiceId: bookMatch.id,
      purchaseInvoiceNumber: bookMatch.invoiceNumber,
      gstr2bRecordId: portalRec.id,
      supplierGstin: portalRec.supplierGstin,
      supplierName: portalRec.supplierName || bookMatch.counterpartyName,
      invoiceNumber: bookMatch.invoiceNumber,
      invoiceDate: bookMatch.invoiceDate,
      booksTaxablePaise: bookMatch.taxableValuePaise,
      booksTaxPaise,
      portalTaxablePaise: portalRec.taxableValuePaise,
      portalTaxPaise,
      variancePaise: booksTaxPaise - portalTaxPaise,
      // Explicitly never auto-approve ITC solely on matching amounts
      itcDecision: prior?.itcDecision || "Pending Review",
      itcDecisionBy: prior?.itcDecisionBy,
      itcDecisionAt: prior?.itcDecisionAt,
      itcDecisionNotes: prior?.itcDecisionNotes,
    });
  }

  // Remaining unmatched books purchase invoices -> Missing in 2B
  for (const inv of issuedPurchases) {
    if (matchedBookIds.has(inv.id)) continue;
    const key = `${(inv.counterpartyGstin || "").toUpperCase()}|${normalizeInvoiceRef(inv.invoiceNumber)}`;
    const prior = existingDecisions?.get(key);
    results.push({
      id: `REC-BK-${inv.id}`,
      organizationId,
      gstRegistrationId,
      returnPeriod,
      matchStatus: "Missing in 2B",
      discrepancyNote: "Recorded in FLOQ Purchase Register; supplier has not reflected invoice in GSTR-2B yet.",
      purchaseInvoiceId: inv.id,
      purchaseInvoiceNumber: inv.invoiceNumber,
      supplierGstin: inv.counterpartyGstin || "URP",
      supplierName: inv.counterpartyName,
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.invoiceDate,
      booksTaxablePaise: inv.taxableValuePaise,
      booksTaxPaise: inv.taxTotalPaise,
      portalTaxablePaise: 0,
      portalTaxPaise: 0,
      variancePaise: inv.taxTotalPaise,
      itcDecision: prior?.itcDecision || "Pending Review",
      itcDecisionBy: prior?.itcDecisionBy,
      itcDecisionAt: prior?.itcDecisionAt,
      itcDecisionNotes: prior?.itcDecisionNotes,
    });
  }

  return results;
}

export function buildGstr1SummaryAndJson(
  reg: GSTRegistration,
  returnPeriod: string,
  salesInvoices: GSTInvoice[]
) {
  const periodMonth = returnPeriod.slice(0, 2);
  const periodYear = returnPeriod.slice(2, 6);
  const prefix = `${periodYear}-${periodMonth}`;

  const eligible = salesInvoices.filter(
    (inv) =>
      inv.gstRegistrationId === reg.id &&
      inv.direction === "Sales" &&
      (inv.status === "Issued" || inv.status === "Partially Paid" || inv.status === "Paid") &&
      inv.invoiceDate.startsWith(prefix)
  );

  const b2b = eligible.filter(
    (inv) => inv.documentKind === "Tax Invoice" && inv.supplyCategory === "B2B" && inv.counterpartyGstin
  );
  const b2cl = eligible.filter(
    (inv) =>
      inv.documentKind === "Tax Invoice" &&
      !inv.counterpartyGstin &&
      !inv.isIntraState &&
      inv.grandTotalPaise > 25000000
  );
  const b2cs = eligible.filter(
    (inv) =>
      inv.documentKind === "Tax Invoice" &&
      !inv.counterpartyGstin &&
      (inv.isIntraState || inv.grandTotalPaise <= 25000000)
  );
  const exp = eligible.filter(
    (inv) => inv.supplyCategory === "EXPWP" || inv.supplyCategory === "EXPWOP"
  );
  const cdnr = eligible.filter(
    (inv) => inv.documentKind === "Credit Note" || inv.documentKind === "Debit Note"
  );

  // HSN / SAC Summary aggregation
  const hsnMap = new Map<
    string,
    {
      hsn: string;
      description: string;
      qty: number;
      taxablePaise: number;
      igstPaise: number;
      cgstPaise: number;
      sgstPaise: number;
      cessPaise: number;
    }
  >();

  for (const inv of eligible) {
    const sign = inv.documentKind === "Credit Note" ? -1 : 1;
    for (const item of inv.items) {
      const existing = hsnMap.get(item.hsnSacCode) || {
        hsn: item.hsnSacCode,
        description: item.description,
        qty: 0,
        taxablePaise: 0,
        igstPaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        cessPaise: 0,
      };
      existing.qty += item.quantity * sign;
      existing.taxablePaise += item.taxableValuePaise * sign;
      existing.igstPaise += item.igstPaise * sign;
      existing.cgstPaise += item.cgstPaise * sign;
      existing.sgstPaise += item.sgstPaise * sign;
      existing.cessPaise += item.cessPaise * sign;
      hsnMap.set(item.hsnSacCode, existing);
    }
  }

  const hsnSummary = Array.from(hsnMap.values());

  const validationWarnings: string[] = [];
  for (const inv of eligible) {
    if (inv.supplyCategory === "B2B" && !inv.counterpartyGstin) {
      validationWarnings.push(`Invoice ${inv.invoiceNumber} marked B2B but missing recipient GSTIN.`);
    }
    if (inv.items.some((i) => !i.hsnSacCode || i.hsnSacCode.length < 4)) {
      validationWarnings.push(`Invoice ${inv.invoiceNumber} contains HSN/SAC shorter than 4 digits.`);
    }
  }

  // Standard GSTN GSTR-1 Export Structure (with explicit local-preparation metadata)
  const gstnPayload = {
    _floqNotice: "PREPARED LOCALLY - NOT FILED ON GST PORTAL",
    gstin: reg.gstin,
    fp: returnPeriod,
    b2b: b2b.map((inv) => ({
      ctin: inv.counterpartyGstin,
      inv: [
        {
          inum: inv.invoiceNumber,
          idt: inv.invoiceDate.split("-").reverse().join("-"),
          val: toMajor(inv.grandTotalPaise),
          pos: inv.placeOfSupplyStateCode,
          rchrg: inv.reverseCharge ? "Y" : "N",
          inv_typ: "R",
          itms: inv.items.map((item, i) => ({
            num: i + 1,
            itm_det: {
              txval: toMajor(item.taxableValuePaise),
              rt: item.gstRatePercent,
              camt: toMajor(item.cgstPaise),
              samt: toMajor(item.sgstPaise),
              iamt: toMajor(item.igstPaise),
              csamt: toMajor(item.cessPaise),
            },
          })),
        },
      ],
    })),
    b2cl: b2cl.map((inv) => ({
      pos: inv.placeOfSupplyStateCode,
      inv: [
        {
          inum: inv.invoiceNumber,
          idt: inv.invoiceDate.split("-").reverse().join("-"),
          val: toMajor(inv.grandTotalPaise),
          txval: toMajor(inv.taxableValuePaise),
          iamt: toMajor(inv.igstTotalPaise),
        },
      ],
    })),
    b2cs: b2cs.map((inv) => ({
      sply_ty: inv.isIntraState ? "INTRA" : "INTER",
      pos: inv.placeOfSupplyStateCode,
      txval: toMajor(inv.taxableValuePaise),
      camt: toMajor(inv.cgstTotalPaise),
      samt: toMajor(inv.sgstTotalPaise),
      iamt: toMajor(inv.igstTotalPaise),
    })),
    exp: exp.map((inv) => ({
      exp_typ: inv.supplyCategory === "EXPWP" ? "WPAY" : "WOPAY",
      inv: [
        {
          inum: inv.invoiceNumber,
          idt: inv.invoiceDate.split("-").reverse().join("-"),
          val: toMajor(inv.grandTotalPaise),
          txval: toMajor(inv.taxableValuePaise),
          iamt: toMajor(inv.igstTotalPaise),
        },
      ],
    })),
    cdnr: cdnr.map((inv) => ({
      ctin: inv.counterpartyGstin || "URP",
      nt: [
        {
          nt_num: inv.invoiceNumber,
          nt_dt: inv.invoiceDate.split("-").reverse().join("-"),
          ntty: inv.documentKind === "Credit Note" ? "C" : "D",
          val: toMajor(inv.grandTotalPaise),
          txval: toMajor(inv.taxableValuePaise),
          camt: toMajor(inv.cgstTotalPaise),
          samt: toMajor(inv.sgstTotalPaise),
          iamt: toMajor(inv.igstTotalPaise),
        },
      ],
    })),
    hsn: {
      data: hsnSummary.map((h, i) => ({
        num: i + 1,
        hsn_sc: h.hsn,
        desc: h.description.slice(0, 30),
        qty: h.qty,
        txval: toMajor(h.taxablePaise),
        iamt: toMajor(h.igstPaise),
        camt: toMajor(h.cgstPaise),
        samt: toMajor(h.sgstPaise),
        csamt: toMajor(h.cessPaise),
      })),
    },
  };

  return {
    b2b,
    b2cl,
    b2cs,
    exp,
    cdnr,
    hsnSummary,
    validationWarnings,
    gstnPayload,
  };
}

export function buildGstr3bSummary(params: {
  reg: GSTRegistration;
  returnPeriod: string;
  salesInvoices: GSTInvoice[];
  purchaseInvoices: GSTInvoice[];
  reconciliationItems: ReconciliationItem[];
}) {
  const { reg, returnPeriod, salesInvoices, purchaseInvoices, reconciliationItems } = params;
  const periodMonth = returnPeriod.slice(0, 2);
  const periodYear = returnPeriod.slice(2, 6);
  const prefix = `${periodYear}-${periodMonth}`;

  const outward = salesInvoices.filter(
    (inv) =>
      inv.gstRegistrationId === reg.id &&
      inv.direction === "Sales" &&
      (inv.status === "Issued" || inv.status === "Partially Paid" || inv.status === "Paid") &&
      inv.invoiceDate.startsWith(prefix)
  );

  const inwardRcm = purchaseInvoices.filter(
    (inv) =>
      inv.gstRegistrationId === reg.id &&
      inv.direction === "Purchase" &&
      inv.reverseCharge &&
      inv.status !== "Cancelled" &&
      inv.status !== "Draft" &&
      inv.invoiceDate.startsWith(prefix)
  );

  let taxableOutward = 0;
  let outwardIgst = 0;
  let outwardCgst = 0;
  let outwardSgst = 0;
  let outwardCess = 0;
  let zeroRatedOutward = 0;
  let exemptOutward = 0;

  for (const inv of outward) {
    const sign = inv.documentKind === "Credit Note" ? -1 : 1;
    if (inv.supplyCategory === "EXPWOP" || inv.supplyCategory === "SEZWOP" || inv.supplyCategory === "EXPWP") {
      zeroRatedOutward += inv.taxableValuePaise * sign;
      outwardIgst += inv.igstTotalPaise * sign;
    } else if (inv.items.every((i) => i.taxTreatment === "Exempt" || i.taxTreatment === "Nil-Rated")) {
      exemptOutward += inv.taxableValuePaise * sign;
    } else {
      taxableOutward += inv.taxableValuePaise * sign;
      outwardIgst += inv.igstTotalPaise * sign;
      outwardCgst += inv.cgstTotalPaise * sign;
      outwardSgst += inv.sgstTotalPaise * sign;
      outwardCess += inv.cessTotalPaise * sign;
    }
  }

  let rcmTaxable = 0;
  let rcmIgst = 0;
  let rcmCgst = 0;
  let rcmSgst = 0;
  for (const inv of inwardRcm) {
    rcmTaxable += inv.taxableValuePaise;
    rcmIgst += inv.igstTotalPaise;
    rcmCgst += inv.cgstTotalPaise;
    rcmSgst += inv.sgstTotalPaise;
  }

  // Only ITC explicitly approved during Reconciliation review enters Table 4A Eligible ITC!
  const periodRecon = reconciliationItems.filter(
    (r) => r.gstRegistrationId === reg.id && r.returnPeriod === returnPeriod
  );
  let approvedItcIgst = 0;
  let approvedItcCgst = 0;
  let approvedItcSgst = 0;
  let reversedItcTotal = 0;

  for (const r of periodRecon) {
    const matchInv = purchaseInvoices.find((p) => p.id === r.purchaseInvoiceId);
    if (r.itcDecision === "ITC Approved") {
      if (matchInv) {
        approvedItcIgst += matchInv.igstTotalPaise;
        approvedItcCgst += matchInv.cgstTotalPaise;
        approvedItcSgst += matchInv.sgstTotalPaise;
      } else {
        approvedItcIgst += r.portalTaxPaise;
      }
    } else if (r.itcDecision === "Reversed" || r.itcDecision === "Ineligible") {
      reversedItcTotal += r.booksTaxPaise || r.portalTaxPaise;
    }
  }

  const totalOutwardTax = outwardIgst + outwardCgst + outwardSgst + outwardCess + rcmIgst + rcmCgst + rcmSgst;
  const totalEligibleItc = approvedItcIgst + approvedItcCgst + approvedItcSgst;

  const netIgst = Math.max(0, outwardIgst + rcmIgst - approvedItcIgst);
  const netCgst = Math.max(0, outwardCgst + rcmCgst - approvedItcCgst);
  const netSgst = Math.max(0, outwardSgst + rcmSgst - approvedItcSgst);
  const netCess = Math.max(0, outwardCess);

  return {
    _floqNotice: "PREPARED LOCALLY - NOT FILED ON GST PORTAL",
    gstin: reg.gstin,
    returnPeriod,
    table3_1: {
      a_outwardTaxable: { taxablePaise: taxableOutward, igstPaise: outwardIgst, cgstPaise: outwardCgst, sgstPaise: outwardSgst, cessPaise: outwardCess },
      b_zeroRated: { taxablePaise: zeroRatedOutward, igstPaise: 0 },
      c_exemptNil: { taxablePaise: exemptOutward },
      d_inwardRcm: { taxablePaise: rcmTaxable, igstPaise: rcmIgst, cgstPaise: rcmCgst, sgstPaise: rcmSgst },
    },
    table4_itc: {
      eligibleIgstPaise: approvedItcIgst,
      eligibleCgstPaise: approvedItcCgst,
      eligibleSgstPaise: approvedItcSgst,
      reversedTotalPaise: reversedItcTotal,
      pendingReviewCount: periodRecon.filter((r) => r.itcDecision === "Pending Review").length,
    },
    netTaxPayable: {
      igstPaise: netIgst,
      cgstPaise: netCgst,
      sgstPaise: netSgst,
      cessPaise: netCess,
      totalOutputTaxPaise: totalOutwardTax,
      totalEligibleItcPaise: totalEligibleItc,
      totalNetPayablePaise: netIgst + netCgst + netSgst + netCess,
    },
  };
}
