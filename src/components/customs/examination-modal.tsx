"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CustomsDeclaration } from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { Calendar, CheckCircle2 } from "lucide-react";

interface ExaminationModalProps {
  isOpen: boolean;
  onClose: () => void;
  declaration: CustomsDeclaration | null;
}

export function ExaminationModal({
  isOpen,
  onClose,
  declaration: dec,
}: ExaminationModalProps) {
  const { scheduleExamination, completeExamination } = useCustomsStore();

  const [mode, setMode] = useState<"schedule" | "result">("schedule");
  const [examDate, setExamDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [examLocation, setExamLocation] = useState(
    "JNPT Container Examination Shed #4"
  );
  const [examinerName, setExaminerName] = useState("Inspector V. K. Singh");
  const [result, setResult] = useState<"Passed" | "Issues Found">("Passed");
  const [remarks, setRemarks] = useState(
    "Physical seal integrity verified. Goods match invoice packing list."
  );

  if (!dec) return null;

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await scheduleExamination(dec.id, {
      date: examDate,
      location: examLocation,
      examiner: examinerName,
      remarks,
    });
    onClose();
  };

  const handleResultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completeExamination(dec.id, result, remarks);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Customs Examination: ${dec.declarationNumber}`}
      maxWidth="md"
    >
      <div className="space-y-4 text-[13px] pt-1">
        <div className="flex border-b border-[#E2E8F0] dark:border-slate-800 gap-4 font-medium">
          <button
            type="button"
            onClick={() => setMode("schedule")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              mode === "schedule"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Schedule Examination
          </button>
          <button
            type="button"
            onClick={() => setMode("result")}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              mode === "result"
                ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100"
            }`}
          >
            Record Result
          </button>
        </div>

        {mode === "schedule" ? (
          <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
            <Input
              type="date"
              label="Examination Date *"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
            <Input
              label="Examination Shed / Location *"
              value={examLocation}
              onChange={(e) => setExamLocation(e.target.value)}
              placeholder="e.g. JNPT Examination Yard Shed #4"
            />
            <Input
              label="Customs Inspector Name *"
              value={examinerName}
              onChange={(e) => setExaminerName(e.target.value)}
            />
            <Input
              label="Examination Instructions"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" icon={Calendar}>
                Schedule Examination
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResultSubmit} className="space-y-3.5">
            <Select
              label="Inspection Result *"
              value={result}
              onChange={(e) => setResult(e.target.value as "Passed" | "Issues Found")}
              options={[
                { label: "Passed — Goods match declaration", value: "Passed" },
                {
                  label: "Issues Found — Discrepancy observed",
                  value: "Issues Found",
                },
              ]}
            />
            <Input
              label="Inspection Remarks *"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter detailed inspection findings..."
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" icon={CheckCircle2}>
                Save Result
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
}
