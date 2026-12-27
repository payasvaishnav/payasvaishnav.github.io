import FairyLights from "@/components/fairy-lights";
import LifeLine from "@/components/life/life-line";
import ProfileImage from "@/components/profile-image";
import SiteHeader from "@/components/site-header";
import WinterSnow from "@/components/winter-snow";
import { getSiteText } from "@/lib/site";
import site from "@/data/site.json";


// Puts each paragraph straight into the page, with no wrapper around the set.
function Markdown({ html, className }: { html: string; className?: string }) {
  return [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(([, inner], index) => (
    <p key={index} className={className} dangerouslySetInnerHTML={{ __html: inner }} />
  ));
}

export default async function Home() {
  const [intro, about] = await Promise.all([getSiteText("intro"), getSiteText("about")]);

  return (
    <main className="page">
      {site.features.snow && <WinterSnow />}
      <SiteHeader />
      {site.features.lights && <FairyLights />}

      <section className="intro-copy">
<div className="intro-top">
          <div className="profile-wrap-small">
            <div className="profile-img-clip">
              <ProfileImage talks={site.features.photoMessage} />
            </div>
          </div>
          <div className="intro-right">
            {/* One element per paragraph, so the spacing rules still apply. */}
            <Markdown html={intro} className="intro-lead" />
          </div>
        </div>
        

        <div className="intro-sections">
          <Markdown html={about} />
          <LifeLine text={site.life} playable={site.features.instruments} />
        </div>

      </section>

    </main>
  );
}
