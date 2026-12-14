"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Home,
  Briefcase,
  ArrowLeft,
  Ship,
  Boxes,
  ShieldCheck,
  Truck,
  PackageCheck,
  FileQuestion,
} from "lucide-react";

export default function NotFound() {
  const quickLinks = [
    { title: "Jobs", href: "/operations/jobs", icon: Briefcase },
    { title: "Bookings", href: "/operations/bookings", icon: Ship },
    { title: "Containers", href: "/operations/containers", icon: Boxes },
    { title: "Customs", href: "/operations/customs", icon: ShieldCheck },
    { title: "Transport", href: "/operations/transport", icon: Truck },
    { title: "Delivery & POD", href: "/operations/delivery/pod", icon: PackageCheck },
  ];

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center py-10 px-4">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-6 sm:p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-[#64748B] flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[#172033] dark:text-white">
            Page not found
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            The requested route is unavailable or has moved. Return to the overview or open an operational module below.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => window.history.back()}
          >
            Go Back
          </Button>

          <Link href="/">
            <Button variant="primary" size="sm" icon={Home}>
              Dashboard
            </Button>
          </Link>
        </div>

        <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 text-left">
          <p className="text-[12px] font-medium text-[#64748B] mb-2.5">
            Quick navigation
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="p-2.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 transition-colors flex items-center gap-2"
                >
                  <Icon className="w-4 h-4 text-[#64748B] shrink-0" />
                  <span className="text-[13px] font-medium text-[#172033] dark:text-slate-200 truncate">
                    {link.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
