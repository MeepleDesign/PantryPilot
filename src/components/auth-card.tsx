import { BrandMark } from "@/components/brand-mark";
import { GroceriesIllustration } from "@/components/illustrations";

/** The page behind sign-in, sign-up and password reset: logo, then a card. */
export function AuthCard({
  error,
  notice,
  children,
}: {
  error?: string | null;
  notice?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-gradient-to-b from-brand/10 via-accent/5 to-transparent"
      />
      <div className="relative w-full max-w-sm">
        <GroceriesIllustration className="mx-auto mb-4 h-24 w-48" />
        <div className="mb-8 text-center">
          <h1 className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm">
              <BrandMark className="h-7 w-7" />
            </span>
            PantryNavigator
          </h1>
          <p className="mt-1 text-sm text-muted">
            Meal planning, pantry tracking and shopping lists for your household.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-md">
          {error && (
            <div role="alert" className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mb-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
              {notice}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

export const AUTH_BUTTON =
  "w-full justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-medium text-brand-foreground transition hover:bg-brand-dark";

export function AuthField({
  label,
  ...input
}: { label: string } & Omit<React.ComponentProps<"input">, "className">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <input
        {...input}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
    </label>
  );
}
