import { HeartPulse } from "lucide-react";
import { getWeeklyNutritionSummary } from "@/lib/actions/nutrition";
import { NutritionSummary } from "@/components/nutrition-summary";
import { PageHeader } from "@/components/page-header";
import { formatShortDate } from "@/lib/format-date";

export default async function HealthPage() {
  const summary = await getWeeklyNutritionSummary();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        icon={HeartPulse}
        title="Health"
        description={`${formatShortDate(summary.weekStart)} – ${formatShortDate(summary.weekEnd)}`}
      />

      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <NutritionSummary summary={summary} />
      </div>
    </div>
  );
}
