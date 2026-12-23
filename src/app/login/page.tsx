import Link from "next/link";
import { AUTH_BUTTON, AuthCard, AuthField } from "@/components/auth-card";
import { SubmitButton } from "@/components/submit-button";
import { requestPasswordReset, signIn, signUp } from "./actions";

const NOTICES: Record<string, string> = {
  "reset-sent":
    "If there's an account for that email, a link to set a new password is on its way. Check your spam folder too.",
  deleted: "Your account has been deleted.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode = params.mode === "signup" || params.mode === "forgot" ? params.mode : "signin";
  const error = typeof params.error === "string" ? params.error : null;
  const notice = typeof params.notice === "string" ? NOTICES[params.notice] : null;

  return (
    <AuthCard error={error} notice={notice}>
      {mode === "signin" && (
        <form action={signIn} className="space-y-4">
          <AuthField label="Email" name="email" type="email" autoComplete="email" required />
          <div>
            <AuthField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <Link
              href="/login?mode=forgot"
              className="mt-2 inline-block text-sm font-medium text-brand"
            >
              Forgotten your password?
            </Link>
          </div>
          <SubmitButton className={AUTH_BUTTON}>Sign in</SubmitButton>
        </form>
      )}

      {mode === "signup" && (
        <form action={signUp} className="space-y-4">
          <AuthField label="Your name" name="displayName" type="text" autoComplete="name" required />
          <AuthField label="Email" name="email" type="email" autoComplete="email" required />
          <AuthField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
          />
          <AuthField
            label="Household invite code (optional)"
            name="inviteCode"
            type="text"
            placeholder="Leave blank to start a new household"
          />
          <SubmitButton className={AUTH_BUTTON}>Create account</SubmitButton>
        </form>
      )}

      {mode === "forgot" && (
        <form action={requestPasswordReset} className="space-y-4">
          <p className="text-sm text-muted">
            Enter your email and we&apos;ll send you a link to set a new password.
          </p>
          <AuthField label="Email" name="email" type="email" autoComplete="email" required />
          <SubmitButton className={AUTH_BUTTON}>Send the link</SubmitButton>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-muted">
        {mode === "signin" ? "New here? " : mode === "signup" ? "Already have an account? " : ""}
        <Link
          href={mode === "signin" ? "/login?mode=signup" : "/login"}
          className="font-medium text-brand"
        >
          {mode === "signin" ? "Create an account" : mode === "signup" ? "Sign in" : "Back to sign in"}
        </Link>
      </p>
    </AuthCard>
  );
}
