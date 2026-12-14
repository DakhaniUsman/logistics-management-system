import React from "react";
import Link from "next/link";
import { StatsCard, StatsCardProps } from "./stats-card";

export interface MetricCardProps extends StatsCardProps {
  href?: string;
}

export function MetricCard({ href, ...props }: MetricCardProps) {
  if (href) {
    return (
      <Link href={href} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 rounded-lg">
        <StatsCard {...props} className="h-full hover:border-[#2563EB]/50 transition-colors" />
      </Link>
    );
  }
  return <StatsCard {...props} />;
}
