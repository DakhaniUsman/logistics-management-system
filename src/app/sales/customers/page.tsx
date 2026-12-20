"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CustomersRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/sales/crm#crm-company-directory");
  }, [router]);
  return null;
}
