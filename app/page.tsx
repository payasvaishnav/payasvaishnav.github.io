import Link from "next/link";
import type { IconType } from "react-icons";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { getAllPosts } from "@/lib/blog";
import { getAllProjects } from "@/lib/projects";
import GmailIcon from "@/components/gmail-icon";
import ProfileImage from "@/components/profile-image";
import SiteHeader from "@/components/site-header";


export default function Home() {
  const posts = getAllPosts();
  const projects = getAllProjects();

  const socials: { label: string; href: string; icon: IconType; brand: string }[] = [
    { label: "Twitter", href: "https://x.com/payasvaishnav", icon: FaXTwitter, brand: "x" },
    { label: "LinkedIn", href: "https://linkedin.com/in/payasv", icon: FaLinkedin, brand: "linkedin" },
    { label: "GitHub", href: "https://github.com/payasvaishnav", icon: FaGithub, brand: "github" },
    { label: "Email", href: "mailto:replypkv@gmail.com", icon: GmailIcon, brand: "gmail" },
  ];
  const recentPosts = posts.slice(0, 3);
  const recentProjects = projects.slice(0, 3);

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  return (
    <main className="page">
      <SiteHeader />

      <section className="intro-grid">
        <div className="intro-copy">
          <p className="tagline">Always learning, leading, and solving problems :)</p>
          <p>
            Hey, I am Payas Vaishnav, and I work on large-scale software systems, distributed infrastructure, and data pipelines, with a focus on 
            performance, reliability, security, and system design. I am also interested in competitive programming and GenAI infrastructure. I am 
            currently pursuing Computer Engineering at Pandit Deendayal Energy University.
          </p>
          <p>
            I previously worked at <a href="https://www.visa.co.in/" target="_blank" rel="noopener noreferrer">Visa</a> as a Systems Architect 
            Intern on the Developer Experience (DX) - Solution Engineering team within the Operations and Infrastructure unit.
          </p>
          <p>
            Before that, I worked at <a href="https://www.jio.com" target="_blank" rel="noopener noreferrer">Jio Platforms</a> as 
            an SDE Intern, where I built a network instrumentation system to process and analyze large-scale network traffic.
            My work involved developing C++ microservices for packet parsing and building data pipelines using Kafka and Docker.
          </p>
          <p>
            I also build independent systems and work on problems related to data processing, system design, and quantitative analysis.
          </p>
          <p>
            I am an active competitive programmer (<a href="https://codeforces.com/profile/psysecboi" target="_blank" rel="noopener noreferrer">Codeforces Specialist</a>, Meta hackercup Round-2 Qualifier) and have led
            initiatives to teach and scale problem-solving across a large group
            of students (100+), as a vice-chair of the ACM student chapter at my university.
          </p>
          {/* <p>
            I am interested in designing systems that are simple, efficient,
            and reliable, and in understanding how they behave under real-world
            constraints.
          </p>  */}
          <p>
            Alongside this, I have an active interest in geopolitics, enjoy playing the tabla 
            and ukulele, and follow and play a variety of sports.
          </p>
        </div>


        <div className="profile-wrap">
          <ProfileImage />

          <ul className="socials">
            {socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} target="_blank" rel="noopener noreferrer" title={social.label}>
                  <social.icon className={`brand-icon brand-icon-${social.brand}`} size={20} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="home-archives">
        <section id="library" className="recent-posts">
          <div className="recent-header">
            <h2>Library of Articles <span className="collection-count">({posts.length})</span></h2>
          <Link href="/library" className="recent-view-all">
            View all →
          </Link>
          </div>
          {recentPosts.length === 0 ? (
            <p className="muted">Will be added soon :)</p>
          ) : (
            <ul className="post-list">
              {recentPosts.map((post) => (
                <li key={post.slug}>
                  {post.date && (
                    <>
                      <span className="post-date">{formatDate(post.date)}</span>
                      {" — "}
                    </>
                  )}
                  <Link className="post-title" href={`/library/${post.slug}`}>
                    {post.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="collection" className="recent-posts">
          <div className="recent-header">
            <h2>Collection of Cool Things <span className="collection-count">({projects.length})</span></h2>
            <Link href="/collection" className="recent-view-all">
              View all →
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <p className="muted">Projects will be added soon :)</p>
          ) : (
            <ul className="project-list">
              {recentProjects.map((project) => (
                <li key={project.title}>
                  <a href={project.href} className="project-title" {...(project.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                    {project.title}
                  </a>
                  <span className="project-technologies"> ({project.label ?? project.technologies.join(" / ")})</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
