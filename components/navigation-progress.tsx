"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Fired for navigations that don't come from clicking a link. */
export const NAVIGATION_START = "navigation-start";

const trimSlash = (path: string) => path.replace(/\/+$/, "");

export default function NavigationProgress() {
  const pathname = usePathname();
  // The page a navigation started from, or null when idle.
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = (event.target as Element).closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) {
        return;
      }

      const url = new URL(link.href, window.location.href);
      const samePage = trimSlash(url.pathname) === trimSlash(window.location.pathname);
      if (url.origin === window.location.origin && !samePage) {
        setFrom(pathname);
      }
    }

    function handleStart() {
      setFrom(pathname);
    }

    window.addEventListener(NAVIGATION_START, handleStart);
    // Capture phase, so this runs before Next.js handles the click.
    document.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener(NAVIGATION_START, handleStart);
      document.removeEventListener("click", handleClick, true);
    };
  }, [pathname]);

  if (from === null) {
    return null;
  }

  const loading = from === pathname;

  return (
    <div
      className={`nav-progress ${loading ? "nav-progress-loading" : "nav-progress-done"}`}
      onAnimationEnd={() => {
        if (!loading) setFrom(null);
      }}
      aria-hidden="true"
    />
  );
}
