import ProfileImage from "@/components/profile-image";
import SiteHeader from "@/components/site-header";
import WinterSnow from "@/components/winter-snow";


export default function Home() {

  return (
    <main className="page">
      <WinterSnow />
      <SiteHeader />

      <section className="intro-copy">
<div className="intro-top">
          <div className="profile-wrap-small">
            <div className="profile-img-clip">
              <ProfileImage />
            </div>
          </div>
          <div className="intro-right">
            <p className="intro-lead">
              Hey, I&apos;m Payas Vaishnav. I reside in India and am currently enjoying my vacations.
              I will be joining <a href="https://www.visa.co.in/" target="_blank" rel="noopener noreferrer">Visa</a> soon as a Software Engineer.
              My work is mostly in distributed systems, infrastructure, financial technology, and writing a lot of code.
              I learn a lot, whittle at things, and share what I find.
            </p>
            <p className="intro-lead">
              Active on:{" "}
              <a href="https://x.com/payasvaishnav" target="_blank" rel="noopener noreferrer">payasvaishnav</a> on Twitter;{" "}
              <a href="https://linkedin.com/in/payasv" target="_blank" rel="noopener noreferrer">payasv</a> on LinkedIn;{" "}
              <a href="https://github.com/payasvaishnav" target="_blank" rel="noopener noreferrer">payasvaishnav</a> on GitHub
            </p>
            <p className="intro-lead">email: <a href="mailto:replypkv@gmail.com">replypkv@gmail.com</a></p>
          </div>
        </div>
        

        <div className="intro-sections">
          <p>
            <strong>work.</strong>{" "}I previously interned at{" "}
            <a href="https://www.visa.co.in/" target="_blank" rel="noopener noreferrer">Visa</a>{" "}
            as a Systems Architect Intern and at{" "}
            <a href="https://www.jio.com" target="_blank" rel="noopener noreferrer">Jio Platforms</a>{" "}
            as an SDE Intern. I also build a bunch of things on the side.
          </p>
          <p>
            <strong>acads.</strong>{" "}I am pursuing Computer Engineering at Pandit Deendayal Energy University.
            I tend to dig into a lot of things and go deep on them. Distributed systems, infrastructure,
            and cloud are where most of that energy goes. I also enjoy competitive programming and have been
            active on{" "}
            <a href="https://codeforces.com/profile/psysecboi" target="_blank" rel="noopener noreferrer">Codeforces</a>{" "}
            and other platforms. As vice-chair of the ACM student chapter I ran competitive programming and
            other technical initiatives for 100+ students.
          </p>
          <p>
            <strong>obsessions.</strong>{" "}Distributed systems, financial infrastructure, data engineering,
            agentic systems, GenAI, and security. Reliability, scale, and how data moves through large
            systems are what keep me up at night. Mostly C++ and Python, some Go and Java, across Kafka,
            Docker, Kubernetes, and AWS. I work alongside Claude and Codex for most of my work.
          </p>
          <p>
            <strong>life.</strong>{" "}I play the tabla and ukulele, follow geopolitics closely, and enjoy a
            wide range of sports both as a player and a spectator. I am drawn to startups and entrepreneurship,
            and spend a fair bit of time thinking about markets, investing, and personal finance.
          </p>
        </div>

      </section>

    </main>
  );
}
