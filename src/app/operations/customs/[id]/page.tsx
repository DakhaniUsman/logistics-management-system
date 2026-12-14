"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { Timeline } from "@/components/ui/timeline";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/form";
import { LoadingState } from "@/components/ui/loading-state";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { ConfirmDialog } from "@/components/ui/confirmation-dialog";
import { DocumentCompletenessWidget } from "@/components/documents/document-completeness-widget";
import { CustomsDeclaration } from "@/types/customs";
import { useCustomsStore } from "@/store/use-customs-store";
import { CustomsFormModal } from "@/components/customs/customs-form-modal";
import { CustomsFilingModal } from "@/components/customs/customs-filing-modal";
import { DutyPaymentModal } from "@/components/customs/duty-payment-modal";
import { ExaminationModal } from "@/components/customs/examination-modal";
import { CustomsQueryModal } from "@/components/customs/customs-query-modal";
import {
  ArrowLeft,
  Send,
  CreditCard,
  Search,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Edit,
  FileText,
  History,
  ShieldCheck,
  Compass,
} from "lucide-react";

export default function CustomsDetailPage() {
  const params = useParams();
  const router = useRouter();
  const decId = params.id as string;

  const {
    declarations,
    getDeclarationById,
    isFormModalOpen,
    openFormModal,
    closeFormModal,
    isFilingModalOpen,
    openFilingModal,
    closeFilingModal,
    isDutyModalOpen,
    openDutyModal,
    closeDutyModal,
    isExaminationModalOpen,
    openExaminationModal,
    closeExaminationModal,
    isQueryModalOpen,
    openQueryModal,
    closeQueryModal,
    selectedDeclaration,
    clearDeclaration,
    releaseDeclaration,
    putOnHold,
    resumeProcessing,
  } = useCustomsStore();

  const [declaration, setDeclaration] = useState<CustomsDeclaration | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isReleaseConfirmOpen, setIsReleaseConfirmOpen] = useState(false);
  const [isHoldDialogOpen, setIsHoldDialogOpen] = useState(false);
  const [holdReasonInput, setHoldReasonInput] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const dec = await getDeclarationById(decId);
      setDeclaration(dec);
      setIsLoaded(true);
    };
    loadData();
  }, [decId, declarations, getDeclarationById]);

  const progressSteps = useMemo(() => {
    const s = declaration?.status || "Draft";
    const filed = ![
      "Draft",
      "Documents Pending",
      "Ready to File",
      "Cancelled",
    ].includes(s);
    const dutyPaid =
      declaration?.dutyPaymentStatus === "Paid" ||
      ["Duty Paid", "Cleared", "Released"].includes(s);
    const cleared = s === "Cleared" || s === "Released";
    const released = s === "Released";

    return [
      {
        id: "docs",
        label: "Documentation",
        status: filed ? ("completed" as const) : ("current" as const),
      },
      {
        id: "filing",
        label: s === "Query Raised" ? "Query Raised" : s === "On Hold" ? "On Hold" : "Filed & Assessment",
        status: dutyPaid
          ? ("completed" as const)
          : filed
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "duty",
        label: "Duty Payment",
        status: cleared
          ? ("completed" as const)
          : dutyPaid
          ? ("completed" as const)
          : filed
          ? ("current" as const)
          : ("upcoming" as const),
      },
      {
        id: "clearance",
        label: released ? "Released" : "Cleared & Released",
        status: released
          ? ("completed" as const)
          : cleared
          ? ("current" as const)
          : ("upcoming" as const),
      },
    ];
  }, [declaration?.status, declaration?.dutyPaymentStatus]);

  if (!isLoaded) {
    return (
      <PageContainer>
        <LoadingState message="Loading customs declaration..." />
      </PageContainer>
    );
  }

  if (!declaration) {
    return (
      <PageContainer>
        <EmptyState
          title="Declaration not found"
          description={`Customs declaration "${decId}" could not be located.`}
          actionLabel="Back to Customs"
          onAction={() => router.push("/operations/customs")}
        />
      </PageContainer>
    );
  }

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holdReasonInput.trim()) return;
    await putOnHold(declaration.id, holdReasonInput);
    setHoldReasonInput("");
    setIsHoldDialogOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title={`${declaration.declarationNumber} • ${declaration.customsType}`}
        subtitle={`${declaration.customsOffice} • Port: ${declaration.portOfEntry}`}
        statusBadge={
          <div className="flex items-center gap-2">
            <StatusBadge status={declaration.status} />
            <Badge variant="default">
              {declaration.customsType} ({declaration.direction})
            </Badge>
          </div>
        }
        breadcrumbs={[
          { label: "Operations", href: "/operations/jobs" },
          { label: "Customs", href: "/operations/customs" },
          { label: declaration.declarationNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowLeft}
              onClick={() => router.push("/operations/customs")}
            >
              Back
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Edit}
              onClick={() => openFormModal(declaration)}
            >
              Edit
            </Button>

            {["Draft", "Documents Pending", "Ready to File"].includes(
              declaration.status
            ) && (
              <Button
                variant="primary"
                size="sm"
                icon={Send}
                onClick={() => openFilingModal(declaration)}
              >
                File Declaration
              </Button>
            )}

            {(declaration.status === "Duty Pending" ||
              (declaration.dutyPaymentStatus === "Pending" &&
                declaration.totalPayable > 0)) && (
              <Button
                variant="primary"
                size="sm"
                icon={CreditCard}
                onClick={() => openDutyModal(declaration)}
              >
                Pay Duty
              </Button>
            )}

            {["Under Assessment", "Filed", "Examination Required"].includes(
              declaration.status
            ) && (
              <Button
                variant="outline"
                size="sm"
                icon={Search}
                onClick={() => openExaminationModal(declaration)}
              >
                Examination
              </Button>
            )}

            {declaration.status === "Query Raised" && (
              <Button
                variant="primary"
                size="sm"
                icon={AlertTriangle}
                onClick={() => openQueryModal(declaration)}
              >
                Respond to Query
              </Button>
            )}

            {(declaration.status === "Duty Paid" ||
              declaration.dutyPaymentStatus === "Paid") &&
              declaration.status !== "Cleared" &&
              declaration.status !== "Released" && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={CheckCircle2}
                  onClick={() => setIsClearConfirmOpen(true)}
                >
                  Mark Cleared
                </Button>
              )}

            {declaration.status === "Cleared" && (
              <Button
                variant="primary"
                size="sm"
                icon={CheckCircle2}
                onClick={() => setIsReleaseConfirmOpen(true)}
              >
                Release Cargo
              </Button>
            )}

            {declaration.status !== "On Hold" ? (
              <Button
                variant="outline"
                size="sm"
                icon={Lock}
                onClick={() => setIsHoldDialogOpen(true)}
              >
                Put On Hold
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                icon={CheckCircle2}
                onClick={() => resumeProcessing(declaration.id)}
              >
                Resume Processing
              </Button>
            )}
          </div>
        }
      />

      <Card className="p-4">
        <ProgressIndicator steps={progressSteps} />
      </Card>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview & Duty", icon: Compass },
          { id: "documents", label: "Documents", icon: FileText },
          { id: "examination", label: "Examination", icon: Search },
          {
            id: "queries",
            label: "Queries",
            count: declaration.queries.length,
            icon: AlertTriangle,
          },
          { id: "timeline", label: "Clearance Timeline", icon: ShieldCheck },
          {
            id: "activities",
            label: "Activity History",
            count: declaration.activities.length,
            icon: History,
          },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Declaration Details & Routing
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
                <div>
                  <span className="text-[12px] text-[#64748B] block">Declaration Type</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.customsType} ({declaration.direction})
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customs Office</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.customsOffice}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Clearing Broker</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.brokerName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Port of Entry</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.portOfEntry}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Port of Exit</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.portOfExit}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Trade Route</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.countryOfOrigin} → {declaration.countryOfDestination}
                  </span>
                </div>
              </div>

              {declaration.holdReason && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-900 text-[13px] text-[#B91C1C] dark:text-red-300">
                  <strong>On Hold Reason:</strong> {declaration.holdReason}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                  Valuation & Duty Assessment
                </h2>
                <Badge
                  variant={
                    declaration.dutyPaymentStatus === "Paid"
                      ? "success"
                      : declaration.dutyPaymentStatus === "Pending"
                      ? "warning"
                      : "default"
                  }
                >
                  Duty: {declaration.dutyPaymentStatus}
                </Badge>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-[13px]">
                <div className="flex justify-between py-2">
                  <span className="text-[#64748B]">Invoice Value</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.currency} {declaration.invoiceValue.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#64748B]">Freight & Insurance</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.currency}{" "}
                    {(
                      declaration.freightValue + declaration.insuranceValue
                    ).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2 font-medium">
                  <span className="text-[#172033] dark:text-slate-100">
                    Assessed Customs Value
                  </span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.currency} {declaration.customsValue.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#64748B]">Basic Duty + Tax</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.currency}{" "}
                    {(declaration.dutyAmount + declaration.taxAmount).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 font-semibold text-[14px]">
                  <span className="text-[#172033] dark:text-slate-100">Total Payable</span>
                  <span className="font-mono text-[#2563EB] dark:text-blue-400">
                    {declaration.currency} {declaration.totalPayable.toLocaleString()}
                  </span>
                </div>
              </div>
              {declaration.paymentReference && (
                <p className="text-[12px] text-[#15803D] dark:text-emerald-400 font-mono">
                  Challan Reference: {declaration.paymentReference} ({declaration.paymentDate})
                </p>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-5 space-y-3">
              <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
                Linked Entities
              </h2>
              <div className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Job Association</span>
                    <Link
                      href={`/operations/jobs/${declaration.jobId || declaration.jobNumber}`}
                      className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      {declaration.jobNumber}
                    </Link>
                  </div>
                  <Link href={`/operations/jobs/${declaration.jobId || declaration.jobNumber}`}>
                    <Button variant="outline" size="xs">
                      Open Job
                    </Button>
                  </Link>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Customer / Importer</span>
                  <span className="font-medium text-[#172033] dark:text-slate-100">
                    {declaration.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Shipment</span>
                  <Link
                    href={`/operations/shipments/${declaration.shipmentId}`}
                    className="font-mono font-medium text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    {declaration.shipmentNumber}
                  </Link>
                </div>
                {declaration.containerNumbers.length > 0 && (
                  <div>
                    <span className="text-[12px] text-[#64748B] block">Containers</span>
                    <span className="font-mono text-[#172033] dark:text-slate-100">
                      {declaration.containerNumbers.join(", ")}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-[12px] text-[#64748B] block">Filing Date</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.filingDate || "Not filed yet"}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[#64748B] block">Clearance Date</span>
                  <span className="font-mono text-[#172033] dark:text-slate-100">
                    {declaration.clearanceDate || "Pending"}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <DocumentCompletenessWidget jobId={declaration.jobId} />
      )}

      {activeTab === "examination" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Physical Examination
            </h2>
            <Button
              variant="primary"
              size="sm"
              icon={Search}
              onClick={() => openExaminationModal(declaration)}
            >
              Schedule / Record Result
            </Button>
          </div>

          {declaration.examination ? (
            <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div>
                <span className="text-[12px] text-[#64748B] block">Inspection Location</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {declaration.examination.examinationLocation}
                </span>
              </div>
              <div>
                <span className="text-[12px] text-[#64748B] block">Inspector</span>
                <span className="font-medium text-[#172033] dark:text-slate-100">
                  {declaration.examination.examinerName}
                </span>
              </div>
              <div>
                <span className="text-[12px] text-[#64748B] block">Examination Date</span>
                <span className="font-mono font-medium text-[#172033] dark:text-slate-100">
                  {declaration.examination.examinationDate}
                </span>
              </div>
              <div>
                <span className="text-[12px] text-[#64748B] block">Result</span>
                <Badge
                  variant={
                    declaration.examination.result === "Passed" ? "success" : "warning"
                  }
                >
                  {declaration.examination.result}
                </Badge>
              </div>
              {declaration.examination.remarks && (
                <div className="sm:col-span-2">
                  <span className="text-[12px] text-[#64748B] block">Inspector Remarks</span>
                  <p className="text-[#172033] dark:text-slate-200">
                    {declaration.examination.remarks}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No examination scheduled"
              description="Schedule physical inspection or record verification findings if requested by customs."
              actionLabel="Schedule Examination"
              onAction={() => openExaminationModal(declaration)}
            />
          )}
        </Card>
      )}

      {activeTab === "queries" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
              Customs Queries & Objections
            </h2>
            <Button
              variant="primary"
              size="sm"
              icon={AlertTriangle}
              onClick={() => openQueryModal(declaration)}
            >
              Manage Queries
            </Button>
          </div>

          {declaration.queries.length > 0 ? (
            <div className="space-y-3">
              {declaration.queries.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/40 space-y-2 text-[13px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#172033] dark:text-slate-100">
                      {q.queryNumber}: {q.title}
                    </span>
                    <StatusBadge
                      status={q.status === "Responded" ? "Verified" : "Pending"}
                    />
                  </div>
                  <p className="text-[#64748B] dark:text-slate-300">{q.description}</p>
                  {q.response && (
                    <div className="p-3 rounded-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-[12px] space-y-1">
                      <p className="font-medium text-[#2563EB] dark:text-blue-400">
                        Response by {q.respondedBy} ({q.respondedDate})
                      </p>
                      <p className="text-[#172033] dark:text-slate-200">{q.response}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No customs queries raised"
              description="Any customs assessment objections or clarification requests will appear here."
              actionLabel="Raise Query"
              onAction={() => openQueryModal(declaration)}
            />
          )}
        </Card>
      )}

      {activeTab === "timeline" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Clearance Milestones
          </h2>
          <Timeline
            events={declaration.milestones.map((m) => ({
              id: m.id,
              title: m.title,
              description: m.completedBy
                ? `Completed by ${m.completedBy}`
                : "Awaiting milestone completion",
              timestamp: m.timestamp || "Pending",
              completed: m.status === "Completed",
            }))}
          />
        </Card>
      )}

      {activeTab === "activities" && (
        <Card className="p-5 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#172033] dark:text-slate-100">
            Activity History
          </h2>
          <Timeline
            events={declaration.activities.map((act) => ({
              id: act.id,
              title: act.title,
              description: `${act.description} (by ${act.performedBy})`,
              timestamp: act.timestamp,
              completed: true,
            }))}
          />
        </Card>
      )}

      <ConfirmDialog
        isOpen={isClearConfirmOpen}
        onClose={() => setIsClearConfirmOpen(false)}
        onConfirm={async () => {
          await clearDeclaration(declaration.id);
          setIsClearConfirmOpen(false);
        }}
        title="Confirm Out-of-Charge Clearance"
        description={`Mark declaration ${declaration.declarationNumber} as Cleared by Customs?`}
        confirmText="Mark Cleared"
      />

      <ConfirmDialog
        isOpen={isReleaseConfirmOpen}
        onClose={() => setIsReleaseConfirmOpen(false)}
        onConfirm={async () => {
          await releaseDeclaration(declaration.id);
          setIsReleaseConfirmOpen(false);
        }}
        title="Release Cargo from Port"
        description={`Confirm final customs release for ${declaration.declarationNumber} so inland transport can proceed?`}
        confirmText="Release Cargo"
      />

      <Dialog
        isOpen={isHoldDialogOpen}
        onClose={() => setIsHoldDialogOpen(false)}
        title="Place Declaration On Hold"
        maxWidth="md"
      >
        <form onSubmit={handleHoldSubmit} className="space-y-4">
          <Textarea
            label="Hold Reason *"
            value={holdReasonInput}
            onChange={(e) => setHoldReasonInput(e.target.value)}
            placeholder="Specify customs hold notice or missing compliance reason..."
            required
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setIsHoldDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" size="sm" type="submit">
              Confirm Hold
            </Button>
          </div>
        </form>
      </Dialog>

      <CustomsFormModal
        isOpen={isFormModalOpen}
        onClose={closeFormModal}
        declaration={selectedDeclaration}
      />
      <CustomsFilingModal
        isOpen={isFilingModalOpen}
        onClose={closeFilingModal}
        declaration={selectedDeclaration}
      />
      <DutyPaymentModal
        isOpen={isDutyModalOpen}
        onClose={closeDutyModal}
        declaration={selectedDeclaration}
      />
      <ExaminationModal
        isOpen={isExaminationModalOpen}
        onClose={closeExaminationModal}
        declaration={selectedDeclaration}
      />
      <CustomsQueryModal
        isOpen={isQueryModalOpen}
        onClose={closeQueryModal}
        declaration={selectedDeclaration}
      />
    </PageContainer>
  );
}
