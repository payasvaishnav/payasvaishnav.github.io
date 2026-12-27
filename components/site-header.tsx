import Link from "next/link";
import SiteSearch from "@/components/site-search";
import ThemeToggle from "@/components/theme-toggle";

export default function SiteHeader() {
  return (
    <header className="topbar">
      <h1>
        <Link href="/" className="site-name">
          Payas Vaishnav
        </Link>
      </h1>
      <div className="topbar-right">
        <nav>
          <Link href="/library" className="top-link">
            Library
          </Link>
          <Link href="/thoughts" className="top-link">
            Thoughts
          </Link>
          <Link href="/collection" className="top-link">
            Collection
          </Link>
        </nav>
        <SiteSearch />
        <ThemeToggle />
      </div>
    </header>
  );
}
