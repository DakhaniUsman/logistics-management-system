import { ImportCategory } from "@/types/gst";
import { validateGstinFormat } from "./validators";

export interface ParsedImportRow {
  rowNumber: number;
  raw: Record<string, string>;
  errors: string[];
  isDuplicate: boolean;
  duplicateReason?: string;
}

export interface ImportPreviewResult {
  format: "CSV" | "XLSX" | "JSON";
  headers: string[];
  rows: ParsedImportRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvText(text: string): { headers: string[]; records: Record<string, string>[] } {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { headers: [], records: [] };
  const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, "").trim());
  const records: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = (values[idx] ?? "").trim();
    });
    records.push(rec);
  }
  return { headers, records };
}

export function parseJsonText(text: string): { headers: string[]; records: Record<string, string>[] } {
  const parsed = JSON.parse(text);
  const arr: Record<string, unknown>[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.records)
    ? parsed.records
    : Array.isArray(parsed?.data?.b2b)
    ? flattenGstr2bJson(parsed)
    : typeof parsed === "object" && parsed !== null
    ? [parsed]
    : [];

  if (arr.length === 0) return { headers: [], records: [] };

  const headerSet = new Set<string>();
  arr.forEach((item) => {
    Object.keys(item).forEach((k) => headerSet.add(k));
  });
  const headers = Array.from(headerSet);

  const records = arr.map((item) => {
    const rec: Record<string, string> = {};
    headers.forEach((h) => {
      const val = item[h];
      rec[h] = val === undefined || val === null ? "" : String(val).trim();
    });
    return rec;
  });

  return { headers, records };
}

function flattenGstr2bJson(root: any): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const b2bList = root?.data?.b2b || [];
  for (const supplier of b2bList) {
    const ctin = supplier?.ctin || "";
    const trdnm = supplier?.trdnm || ctin;
    for (const inv of supplier?.inv || []) {
      const itemSummary = Array.isArray(inv.items) && inv.items[0] ? inv.items[0] : {};
      out.push({
        supplierGstin: ctin,
        supplierName: trdnm,
        invoiceNumber: inv.inum || "",
        invoiceDate: inv.dt || "",
        taxableValue: itemSummary.txval ?? inv.txval ?? 0,
        igst: itemSummary.igst ?? inv.igst ?? 0,
        cgst: itemSummary.cgst ?? inv.cgst ?? 0,
        sgst: itemSummary.sgst ?? inv.sgst ?? 0,
        cess: itemSummary.cess ?? inv.cess ?? 0,
      });
    }
  }
  return out;
}

/**
 * Lightweight browser-native XLSX OOXML parser using ZIP central directory + Web DecompressionStream.
 */
async function readZipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const entries = new Map<string, Uint8Array>();

  // Locate End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid XLSX file: ZIP End of Central Directory not found.");
  }

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const decoder = new TextDecoder();

  let offset = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const fileNameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const fileName = decoder.decode(bytes.slice(offset + 46, offset + 46 + fileNameLen));
    offset += 46 + fileNameLen + extraLen + commentLen;

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const compressedSlice = bytes.slice(dataStart, dataStart + compressedSize);

    if (compressionMethod === 0) {
      entries.set(fileName, compressedSlice);
    } else if (compressionMethod === 8 && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([compressedSlice]).stream().pipeThrough(ds);
      const decompressed = await new Response(stream).arrayBuffer();
      entries.set(fileName, new Uint8Array(decompressed));
    }
  }
  return entries;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, "").toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

export async function parseXlsxFile(buffer: ArrayBuffer): Promise<{
  headers: string[];
  records: Record<string, string>[];
}> {
  const entries = await readZipEntries(buffer);
  const decoder = new TextDecoder();

  const sharedStringsRaw = entries.get("xl/sharedStrings.xml");
  const sharedStrings: string[] = [];
  if (sharedStringsRaw) {
    const xml = decoder.decode(sharedStringsRaw);
    const siMatches = xml.match(/<si[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const textParts = Array.from(si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((m) =>
        decodeXmlEntities(m[1])
      );
      sharedStrings.push(textParts.join(""));
    }
  }

  const sheetKey =
    entries.has("xl/worksheets/sheet1.xml")
      ? "xl/worksheets/sheet1.xml"
      : Array.from(entries.keys()).find((k) => k.startsWith("xl/worksheets/sheet") && k.endsWith(".xml"));

  if (!sheetKey) {
    throw new Error("No worksheet XML found inside XLSX workbook.");
  }

  const sheetXml = decoder.decode(entries.get(sheetKey)!);
  const rowMatches = sheetXml.match(/<row[^>]*>[\s\S]*?<\/row>/g) || [];
  const matrix: string[][] = [];

  for (const rowXml of rowMatches) {
    const rowValues: string[] = [];
    const cellMatches = rowXml.match(/<c [^>]*>[\s\S]*?<\/c>/g) || [];
    for (const cellXml of cellMatches) {
      const refMatch = cellXml.match(/r="([A-Z]+[0-9]+)"/);
      const typeMatch = cellXml.match(/t="([^"]+)"/);
      const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/) || cellXml.match(/<t[^>]*>([\s\S]*?)<\/t>/);
      const idx = refMatch ? colRefToIndex(refMatch[1]) : rowValues.length;
      const cellType = typeMatch ? typeMatch[1] : "";
      let val = vMatch ? decodeXmlEntities(vMatch[1]) : "";
      if (cellType === "s" && val !== "") {
        val = sharedStrings[Number(val)] ?? val;
      }
      rowValues[idx] = val.trim();
    }
    if (rowValues.some((v) => v && v.length > 0)) {
      matrix.push(rowValues);
    }
  }

  if (matrix.length === 0) return { headers: [], records: [] };
  const headers = matrix[0].map((h) => (h || "").trim());
  const records = matrix.slice(1).map((row) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) rec[h] = (row[i] ?? "").trim();
    });
    return rec;
  });

  return { headers: headers.filter(Boolean), records };
}

export function validateAndDetectDuplicates(
  category: ImportCategory,
  format: "CSV" | "XLSX" | "JSON",
  headers: string[],
  records: Record<string, string>[],
  existingKeys: Set<string>
): ImportPreviewResult {
  const seenKeys = new Set<string>();
  let validCount = 0;
  let duplicateCount = 0;
  let errorCount = 0;

  const rows: ParsedImportRow[] = records.map((raw, idx) => {
    const errors: string[] = [];
    let key = "";

    if (category === "HSN/SAC Masters") {
      const code = (raw.code || raw.Code || raw.hsnSacCode || "").trim();
      const rateStr = raw.igstRate ?? raw.rate ?? raw.gstRate ?? "";
      if (!code) errors.push("Missing HSN/SAC code");
      if (rateStr === "" || Number.isNaN(Number(rateStr))) errors.push("Invalid GST rate %");
      key = code.toUpperCase();
    } else if (category === "Tax Rates & Rules") {
      const ruleName = (raw.ruleName || raw.name || "").trim();
      if (!ruleName) errors.push("Missing ruleName");
      key = ruleName.toUpperCase();
    } else if (category === "GSTR-2B Purchase Data" || category === "Purchase Invoices") {
      const gstin = (raw.supplierGstin || raw.gstin || "").trim().toUpperCase();
      const invNo = (raw.invoiceNumber || raw.inum || "").trim();
      const date = (raw.invoiceDate || raw.dt || "").trim();
      const taxable = raw.taxableValue ?? raw.txval ?? "";
      const gstCheck = validateGstinFormat(gstin);
      if (!gstCheck.valid) errors.push(gstCheck.error || "Invalid supplier GSTIN");
      if (!invNo) errors.push("Missing invoiceNumber");
      if (!date) errors.push("Missing invoiceDate");
      if (taxable === "" || Number.isNaN(Number(taxable))) errors.push("Invalid taxableValue");
      key = `${gstin}|${invNo.toUpperCase()}`;
    } else if (category === "GSTIN Verification List") {
      const gstin = (raw.gstin || raw.GSTIN || "").trim().toUpperCase();
      const gstCheck = validateGstinFormat(gstin);
      if (!gstCheck.valid) errors.push(gstCheck.error || "Invalid GSTIN");
      key = gstin;
    }

    let isDuplicate = false;
    let duplicateReason: string | undefined;

    if (key) {
      if (existingKeys.has(key)) {
        isDuplicate = true;
        duplicateReason = `Already exists in master/ledger (${key})`;
      } else if (seenKeys.has(key)) {
        isDuplicate = true;
        duplicateReason = `Duplicate within uploaded file (${key})`;
      } else {
        seenKeys.add(key);
      }
    }

    if (errors.length > 0) errorCount++;
    else if (isDuplicate) duplicateCount++;
    else validCount++;

    return {
      rowNumber: idx + 1,
      raw,
      errors,
      isDuplicate,
      duplicateReason,
    };
  });

  return {
    format,
    headers,
    rows,
    validCount,
    duplicateCount,
    errorCount,
  };
}
