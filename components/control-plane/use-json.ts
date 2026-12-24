import { useEffect, useState } from "react";
import { commit, readFile } from "./github";
import { LIVE_SOON, useTask } from "./shared";

/** A JSON file in the repo, edited in a form and saved as one commit. */
export function useJson<T>(token: string, path: string, report: (dirty: boolean) => void) {
  const [file, setFile] = useState<{ value: T; sha: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const task = useTask();

  useEffect(() => report(dirty), [dirty, report]);

  useEffect(() => {
    readFile(token, path).then(({ text, sha }) => setFile({ value: JSON.parse(text), sha }), task.fail);
    // Loads once; `fail` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, path]);

  function change(value: T) {
    setFile((current) => current && { ...current, value });
    setDirty(true);
  }

  async function save(message: string, value = file?.value) {
    if (!file || task.busy) return;
    await task.run("Saving to GitHub…", async () => {
      const result = await commit(token, [{ path, text: `${JSON.stringify(value, null, 2)}\n`, expect: file.sha }], message);
      setFile({ value: value!, sha: result.shas[path] });
      setDirty(false);
      return { text: `Saved. ${LIVE_SOON}`, commit: result.commit };
    });
  }

  return { value: file?.value, change, save, dirty, busy: task.busy, status: task.status };
}
