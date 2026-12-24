"use client";

import { useState } from "react";
import { REPO } from "./github";

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

// What each section of the control plane is given.
export type SectionProps = { token: string; setDirty: (dirty: boolean) => void };

export type Status = { text: string; bad?: boolean; commit?: string };

/** Busy flag and status line for anything that talks to GitHub. */
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>({ text: "" });

  const fail = (error: unknown) => setStatus({ text: errorText(error), bad: true });

  async function run(working: string, task: () => Promise<Status | void>) {
    setBusy(true);
    setStatus({ text: working });
    try {
      setStatus((await task()) || { text: "" });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  return { busy, status, setStatus, fail, run };
}

export function Message({ status }: { status: Status }) {
  if (!status.text) return null;
  return (
    <p className={status.bad ? "cp-note is-bad" : "cp-note"} role="status">
      {status.text}{" "}
      {status.commit && <a href={`https://github.com/${REPO}/actions`} target="_blank" rel="noopener noreferrer">Watch the deploy</a>}
    </p>
  );
}

export const LIVE_SOON = "It goes live in a minute or two.";
