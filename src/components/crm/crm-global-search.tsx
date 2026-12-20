"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  X,
  Loader2,
  Users2,
  Building2,
  User,
  UserCheck,
  CheckSquare,
  MessageSquareText,
  Sparkles,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { useCrmStore } from "@/store/use-crm-store";
import { useAppStore } from "@/store/use-app-store";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { HighlightText } from "@/components/crm/highlight-text";
import {
  CrmSearchCategory,
  CrmSearchResponse,
  CrmSearchResultItem,
} from "@/lib/crm/search-engine";
import { CompanyWorkspaceSelection } from "@/components/crm/company-workspace-dialog";

const CATEGORY_ORDER: CrmSearchCategory[] = [
  "Leads",
  "Companies",
  "Contacts",
  "Customers",
  "Follow-ups",
  "Activities and Notes",
];

const CATEGORY_ICON: Record<CrmSearchCategory, React.ElementType> = {
  Leads: Users2,
  Companies: Building2,
  Contacts: User,
  Customers: UserCheck,
  "Follow-ups": CheckSquare,
  "Activities and Notes": MessageSquareText,
};

interface CrmGlobalSearchBarProps {
  onSelectTarget: (selection: CompanyWorkspaceSelection) => void;
}

export function CrmGlobalSearchBar({ onSelectTarget }: CrmGlobalSearchBarProps) {
  const { leads, companies, contacts, customers, followUps, activities, activeRegion } =
    useCrmStore();
  const { user } = useAppStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const syncSignatureRef = useRef<string>("");

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchResponse, setSearchResponse] = useState<CrmSearchResponse | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  // Sync persisted CRM records with backend search repository so user mutations remain searchable
  // both live and after browser refreshes.
  useEffect(() => {
    const signature = `${activeRegion}:${leads.length}:${companies.length}:${contacts.length}:${customers.length}:${followUps.length}:${activities.length}:${leads[0]?.updatedAt || ""}:${followUps[0]?.updatedAt || ""}:${activities[0]?.id || ""}`;
    if (syncSignatureRef.current === signature) return;
    syncSignatureRef.current = signature;

    fetch("/api/crm/search", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        region: activeRegion,
        actorRole: user.role,
        leads,
        companies,
        contacts,
        customers,
        followUps,
        activities,
      }),
    }).catch(() => {
      // Non-fatal sync warning; GET search continues against last synced index
    });
  }, [activeRegion, user.role, leads, companies, contacts, customers, followUps, activities]);

  // Ctrl + K / Cmd + K focus shortcut & Escape close inside CRM workspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        inputRef.current?.focus();
        inputRef.current?.select();
        setIsOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen]);

  // Close popover on click outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const applyQueryChange = (nextVal: string) => {
    setQuery(nextVal);
    const trimmedNext = nextVal.trim();
    if (trimmedNext.length < 2) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsLoading(false);
      setErrorMsg(null);
      setSearchResponse(null);
    } else {
      setIsLoading(true);
      setErrorMsg(null);
    }
  };

  // Debounced backend search (~300ms) with AbortController cancellation
  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return;
    }

    const timer = window.setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const params = new URLSearchParams({
          q: trimmed,
          region: activeRegion,
          limit: "6",
          actorRole: user.role || "",
          actorName: user.name || "",
        });
        const res = await fetch(`/api/crm/search?${params.toString()}`, {
          method: "GET",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Search failed (${res.status})`);
        }
        if (!controller.signal.aborted) {
          setSearchResponse({
            query: data.query,
            normalizedPhoneQuery: data.normalizedPhoneQuery,
            totalCount: data.totalCount,
            results: data.results,
            grouped: data.grouped,
          });
          setIsLoading(false);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMsg(err instanceof Error ? err.message : "Unable to search CRM records.");
        setIsLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, activeRegion, user.role, user.name, retryCounter]);

  const handleSelectItem = (item: CrmSearchResultItem) => {
    setIsOpen(false);
    onSelectTarget({
      companyId: item.target.companyId,
      initialTab: item.target.initialTab || "overview",
      highlightId: item.target.highlightId,
      highlightQuery: query.trim(),
    });
  };

  const quickSuggestions = [
    leads[0]?.companyName,
    leads[0]?.contactName,
    contacts[0]?.phone,
    "Ocean freight",
    "Quotation",
  ].filter((v): v is string => Boolean(v));

  const trimmed = query.trim();
  const hasMinChars = trimmed.length >= 2;

  return (
    <div ref={containerRef} className="relative z-30">
      {/* Prominent Unified Search Input */}
      <div
        className={`flex items-center gap-2.5 px-4 h-12 rounded-[14px] bg-white dark:bg-slate-900 border transition-all shadow-[0_2px_8px_rgba(15,23,42,0.04)] ${
          isOpen
            ? "border-[#2563EB] dark:border-blue-500 ring-2 ring-[#2563EB]/15 dark:ring-blue-500/20"
            : "border-[#E2E8F0] dark:border-slate-800 hover:border-[#CBD5E1] dark:hover:border-slate-700"
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 text-[#2563EB] dark:text-blue-400 animate-spin shrink-0" />
        ) : (
          <Search className="w-4 h-4 text-[#64748B] dark:text-slate-400 shrink-0" />
        )}

        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="crm-global-search-results"
          aria-label="Global CRM Search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            applyQueryChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder="Search leads, companies, contacts, phone numbers, conversations, notes..."
          className="flex-1 min-w-0 bg-transparent text-[14px] text-[#172033] dark:text-slate-100 placeholder:text-[#94A3B8] dark:placeholder:text-slate-500 focus:outline-none"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              applyQueryChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear CRM search"
            className="p-1 rounded-lg text-[#64748B] hover:text-[#172033] dark:text-slate-400 dark:hover:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B] dark:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 shrink-0">
          Ctrl + K
        </kbd>
      </div>

      {/* Results & Instant Suggestions Popover */}
      {isOpen && (
        <div
          id="crm-global-search-results"
          className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[16px] shadow-2xl overflow-hidden max-h-[65vh] flex flex-col"
        >
          {/* Case 1: Under 2 characters — Instant Suggestions */}
          {!hasMinChars && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-[12px] text-[#64748B] dark:text-slate-400">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                  Instant search suggestions
                </span>
                <span>Type at least 2 characters to search</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {quickSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      applyQueryChange(suggestion);
                      inputRef.current?.focus();
                    }}
                    className="px-2.5 py-1 rounded-[9px] text-[12px] font-medium bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-[#94A3B8] dark:text-slate-500">
                Matches partial names, formatted or unformatted phone numbers, GSTINs, follow-up descriptions, and meeting/call notes.
              </p>
            </div>
          )}

          {/* Case 2: Error State */}
          {hasMinChars && errorMsg && (
            <div className="p-6 text-center space-y-2.5">
              <AlertCircle className="w-6 h-6 text-[#B91C1C] dark:text-red-400 mx-auto" />
              <p className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setErrorMsg(null);
                  setRetryCounter((c) => c + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12px] font-medium bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400 hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry Search
              </button>
            </div>
          )}

          {/* Case 3: Loading first result */}
          {hasMinChars && !errorMsg && isLoading && !searchResponse && (
            <div className="p-8 text-center space-y-2">
              <Loader2 className="w-5 h-5 text-[#2563EB] dark:text-blue-400 animate-spin mx-auto" />
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                Searching leads, companies, contacts, follow-ups, and notes...
              </p>
            </div>
          )}

          {/* Case 4: Empty State */}
          {hasMinChars &&
            !errorMsg &&
            !isLoading &&
            searchResponse &&
            searchResponse.totalCount === 0 && (
              <div className="p-8 text-center space-y-2">
                <Search className="w-6 h-6 text-[#94A3B8] dark:text-slate-500 mx-auto" />
                <p className="text-[14px] font-semibold text-[#172033] dark:text-slate-100">
                  No matching records found.
                </p>
                <p className="text-[12px] text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
                  Try searching with another name, a phone number, a company name, or a different keyword from a meeting or follow-up note.
                </p>
              </div>
            )}

          {/* Case 5: Grouped Results */}
          {hasMinChars && !errorMsg && searchResponse && searchResponse.totalCount > 0 && (
            <>
              <div className="overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {CATEGORY_ORDER.map((category) => {
                  const items = searchResponse.grouped[category] || [];
                  if (items.length === 0) return null;
                  const Icon = CATEGORY_ICON[category];

                  return (
                    <div key={category} className="py-2">
                      <div className="px-4 py-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 bg-[#F8FAFC]/80 dark:bg-slate-800/40">
                        <span className="flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                          {category}
                        </span>
                        <span className="font-mono">{items.length}</span>
                      </div>

                      <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800/60">
                        {items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectItem(item)}
                            className="w-full px-4 py-2.5 text-left hover:bg-[#EFF6FF]/70 dark:hover:bg-slate-800/80 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[13px] font-semibold text-[#172033] dark:text-slate-100">
                                  <HighlightText text={item.primaryName} query={trimmed} />
                                </span>
                                {item.companyName && (
                                  <span className="text-[12px] text-[#64748B] dark:text-slate-400">
                                    • <HighlightText text={item.companyName} query={trimmed} />
                                  </span>
                                )}
                              </div>

                              {item.contactInfo && (
                                <p className="text-[11px] font-mono text-[#475569] dark:text-slate-300 truncate">
                                  <HighlightText text={item.contactInfo} query={trimmed} />
                                </p>
                              )}

                              {item.snippet && (
                                <p className="text-[12px] text-[#64748B] dark:text-slate-400 line-clamp-1">
                                  <HighlightText text={item.snippet} query={trimmed} />
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                              <Badge variant="default" size="sm">
                                {item.category}
                              </Badge>
                              <StatusBadge status={item.status} />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-2 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                <span>
                  Found {searchResponse.totalCount} matching record(s) across CRM
                </span>
                <span>Click any result to open full profile</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
