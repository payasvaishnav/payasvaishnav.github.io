import site from "@/data/site.json";

const { message, twitter: TWITTER_URL, linkedin: LINKEDIN_URL, email } = site.ticker;
const EMAIL_URL = `mailto:${email}`;

function TickerMessage({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <span className="contact-ticker-message" aria-hidden={duplicate || undefined}>
      <span>{message}</span>
      <a href={TWITTER_URL} target="_blank" rel="noopener noreferrer" tabIndex={duplicate ? -1 : undefined}>
        DM on Twitter
      </a>
      <span>or</span>
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" tabIndex={duplicate ? -1 : undefined}>
        LinkedIn
      </a>
      <span>or</span>
      <a href={EMAIL_URL} tabIndex={duplicate ? -1 : undefined}>
        email me.
      </a>
    </span>
  );
}

export default function ContactTicker() {
  return (
    <aside className="contact-ticker" aria-label="Contact Payas">
      <div className="contact-ticker-track">
        {Array.from({ length: 8 }, (_, index) => (
          <TickerMessage key={index} duplicate={index > 0} />
        ))}
      </div>
    </aside>
  );
}
