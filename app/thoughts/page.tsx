import type { Metadata } from "next";
import Link from "next/link";
import { renderMarkdown } from "@/lib/blog";
import { formatThoughtDate, getThoughtEntries } from "@/lib/thoughts";
import { ReadDot } from "@/components/read-tracker";
import NewBadge from "@/components/new-badge";
import SiteHeader from "@/components/site-header";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Thoughts",
  description: "Short thoughts and longer essays by Payas Vaishnav.",
  alternates: pageLinks("/thoughts/"),
};

export default async function ThoughtsPage() {
  const entries = await Promise.all(
    getThoughtEntries().map(async (entry) => ({
      ...entry,
      // Only a short thought is shown in full here; an essay has its own page.
      html: entry.title ? "" : (await renderMarkdown(entry.content)).contentHtml,
    })),
  );

  return (
    <main className="page">
      <SiteHeader />
      <h2 className="collection-title">
        Thoughts <span className="collection-count">({entries.length})</span>
      </h2>
      <p className="muted">Ideas I keep coming back to, some a line long, some longer.</p>
      <hr className="collection-sep" aria-hidden="true" />

      {entries.length === 0 ? (
        <p className="muted">Will be added soon :)</p>
      ) : (
        <div className="card-list">
          {/* Two columns, filled left then right, so each card is only as tall as
              its text. `order` keeps newest first when phones stack them. */}
          {[0, 1].map((column) => (
            <ul key={column} className="card-column" role="list">
              {entries.map((entry, index) =>
                index % 2 === column ? (
                  <li key={entry.slug} id={entry.slug} className="card" style={{ order: index }}>
                    {entry.title ? (
                      <div className="card-text">
                        <p>
                          {/* Stretched over the whole card in CSS. */}
                          <Link className="card-title" href={`/thoughts/${entry.slug}`}>
                            {entry.title}
                          </Link>
                          <NewBadge date={entry.date} />
                          <ReadDot slug={`thoughts/${entry.slug}`} />
                        </p>
                        {entry.description && <p>{entry.description}</p>}
                      </div>
                    ) : (
                      <div className="card-text" dangerouslySetInnerHTML={{ __html: entry.html }} />
                    )}
                    <div className="card-foot">
                      {/* The date doubles as a link straight to this card. */}
                      <a href={`#${entry.slug}`}>
                        {entry.date ? formatThoughtDate(entry.date) : "Link"}
                      </a>
                      {entry.title && <span aria-hidden="true">Read →</span>}
                      {!entry.title && entry.source && (
                        <a href={entry.source} target="_blank" rel="noopener noreferrer">
                          On X ↗
                        </a>
                      )}
                    </div>
                  </li>
                ) : null,
              )}
            </ul>
          ))}
        </div>
      )}
    </main>
  );
}
