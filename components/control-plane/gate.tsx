"use client";

import { useState, useSyncExternalStore } from "react";
import { REPO } from "./github";
import { errorText } from "./shared";
import { forgetVault, hasVault, openVault, saveVault, subscribeVault } from "./vault";

const MIN_PASSWORD = 8;
const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";

// First visit on a device: paste a token and choose a password. After that, just the password.
export default function SignIn({ onToken }: { onToken: (token: string) => void }) {
  const known = useSyncExternalStore(subscribeVault, hasVault, () => false);
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!known) {
      if (!token.trim()) return setProblem("Paste your GitHub token.");
      if (password.length < MIN_PASSWORD) return setProblem(`Use at least ${MIN_PASSWORD} characters. A few unrelated words works well.`);
      if (password !== again) return setProblem("The passwords don't match.");
    }
    setBusy(true);
    setProblem("");
    try {
      if (known) return onToken(await openVault(password));
      await saveVault(token.trim(), password);
      onToken(token.trim());
    } catch (error) {
      setProblem(errorText(error));
      setBusy(false);
    }
  }

  return (
    <form className="cp-signin" onSubmit={submit}>
      <h1>Control Plane</h1>
      {known ? (
        <p>Enter your password.</p>
      ) : (
        <>
          <p>Set up this device. Your token is encrypted with the password before it&apos;s stored.</p>
          <ol>
            <li><a href={TOKEN_URL} target="_blank" rel="noopener noreferrer">Create a fine-grained token</a> with an expiry date.</li>
            <li>Repository access: only <code>{REPO.split("/")[1]}</code>.</li>
            <li>Permissions: <b>Contents → Read and write</b>.</li>
          </ol>
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" aria-label="GitHub token" autoComplete="off" />
        </>
      )}
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={known ? "Password" : "New password"} aria-label="Password" autoComplete={known ? "current-password" : "new-password"} autoFocus={known} />
      {!known && <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} placeholder="New password, again" aria-label="Repeat password" autoComplete="new-password" />}
      <button type="submit" className="cp-primary" disabled={busy}>{busy ? "Checking…" : known ? "Unlock" : "Save and enter"}</button>
      {problem && <p className="cp-note is-bad" role="alert">{problem}</p>}
      {known && (
        <button type="button" className="cp-forget" onClick={() => window.confirm("Remove the stored token from this device? You'll need to paste a token again.") && forgetVault()}>
          Forgot password, or new token
        </button>
      )}
    </form>
  );
}
