"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { deleteAccount } from "@/lib/actions/account";

export function DeleteAccount({
  ownHouseholds,
  sharedHouseholds,
  cancelsPlan,
  keepsPlan,
}: {
  /** Names of households only this person uses, which go with the account. */
  ownHouseholds: string[];
  sharedHouseholds: string[];
  cancelsPlan: boolean;
  /** A shared household has a paid plan, which carries on. */
  keepsPlan: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, formAction] = useActionState(deleteAccount, null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/10"
      >
        Delete my account
      </button>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <ul className="list-disc space-y-1.5 pl-5 text-sm">
        <li>Your profile, ratings and sign-in will be deleted.</li>
        {ownHouseholds.length > 0 && (
          <li>
            {ownHouseholds.join(" and ")} will be deleted, with its recipes, pantry, meal plans,
            shopping lists and receipts. That includes recipes you&apos;ve shared with the community.
          </li>
        )}
        {sharedHouseholds.length > 0 && (
          <li>
            {sharedHouseholds.join(" and ")} will stay for the other people in it, including
            anything you added.
          </li>
        )}
        {cancelsPlan && <li>Your Pro plan will be cancelled straight away, without a refund.</li>}
        {keepsPlan && (
          <li>
            The shared household&apos;s Pro plan will carry on and keep charging the same card. If
            that&apos;s yours, cancel it in Billing first.
          </li>
        )}
      </ul>
      <p className="text-sm font-medium">This can&apos;t be undone.</p>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Enter your password to confirm</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <SubmitButton className="gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Delete for good
        </SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-background"
        >
          Keep my account
        </button>
      </div>
    </form>
  );
}
