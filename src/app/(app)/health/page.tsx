import { HeartPulse } from "lucide-react";
import { getWeeklyNutritionSummary } from "@/lib/actions/nutrition";
import { NutritionSummary } from "@/components/nutrition-summary";
import { formatShortDate } from "@/lib/format-date";

export default async function HealthPage() {
  const summary = await getWeeklyNutritionSummary();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
        <HeartPulse className="h-6 w-6 text-brand" />
        Health
      </h1>
      <p className="mb-6 text-sm text-muted">
        {formatShortDate(summary.weekStart)} – {formatShortDate(summary.weekEnd)}
      </p>

      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <NutritionSummary summary={summary} />
      </div>
    </div>
  );
}
