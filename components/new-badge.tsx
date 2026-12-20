"use client";

import { useSyncExternalStore } from "react";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const subscribe = () => () => {};

/** "New" pill for posts published within the last 7 days. Decided in the
 *  browser, so it expires on its own without a redeploy. */
export default function NewBadge({ date }: { date: string }) {
  const isNew = useSyncExternalStore(
    subscribe,
    () => {
      const age = Date.now() - new Date(date).getTime();
      return age >= 0 && age < WEEK_MS;
    },
    () => false,
  );

  return isNew ? <span className="new-badge">New</span> : null;
}
