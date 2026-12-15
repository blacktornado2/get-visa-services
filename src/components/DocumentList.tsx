"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { InlineText } from "@/components/InlineText";

// How many documents a phone shows before "Show all". From md up every
// document is always visible and the toggle is hidden.
const MOBILE_VISIBLE = 6;

export function DocumentList({ documents }: { documents: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = documents.length > MOBILE_VISIBLE;

  return (
    <>
      <ul className="grid grid-cols-1 gap-y-3.5 sm:grid-cols-2 md:gap-x-10 md:gap-y-4">
        {documents.map((doc, i) => (
          <li
            key={doc}
            className={`items-center gap-3 text-sm ${
              !expanded && i >= MOBILE_VISIBLE ? "hidden md:flex" : "flex"
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10">
              <Check size={14} className="text-accent" />
            </span>
            <span className="text-foreground">
              <InlineText text={doc} />
            </span>
          </li>
        ))}
      </ul>

      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-btn border border-card-border py-2.5 text-sm font-semibold text-accent active:scale-[0.98] md:hidden"
        >
          {expanded ? "Show fewer" : `Show all ${documents.length} documents`}
          <ChevronDown size={16} className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
    </>
  );
}
