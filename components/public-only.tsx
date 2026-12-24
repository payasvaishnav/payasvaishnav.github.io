"use client";

import { usePathname } from "next/navigation";

/**
 * Leaves the site's extras off the desk page. It holds a GitHub token,
 * so no analytics or other third-party script should load there.
 */
export default function PublicOnly({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/desk-7x4k") ? null : children;
}
