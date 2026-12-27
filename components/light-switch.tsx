"use client";

import { useSyncExternalStore } from "react";

const CHANGE_EVENT = "lights-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

const isOn = () => document.documentElement.dataset.festive !== "off";

/** The pull cord for the festive lights. On by default; the choice is remembered. */
export default function LightSwitch() {
  const on = useSyncExternalStore(subscribe, isOn, () => true);

  function toggle() {
    const next = on ? "off" : "on";
    document.documentElement.dataset.festive = next;
    try {
      window.localStorage.setItem("lights", next);
    } catch {
      // storage unavailable (private mode): the choice lasts until reload
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      className="fairy-cord"
      onClick={toggle}
      aria-pressed={on}
      aria-label="Festive lights"
      title={on ? "Lights off" : "Lights on"}
    />
  );
}
