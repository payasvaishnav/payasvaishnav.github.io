"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const thisYear = () => new Date().getFullYear();

/** The visitor's current year, so it turns over on 1 January without a deploy.
 *  `built` is the year in the static HTML: pass `new Date().getFullYear()` from
 *  a server component, so the first render always matches the page. */
export default function CurrentYear({ built }: { built: number }) {
  return useSyncExternalStore(subscribe, thisYear, () => built);
}
