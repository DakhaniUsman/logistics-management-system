"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CustomsDeclaration } from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { useDocumentStore } from "@/store/use-document-store";
import { AlertTriangle, Send } from "lucide-react";
import { toast } from "sonner";

interface CustomsQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
  declaration: CustomsDeclaration | null;
}

export function CustomsQueryModal({
  isOpen,
  onClose,
  declaration: dec,
}: CustomsQueryModalProps) {
  const { raiseQuery, respondToQuery } = useCustomsStore();
  const { documents } = useDocumentStore();

  const [activeTab, setActiveTab] = useState<"respond" | "raise">("respond");
  const [queryTitle, setQueryTitle] = useState("");
  const [queryDesc, setQueryDesc] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Critical">("High");
  const [responseText, setResponseText] = useState("");
  const [selectedDocId, setSelectedDocId] = useState("");

  if (!dec) return null;

  const openQuery =
    dec.queries.find((q) => q.status === "Open" || q.status === "In Progress") ||
    dec.queries[0];

  const handleRaiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryTitle.trim()) {
      toast.error("Query title is required.");
      return;
    }
    await raiseQuery(dec.id, {
      title: queryTitle,
      description: queryDesc,
      priority,
    });
    setQueryTitle("");
    setQueryDesc("");
    onClose();
  };

  const handleResponseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!responseText.trim()) {
      toast.error("Response text is required.");
      return;
    }
    if (!openQuery) {
      toast.error("No active query found to respond to.");
      return;
    }
    await respondToQuery(dec.id, openQuery.id, responseText, selectedDocId || undefined);
    setResponseText("");
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Customs Queries: ${dec.declarationNumber}`}
      maxWidth="lg"
    >
      <div className="space-y-4 text-[13px] pt-1">
        <div className="flex border-b border-[#E2E8F0] dark:border-slate-800 gap-4 font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("respond")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "respond"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Respond to Query ({dec.queries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("raise")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "raise"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Raise New Query
          </button>
        </div>

        {activeTab === "respond" ? (
          openQuery ? (
            <form onSubmit={handleResponseSubmit} className="space-y-3.5">
              <div className="p-3.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {openQuery.queryNumber}: {openQuery.title}
                  </span>
                  <span className="text-[11px] font-medium">Priority: {openQuery.priority}</span>
                </div>
                <p className="text-[12px] opacity-90">{openQuery.description}</p>
                <span className="text-[11px] opacity-75 block">
                  Raised on {openQuery.raisedDate}
                </span>
              </div>

              <Input
                label="Response & Clarification *"
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Provide official explanation or compliance justification..."
              />

              <Select
                label="Attach Supporting Document (Optional)"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                options={[
                  { label: "None / No Document Attached", value: "" },
                  ...documents.map((d) => ({
                    label: `${d.documentNumber} - ${d.title} (${d.documentType})`,
                    value: d.id,
                  })),
                ]}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                <Button variant="outline" size="sm" type="button" onClick={onClose}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" icon={Send}>
                  Submit Response
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-[#64748B] py-6 text-center">
              No active open customs queries for this declaration.
            </p>
          )
        ) : (
          <form onSubmit={handleRaiseSubmit} className="space-y-3.5">
            <Input
              label="Query Title / Topic *"
              value={queryTitle}
              onChange={(e) => setQueryTitle(e.target.value)}
              placeholder="e.g. HS Code Classification Discrepancy"
            />

            <Select
              label="Query Priority"
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as "Low" | "Medium" | "High" | "Critical")
              }
              options={[
                { label: "Low", value: "Low" },
                { label: "Medium", value: "Medium" },
                { label: "High", value: "High" },
                { label: "Critical", value: "Critical" },
              ]}
            />

            <Input
              label="Authority Remarks / Requirements *"
              value={queryDesc}
              onChange={(e) => setQueryDesc(e.target.value)}
              placeholder="Enter exact details of query or requested document..."
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" icon={AlertTriangle}>
                Raise Query
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
}
