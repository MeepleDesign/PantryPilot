"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Sets a new password. The emailed link is only used up here, not when the
 * page opens, because some email providers open links to scan them.
 */
export async function setNewPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const tokenHash = String(formData.get("tokenHash") ?? "");
  const code = String(formData.get("code") ?? "");
  const supabase = await createClient();

  if (tokenHash || code) {
    const { error } = tokenHash
      ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash })
      : await supabase.auth.exchangeCodeForSession(code);
    if (error) redirect("/auth/reset?error=link");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const known = ["same_password", "weak_password"].includes(error.code ?? "");
    if (!known) console.error("Setting a new password failed", error.code, error.message);
    redirect(`/auth/reset?error=${known ? error.code : "failed"}`);
  }
  // Anyone who was signed in with the old password has to use the new one.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/dashboard");
}
