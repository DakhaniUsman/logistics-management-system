"use client";

import React, { useEffect, useState } from "react";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GSTContextBanner } from "@/components/finance/gst-context-banner";
import { useGSTStore } from "@/store/use-gst-store";
import { GSTProviderCallLog } from "@/types/gst";
import { PlugZap, ShieldCheck, RefreshCw, CheckCircle2, Lock } from "lucide-react";

interface ProviderInfo {
  providerName: string;
  environment: string;
  adapterType: string;
  credentialsPresent: boolean;
  isSimulated: boolean;
  callLogs: GSTProviderCallLog[];
}

export default function GSTIntegrationsPage() {
  const { providerLogs } = useGSTStore();
  const [info, setInfo] = useState<ProviderInfo | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/gst/provider");
      const json = await resp.json();
      setInfo(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const combinedLogs = [...providerLogs, ...(info?.callLogs || [])].slice(0, 20);

  return (
    <PageContainer>
      <PageHeader
        title="GSP / Government GST API Integration Readiness"
        subtitle="Server-side GSTProvider adapter layer separating DEMO simulation, SANDBOX, and PRODUCTION GSP connectivity."
        breadcrumbs={[{ label: "Finance & GST", href: "/finance" }, { label: "API Integrations" }]}
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} isLoading={loading} onClick={loadStatus}>
            Refresh Adapter Status
          </Button>
        }
      />

      <GSTContextBanner />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2 border-l-4 border-l-[#2563EB]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[14px] text-[#172033] dark:text-slate-100">
              ManualGSTProvider
            </span>
            <Badge variant="success">ACTIVE ({info?.environment || "DEMO"})</Badge>
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Executes offline format verification, local DEMO IRN simulation, pre-retry status lookups, and DEMO E-Way Bill lifecycle locally without calling external portals.
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[14px] text-[#172033] dark:text-slate-100">
              GSPGSTProvider
            </span>
            <Badge variant="default">INTERFACE READY</Badge>
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Pluggable server-only GSP adapter (`SANDBOX` / `PRODUCTION`). Credentials stay in server env (`GST_GSP_CLIENT_ID`, `GST_GSP_CLIENT_SECRET`) — never exposed in browser bundles.
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[14px] text-[#172033] dark:text-slate-100">
              DirectGSTProvider
            </span>
            <Badge variant="default">INTERFACE READY</Badge>
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Ready for direct NIC IRP / GSTN taxpayer API onboarding while preserving identical invoicing, tax math, and UI workflows.
          </p>
        </Card>
      </div>

      <Card className="p-5 space-y-3 text-[13px]">
        <h2 className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#2563EB] dark:text-blue-400" /> Security, Idempotency & Safe Timeout Policy
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
          <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
            <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> Server-Only Credentials
            </span>
            <p className="text-[#64748B] dark:text-slate-400">
              Server credentials configured: <strong>{info?.credentialsPresent ? "Yes" : "Not configured (DEMO Mode)"}</strong>. No GST portal passwords or tokens exist in client stores.
            </p>
          </div>
          <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
            <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Status-First Retry Guard
            </span>
            <p className="text-[#64748B] dark:text-slate-400">
              <code>generateIrn()</code> always checks <code>getIrnByDoc()</code> first using document keys and idempotency keys before submitting a new registration request.
            </p>
          </div>
          <div className="p-3 rounded bg-[#F8FAFC] dark:bg-slate-950/40 border border-[#E2E8F0] dark:border-slate-800 space-y-1">
            <span className="font-semibold text-[#172033] dark:text-slate-100 flex items-center gap-1.5">
              <PlugZap className="w-3.5 h-3.5 text-[#B45309]" /> Zero UI Rewrite Needed
            </span>
            <p className="text-[#64748B] dark:text-slate-400">
              All UI workflows call <code>/api/gst/provider</code> uniformly through <code>GSTProvider</code>.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
          Server Provider Request / Response Log ({combinedLogs.length})
        </h2>
        {combinedLogs.length > 0 ? (
          <div className="overflow-x-auto border border-[#E2E8F0] dark:border-slate-800 rounded-md">
            <table className="w-full text-left text-[12px] logistics-table">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 text-[#64748B] dark:text-slate-400 border-b border-[#E2E8F0] dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Operation</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Idempotency Key</th>
                  <th className="py-2 px-3">Request / Response Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {combinedLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 px-3 font-mono text-[11px]">{log.timestamp}</td>
                    <td className="py-2 px-3 font-mono font-semibold">{log.operation}</td>
                    <td className="py-2 px-3">
                      <Badge variant={log.status === "FAILED" ? "danger" : log.status === "STATUS_CHECKED_BEFORE_RETRY" ? "warning" : "success"}>
                        {log.status}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px]">{log.idempotencyKey}</td>
                    <td className="py-2 px-3 text-[#64748B] dark:text-slate-400">
                      <span className="block">{log.requestSummary}</span>
                      <span className="block text-[#172033] dark:text-slate-200">{log.responseSummary}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[13px] text-[#64748B] dark:text-slate-400">
            No provider API calls recorded in this session yet. Verify a GSTIN, generate a DEMO IRN, or create a DEMO E-Way Bill to see adapter logs.
          </p>
        )}
      </Card>
    </PageContainer>
  );
}
