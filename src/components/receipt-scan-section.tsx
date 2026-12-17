"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ReceiptScanImport } from "@/components/receipt-scan-import";
import { ReceiptScanReview } from "@/components/receipt-scan-review";
import type { ExtractedReceiptScan } from "@/lib/actions/receipt-import";
import type { UnitSystem } from "@/lib/units";
import type { Region } from "@/lib/types";

export function ReceiptScanSection({
  unitSystem,
  region,
  isPro,
}: {
  unitSystem: UnitSystem;
  region: Region;
  isPro: boolean;
}) {
  const [scan, setScan] = useState<ExtractedReceiptScan | null>(null);
  const router = useRouter();

  function handleDone() {
    setScan(null);
    router.refresh();
  }

  if (!isPro) {
    return (
      <div className="mb-6 rounded-xl border border-dashed border-border bg-background p-4 text-center text-sm">
        <p className="mb-3 text-muted">
          AI receipt scanning is a Pro feature — snap a photo of a receipt and we&apos;ll log the
          items and spend for you.
        </p>
        <Link
          href="/billing"
          className="inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-brand-dark"
        >
          Upgrade to Pro
        </Link>
      </div>
    );
  }

  return (
    <>
      <ReceiptScanImport onScanned={setScan} />
      {scan && (
        <ReceiptScanReview scan={scan} unitSystem={unitSystem} region={region} onDone={handleDone} />
      )}
    </>
  );
}
