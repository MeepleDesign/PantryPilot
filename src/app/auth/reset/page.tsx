import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_BUTTON, AuthCard, AuthField } from "@/components/auth-card";
import { SubmitButton } from "@/components/submit-button";
import { createClient } from "@/lib/supabase/server";
import { setNewPassword } from "./actions";

export const metadata: Metadata = { title: "Set a new password", referrer: "no-referrer" };

const ERRORS: Record<string, string> = {
  same_password: "That's your current password. Please choose a different one.",
  weak_password: "That password is too easy to guess. Please choose a longer one.",
  failed: "We couldn't save your new password. Please try again.",
};

const LINK_ERROR = "This link has expired or has already been used. Please ask for a new one.";

export default async function ResetPasswordPage({ searchParams }: PageProps<"/auth/reset">) {
  const params = await searchParams;
  const text = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const tokenHash = text("token_hash");
  const code = text("code");

  // With a link already used but the password refused, they're signed in and can try again.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const canSet = text("error") !== "link" && Boolean(tokenHash || code || data.user);

  if (!canSet) {
    return (
      <AuthCard error={LINK_ERROR}>
        <Link href="/login?mode=forgot" className={`flex ${AUTH_BUTTON}`}>
          Send a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard error={ERRORS[text("error")]}>
      <form action={setNewPassword} className="space-y-4">
        <input type="hidden" name="tokenHash" value={tokenHash} />
        <input type="hidden" name="code" value={code} />
        <AuthField
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
        />
        <SubmitButton className={AUTH_BUTTON}>Save and sign in</SubmitButton>
      </form>
    </AuthCard>
  );
}
