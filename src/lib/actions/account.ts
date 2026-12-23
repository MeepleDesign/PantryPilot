"use server";

import { redirect } from "next/navigation";
import { getAccountHouseholds } from "@/lib/account-households";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

const RECIPE_PHOTO_PATH = "/storage/v1/object/public/recipe-images/";

/** Removes the customer from Stripe, which also cancels any subscription at once. */
async function deleteStripeCustomer(customerId: string, householdId: string) {
  const stripe = getStripe();
  const customer = await stripe.customers.retrieve(customerId).catch((e) => {
    if (e?.code === "resource_missing") return null;
    throw e;
  });
  if (!customer || customer.deleted) return;
  // Members can edit their household's row, so don't trust the stored ID alone.
  if (customer.metadata.household_id !== householdId) {
    throw new Error("The billing account belongs to another household.");
  }
  await stripe.customers.del(customerId);
}

/** Permanently deletes the signed-in person's account. Returns a message if it couldn't. */
export async function deleteAccount(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) return "Please sign in again first.";
  const userId = auth.user.id;

  const { error: passwordError } = await supabase.auth.signInWithPassword({
    email: auth.user.email,
    password: String(formData.get("password") ?? ""),
  });
  if (passwordError) {
    return passwordError.status === 429
      ? "Too many attempts. Please wait a few minutes and try again."
      : "That password isn't right.";
  }

  // Billing goes first: a failure here must not leave someone paying for an
  // account they can no longer reach.
  try {
    for (const household of await getAccountHouseholds(supabase, userId)) {
      if (!household.shared && household.stripe_customer_id) {
        await deleteStripeCustomer(household.stripe_customer_id, household.id);
      }
    }
  } catch (e) {
    console.error("Account deletion stopped at billing", e);
    return "We couldn't cancel your subscription, so nothing was deleted. Please try again.";
  }

  const { data: unusedPhotos, error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("Account deletion failed", error.message);
    return "We couldn't delete your account. Please try again.";
  }

  // The account is gone by now, so a leftover file is logged, not shown.
  const photoPaths = (unusedPhotos as string[]).flatMap((url) => {
    const path = url.split(RECIPE_PHOTO_PATH)[1];
    return path ? [decodeURIComponent(path)] : [];
  });
  const avatars = supabase.storage.from("avatars");
  const { data: avatarFiles, error: listError } = await avatars.list(userId);
  const removals = await Promise.all([
    photoPaths.length ? supabase.storage.from("recipe-images").remove(photoPaths) : null,
    avatarFiles?.length ? avatars.remove(avatarFiles.map((f) => `${userId}/${f.name}`)) : null,
  ]);
  const storageError = listError ?? removals.find((r) => r?.error)?.error;
  if (storageError) console.error("Photos left after account deletion", storageError.message);

  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?notice=deleted");
}
