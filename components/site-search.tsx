"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

type Entry = {
  title: string;
  description: string;
  url: string;
  section: string;
  headings: string[];
};

type Result = { entry: Entry; matchedHeading?: string };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const DEFAULT_RESULTS = 6;

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const hasPrefix = (list: string[], token: string) => list.some((word) => word.startsWith(token));

/** Every typed word must match somewhere; title hits count most. */
function search(entries: Entry[], query: string): Result[] {
  const tokens = words(query);
  if (tokens.length === 0) return entries.slice(0, DEFAULT_RESULTS).map((entry) => ({ entry }));

  const scored: { result: Result; score: number }[] = [];

  for (const entry of entries) {
    const titleWords = words(entry.title);
    const descriptionWords = words(entry.description);
    const headingWords = entry.headings.map((heading) => ({ heading, words: words(heading) }));
    let score = 0;
    let matchedHeading: string | undefined;
    let matchedAll = true;

    for (const token of tokens) {
      const heading = headingWords.find((h) => hasPrefix(h.words, token));
      if (titleWords.includes(token)) score += 4;
      else if (hasPrefix(titleWords, token)) score += 3;
      else if (heading) {
        score += 2;
        matchedHeading ??= heading.heading;
      } else if (hasPrefix(descriptionWords, token)) score += 1;
      else {
        matchedAll = false;
        break;
      }
    }

    if (matchedAll) scored.push({ result: { entry, matchedHeading }, score });
  }

  return scored.sort((a, b) => b.score - a.score).map(({ result }) => result);
}

export default function SiteSearch() {
  const router = useRouter();
  const listId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => (entries ? search(entries, query) : []), [entries, query]);

  function open() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    inputRef.current?.focus();

    if (!entries && !failed) {
      fetch(`${BASE_PATH}/search.json`)
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then((data: Entry[]) => setEntries(data))
        .catch(() => setFailed(true));
    }
  }

  function close() {
    dialogRef.current?.close();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const dialog = dialogRef.current;
        if (dialog?.open) dialog.close();
        else open();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, failed]);

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      router.push(results[active].entry.url);
      close();
    }
  }

  const activeId = results[active] ? `${listId}-${active}` : undefined;

  return (
    <>
      <button
        type="button"
        className="search-trigger"
        onClick={open}
        aria-label="Search"
        title="Search (Ctrl+K)"
      >
        <Search size={15} aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className="search-dialog"
        aria-label="Search the site"
        onClose={() => {
          setQuery("");
          setActive(0);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
      >
        <div className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            placeholder="Search posts and projects"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKeyDown}
          />
          <kbd>Esc</kbd>
        </div>

        <ul id={listId} role="listbox" className="search-results">
          {results.map(({ entry, matchedHeading }, index) => (
            <li
              key={entry.url}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? "is-active" : undefined}
              onMouseMove={() => setActive(index)}
            >
              <Link href={entry.url} tabIndex={-1} onClick={close}>
                <span className="search-result-top">
                  <span className="search-result-title">{entry.title}</span>
                  <span className="search-result-section">{entry.section}</span>
                </span>
                <span className="search-result-detail">
                  {matchedHeading ? `In: ${matchedHeading}` : entry.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {failed && <p className="search-empty">Search is unavailable right now.</p>}
        {!failed && !entries && <p className="search-empty">Loading…</p>}
        {entries && results.length === 0 && (
          <p className="search-empty">Nothing found for “{query}”.</p>
        )}
      </dialog>
    </>
  );
}
