import type { Metadata } from "next";
import { FaGithub } from "react-icons/fa6";
import SiteHeader from "@/components/site-header";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Support me",
  description: "Support Payas Vaishnav's writing and projects.",
  alternates: pageLinks("/support/"),
};

export default function SupportPage() {
  return (
    <main className="page">
      <SiteHeader />

      <h2 className="collection-title">Support me</h2>
      <p className="muted">Everything here is free to read, and it will stay that way.</p>
      <hr className="collection-sep" aria-hidden="true" />

      <div className="support-body">
        <p>
          If something here helped you, you can sponsor me on GitHub.
        </p>

        <a
          className="support-link"
          href="https://github.com/sponsors/payasvaishnav"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaGithub size={17} aria-hidden="true" />
          Sponsor on GitHub
        </a>

        <p className="muted support-note">
          It goes toward AI subscriptions, learning resources, the occasional treat (foodie hehe), and giving back to people in need. Mostly, it keeps me
          motivated to keep writing.
        </p>

        <p className="muted support-note">
          Also, sponsoring isn&apos;t the only way to help. Sharing a post or{" "}
          <a href="mailto:replypkv@gmail.com?subject=Hi%20Payas%2C%20from%20your%20website">
            sending me feedback
          </a>{" "}
          means just as much.
        </p>
      </div>
    </main>
  );
}
