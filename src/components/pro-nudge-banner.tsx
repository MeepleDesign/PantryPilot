"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";

const STORAGE_KEY = "pantrynavigator:pro-nudge-dismissed-at";
const SNOOZE_DAYS = 14;

const PITCHES = [
  {
    title: "Snap a photo, skip the typing",
    body: "Pro scans a shelf, fridge or receipt and lists everything for you to review — no manual entry.",
  },
  {
    title: "Found a recipe online?",
    body: "Pro can pull a recipe straight from a photo of a cookbook page or handwritten card.",
  },
  {
    title: "Know where your grocery money goes",
    body: "Pro scans receipts automatically, so your spend tracking stays up to date with zero effort.",
  },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function ProNudgeBanner({ householdId }: { householdId: string }) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const dismissedAt = raw ? Number(raw) : 0;
      const snoozedUntil = dismissedAt + SNOOZE_DAYS * 24 * 60 * 60 * 1000;
      // Read-once localStorage check on mount, mirroring the hydration-safe
      // pattern used elsewhere for view-preference reads.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(Date.now() < snoozedUntil);
    } catch {
      setDismissed(false);
    }
  }, []);

  if (dismissed) return null;

  const pitch = PITCHES[hash(householdId) % PITCHES.length];

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setDismissed(true);
  }

  return (
    <div className="animate-fade-in-up relative mb-4 flex items-start gap-3 overflow-hidden rounded-xl border border-brand/30 bg-gradient-to-r from-brand/10 via-surface to-accent/10 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-surface text-brand shadow-sm">
        <Sparkles className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{pitch.title}</p>
        <p className="mt-0.5 text-xs text-muted">{pitch.body}</p>
        <Link
          href="/billing"
          className="mt-2 inline-flex rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground hover:bg-brand-dark"
        >
          Try Pro free for 7 days
        </Link>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 rounded-md p-1 text-muted hover:bg-background hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
