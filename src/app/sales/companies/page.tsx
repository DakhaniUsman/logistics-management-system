"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CompaniesRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/sales/crm#crm-company-directory");
  }, [router]);
  return null;
}
