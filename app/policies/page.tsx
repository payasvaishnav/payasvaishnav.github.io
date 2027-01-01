import type { Metadata } from "next";
import CurrentYear from "@/components/current-year";
import SiteHeader from "@/components/site-header";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Policies & Privacy",
  description: "Copyright, content-use, and privacy information for Payas Vaishnav's website.",
  alternates: pageLinks("/policies/"),
};

export default function PoliciesPage() {
  return (
    <main className="page">
      <SiteHeader />

      <h2 className="collection-title">Policies &amp; Privacy</h2>
      <p className="muted">
        How this website handles content, attribution, privacy, and personal views.
      </p>
      <hr className="collection-sep" aria-hidden="true" />

      <article className="policy-page">
        <p className="policy-updated">Last updated: December 19, 2026</p>

        <section>
          <h3>Purpose of this website</h3>
          <p>
            This is my personal space for sharing articles, write-ups, project
            notes, and ideas. My goal is to share useful information about the
            many nuances, details, and rabbit holes I explore so that others can
            learn from them too.
          </p>
          <p>
            The internet, technical documentation, AI tools, social media,
            experimentation, and conversations are among my preferred ways to
            learn. What I publish here is my own understanding and synthesis of
            that learning, and it may evolve as I learn more.
          </p>
        </section>

        <section>
          <h3>Copyright and use of content</h3>
          <p>
            Unless another creator or source is clearly credited, I own the
            copyright to all original content that I create and publish on this
            website and on every page under{" "}
            <a href="https://payasvaishnav.xyz">
              payasvaishnav.xyz
            </a>
            . This applies to content in any form, including, but not limited to,
            articles, write-ups, text, images, graphics, project descriptions,
            code samples, and other original materials.
          </p>
          <p>&copy; <CurrentYear built={new Date().getFullYear()} /> Payas Vaishnav. All rights reserved.</p>
          <p className="policy-notice">
            <strong>No reuse without permission.</strong> Content published on
            this website must not be copied, reproduced, republished,
            redistributed, modified, scraped, sold, or reused in any other form,
            in whole or in part, without my prior written permission, except
            where applicable law permits.
          </p>
          <p>
            Any unauthorized reproduction or reuse is without consent and may
            result in a removal request or other appropriate action.
          </p>
        </section>

        <section>
          <h3>References and attribution</h3>
          <p>
            When I use or discuss someone else&apos;s work, I aim to identify the
            source and provide a link wherever reasonably possible. Third-party
            names, trademarks, quotations, images, and other materials remain the
            property of their respective owners.
          </p>
          <p>
            If you own referenced material and believe attribution is missing or
            inaccurate, or you would like that referenced material removed,
            please email me. I will review the request and address it as
            appropriate.
          </p>
        </section>

        <section>
          <h3>Privacy and data</h3>
          <p>
            This website does not require an account or sell visitors&apos; personal
            information. It uses Google Analytics to measure traffic and page
            visits. Analytics is enabled for all visitors and may use cookies or
            similar technologies as described in Google&apos;s privacy policies.
            External websites and services linked from this site operate under
            their own terms and privacy practices.
          </p>
          <p>
            Posts in the Library have a comments section powered by{" "}
            <a href="https://giscus.app" target="_blank" rel="noopener noreferrer">
              giscus
            </a>
            , which stores comments and reactions as public GitHub Discussions.
            When a post loads, your browser connects to giscus.app and GitHub,
            which can see your IP address and other standard request details.
            Commenting requires signing in with GitHub, and comments, reactions,
            and your GitHub username are public. Sign-in is handled by GitHub and
            I never see your password. I may delete comments that are spam or
            abusive. See the privacy policies of giscus and GitHub for details.
          </p>
        </section>

        <section>
          <h3>Personal views and disclaimer</h3>
          <p>
            All articles, write-ups, opinions, and other content on this website
            reflect my personal views only. They do not represent the views of
            any current or former employer, client, educational institution, or
            other organization with which I am or have been associated.
          </p>
          <p>
            The content is shared for general information and personal
            knowledge-sharing, not as professional advice. Although I try to be
            accurate and link relevant sources, I do not guarantee that every
            page is complete, current, or error-free. Readers should independently
            verify information before relying on it.
          </p>
        </section>

        <section>
          <h3>Discussion, opportunities, and contact</h3>
          <p>
            If you would like to discuss an idea, suggest a correction, explore
            an interesting rabbit hole, collaborate, or speak with me about a
            professional opportunity, including hiring, contact me at{" "}
            <a href="mailto:replypkv@gmail.com">replypkv@gmail.com</a>.
          </p>
          <p>
            Please use the same address for content-use permission, attribution
            concerns, or questions about these policies.
          </p>
        </section>
      </article>
    </main>
  );
}
