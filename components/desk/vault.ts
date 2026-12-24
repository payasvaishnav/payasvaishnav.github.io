// The GitHub token is stored only in encrypted form, with a key made from your password.
// A wrong password can't decrypt it, so there's no check in the page to bypass.

const KEY = "desk-vault";
const ROUNDS = 600_000; // slows down anyone guessing passwords against a stolen copy

const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const toBytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

const listeners = new Set<() => void>();
export const subscribeVault = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const changed = () => listeners.forEach((listener) => listener());

export const hasVault = () => window.localStorage.getItem(KEY) !== null;

export async function saveVault(token: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFor(password, salt), new TextEncoder().encode(token));
  window.localStorage.setItem(KEY, JSON.stringify({ salt: toText(salt), iv: toText(iv), data: toText(new Uint8Array(data)) }));
  changed();
}

export async function openVault(password: string) {
  try {
    const { salt, iv, data } = JSON.parse(window.localStorage.getItem(KEY)!);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: toBytes(iv) }, await keyFor(password, toBytes(salt)), toBytes(data));
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error("Wrong password.");
  }
}

export function forgetVault() {
  window.localStorage.removeItem(KEY);
  changed();
}
