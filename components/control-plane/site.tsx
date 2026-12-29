"use client";

import { useEffect, useState } from "react";
import { commit, readFile } from "./github";
import { LIVE_SOON, Message, useTask, type SectionProps } from "./shared";

const SETTINGS = "data/site.json";
const INTRO = "content/site/intro.md";
const ABOUT = "content/site/about.md";
const AROUND = "content/site/around.md";

type Settings = {
  life: string;
  ticker: { message: string; twitter: string; linkedin: string; email: string };
  features: Record<string, boolean>;
};

const SWITCHES: [string, string][] = [
  ["ticker", "Scrolling contact bar"],
  ["terminal", "Floating terminal"],
  ["comments", "Comments on posts"],
  ["instruments", "Playable tabla and ukulele"],
  ["photoMessage", "“Don't touch me bro” on the photo"],
  ["snow", "Winter snow"],
  ["easterEggs", "Easter eggs"],
  ["funCard", "Games video card on the home page"],
];

type Loaded = { settings: Settings; intro: string; about: string; around: string; shas: Record<string, string> };

export default function Site({ token, setDirty: report }: SectionProps) {
  const [site, setSite] = useState<Loaded | null>(null);
  const [dirty, setDirty] = useState(false);
  const { busy, status, fail, run } = useTask();

  useEffect(() => report(dirty), [dirty, report]);

  useEffect(() => {
    Promise.all([SETTINGS, INTRO, ABOUT, AROUND].map((path) => readFile(token, path))).then(
      ([settings, intro, about, around]) =>
        setSite({
          settings: JSON.parse(settings.text),
          intro: intro.text,
          about: about.text,
          around: around.text,
          shas: { [SETTINGS]: settings.sha, [INTRO]: intro.sha, [ABOUT]: about.sha, [AROUND]: around.sha },
        }),
      fail,
    );
    // Loads once; `fail` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function change(next: Partial<Loaded>) {
    setSite((current) => current && { ...current, ...next });
    setDirty(true);
  }

  const settings = (next: Partial<Settings>) => change({ settings: { ...site!.settings, ...next } });

  async function save() {
    if (!site || busy) return;
    await run("Saving to GitHub…", async () => {
      const files = {
        [SETTINGS]: `${JSON.stringify(site.settings, null, 2)}\n`,
        [INTRO]: site.intro.replace(/\n*$/, "\n"),
        [ABOUT]: site.about.replace(/\n*$/, "\n"),
        [AROUND]: site.around.replace(/\n*$/, "\n"),
      };
      const changes = Object.entries(files).map(([path, text]) => ({ path, text, expect: site.shas[path] }));
      const result = await commit(token, changes, "Update site");
      setSite({ ...site, shas: result.shas });
      setDirty(false);
      return { text: `Saved. ${LIVE_SOON}`, commit: result.commit };
    });
  }

  return (
    <div className="cp">
      <div className="cp-bar">
        <header className="cp-head">
          <h1>Site</h1>
          <button type="button" className="cp-primary" disabled={!dirty || busy} onClick={save}>Save</button>
        </header>
        <Message status={status} />
      </div>
      {!site && !status.bad && <p className="cp-note">Loading…</p>}
      {site && (
        <fieldset disabled={busy}>
          <h2>Turn things on or off</h2>
          <div className="cp-switches">
            {SWITCHES.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={site.settings.features[key]} onChange={(e) => settings({ features: { ...site.settings.features, [key]: e.target.checked } })} />
                {label}
              </label>
            ))}
          </div>

          <h2>Home page text</h2>
          <div className="cp-fields">
            <label className="cp-wide">Beside the photo. A blank line starts a new paragraph; [words](https://link) makes a link.
              <textarea className="cp-short" value={site.intro} onChange={(e) => change({ intro: e.target.value })} />
            </label>
            <label className="cp-wide">Work, studies and obsessions
              <textarea className="cp-short" value={site.about} onChange={(e) => change({ about: e.target.value })} />
            </label>
            <label className="cp-wide">Life (the words tabla and ukulele become the instruments)
              <textarea className="cp-short" value={site.settings.life} onChange={(e) => settings({ life: e.target.value })} />
            </label>
            <label className="cp-wide">On this site: what visitors can find
              <textarea className="cp-short" value={site.around} onChange={(e) => change({ around: e.target.value })} />
            </label>
          </div>

          <h2>Contact bar</h2>
          <div className="cp-fields">
            {(["message", "twitter", "linkedin", "email"] as const).map((key) => (
              <label key={key} className={key === "message" ? "cp-wide" : "cp-half"}>
                {{ message: "Message", twitter: "Twitter link", linkedin: "LinkedIn link", email: "Email" }[key]}
                <input value={site.settings.ticker[key]} onChange={(e) => settings({ ticker: { ...site.settings.ticker, [key]: e.target.value } })} />
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
