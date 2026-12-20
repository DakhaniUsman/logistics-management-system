"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { useAppStore, ActiveRegion, REGION_CONFIGS } from "@/store/use-app-store";
import { useCrmStore } from "@/store/use-crm-store";
import { useJobStore } from "@/store/use-job-store";
import { useWarehouseStore } from "@/store/use-warehouse-store";
import {
  Building2,
  Ship,
  Plane,
  Truck,
  CheckCircle2,
  RefreshCw,
  Shield,
  Database,
  ArrowRight,
  Users2,
  Boxes,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AdminSettingsPage() {
  const { activeRegion, setActiveRegion } = useAppStore();
  const { leads } = useCrmStore();
  const { jobs } = useJobStore();
  const { warehouses } = useWarehouseStore();

  const [activeTab, setActiveTab] = useState("datasets");

  const regions: {
    id: ActiveRegion;
    title: string;
    badge: string;
    tagline: string;
    primaryPort: string;
    airport: string;
    corridor: string;
    stats: { leads: string; jobs: string; shipments: string; warehouses: string };
  }[] = [
    {
      id: "chennai",
      title: "Chennai Operations Hub (HQ)",
      badge: "Primary Hub",
      tagline: "Coromandel Coast Gateway & South India Logistics Corridor",
      primaryPort: "Chennai Sea Port (Madras Port Trust)",
      airport: "MAA - Chennai International Air Cargo",
      corridor: "Sriperumbudur Auto SEZ • Oragadam • Guindy • Ambattur",
      stats: {
        leads: "15+ Leads",
        jobs: "5 Active Jobs",
        shipments: "2 Freight Legs",
        warehouses: "4 Facilities",
      },
    },
    {
      id: "mumbai",
      title: "Mumbai Regional Branch",
      badge: "Western Corridor",
      tagline: "JNPT Western Freight Corridor & Gateway Hub",
      primaryPort: "Jawaharlal Nehru Port Trust (JNPT)",
      airport: "BOM - Chhatrapati Shivaji Maharaj Cargo",
      corridor: "Bhiwandi Warehousing Hub • Panvel • Nhava Sheva",
      stats: {
        leads: "25+ Leads",
        jobs: "5 Active Jobs",
        shipments: "2 Shipments",
        warehouses: "2 Facilities",
      },
    },
    {
      id: "all",
      title: "Consolidated Multi-Hub (All Regions)",
      badge: "Pan-India View",
      tagline: "Unified Multi-Region Enterprise Overview",
      primaryPort: "Pan-India Gateways (Chennai Port, JNPT, Kattupalli)",
      airport: "Pan-India Air Cargo Hubs",
      corridor: "National Multi-Modal Freight Network",
      stats: {
        leads: "40+ Leads",
        jobs: "10 Combined Jobs",
        shipments: "All Shipments",
        warehouses: "6 Facilities",
      },
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Settings"
        subtitle="Manage active operational branches, regional datasets, organization details, and customs EDI ports."
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => {
              setActiveRegion(activeRegion, true);
              toast.success("Active branch data refreshed");
            }}
          >
            Refresh Data
          </Button>
        }
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "datasets", label: "Branches & Datasets", icon: Database },
          { id: "organization", label: "Organization Profile", icon: Building2 },
          { id: "customs", label: "Customs EDI Ports", icon: Shield },
        ]}
      />

      {activeTab === "datasets" && (
        <div className="space-y-6">
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[12px] font-medium text-[#64748B]">Active Operational Hub</span>
              <h2 className="text-[17px] font-semibold text-[#172033] dark:text-slate-100">
                {REGION_CONFIGS[activeRegion].name}
              </h2>
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                {REGION_CONFIGS[activeRegion].tagline}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[13px] font-semibold px-2.5 py-1 rounded bg-[#F1F5F9] dark:bg-slate-800 text-[#172033] dark:text-slate-200">
                {REGION_CONFIGS[activeRegion].code}
              </span>
              <StatusBadge status="Active" />
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {regions.map((region) => {
              const isSelected = activeRegion === region.id;
              return (
                <Card
                  key={region.id}
                  onClick={() => setActiveRegion(region.id, true)}
                  className={cn(
                    "p-5 cursor-pointer flex flex-col justify-between transition-colors",
                    isSelected
                      ? "border-[#2563EB] ring-1 ring-[#2563EB]"
                      : "hover:border-slate-300 dark:hover:border-slate-700"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] dark:bg-slate-800 text-[#64748B] dark:text-slate-300">
                        {region.badge}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#15803D] dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-semibold text-[#172033] dark:text-white">
                      {region.title}
                    </h3>
                    <p className="text-[13px] text-[#64748B] dark:text-slate-400 mt-1">
                      {region.tagline}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2 text-[12px] text-[#64748B] dark:text-slate-400">
                      <div className="flex items-start gap-2">
                        <Ship className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span><strong className="text-[#172033] dark:text-slate-200">Port:</strong> {region.primaryPort}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Plane className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span><strong className="text-[#172033] dark:text-slate-200">Air:</strong> {region.airport}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Truck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span><strong className="text-[#172033] dark:text-slate-200">Corridor:</strong> {region.corridor}</span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 bg-[#F8FAFC] dark:bg-slate-950/40 p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 text-[12px]">
                      <div>
                        <span className="text-[#64748B] dark:text-slate-400 block">Leads</span>
                        <span className="font-semibold text-[#172033] dark:text-slate-200">{region.stats.leads}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] dark:text-slate-400 block">Jobs</span>
                        <span className="font-semibold text-[#172033] dark:text-slate-200">{region.stats.jobs}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] dark:text-slate-400 block">Shipments</span>
                        <span className="font-semibold text-[#172033] dark:text-slate-200">{region.stats.shipments}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] dark:text-slate-400 block">Warehouses</span>
                        <span className="font-semibold text-[#172033] dark:text-slate-200">{region.stats.warehouses}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                    <Button
                      variant={isSelected ? "primary" : "outline"}
                      size="sm"
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveRegion(region.id, true);
                      }}
                    >
                      {isSelected ? "Selected" : "Switch to Branch"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className="p-5 space-y-3">
            <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
              Active Module Records
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Link href="/sales/crm?tab=leads" className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between text-[#64748B]">
                  <Users2 className="w-4 h-4" />
                  <span className="font-mono text-[13px] font-semibold text-[#172033] dark:text-slate-100">{leads.length}</span>
                </div>
                <span className="text-[13px] font-medium text-[#172033] dark:text-slate-200 mt-2 block">Leads</span>
              </Link>
              <Link href="/operations/jobs" className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between text-[#64748B]">
                  <Boxes className="w-4 h-4" />
                  <span className="font-mono text-[13px] font-semibold text-[#172033] dark:text-slate-100">{jobs.length}</span>
                </div>
                <span className="text-[13px] font-medium text-[#172033] dark:text-slate-200 mt-2 block">Jobs</span>
              </Link>
              <Link href="/operations/customs" className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between text-[#64748B]">
                  <Shield className="w-4 h-4" />
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <span className="text-[13px] font-medium text-[#172033] dark:text-slate-200 mt-2 block">Customs</span>
              </Link>
              <Link href="/warehouse/locations" className="p-3 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between text-[#64748B]">
                  <Building2 className="w-4 h-4" />
                  <span className="font-mono text-[13px] font-semibold text-[#172033] dark:text-slate-100">{warehouses.length}</span>
                </div>
                <span className="text-[13px] font-medium text-[#172033] dark:text-slate-200 mt-2 block">Warehouses</span>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "organization" && (
        <Card className="p-5">
          <CardHeader>
            <CardTitle>Organization & Branch Profile</CardTitle>
            <CardDescription>
              Billing entity, tax identifiers, and headquarters registration details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/40 space-y-1">
              <span className="text-[12px] font-medium text-[#64748B]">Primary Organization</span>
              <p className="font-semibold text-[#172033] dark:text-slate-100">Eclipse Logistics Ltd</p>
              <p className="text-[#64748B] dark:text-slate-400">CIN: U63090TN2026PLC098821 • GSTIN: 33AAACE9912K1Z9</p>
            </div>
            <div className="p-4 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/40 space-y-1">
              <span className="text-[12px] font-medium text-[#64748B]">Operational Headquarters</span>
              <p className="font-semibold text-[#172033] dark:text-slate-100">Chennai (HQ) • Southern Corridor</p>
              <p className="text-[#64748B] dark:text-slate-400">Eclipse Towers, Rajaji Salai, Port Gate 3, Chennai - 600001</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "customs" && (
        <Card className="p-5">
          <CardHeader>
            <CardTitle>Customs EDI & ICEGATE Ports</CardTitle>
            <CardDescription>
              Active Electronic Data Interchange (EDI) ports configured for statutory filings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { name: "Chennai Sea Port (INMAA1)", detail: "Madras Custom House, Rajaji Salai • Ocean Export & Import" },
              { name: "Kattupalli Port (INKAT1)", detail: "Adani Kattupalli Terminal • Container & Hazmat EDI" },
              { name: "Chennai Air Cargo Complex (INMAA4)", detail: "Meenambakkam International Airport • Air Express EDI" },
            ].map((port) => (
              <div
                key={port.name}
                className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-[13px] text-[#172033] dark:text-slate-100">{port.name}</p>
                  <p className="text-[12px] text-[#64748B] dark:text-slate-400">{port.detail}</p>
                </div>
                <StatusBadge status="Verified" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
