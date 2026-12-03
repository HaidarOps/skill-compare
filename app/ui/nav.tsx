"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore, type ReactNode } from "react";
import { buttonClass } from "./button";

// Nav (product spec §3.1): sticky, bg fill, bottom border fades in once scrollY > 8
// (navBorderOnScroll, 200ms). The header is anchored during page transitions (view-transition-name).
const subscribe = (cb: () => void) => {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
};

export function Mark({ className = "" }: { className?: string }) {
  // Two offset tiles (A, B) with the verdict notch where they overlap.
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="2" y="5" width="12" height="14" rx="2.5" fill="var(--a-line)" />
      <rect x="10" y="5" width="12" height="14" rx="2.5" fill="var(--b-line)" />
      <rect x="10" y="5" width="4" height="14" fill="var(--accent)" />
    </svg>
  );
}

export function Nav({ right }: { right?: ReactNode }) {
  const atTop = useSyncExternalStore(subscribe, () => window.scrollY <= 8, () => true);
  return (
    <header style={{ viewTransitionName: "site-header" }} className={`sticky top-0 z-50 border-b bg-bg/90 backdrop-blur-md transition-[border-color] duration-200 ${atTop ? "border-transparent" : "border-border"}`}>
      <nav aria-label="Primary" className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/" transitionTypes={["nav-back"]} aria-label="Skill Compare, home" className="-ml-1 flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 font-semibold tracking-tight">
          <Mark className="size-6" />
          <span className="whitespace-nowrap text-[15px]">Skill Compare</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          {right}
          <Suspense fallback={null}>
            <NavCta />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

/** Reads the URL, so it streams in under its own Suspense boundary (Cache Components). */
function NavCta() {
  const path = usePathname();
  if (path === "/new") return null;
  return (
    <span className="hidden sm:contents">
      <Link href="/new" transitionTypes={["nav-forward"]} className={buttonClass("primary", "default")}>
        New comparison
      </Link>
    </span>
  );
}
