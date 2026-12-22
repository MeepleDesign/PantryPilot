"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { User, Settings, CreditCard, LogOut, Snowflake, HeartPulse } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { SubmitButton } from "@/components/submit-button";
import { AvatarGlyph } from "@/components/avatar-glyph";
import { getAvatarBackgroundCss } from "@/lib/avatar-backgrounds";

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AccountMenu({
  displayName,
  householdName,
  avatarUrl,
  avatarEmoji,
  avatarBg,
}: {
  displayName: string;
  householdName: string;
  avatarUrl?: string | null;
  avatarEmoji?: string | null;
  avatarBg?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand text-sm font-semibold text-brand-foreground shadow-sm transition-opacity hover:opacity-90"
        aria-label="Account menu"
        aria-expanded={open}
        style={{ background: avatarEmoji ? getAvatarBackgroundCss(avatarBg) : undefined }}
      >
        {avatarUrl ? (
          <Image src={avatarUrl} alt="" fill className="object-cover" unoptimized />
        ) : avatarEmoji ? (
          <AvatarGlyph value={avatarEmoji} className="h-full w-full text-lg" />
        ) : (
          initialsOf(displayName)
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-30 w-56 overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-xs text-muted">{householdName}</p>
          </div>
          <div className="py-1 md:hidden">
            <Link
              href="/batches"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-background"
            >
              <Snowflake className="h-4 w-4" strokeWidth={2} />
              Batches
            </Link>
            <Link
              href="/health"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-background"
            >
              <HeartPulse className="h-4 w-4" strokeWidth={2} />
              Health
            </Link>
          </div>
          <div className="border-t border-border py-1 md:border-t-0">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-background"
            >
              <User className="h-4 w-4" strokeWidth={2} />
              My Profile
            </Link>
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-background"
            >
              <Settings className="h-4 w-4" strokeWidth={2} />
              Settings
            </Link>
            <Link
              href="/billing"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-background"
            >
              <CreditCard className="h-4 w-4" strokeWidth={2} />
              Billing
            </Link>
          </div>
          <div className="border-t border-border py-1">
            <form action={signOut}>
              <SubmitButton
                icon={<LogOut className="h-4 w-4" strokeWidth={2} />}
                className="w-full gap-2.5 px-4 py-2 text-left text-sm text-danger hover:bg-danger/10"
              >
                Sign out
              </SubmitButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
