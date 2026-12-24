"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";

const BUBBLE_WIDTH = 150;

export default function ProfileImage({ talks }: { talks: boolean }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef(0);

  function show(event: PointerEvent) {
    window.clearTimeout(timer.current);
    // Keep the bubble on screen when the pointer is near the right edge.
    setAt({ x: Math.min(event.clientX, window.innerWidth - BUBBLE_WIDTH), y: event.clientY });
  }

  function hide() {
    window.clearTimeout(timer.current);
    setAt(null);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <Image
        className="profile-image"
        src="/profile.jpg"
        alt="Payas Vaishnav"
        width={1500}
        height={450}
      />
      {/* Covers only the person in the photo, not the wall behind. */}
      {talks && <span
        className="profile-image-hit-area"
        aria-hidden="true"
        onPointerMove={show}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") hide();
        }}
        onPointerDown={(event) => {
          show(event);
          // Fingers can't hover, so a tap shows it for a moment.
          if (event.pointerType !== "mouse") timer.current = window.setTimeout(hide, 1600);
        }}
      />}
      {at && (
        <span className="profile-image-message" style={{ left: at.x, top: at.y }} aria-hidden="true">
          don&apos;t touch me bro
        </span>
      )}
    </>
  );
}
