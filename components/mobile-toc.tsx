"use client";

import { useRef } from "react";
import type { TocItem } from "@/lib/headings";

/** Collapsible contents for narrow screens, where the sidebar is hidden. */
export default function MobileToc({ items }: { items: TocItem[] }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details ref={detailsRef} className="toc-mobile">
      <summary>On this page</summary>
      <ol>
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? "toc-sub" : undefined}>
            <a
              href={`#${item.id}`}
              onClick={() => {
                if (detailsRef.current) detailsRef.current.open = false;
              }}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
