"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import SignIn from "./gate";
import Notes from "./notes";
import Posts from "./posts";
import Projects from "./projects";
import Site from "./site";
import { subscribeVault } from "./vault";
import "./control-plane.css";

const IDLE_LIMIT = 30 * 60_000;
const SECTIONS = { Posts, "Design notes": Notes, Projects, Site };

function Shell({ token, lock }: { token: string; lock: () => void }) {
  const [section, setSection] = useState<keyof typeof SECTIONS>("Posts");
  const [dirty, setDirtyState] = useState(false);
  const setDirty = useCallback((next: boolean) => setDirtyState(next), []);
  const Section = SECTIONS[section];

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Lock after half an hour without input, unless something is unsaved.
  useEffect(() => {
    if (dirty) return;
    let last = Date.now();
    const touch = () => {
      last = Date.now();
    };
    const events = ["keydown", "pointerdown", "pointermove"];
    events.forEach((name) => window.addEventListener(name, touch));
    // Compares clock times, so it still works after the computer sleeps.
    const timer = window.setInterval(() => Date.now() - last > IDLE_LIMIT && lock(), 15_000);
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [dirty, lock]);

  const mayLeave = () => !dirty || window.confirm("Discard your unsaved changes?");

  return (
    <>
      <nav className="cp-nav" aria-label="Sections">
        {(Object.keys(SECTIONS) as (keyof typeof SECTIONS)[]).map((name) => (
          <button
            key={name}
            type="button"
            aria-current={section === name}
            onClick={() => {
              if (name === section || !mayLeave()) return;
              setDirtyState(false);
              setSection(name);
            }}
          >
            {name}
          </button>
        ))}
        <button type="button" className="cp-lock" onClick={() => mayLeave() && lock()}>Lock</button>
      </nav>
      <Section token={token} setDirty={setDirty} />
    </>
  );
}

// The unlocked token is held in memory only, so reloading the page locks it again.
export default function ControlPlane() {
  const [token, setToken] = useState("");
  const lock = useCallback(() => setToken(""), []);
  // false while the static page is being prerendered
  const ready = useSyncExternalStore(subscribeVault, () => true, () => false);
  if (!ready) return null;
  return token ? <Shell token={token} lock={lock} /> : <SignIn onToken={setToken} />;
}
