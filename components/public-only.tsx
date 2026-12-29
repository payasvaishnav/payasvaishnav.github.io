"use client";

import { usePathname } from "next/navigation";

/**
 * Leaves the site's extras off the control plane. It holds a GitHub token,
 * so no analytics or other third-party script should load there.
 */
export default function PublicOnly({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/satya_7x4ak") ? null : children;
}

/** Leaves the bot and the moving contact line off the games pages. */
export function NotInGames({ children }: { children: React.ReactNode }) {
  return /^\/fun(\/|$)/.test(usePathname()) ? null : children;
}
