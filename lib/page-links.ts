/**
 * The `alternates` metadata for the page at `path` (with its trailing slash):
 * its canonical address and the RSS feed. A page's `alternates` replaces the
 * layout's instead of merging with it, so the feed has to be repeated here.
 */
export function pageLinks(path: string) {
  return {
    canonical: path,
    types: { "application/rss+xml": "/feed.xml" },
  };
}
