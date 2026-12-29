import { useEffect, type RefObject } from "react";

export function BotFace() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3v4" />
      <rect x="4" y="7" width="16" height="13" rx="4" />
      <g className="bot-eyes" fill="currentColor" stroke="none">
        <circle cx="9" cy="13.5" r="1.4" />
        <circle cx="15" cy="13.5" r="1.4" />
      </g>
    </svg>
  );
}

/** The bot's eyes follow the pointer. */
export function useEyes(botRef: RefObject<HTMLButtonElement | null>) {
  useEffect(() => {
    let frame = 0;
    function onPointerMove(event: PointerEvent) {
      window.cancelAnimationFrame(frame); // at most once per frame
      frame = window.requestAnimationFrame(() => {
        const bot = botRef.current;
        if (!bot) return;
        const box = bot.getBoundingClientRect();
        const x = event.clientX - (box.left + box.width / 2);
        const y = event.clientY - (box.top + box.height / 2);
        const reach = Math.hypot(x, y) || 1;
        bot.style.setProperty("--eye-x", `${(x / reach) * 2.2}px`);
        bot.style.setProperty("--eye-y", `${(y / reach) * 2.2}px`);
      });
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [botRef]);
}

/** The ` key, unless the visitor is typing somewhere. */
export function isTerminalKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  if (event.code !== "Backquote" || event.ctrlKey || event.metaKey || event.altKey) return false;
  return !(target && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName)));
}
