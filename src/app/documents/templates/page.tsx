"use client";

import React from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, ArrowLeft } from "lucide-react";

const STANDARD_TEMPLATES = [
  {
    name: "Commercial Invoice",
    category: "Commercial",
    description: "Standardized seller/buyer declaration with HS codes, Incoterms, and value breakdown.",
  },
  {
    name: "Packing List",
    category: "Shipping",
    description: "Package counts, carton dimensions, net/gross weights, and container seal references.",
  },
  {
    name: "Shipping Instruction (SI)",
    category: "Shipping",
    description: "Carrier Bill of Lading / Air Waybill instruction template.",
  },
  {
    name: "Certificate of Origin",
    category: "Compliance",
    description: "Chamber of Commerce declaration format for customs tariff eligibility.",
  },
  {
    name: "Delivery Order",
    category: "Delivery",
    description: "Warehouse and consignee handover release authorization.",
  },
  {
    name: "Proof of Delivery (POD)",
    category: "Delivery",
    description: "Recipient sign-off form capturing received quantities and condition exceptions.",
  },
];

export default function DocumentTemplatesPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Document Templates"
        subtitle="Standardized trade document formats for automated PDF generation and electronic shipping instructions."
        breadcrumbs={[
          { label: "Documents", href: "/documents/center" },
          { label: "Templates" },
        ]}
        actions={
          <Link href="/documents/center">
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Back to Document Center
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {STANDARD_TEMPLATES.map((tpl) => (
          <Card key={tpl.name} className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <Badge variant="default">{tpl.category}</Badge>
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">
                  {tpl.name}
                </h3>
                <p className="text-[13px] text-[#64748B] mt-1">{tpl.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-slate-800 text-[12px]">
              <span className="text-[#64748B]">PDF Generation</span>
              <Badge variant="info">Scheduled Release</Badge>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
