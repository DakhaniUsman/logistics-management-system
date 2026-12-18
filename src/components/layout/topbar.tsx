"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Moon,
  Sun,
  Check,
  Building2,
  Settings,
} from "lucide-react";
import { useAppStore, ActiveRegion, REGION_CONFIGS } from "@/store/use-app-store";
import { cn } from "@/lib/utils";

const SEGMENT_LABELS: Record<string, string> = {
  sales: "Commercial",
  crm: "CRM",
  leads: "Leads",
  companies: "Companies",
  contacts: "Contacts",
  customers: "Customers",
  enquiries: "Enquiries",
  rates: "Rates",
  comparison: "Comparison",
  quotations: "Quotations",
  builder: "Builder",
  activities: "Activities",
  tasks: "Follow-ups",
  operations: "Operations",
  jobs: "Jobs",
  shipments: "Shipments",
  bookings: "Bookings",
  containers: "Containers",
  transport: "Transport",
  customs: "Customs",
  delivery: "Delivery",
  pod: "POD Verification",
  create: "Create",
  warehouse: "Warehouse",
  locations: "Locations",
  grn: "GRN",
  inventory: "Inventory",
  picking: "Picking",
  packing: "Packing",
  dispatch: "Dispatch",
  documents: "Documents",
  center: "Document Center",
  verification: "Verification",
  requirements: "Requirements",
  templates: "Templates",
  finance: "Finance & GST",
  gstins: "GST Registrations",
  masters: "GST Masters",
  imports: "Import Center",
  invoices: "Invoices",
  notes: "Credit & Debit Notes",
  "e-invoices": "E-Invoices (DEMO)",
  "e-way-bills": "E-Way Bills",
  returns: "GST Returns",
  reconciliation: "GSTR-2B Reconciliation",
  reports: "Reports & Tax Payments",
  audit: "GST Audit Trail",
  integrations: "GSP & API Readiness",
  admin: "Administration",
  settings: "Settings",
};

const SEGMENT_HREFS: Record<string, string> = {
  sales: "/sales/crm",
  operations: "/operations/jobs",
  warehouse: "/warehouse/inventory",
  documents: "/documents/center",
  finance: "/finance",
  admin: "/admin/settings",
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    setMobileSidebarOpen,
    setGlobalSearchOpen,
    notifications,
    markNotificationAsRead,
    clearAllNotifications,
    currentOrg,
    user,
    isDarkMode,
    toggleDarkMode,
    activeRegion,
    setActiveRegion,
  } = useAppStore();

  const [openMenu, setOpenMenu] = useState<"region" | "notifications" | "user" | null>(null);
  const menusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout failed:", err);
      window.location.href = "/login";
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Build clean breadcrumb trail from current route
  const segments = pathname.split("/").filter(Boolean);
  const crumbs =
    segments.length === 0
      ? [{ label: "Overview", href: "/" }]
      : [
          { label: "Overview", href: "/" },
          ...segments.map((seg, idx) => {
            const fullPath = "/" + segments.slice(0, idx + 1).join("/");
            const mappedHref = idx === 0 && SEGMENT_HREFS[seg] ? SEGMENT_HREFS[seg] : fullPath;
            return {
              label: SEGMENT_LABELS[seg] || decodeURIComponent(seg),
              href: mappedHref,
            };
          }),
        ];

  const userInitials = user.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join("");

  return (
    <header className="h-14 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu Trigger + Breadcrumb Navigation */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="p-2 -ml-2 rounded-md text-[#64748B] hover:text-[#172033] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0 overflow-hidden">
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />}
                {isLast ? (
                  <span className="font-semibold text-[#172033] dark:text-slate-100 truncate">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="hidden sm:inline text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-200 transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right: Global Search, Branch Switcher, Theme, Notifications, Profile */}
      <div ref={menusRef} className="flex items-center gap-2 shrink-0">
        {/* Global Search */}
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[13px] text-[#64748B] dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600 transition-colors sm:w-56 md:w-64 justify-between cursor-pointer"
          aria-label="Open global search"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            <span className="hidden sm:inline truncate">Search...</span>
          </div>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[11px] font-mono text-[#64748B] dark:text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Organization / Branch Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "region" ? null : "region")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[13px] font-medium text-[#172033] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Switch branch or region"
          >
            <Building2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            <span className="hidden md:inline truncate max-w-[130px]">{currentOrg.branch}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
          </button>

          {openMenu === "region" && (
            <div className="absolute right-0 mt-1.5 w-68 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-lg z-50 p-1.5 text-[13px]">
              <div className="px-2.5 py-1.5 border-b border-[#E2E8F0] dark:border-slate-800 mb-1">
                <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider block">
                  Operations Branch
                </span>
              </div>

              {(["chennai", "mumbai", "all"] as ActiveRegion[]).map((regionKey) => {
                const cfg = REGION_CONFIGS[regionKey];
                const isSelected = activeRegion === regionKey;
                return (
                  <button
                    key={regionKey}
                    type="button"
                    onClick={() => {
                      setActiveRegion(regionKey, true);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      "w-full text-left px-2.5 py-2 rounded-md flex items-center justify-between transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[#EFF6FF] dark:bg-blue-950/50 text-[#2563EB] dark:text-blue-400 font-semibold"
                        : "text-[#172033] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                    )}
                  >
                    <div className="min-w-0 pr-2">
                      <span className="block truncate">{cfg.branch}</span>
                      <span className="block text-[11px] text-[#64748B] dark:text-slate-400 truncate font-normal">
                        {cfg.primaryPort}
                      </span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#2563EB] shrink-0" />}
                  </button>
                );
              })}

              <div className="pt-1 mt-1 border-t border-[#E2E8F0] dark:border-slate-800">
                <Link
                  href="/admin/settings"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[#64748B] dark:text-slate-300 hover:text-[#172033] dark:hover:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[12px] font-medium"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Branch & EDI Settings</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
            className="p-2 rounded-md text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors relative cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2563EB]" />
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-lg z-50 p-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0] dark:border-slate-800">
                <span className="font-semibold text-[13px] text-[#172033] dark:text-slate-100">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </span>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllNotifications}
                    className="text-[12px] text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-1.5 pt-2.5 max-h-72 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => markNotificationAsRead(n.id)}
                      className={cn(
                        "w-full text-left flex items-start gap-2.5 p-2.5 rounded-md text-[12px] transition-colors border cursor-pointer",
                        n.read
                          ? "bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 opacity-65"
                          : "bg-[#F8FAFC] dark:bg-slate-800/60 border-[#E2E8F0] dark:border-slate-700"
                      )}
                    >
                      {n.type === "warning" && <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />}
                      {n.type === "success" && <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />}
                      {n.type === "danger" && <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />}
                      {n.type === "info" && <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#172033] dark:text-slate-100">{n.title}</p>
                        <p className="text-[#64748B] dark:text-slate-400 mt-0.5">{n.message}</p>
                        <span className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 block">{n.timestamp}</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-[13px] text-[#64748B] text-center py-6">No pending notifications.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleDarkMode}
          className="p-2 rounded-md text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "user" ? null : "user")}
            className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-md hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="User menu"
          >
            <div className="w-7 h-7 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-semibold text-xs shrink-0">
              {userInitials}
            </div>
            <div className="hidden lg:block text-left">
              <span className="block text-[13px] font-medium text-[#172033] dark:text-slate-100 leading-tight">
                {user.name}
              </span>
              <span className="block text-[11px] text-[#64748B] dark:text-slate-400 leading-tight">
                {user.role}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] hidden sm:block" />
          </button>

          {openMenu === "user" && (
            <div className="absolute right-0 mt-1.5 w-56 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-lg z-50 p-1.5 text-[13px] space-y-0.5">
              <div className="px-2.5 py-2 border-b border-[#E2E8F0] dark:border-slate-800 mb-1">
                <p className="font-semibold text-[#172033] dark:text-slate-100">{user.name}</p>
                <p className="text-[#64748B] dark:text-slate-400 text-[12px] truncate">{user.email}</p>
              </div>
              <Link
                href="/admin/settings"
                onClick={() => setOpenMenu(null)}
                className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#172033] dark:text-slate-200 flex items-center gap-2"
              >
                <Settings className="w-4 h-4 text-[#64748B]" />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#FEF2F2] dark:hover:bg-rose-950/30 text-[#B91C1C] dark:text-rose-400 flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
