"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Document } from "@/types/document";
import { useDocumentStore } from "@/store/use-document-store";
import { Upload, History } from "lucide-react";

interface DocumentReplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
}

export function DocumentReplaceModal({
  isOpen,
  onClose,
  document: doc,
}: DocumentReplaceModalProps) {
  const { replaceDocument } = useDocumentStore();
  const [newFileName, setNewFileName] = useState("");
  const [reason, setReason] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  if (!doc) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setNewFileName(file.name);
    }
  };

  const handleReplaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName =
      newFileName.trim() ||
      `${doc.documentType.replace(/\s+/g, "_")}_v${doc.version + 1}.pdf`;

    await replaceDocument(
      doc.id,
      {
        fileName: finalName,
        fileType: finalName.split(".").pop()?.toUpperCase() || "PDF",
        fileSize: selectedFile ? selectedFile.size : 2500000,
        reason: reason.trim() || "Updated document revision.",
      },
      "Dakhani Usman"
    );

    setNewFileName("");
    setReason("");
    setSelectedFile(null);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Replace Document: ${doc.documentNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleReplaceSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/50 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
          <span className="text-[12px] text-[#64748B] block">Current Active Version</span>
          <span className="font-medium text-[#172033] dark:text-slate-100 block">
            {doc.fileName} (v{doc.version})
          </span>
          <span className="text-[12px] text-[#64748B] block">
            Uploaded by {doc.uploadedBy} on {doc.uploadedAt}
          </span>
        </div>

        <div className="p-4 border-2 border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-900/40 hover:border-[#2563EB] transition-colors text-center relative cursor-pointer">
          <input
            type="file"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <p className="font-medium text-[#172033] dark:text-slate-100">
              {selectedFile ? selectedFile.name : "Select replacement file"}
            </p>
            <p className="text-[12px] text-[#64748B]">
              New version will be v{doc.version + 1}
            </p>
          </div>
        </div>

        <Input
          label="Replacement File Name"
          value={newFileName}
          onChange={(e) => setNewFileName(e.target.value)}
          placeholder={`${doc.documentType.replace(/\s+/g, "_")}_v${doc.version + 1}.pdf`}
        />

        <Input
          label="Replacement Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Corrected consignee address and weight figures..."
        />

        <p className="text-[12px] text-[#64748B]">
          Previous version v{doc.version} remains archived in version history.
        </p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={History}>
            Upload v{doc.version + 1}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
