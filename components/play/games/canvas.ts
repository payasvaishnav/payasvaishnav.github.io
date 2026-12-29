import { artUrl, INK } from "@/lib/play-art";

/** The cartoon palette, the same in light and dark mode. */
export const TOON = { ink: INK, snow: "#f2faff", shade: "#b9d9ee", red: "#ff5a5f", green: "#3fae68", yellow: "#ffd23f", grey: "#9a97ad" };

/** The page's cartoon font, as canvas text wants it. */
export function toonFont() {
  const world = document.querySelector(".play-world");
  return `${(world && getComputedStyle(world).getPropertyValue("--font-toon")) || "system-ui"}, sans-serif`;
}

/** One of the drawings from play-art, ready for a canvas. */
export function sprite(slug: string) {
  const image = new Image();
  image.src = artUrl(slug, 240);
  return (paint: CanvasRenderingContext2D, x: number, y: number, size: number, angle = 0) => {
    if (!image.complete || !image.naturalWidth) return;
    paint.save();
    paint.translate(x, y);
    paint.rotate(angle);
    paint.drawImage(image, -size / 2, -size / 2, size, size);
    paint.restore();
  };
}

/** Sizes the canvas for the screen's pixel density. Draw in CSS pixels afterwards. */
export function fit(canvas: HTMLCanvasElement) {
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const paint = canvas.getContext("2d")!;
  paint.scale(ratio, ratio);
  return { paint, width, height };
}

/** Where a pointer is, in the canvas's own pixels, even if the screen was turned since the start. */
export function pointOn(canvas: HTMLCanvasElement, event: PointerEvent) {
  const box = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.width / ratio;
  const height = canvas.height / ratio;
  const scale = Math.min(canvas.clientWidth / width, canvas.clientHeight / height);
  return {
    x: (event.clientX - box.left - canvas.clientLeft - (canvas.clientWidth - width * scale) / 2) / scale,
    y: (event.clientY - box.top - canvas.clientTop - (canvas.clientHeight - height * scale) / 2) / scale,
  };
}

/** Calls `step` every frame with the seconds since the last one. Returns a stop function. */
export function loop(step: (seconds: number) => void) {
  let last = performance.now();
  let frame = requestAnimationFrame(function run(now) {
    // Capped, so coming back to a hidden tab does not skip ahead.
    const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    frame = requestAnimationFrame(run);
    step(seconds);
  });
  return () => cancelAnimationFrame(frame);
}
