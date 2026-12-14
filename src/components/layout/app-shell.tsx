"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { GlobalSearchDialog } from "@/components/shared/global-search-dialog";
import { Toaster } from "sonner";
import { useAppStore } from "@/store/use-app-store";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { isSidebarCollapsed, isDarkMode, setDarkMode } = useAppStore();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("floq-theme");
      if (saved === "dark" && !isDarkMode) {
        setDarkMode(true);
      } else if (saved === "light" && isDarkMode) {
        setDarkMode(false);
      } else {
        document.documentElement.classList.toggle("dark", isDarkMode);
      }
    } catch {
      document.documentElement.classList.toggle("dark", isDarkMode);
    }
  }, [setDarkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  const toastTheme = isDarkMode ? "dark" : "light";

  if (pathname === "/login") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#172033] dark:text-[#F8FAFC] flex flex-col">
        <Toaster position="top-right" richColors theme={toastTheme} />
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#172033] dark:text-[#F8FAFC] flex flex-col">
      <Toaster position="top-right" richColors theme={toastTheme} />
      <GlobalSearchDialog />
      <Sidebar />

      <div
        className={cn(
          "flex-1 flex flex-col min-w-0 transition-[padding] duration-200",
          isSidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-60"
        )}
      >
        <Topbar />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
