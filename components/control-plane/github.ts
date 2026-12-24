// The few GitHub API calls the control plane needs. The token never leaves the browser
// except in requests to api.github.com.

export const REPO = "payasvaishnav/payasvaishnav.github.io";
const BRANCH = "main";

export class GitHubError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function api<T>(token: string, path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const response = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const hint =
      response.status === 401 ? "That token is wrong or has expired."
      : response.status === 403 || (response.status === 404 && method !== "GET") ? "The token needs “Contents: Read and write” on this repository."
      : `GitHub said ${response.status}: ${(await response.json().catch(() => null))?.message ?? "unknown error"}`;
    throw new GitHubError(hint, response.status);
  }
  return response.json() as Promise<T>;
}

const fromBase64 = (data: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(data.replace(/\n/g, "")), (char) => char.charCodeAt(0)));

export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type FileInfo = { name: string; path: string; sha: string; type: string };

export async function listPosts(token: string, folder = "content") {
  const files = await api<FileInfo[]>(token, `/contents/${folder}?ref=${BRANCH}`);
  return files
    .filter((file) => file.type === "file" && file.name.endsWith(".md") && !file.name.startsWith("_"))
    .map((file) => file.name.slice(0, -3));
}

const encodePath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

export async function readFile(token: string, path: string) {
  const file = await api<{ content: string; sha: string }>(token, `/contents/${encodePath(path)}?ref=${BRANCH}`);
  return { text: fromBase64(file.content), sha: file.sha };
}

/** The file's current sha at a commit, or null if it doesn't exist. */
async function shaAt(token: string, path: string, commit: string) {
  try {
    return (await api<FileInfo>(token, `/contents/${encodePath(path)}?ref=${commit}`)).sha;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

/**
 * One file in a commit: give `text` or `base64` to write it, neither to delete it.
 * `expect` is the sha it had when opened (null: must not exist yet; left out: overwrite).
 */
export type Change = { path: string; text?: string; base64?: string; expect?: string | null };

const WRITABLE = /^(content|data|public\/uploads)\//;

/** Commits the changes together, refusing to overwrite edits made elsewhere. */
export async function commit(token: string, changes: Change[], message: string) {
  const outside = changes.find(({ path }) => !WRITABLE.test(path) || path.split("/").includes(".."));
  if (outside) throw new Error(`${outside.path} can't be changed from here.`);

  const head = (await api<{ object: { sha: string } }>(token, `/git/ref/heads/${BRANCH}`)).object.sha;

  for (const { path, expect } of changes) {
    if (expect === undefined || (await shaAt(token, path, head)) === expect) continue;
    throw new Error(
      expect === null
        ? `${path} already exists. Pick another name.`
        : `${path} changed on GitHub since you opened it. Copy your text, then reopen it.`,
    );
  }

  const shas: Record<string, string> = {};
  const tree = [];
  for (const { path, text, base64 } of changes) {
    const content = text ?? base64;
    const sha =
      content === undefined
        ? null // deletes the file
        : (await api<{ sha: string }>(token, "/git/blobs", { content, encoding: text === undefined ? "base64" : "utf-8" })).sha;
    if (sha) shas[path] = sha;
    tree.push({ path, sha, mode: "100644", type: "blob" });
  }

  const base = await api<{ tree: { sha: string } }>(token, `/git/commits/${head}`);
  const next = await api<{ sha: string }>(token, "/git/trees", { base_tree: base.tree.sha, tree });
  const made = await api<{ sha: string }>(token, "/git/commits", { message, tree: next.sha, parents: [head] });
  // Not forced: if main moved in the meantime, this fails instead of losing work.
  await api(token, `/git/refs/heads/${BRANCH}`, { sha: made.sha }, "PATCH");

  return { commit: made.sha, shas };
}
