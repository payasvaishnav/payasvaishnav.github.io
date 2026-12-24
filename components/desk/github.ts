// The few GitHub API calls the desk page needs. The token never leaves the browser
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

export async function listPosts(token: string) {
  const files = await api<FileInfo[]>(token, `/contents/content?ref=${BRANCH}`);
  return files
    .filter((file) => file.type === "file" && file.name.endsWith(".md") && !file.name.startsWith("_"))
    .map((file) => file.name.slice(0, -3));
}

export async function readPost(token: string, slug: string) {
  const file = await api<{ content: string; sha: string }>(token, `/contents/content/${slug}.md?ref=${BRANCH}`);
  return { source: fromBase64(file.content), sha: file.sha };
}

/** The file's current sha at a commit, or null if it doesn't exist. */
async function shaAt(token: string, path: string, commit: string) {
  try {
    return (await api<FileInfo>(token, `/contents/${path}?ref=${commit}`)).sha;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null;
    throw error;
  }
}

export type Upload = { path: string; base64: string };

/** Commits the post and its files together, refusing to overwrite changes made elsewhere. */
export async function publish(
  token: string,
  post: { slug: string; from: string | null; source: string; openedSha: string | null; message: string },
  uploads: Upload[],
) {
  const path = `content/${post.slug}.md`;
  const head = (await api<{ object: { sha: string } }>(token, `/git/ref/heads/${BRANCH}`)).object.sha;

  // `from` is the address the post was opened at; a different `slug` renames it.
  const oldPath = post.from && post.from !== post.slug ? `content/${post.from}.md` : null;
  const changed = "This post changed on GitHub since you opened it. Copy your text, then reopen the post.";
  const taken = "A post with this address already exists. Pick another one.";
  if (oldPath) {
    if ((await shaAt(token, oldPath, head)) !== post.openedSha) throw new Error(changed);
    if ((await shaAt(token, path, head)) !== null) throw new Error(taken);
  } else if ((await shaAt(token, path, head)) !== post.openedSha) {
    throw new Error(post.openedSha ? changed : taken);
  }

  const blob = async (content: string, encoding: "utf-8" | "base64") =>
    (await api<{ sha: string }>(token, "/git/blobs", { content, encoding })).sha;

  const postSha = await blob(post.source, "utf-8");
  const files = [{ path, sha: postSha }];
  for (const upload of uploads) files.push({ path: upload.path, sha: await blob(upload.base64, "base64") });

  const base = await api<{ tree: { sha: string } }>(token, `/git/commits/${head}`);
  const tree = await api<{ sha: string }>(token, "/git/trees", {
    base_tree: base.tree.sha,
    tree: [
      ...files.map((file) => ({ ...file, mode: "100644", type: "blob" })),
      // A null sha deletes the file.
      ...(oldPath ? [{ path: oldPath, sha: null, mode: "100644", type: "blob" }] : []),
    ],
  });
  const commit = await api<{ sha: string }>(token, "/git/commits", {
    message: post.message,
    tree: tree.sha,
    parents: [head],
  });
  // Not forced: if main moved in the meantime, this fails instead of losing work.
  await api(token, `/git/refs/heads/${BRANCH}`, { sha: commit.sha }, "PATCH");

  return { commit: commit.sha, sha: postSha };
}
