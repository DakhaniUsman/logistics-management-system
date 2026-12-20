"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LeadsRedirectInner() {
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    const id = params.get("id");
    router.replace(
      id ? `/sales/crm?profileId=${id}#crm-pipeline` : "/sales/crm#crm-pipeline"
    );
  }, [router, params]);
  return null;
}

export default function LeadsRedirectPage() {
  return (
    <Suspense fallback={null}>
      <LeadsRedirectInner />
    </Suspense>
  );
}
