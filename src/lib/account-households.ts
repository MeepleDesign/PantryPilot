import type { SupabaseClient } from "@supabase/supabase-js";

export type AccountHousehold = {
  id: string;
  name: string;
  stripe_customer_id: string | null;
  plan_status: string;
  /** Someone else belongs to it too, so it outlives this account. */
  shared: boolean;
};

/** Every household the signed-in person belongs to, not only the one they're using. */
export async function getAccountHouseholds(
  supabase: SupabaseClient,
  userId: string,
): Promise<AccountHousehold[]> {
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, households(id, name, stripe_customer_id, plan_status)")
    .returns<{ user_id: string; households: Omit<AccountHousehold, "shared"> | null }[]>();
  if (error) throw new Error(error.message);

  const byId = new Map<string, AccountHousehold>();
  for (const { user_id, households } of data) {
    if (!households) continue;
    const known = byId.get(households.id);
    byId.set(households.id, {
      ...households,
      shared: (known?.shared ?? false) || user_id !== userId,
    });
  }
  return [...byId.values()];
}
