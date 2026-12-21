"use client";

import { Printer } from "lucide-react";

export function PrintButton({
  label = "Print / Save as PDF",
  outlined = false,
}: {
  label?: string;
  /** Match the bordered buttons it sits beside, rather than a text link. */
  outlined?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`flex items-center text-sm font-medium print:hidden ${
        outlined
          ? "gap-2 whitespace-nowrap rounded-lg border border-border bg-surface px-3 py-2 shadow-sm transition-colors hover:bg-background"
          : "gap-1.5 text-brand hover:text-brand-dark"
      }`}
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
