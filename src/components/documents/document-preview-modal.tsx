"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import {
  Download,
  Printer,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  ShieldCheck,
  XCircle,
  History,
  CheckCircle2,
  Lock,
  ExternalLink,
  Building2,
  Briefcase,
  Ship,
  Boxes,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
}

export function DocumentPreviewModal({ isOpen, onClose, document: doc }: DocumentPreviewModalProps) {
  const { openVerificationModal, openReplaceModal } = useDocumentStore();
  const [activeViewTab, setActiveViewTab] = useState<"preview" | "versions" | "audit">("preview");

  if (!doc) return null;

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  };

  const handleDownload = () => {
    toast.success(`Downloading file: ${doc.fileName}`);
  };

  const handlePrint = () => {
    toast.info(`Preparing print payload for ${doc.documentNumber}...`);
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={`Document Preview: ${doc.documentNumber}`} maxWidth="2xl">
      <div className="space-y-4 text-xs">
        {/* Top Header Information Strip */}
        <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
              {doc.fileType === "XLSX" || doc.fileType === "XLS" ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : doc.fileType === "PNG" || doc.fileType === "JPG" ? (
                <ImageIcon className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>

            <div>
              <h4 className="font-semibold text-[#172033] dark:text-slate-100 text-sm flex items-center gap-2">
                <span>{doc.title}</span>
                {doc.isConfidential && (
                  <span className="bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> Confidential
                  </span>
                )}
              </h4>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                {doc.fileName} • {formatBytes(doc.fileSize)} • Version v{doc.version}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={doc.verificationStatus === "Verified" ? "Verified" : doc.verificationStatus === "Rejected" ? "Rejected" : "Pending"} />

            <Button variant="outline" size="xs" icon={Download} onClick={handleDownload}>
              Download
            </Button>

            <Button variant="outline" size="xs" icon={Printer} onClick={handlePrint}>
              Print
            </Button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-[#E2E8F0] dark:border-slate-800 gap-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveViewTab("preview")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeViewTab === "preview"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            File Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveViewTab("versions")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeViewTab === "versions"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Version History ({doc.versions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveViewTab("audit")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeViewTab === "audit"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Audit History ({doc.activities.length})
          </button>
        </div>

        {activeViewTab === "preview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 min-h-[340px] bg-[#F8FAFC] dark:bg-slate-950 rounded-lg border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-col items-center justify-center">
              {doc.fileType === "PDF" && (
                <div className="w-full max-w-md bg-white text-[#172033] rounded-lg p-6 border border-[#E2E8F0] shadow-sm space-y-4 font-mono text-[11px]">
                  <div className="flex justify-between border-b pb-2 border-[#E2E8F0]">
                    <div>
                      <h3 className="font-semibold text-[13px] text-[#172033]">
                        {doc.documentType}
                      </h3>
                      <p className="text-[11px] text-[#64748B]">{doc.documentNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#2563EB]">FLOQ VERIFIED</p>
                      <p className="text-[11px] text-[#64748B]">
                        Date: {doc.issueDate || "2026-08-14"}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#F8FAFC] p-2.5 rounded border border-[#E2E8F0]">
                    <div>
                      <span className="text-[#64748B] block">Customer</span>
                      <strong>{doc.customerName || "ABC Electronics Ltd"}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Job</span>
                      <strong>{doc.jobNumber || "JOB-2026-00001"}</strong>
                    </div>
                  </div>
                  <div className="space-y-1 text-[#172033]">
                    <p>Shipment Ref: {doc.shipmentNumber || "SHP-2026-00125"}</p>
                    <p>Container Ref: {doc.containerNumber || "MSCU1234567"}</p>
                  </div>
                  <div className="pt-3 border-t border-[#E2E8F0] flex justify-between text-[11px] text-[#64748B]">
                    <span>Page 1 of 1</span>
                    <span>Checksum: SHA256-8F92A1</span>
                  </div>
                </div>
              )}

              {(doc.fileType === "PNG" || doc.fileType === "JPG" || doc.fileType === "JPEG") && (
                <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-4 text-center space-y-2">
                  <div className="h-44 bg-[#F1F5F9] dark:bg-slate-800 rounded flex items-center justify-center border border-[#E2E8F0] dark:border-slate-700">
                    <ImageIcon className="w-10 h-10 text-[#64748B]" />
                  </div>
                  <p className="font-medium text-[13px] text-[#172033] dark:text-slate-100">
                    {doc.fileName}
                  </p>
                  <p className="text-[12px] text-[#64748B]">Image scan proof</p>
                </div>
              )}

              {(doc.fileType === "XLSX" || doc.fileType === "XLS") && (
                <div className="w-full bg-white dark:bg-slate-900 rounded-lg border border-[#E2E8F0] dark:border-slate-800 p-4 font-mono text-[11px] space-y-2">
                  <div className="flex items-center gap-2 text-[#15803D] font-semibold border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{doc.fileName}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 bg-[#F8FAFC] dark:bg-slate-800/60 p-2 rounded border border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 text-[11px]">
                    <div className="font-semibold p-1">Item</div>
                    <div className="font-semibold p-1">Carton</div>
                    <div className="font-semibold p-1">Weight (kg)</div>
                    <div className="font-semibold p-1">Volume (CBM)</div>
                    <div className="p-1">001</div>
                    <div className="p-1">CTN-8490</div>
                    <div className="p-1">45.0</div>
                    <div className="p-1">0.25</div>
                    <div className="p-1">002</div>
                    <div className="p-1">CTN-8491</div>
                    <div className="p-1">48.5</div>
                    <div className="p-1">0.28</div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 text-[13px]">
              <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2">
                <h5 className="text-[12px] font-semibold text-[#64748B]">
                  Linked Entities
                </h5>
                <div className="space-y-1.5 text-[12px]">
                  {doc.customerName && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" /> Customer
                      </span>
                      <span className="font-medium text-[#172033] dark:text-slate-100 truncate">
                        {doc.customerName}
                      </span>
                    </div>
                  )}
                  {doc.jobNumber && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5" /> Job
                      </span>
                      <Link
                        href={`/operations/jobs/${doc.jobId || doc.jobNumber}`}
                        className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline flex items-center gap-0.5"
                      >
                        {doc.jobNumber} <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                  {doc.shipmentNumber && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1">
                        <Ship className="w-3.5 h-3.5" /> Shipment
                      </span>
                      <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                        {doc.shipmentNumber}
                      </span>
                    </div>
                  )}
                  {doc.containerNumber && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1">
                        <Boxes className="w-3.5 h-3.5" /> Container
                      </span>
                      <Link
                        href={`/operations/containers/${doc.containerId || doc.containerNumber}`}
                        className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline flex items-center gap-0.5"
                      >
                        {doc.containerNumber} <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2 text-[12px]">
                <h5 className="font-semibold text-[#64748B]">Verification</h5>
                <p className="text-[#172033] dark:text-slate-200">
                  Status: <strong>{doc.verificationStatus}</strong>
                </p>
                {doc.verifiedBy && (
                  <p className="text-[#64748B]">
                    Verified by {doc.verifiedBy} ({doc.verifiedAt})
                  </p>
                )}
                {doc.rejectedBy && (
                  <div className="p-2 rounded bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 text-[#B91C1C] dark:text-red-300">
                    <p className="font-medium">Rejected by {doc.rejectedBy}</p>
                    <p>{doc.rejectionReason}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                {doc.verificationStatus !== "Verified" && (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    icon={ShieldCheck}
                    onClick={() => {
                      onClose();
                      openVerificationModal(doc);
                    }}
                  >
                    Review & Verify
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  icon={History}
                  onClick={() => {
                    onClose();
                    openReplaceModal(doc);
                  }}
                >
                  Upload New Version
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeViewTab === "versions" && (
          <div className="space-y-2">
            {doc.versions.map((ver) => (
              <div
                key={ver.version}
                className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 flex items-center justify-between text-[13px]"
              >
                <div>
                  <span className="font-medium text-[#172033] dark:text-slate-100 block">
                    v{ver.version} — {ver.fileName}
                  </span>
                  <span className="text-[12px] text-[#64748B]">
                    Uploaded by {ver.uploadedBy} on {ver.uploadedAt} • {formatBytes(ver.fileSize)}
                  </span>
                  {ver.changeNote && (
                    <p className="text-[12px] text-[#64748B] mt-0.5">{ver.changeNote}</p>
                  )}
                </div>
                <Button variant="outline" size="xs" icon={Download} onClick={handleDownload}>
                  Download v{ver.version}
                </Button>
              </div>
            ))}
          </div>
        )}

        {activeViewTab === "audit" && (
          <div className="space-y-2">
            {doc.activities.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-1 text-[13px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {act.title}
                  </span>
                  <span className="text-[12px] text-[#64748B]">{act.timestamp}</span>
                </div>
                <p className="text-[12px] text-[#64748B]">{act.description}</p>
                <span className="text-[11px] text-[#94A3B8] block">By {act.performedBy}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
