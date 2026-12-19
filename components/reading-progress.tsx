"use client";

import { useEffect, useRef } from "react";

/** Thin bar along the top edge that fills as the article is read. */
export default function ReadingProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const article = document.querySelector<HTMLElement>(".post-content");
    if (!bar || !article) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const top = article.getBoundingClientRect().top + window.scrollY;
      const distance = article.offsetHeight - window.innerHeight * 0.5;
      const progress = distance > 0 ? (window.scrollY - top + 120) / distance : 1;
      const clamped = Math.min(1, Math.max(0, progress));
      bar.style.transform = `scaleX(${clamped})`;
      bar.style.opacity = clamped > 0 ? "1" : "0";
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={barRef} className="reading-progress" aria-hidden="true" />;
}
