"use client";

import React from "react";
import { escapeRegExp } from "@/lib/crm/search-engine";

export function HighlightText({
  text,
  query,
}: {
  text?: string | null;
  query?: string;
}) {
  if (!text) return null;
  const trimmed = (query || "").trim();
  if (trimmed.length < 2) {
    return <>{text}</>;
  }

  const safePattern = escapeRegExp(trimmed);
  const regex = new RegExp(`(${safePattern})`, "gi");
  const parts = text.split(regex);

  if (parts.length === 1) {
    return <>{text}</>;
  }

  const lowerTarget = trimmed.toLowerCase();

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === lowerTarget ? (
          <mark
            key={idx}
            className="bg-[#FEF08A] dark:bg-amber-500/30 text-[#172033] dark:text-amber-100 px-0.5 rounded font-semibold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
