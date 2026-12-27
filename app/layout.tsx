import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-card";
import { Inter, Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const readable = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-readable",
  preload: false,
});
import PublicOnly from "@/components/public-only";
import ContactTicker from "@/components/contact-ticker";
import SiteFooter from "@/components/site-footer";
import Analytics from "@/components/analytics";
import NavigationProgress from "@/components/navigation-progress";
import EasterEggs from "@/components/easter-eggs";
import TerminalBot from "@/components/terminal/terminal-bot";
import site from "@/data/site.json";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://payasvaishnav.xyz";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Payas Vaishnav",
    template: "%s - Payas Vaishnav",
  },
  description: "A personal space for systems, projects, and ideas..",
  ...socialMetadata("/share.jpg"),
  alternates: {
    types: { "application/rss+xml": "/feed.xml" },
  },
  verification: {
    google: [
      "LOxBeV3HrCctugpOGifIpfOTWQHUJf5GF7nxBS45IwA", // payasvaishnav.github.io
      "7ihYfnfgUbj69BroDOmOLNQJm29EqZwv2HxDhNE8PMg", // payasvaishnav.xyz
    ],
  },
};

const THEME_INIT = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='dark';}}catch(e){}try{var rs=localStorage.getItem('read-size'),rf=localStorage.getItem('read-font'),rw=localStorage.getItem('read-spacing');if(rs&&/^[0-4]$/.test(rs)){document.documentElement.dataset.readSize=rs;}if(rf==='readable'){document.documentElement.dataset.readFont=rf;}if(rw==='wide'){document.documentElement.dataset.readSpacing=rw;}}catch(e){}var n=new Date(),m=n.getMonth(),d=n.getDate();if(m===11||m<=1){document.documentElement.dataset.season='winter';}if((m===11&&d>=15)||(m===0&&d<=6)){var l='on';try{if(localStorage.getItem('lights')==='off')l='off';}catch(e){}document.documentElement.dataset.festive=l;}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* A plain inline script, so it runs before the first paint. next/script
            would wait for the bundle: dark mode would flash white on load. */}
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className={`${inter.variable} ${readable.variable}`}>
        <NavigationProgress />
        <PublicOnly>
          {site.features.easterEggs && <EasterEggs />}
        </PublicOnly>
        {children}
        <PublicOnly>
          {site.features.ticker && <ContactTicker />}
          <SiteFooter />
          {site.features.terminal && <TerminalBot />}
          <Analytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        </PublicOnly>
      </body>
    </html>
  );
}
