"use client";

import { useEffect, useRef } from "react";
import site from "@/data/site.json";

const REPO = "payasvaishnav/payasvaishnav.github.io";
const REPO_ID = process.env.NEXT_PUBLIC_GISCUS_REPO_ID;
const CATEGORY = process.env.NEXT_PUBLIC_GISCUS_CATEGORY || "Announcements";
const CATEGORY_ID = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID;

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function setGiscusTheme(theme: string) {
  const frame = document.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
  frame?.contentWindow?.postMessage(
    { giscus: { setConfig: { theme } } },
    "https://giscus.app",
  );
}

/**
 * `term` is the unique discussion title for this page, e.g. "library/my-post"
 * or "systems-lab/my-project". Use a distinct prefix per section.
 */
export default function PostComments({ term }: { term: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !REPO_ID || !CATEGORY_ID || !site.features.comments) return;

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-repo", REPO);
    script.setAttribute("data-repo-id", REPO_ID);
    script.setAttribute("data-category", CATEGORY);
    script.setAttribute("data-category-id", CATEGORY_ID);
    script.setAttribute("data-mapping", "specific");
    script.setAttribute("data-term", term);
    script.setAttribute("data-strict", "1");
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-emit-metadata", "0");
    script.setAttribute("data-input-position", "bottom");
    script.setAttribute("data-theme", currentTheme());
    script.setAttribute("data-lang", "en");
    script.setAttribute("data-loading", "lazy");
    container.appendChild(script);

    // Keep the widget in sync with the site's light/dark toggle.
    const observer = new MutationObserver(() => setGiscusTheme(currentTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      observer.disconnect();
      container.replaceChildren();
    };
  }, [term]);

  if (!REPO_ID || !CATEGORY_ID || !site.features.comments) return null;

  return (
    <section className="post-comments" aria-label="Comments">
      <div ref={containerRef} />
    </section>
  );
}
