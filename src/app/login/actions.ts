"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/site-url";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }
  redirect("/dashboard");
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "");
  const inviteCode = String(formData.get("inviteCode") ?? "").trim();

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });

  if (error) {
    redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}`);
  }

  if (inviteCode) {
    await supabase.rpc("join_household_by_code", { code: inviteCode });
  }

  redirect("/dashboard");
}

/** Emails a link to /auth/reset. Says the same whether or not the account exists. */
export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(String(formData.get("email") ?? ""), {
    redirectTo: `${siteUrl}/auth/reset`,
  });

  if (error) {
    console.error("Password reset email failed", error.code, error.message);
    const message =
      error.status === 429
        ? "Too many emails have been requested. Please wait a few minutes and try again."
        : "We couldn't send the email. Please try again later.";
    redirect(`/login?mode=forgot&error=${encodeURIComponent(message)}`);
  }
  redirect("/login?notice=reset-sent");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
