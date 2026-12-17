"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { revalidatePath } from "next/cache";

export async function updateHouseholdSettings(input: {
  name: string;
  region: string;
  cooking_machine: string;
  default_supermarket: string;
  household_size: number;
}) {
  const supabase = await createClient();
  const { household } = await getCurrentHousehold();

  const { error } = await supabase
    .from("households")
    .update({
      name: input.name,
      region: input.region,
      cooking_machine: input.cooking_machine,
      default_supermarket: input.default_supermarket,
      household_size: input.household_size,
    })
    .eq("id", household.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/recipes");
  revalidatePath("/shopping-list");
  revalidatePath("/shopping-list/spending");
  revalidatePath("/health");
}

export async function updateProfileSettings(input: {
  display_name: string;
  dietary_preference: string;
  units: string;
}) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: input.display_name,
      dietary_preference: input.dietary_preference,
      units: input.units,
    })
    .eq("user_id", auth.user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/shopping-list");
  revalidatePath("/shopping-list/spending");
}

/** A photo and an icon are mutually exclusive — setting one clears the other. */
export async function updateAvatarPhoto(avatarUrl: string | null) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl, avatar_emoji: null })
    .eq("user_id", auth.user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/profile", "layout");
}

export async function updateAvatarEmoji(emoji: string | null) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_emoji: emoji, avatar_url: null })
    .eq("user_id", auth.user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/profile", "layout");
}

export async function updateAvatarBackground(bg: string | null) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase.from("profiles").update({ avatar_bg: bg }).eq("user_id", auth.user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/profile", "layout");
}

export async function joinHousehold(code: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_household_by_code", { code });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}
