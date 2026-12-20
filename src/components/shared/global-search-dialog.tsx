"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ClipboardList,
  Ship,
  Building2,
  FileSpreadsheet,
  Container as ContainerIcon,
  FileText,
  Receipt,
  ArrowRight,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAppStore } from "@/store/use-app-store";
import { useJobStore } from "@/store/use-job-store";
import { useShipmentStore } from "@/store/use-shipment-store";
import { useCrmStore } from "@/store/use-crm-store";
import { useQuotationStore } from "@/store/use-quotation-store";
import { useContainerStore } from "@/store/use-container-store";
import { useDocumentStore } from "@/store/use-document-store";
import { useGSTStore } from "@/store/use-gst-store";

interface SearchResultItem {
  id: string;
  category: "Jobs" | "Shipments" | "Customers" | "Quotations" | "Containers" | "Documents" | "GST Invoices";
  title: string;
  subtitle: string;
  status?: string;
  href: string;
  icon: React.ElementType;
}

export function GlobalSearchDialog() {
  const router = useRouter();
  const pathname = usePathname();
  const { isGlobalSearchOpen, setGlobalSearchOpen } = useAppStore();
  const { jobs } = useJobStore();
  const { shipments } = useShipmentStore();
  const { customers } = useCrmStore();
  const { quotations } = useQuotationStore();
  const { containers } = useContainerStore();
  const { documents } = useDocumentStore();
  const { invoices, activeOrgId } = useGSTStore();

  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // Inside unified CRM workspace, Cmd/Ctrl+K focuses Global CRM Search Bar instead
        if (pathname === "/sales/crm") return;
        e.preventDefault();
        setGlobalSearchOpen(!isGlobalSearchOpen);
      }
      if (e.key === "Escape" && isGlobalSearchOpen) {
        setGlobalSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isGlobalSearchOpen, setGlobalSearchOpen, pathname]);

  if (!isGlobalSearchOpen) return null;

  const q = query.trim().toLowerCase();

  const results: SearchResultItem[] = [
    ...jobs
      .filter(
        (j) =>
          !q ||
          (j.jobNumber || j.jobNo || "").toLowerCase().includes(q) ||
          (j.customerName || "").toLowerCase().includes(q) ||
          (j.origin || "").toLowerCase().includes(q) ||
          (j.destination || "").toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((j) => ({
        id: `job-${j.id}`,
        category: "Jobs" as const,
        title: j.jobNumber || j.jobNo || j.id,
        subtitle: `${j.customerName} • ${(j.origin || "").split(" ")[0]} → ${(j.destination || "").split(" ")[0]}`,
        status: j.status,
        href: `/operations/jobs/${j.id}`,
        icon: ClipboardList,
      })),
    ...shipments
      .filter(
        (s) =>
          !q ||
          (s.shipmentNumber || "").toLowerCase().includes(q) ||
          (s.customerName || "").toLowerCase().includes(q) ||
          (s.origin || "").toLowerCase().includes(q) ||
          (s.destination || "").toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((s) => ({
        id: `shp-${s.id}`,
        category: "Shipments" as const,
        title: s.shipmentNumber || s.id,
        subtitle: `${s.customerName} • ${s.transportMode}`,
        status: s.status,
        href: `/operations/shipments/${s.id}`,
        icon: Ship,
      })),
    ...customers
      .filter(
        (c) =>
          !q ||
          c.companyName.toLowerCase().includes(q) ||
          c.customerNumber.toLowerCase().includes(q) ||
          (c.primaryContactName || "").toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((c) => ({
        id: `cus-${c.id}`,
        category: "Customers" as const,
        title: c.companyName,
        subtitle: `${c.customerNumber} • ${c.city}, ${c.country}`,
        status: c.status,
        href: `/sales/crm?tab=customers&profileType=Customer&profileId=${c.id}`,
        icon: Building2,
      })),
    ...quotations
      .filter(
        (qt) =>
          !q ||
          qt.quotationNumber.toLowerCase().includes(q) ||
          qt.customerName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((qt) => ({
        id: `qt-${qt.id}`,
        category: "Quotations" as const,
        title: qt.quotationNumber,
        subtitle: `${qt.customerName} • ${qt.origin} → ${qt.destination}`,
        status: qt.status,
        href: `/sales/quotations/${qt.id}`,
        icon: FileSpreadsheet,
      })),
    ...containers
      .filter(
        (c) =>
          !q ||
          c.containerNumber.toLowerCase().includes(q) ||
          (c.currentLocation || "").toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((c) => ({
        id: `cnt-${c.id}`,
        category: "Containers" as const,
        title: c.containerNumber,
        subtitle: `${c.containerSize} ${c.containerType} • ${c.currentLocation}`,
        status: c.status,
        href: `/operations/containers/${c.id}`,
        icon: ContainerIcon,
      })),
    ...documents
      .filter(
        (d) =>
          !q ||
          d.documentNumber.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          d.documentType.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((d) => ({
        id: `doc-${d.id}`,
        category: "Documents" as const,
        title: d.documentNumber,
        subtitle: `${d.title} • ${d.documentType}`,
        status: d.verificationStatus,
        href: `/documents/${d.id}`,
        icon: FileText,
      })),
    ...invoices
      .filter((inv) => inv.organizationId === activeOrgId)
      .filter(
        (inv) =>
          !q ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.counterpartyName.toLowerCase().includes(q) ||
          (inv.counterpartyGstin || "").toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((inv) => ({
        id: `gst-inv-${inv.id}`,
        category: "GST Invoices" as const,
        title: inv.invoiceNumber,
        subtitle: `${inv.direction} • ${inv.counterpartyName}`,
        status: inv.status,
        href: `/finance/invoices/${inv.id}`,
        icon: Receipt,
      })),
  ];

  const grouped = results.reduce<Record<string, SearchResultItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const handleSelect = (href: string) => {
    setGlobalSearchOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-slate-950/50 backdrop-blur-[6px] floq-overlay-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
      onClick={(e) => {
        if (e.target === e.currentTarget) setGlobalSearchOpen(false);
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg shadow-xl w-full max-w-2xl overflow-hidden">
        <div className="flex items-center px-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, shipments, customers, quotations, containers, documents..."
            className="w-full px-3 py-3.5 text-sm bg-transparent border-none outline-none text-[#172033] dark:text-slate-100 placeholder:text-[#94A3B8]"
          />
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(false)}
            className="p-1 rounded-md text-[#94A3B8] hover:text-[#172033] dark:hover:text-slate-200 transition-colors cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {Object.keys(grouped).length > 0 ? (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider mb-1.5 px-2">
                  {category} ({items.length})
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => handleSelect(item.href)}
                        className="w-full text-left flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300 shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-[13px] text-[#172033] dark:text-slate-100 block truncate">
                              {item.title}
                            </span>
                            <span className="text-[12px] text-[#64748B] dark:text-slate-400 block truncate">
                              {item.subtitle}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 ml-3">
                          {item.status && <StatusBadge status={item.status} showIcon={false} />}
                          <ArrowRight className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-blue-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-[13px] text-[#64748B]">
              No matching records found for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        <div className="px-4 py-2 bg-[#F8FAFC] dark:bg-slate-950/50 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-[12px] text-[#64748B]">
          <span>Select a record to open</span>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[11px] font-mono">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
