"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { useDocumentStore } from "@/store/use-document-store";
import {
  LayoutDashboard,
  Users2,
  UserPlus,
  Building2,
  Contact,
  Briefcase,
  FileQuestion,
  Calculator,
  FileSpreadsheet,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Ship,
  Anchor,
  Container as ContainerIcon,
  Truck,
  ShieldCheck,
  PackageCheck,
  MapPin,
  ClipboardCheck,
  Boxes,
  ListChecks,
  Package,
  Send,
  FolderOpen,
  FileCheck2,
  FileWarning,
  FileCode2,
  Landmark,
  Receipt,
  FileText,
  BadgePercent,
  QrCode,
  Route,
  FileBarChart2,
  GitCompare,
  UploadCloud,
  Database,
  History,
  PlugZap,
  Settings,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";

interface NavLinkItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badgeCount?: number;
}

interface NavGroup {
  id: string;
  label: string;
  collapsible: boolean;
  items: NavLinkItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const {
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileSidebarOpen,
    setMobileSidebarOpen,
    currentOrg,
  } = useAppStore();

  const { deliveries } = useDeliveryStore();
  const { documents } = useDocumentStore();

  const podPendingCount = deliveries.filter(
    (d) => d.status === "POD Pending" || d.podStatus === "Under Verification"
  ).length;

  const docPendingCount = documents.filter(
    (d) =>
      d.verificationStatus === "Not Reviewed" ||
      d.verificationStatus === "Under Review" ||
      d.status === "Pending Verification"
  ).length;

  const NAV_GROUPS: NavGroup[] = [
    {
      id: "overview",
      label: "OVERVIEW",
      collapsible: false,
      items: [{ title: "Dashboard", href: "/", icon: LayoutDashboard }],
    },
    {
      id: "commercial",
      label: "COMMERCIAL",
      collapsible: true,
      items: [
        { title: "CRM", href: "/sales/crm", icon: Users2 },
        { title: "Leads", href: "/sales/leads", icon: UserPlus },
        { title: "Companies", href: "/sales/companies", icon: Building2 },
        { title: "Contacts", href: "/sales/contacts", icon: Contact },
        { title: "Customers", href: "/sales/customers", icon: Briefcase },
        { title: "Enquiries", href: "/sales/enquiries", icon: FileQuestion },
        { title: "Rates", href: "/sales/rates", icon: Calculator },
        { title: "Quotations", href: "/sales/quotations", icon: FileSpreadsheet },
        { title: "Activities", href: "/sales/activities", icon: CalendarClock },
        { title: "Follow-ups", href: "/sales/tasks", icon: CheckSquare },
      ],
    },
    {
      id: "operations",
      label: "OPERATIONS",
      collapsible: true,
      items: [
        { title: "Jobs", href: "/operations/jobs", icon: ClipboardList },
        { title: "Shipments", href: "/operations/shipments", icon: Ship },
        { title: "Bookings", href: "/operations/bookings", icon: Anchor },
        { title: "Containers", href: "/operations/containers", icon: ContainerIcon },
        { title: "Transport", href: "/operations/transport", icon: Truck },
        { title: "Customs", href: "/operations/customs", icon: ShieldCheck },
        {
          title: "Delivery",
          href: "/operations/delivery",
          icon: PackageCheck,
          badgeCount: podPendingCount > 0 ? podPendingCount : undefined,
        },
      ],
    },
    {
      id: "warehouse",
      label: "WAREHOUSE",
      collapsible: true,
      items: [
        { title: "Locations", href: "/warehouse/locations", icon: MapPin },
        { title: "GRN", href: "/warehouse/grn", icon: ClipboardCheck },
        { title: "Inventory", href: "/warehouse/inventory", icon: Boxes },
        { title: "Picking", href: "/warehouse/picking", icon: ListChecks },
        { title: "Packing", href: "/warehouse/packing", icon: Package },
        { title: "Dispatch", href: "/warehouse/dispatch", icon: Send },
      ],
    },
    {
      id: "documents",
      label: "DOCUMENTS",
      collapsible: true,
      items: [
        { title: "Document Center", href: "/documents/center", icon: FolderOpen },
        {
          title: "Verification",
          href: "/documents/verification",
          icon: FileCheck2,
          badgeCount: docPendingCount > 0 ? docPendingCount : undefined,
        },
        { title: "Requirements", href: "/documents/requirements", icon: FileWarning },
        { title: "Templates", href: "/documents/templates", icon: FileCode2 },
      ],
    },
    {
      id: "finance",
      label: "FINANCE & GST",
      collapsible: true,
      items: [
        { title: "Finance Dashboard", href: "/finance", icon: Landmark },
        { title: "GST Registrations", href: "/finance/gstins", icon: ShieldCheck },
        { title: "GST Masters", href: "/finance/masters", icon: Database },
        { title: "Import Center", href: "/finance/imports", icon: UploadCloud },
        { title: "Invoices", href: "/finance/invoices", icon: Receipt },
        { title: "Credit / Debit Notes", href: "/finance/notes", icon: BadgePercent },
        { title: "E-Invoices (DEMO)", href: "/finance/e-invoices", icon: QrCode },
        { title: "E-Way Bills", href: "/finance/e-way-bills", icon: Route },
        { title: "GST Returns", href: "/finance/returns", icon: FileText },
        { title: "2B Reconciliation", href: "/finance/reconciliation", icon: GitCompare },
        { title: "Reports & Payments", href: "/finance/reports", icon: FileBarChart2 },
        { title: "Audit Trail", href: "/finance/audit", icon: History },
        { title: "API Integrations", href: "/finance/integrations", icon: PlugZap },
      ],
    },
  ];

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    commercial: true,
    operations: true,
    warehouse: false,
    documents: false,
    finance: true,
  });

  // Ensure the group matching the active route is expanded
  useEffect(() => {
    for (const group of NAV_GROUPS) {
      const matches = group.items.some((item) =>
        item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`)
      );
      if (matches && group.collapsible) {
        setOpenGroups((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }));
      }
    }
  }, [pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 bg-white dark:bg-slate-900 text-[#172033] dark:text-slate-100 flex flex-col border-r border-[#E2E8F0] dark:border-slate-800 transition-all duration-200",
          isSidebarCollapsed ? "w-[72px]" : "w-60",
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "h-14 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center shrink-0",
            isSidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Link
            href="/"
            onClick={() => setMobileSidebarOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
            title={isSidebarCollapsed ? "FLOQ Dashboard" : undefined}
          >
            <div className="w-8 h-8 rounded-md bg-[#2563EB] flex items-center justify-center text-white font-bold text-sm shrink-0">
              F
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-bold text-[15px] tracking-tight text-[#172033] dark:text-white block leading-tight">
                  FLOQ
                </span>
                <span className="block text-[11px] text-[#64748B] dark:text-slate-400 truncate leading-tight">
                  {currentOrg.branch}
                </span>
              </div>
            )}
          </Link>

          {!isSidebarCollapsed && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSidebarCollapse}
                className="hidden lg:flex p-1.5 rounded-md text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-md text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Expand toggle when collapsed */}
        {isSidebarCollapsed && (
          <div className="hidden lg:flex justify-center py-2 border-b border-[#E2E8F0] dark:border-slate-800">
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              className="p-1.5 rounded-md text-[#64748B] dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Scrollable Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {NAV_GROUPS.map((group) => {
            const isOpen = !group.collapsible || openGroups[group.id];

            return (
              <div key={group.id}>
                {!isSidebarCollapsed && (
                  group.collapsible ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between px-2 py-1 mb-1 text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider hover:text-[#172033] dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <span>{group.label}</span>
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ) : (
                    <div className="px-2 py-1 mb-1 text-[11px] font-semibold text-[#94A3B8] dark:text-slate-500 uppercase tracking-wider">
                      {group.label}
                    </div>
                  )
                )}

                {(isSidebarCollapsed || isOpen) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isRouteActive(item.href);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileSidebarOpen(false)}
                          title={isSidebarCollapsed ? item.title : undefined}
                          className={cn(
                            "flex items-center justify-between px-2.5 py-2 text-[13px] rounded-md transition-colors",
                            active
                              ? "bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 font-semibold"
                              : "text-[#64748B] dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-[#172033] dark:hover:text-white font-medium",
                            isSidebarCollapsed && "justify-center px-0"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={cn(
                                "w-4 h-4 shrink-0",
                                active ? "text-[#2563EB] dark:text-blue-400" : "text-[#64748B] dark:text-slate-400"
                              )}
                            />
                            {!isSidebarCollapsed && <span className="truncate">{item.title}</span>}
                          </div>
                          {!isSidebarCollapsed && item.badgeCount !== undefined && (
                            <span
                              className={cn(
                                "ml-2 px-1.5 py-0.5 text-[11px] font-medium rounded-full tabular-nums",
                                active
                                  ? "bg-[#2563EB] text-white"
                                  : "bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300"
                              )}
                            >
                              {item.badgeCount}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Settings Link */}
        <div className="p-2.5 border-t border-[#E2E8F0] dark:border-slate-800">
          <Link
            href="/admin/settings"
            onClick={() => setMobileSidebarOpen(false)}
            title={isSidebarCollapsed ? "Settings" : undefined}
            className={cn(
              "flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-md transition-colors",
              pathname.startsWith("/admin/settings")
                ? "bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 font-semibold"
                : "text-[#64748B] dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-[#172033] dark:hover:text-white font-medium",
              isSidebarCollapsed && "justify-center px-0"
            )}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span>Settings</span>}
          </Link>
        </div>
      </aside>
    </>
  );
}
