"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Give up after this long, in case a navigation ends without the URL changing. */
const MAX_WAIT_MS = 20000;

function linkFromClick(e: MouseEvent): HTMLAnchorElement | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const link = e.target instanceof Element ? e.target.closest("a") : null;
  if (!link?.href || (link.target && link.target !== "_self") || link.hasAttribute("download")) {
    return null;
  }
  const url = new URL(link.href);
  if (url.origin !== location.origin) return null;
  if (url.pathname === location.pathname && url.search === location.search) return null;
  return link;
}

/**
 * Shows that a tapped link is working until the next page appears: a bar
 * along the top of the screen, plus a pulse on the link itself (styled by
 * `a[data-navigating]` in globals.css). Listening on the document covers
 * every link in the app without each one having to opt in.
 *
 * Must be inside <Suspense>, because it reads the search params.
 */
export function NavigationFeedback() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const url = `${pathname}?${search}`;
  const [link, setLink] = useState<HTMLAnchorElement | null>(null);

  // The new page has arrived.
  const [shownUrl, setShownUrl] = useState(url);
  if (url !== shownUrl) {
    setShownUrl(url);
    setLink(null);
  }

  useEffect(() => {
    // Capture phase, so it runs before a menu closes and removes its links.
    function handleClick(e: MouseEvent) {
      const clicked = linkFromClick(e);
      if (clicked) setLink(clicked);
    }
    // iOS Safari only applies :active styles if something listens for touches.
    function noop() {}
    document.addEventListener("click", handleClick, true);
    document.addEventListener("touchstart", noop, { passive: true });
    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("touchstart", noop);
    };
  }, []);

  useEffect(() => {
    if (!link) return;
    link.setAttribute("data-navigating", "");
    const timer = setTimeout(() => setLink(null), MAX_WAIT_MS);
    return () => {
      link.removeAttribute("data-navigating");
      clearTimeout(timer);
    };
  }, [link]);

  if (!link) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden print:hidden"
    >
      <div className="animate-nav-progress h-full w-full origin-left rounded-r-full bg-brand" />
    </div>
  );
}
