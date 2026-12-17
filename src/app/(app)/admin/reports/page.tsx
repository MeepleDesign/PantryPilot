import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { AdminReportsList, type AdminReportRow } from "@/components/admin-reports-list";
import { CollapsibleSection } from "@/components/collapsible-section";
import {
  PlatformStatsTiles,
  ClaudeApiUsage,
  TopSupermarkets,
  HouseholdsTable,
  CommunityRecipeStats,
} from "@/components/admin-platform-stats";
import { getAdminPlatformStats, getAdminHouseholdList } from "@/lib/actions/admin-stats";

export default async function AdminReportsPage() {
  const { profile } = await getCurrentHousehold();
  if (!profile.is_admin) {
    return (
      <div className="rounded-xl border border-dashed border-border">
        <EmptyState
          icon={Lock}
          title="You don't have access to this page"
          body="Admin tools are only available to PantryNavigator administrators."
          action={
            <Link
              href="/dashboard"
              className="text-sm font-medium text-brand hover:text-brand-dark"
            >
              Back to dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const supabase = await createClient();

  const [stats, households] = await Promise.all([
    getAdminPlatformStats(),
    getAdminHouseholdList(),
  ]);

  const { data: reports, error } = await supabase
    .from("community_recipe_reports")
    .select("id, recipe_id, reason, created_at")
    .eq("resolved", false)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const recipeIds = Array.from(new Set((reports ?? []).map((r) => r.recipe_id)));
  const { data: recipes } = recipeIds.length
    ? await supabase.from("recipes").select("id, name").in("id", recipeIds)
    : { data: [] };
  const recipeNames = Object.fromEntries((recipes ?? []).map((r) => [r.id, r.name]));

  const rows: AdminReportRow[] = (reports ?? []).map((r) => ({
    id: r.id,
    recipeId: r.recipe_id,
    recipeName: recipeNames[r.recipe_id] ?? "(recipe no longer available)",
    reason: r.reason,
    createdAt: r.created_at,
  }));

  return (
    <div>
      <PageHeader icon={ShieldCheck} title="Admin" />

      <CollapsibleSection title="Platform stats" subtitle="Users, households, spend" defaultOpen>
        <PlatformStatsTiles stats={stats} />
      </CollapsibleSection>

      <CollapsibleSection title="Claude API usage" subtitle="In-app AI feature usage">
        <ClaudeApiUsage stats={stats} />
      </CollapsibleSection>

      <CollapsibleSection title="Top supermarkets" subtitle="By tracked spend">
        <TopSupermarkets stats={stats} />
      </CollapsibleSection>

      <CollapsibleSection title="Households" subtitle={`${households.length} total`}>
        <HouseholdsTable households={households} />
      </CollapsibleSection>

      <CollapsibleSection
        title="Community recipes"
        subtitle={`${stats.community.total_recipes} shared · ${stats.community.total_imports} imported`}
      >
        <div className="space-y-4">
          <CommunityRecipeStats stats={stats.community} />
          <CollapsibleSection
            title="Reports"
            subtitle={`${rows.length} open report${rows.length === 1 ? "" : "s"}`}
          >
            <AdminReportsList reports={rows} />
          </CollapsibleSection>
        </div>
      </CollapsibleSection>
    </div>
  );
}
