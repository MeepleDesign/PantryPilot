"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Archive,
  ShoppingCart,
  Snowflake,
  HeartPulse,
  ShieldCheck,
  Settings,
  User,
  CreditCard,
} from "lucide-react";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/recipes", label: "Recipes", icon: BookOpen },
  { href: "/planner", label: "Planner", icon: CalendarDays },
  { href: "/pantry", label: "Pantry", icon: Archive },
  { href: "/shopping-list", label: "Shopping", icon: ShoppingCart },
  { href: "/batches", label: "Batches", icon: Snowflake },
  { href: "/health", label: "Health", icon: HeartPulse },
];

export function Nav({
  householdName,
  expiringCount = 0,
  isAdmin = false,
}: {
  householdName: string;
  expiringCount?: number;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const items = isAdmin
    ? [...ITEMS, { href: "/admin/reports", label: "Admin", icon: ShieldCheck }]
    : ITEMS;
  // Mobile bottom nav only has room for 5 items; Batches and Health move
  // into the account menu on small screens instead of crowding the bar.
  const mobileItems = items.filter((item) => item.href !== "/batches" && item.href !== "/health");

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface px-4 py-6 md:flex print:hidden">
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-sm">
            <BrandMark className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">PantryNavigator</p>
            <p className="truncate text-xs text-muted leading-tight">{householdName}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            const badge = item.href === "/pantry" ? expiringCount : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand/10 text-brand-dark before:absolute before:-left-1 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-full before:bg-brand"
                    : "text-muted hover:bg-background hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {item.label}
                {badge > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-danger-foreground">
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface/95 shadow-[0_-2px_8px_rgba(0,0,0,0.04)] backdrop-blur md:hidden print:hidden">
        {mobileItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          const badge = item.href === "/pantry" ? expiringCount : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                active ? "text-brand-dark" : "text-muted"
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 2} />
                {badge > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-danger text-[9px] font-semibold text-danger-foreground">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

const EXTRA_SECTIONS = [
  { href: "/admin", label: "Admin", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/billing", label: "Billing", icon: CreditCard },
];

/**
 * Left side of the top bar: the brand mark on mobile (where the sidebar is
 * hidden) and a household / section breadcrumb on all sizes.
 */
export function TopBarTitle({ householdName }: { householdName: string }) {
  const pathname = usePathname();
  const section = [...ITEMS, ...EXTRA_SECTIONS].find((i) => pathname.startsWith(i.href));
  const Icon = section?.icon;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Link
        href="/dashboard"
        aria-label="PantryNavigator home"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground shadow-sm md:hidden"
      >
        <BrandMark className="h-6 w-6" />
      </Link>
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <span className="hidden truncate text-muted sm:inline">{householdName}</span>
        {section && (
          <>
            <span aria-hidden className="hidden text-border sm:inline">/</span>
            <span className="flex items-center gap-1.5 font-medium">
              {Icon && <Icon className="h-4 w-4 text-brand" />}
              {section.label}
            </span>
          </>
        )}
      </nav>
    </div>
  );
}
