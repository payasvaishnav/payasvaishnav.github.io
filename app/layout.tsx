import type { Metadata } from "next";
import Script from "next/script";
import { socialMetadata } from "@/lib/og-card";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
import ContactTicker from "@/components/contact-ticker";
import SiteFooter from "@/components/site-footer";
import Analytics from "@/components/analytics";
import NavigationProgress from "@/components/navigation-progress";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://payasvaishnav.github.io";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Payas Vaishnav",
    template: "%s | Payas Vaishnav",
  },
  description: "A personal space for systems, projects, and ideas..",
  ...socialMetadata("/og.png"),
  alternates: {
    types: { "application/rss+xml": "/feed.xml" },
  },
  verification: {
    google: "LOxBeV3HrCctugpOGifIpfOTWQHUJf5GF7nxBS45IwA",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='dark';}}catch(e){}var m=new Date().getMonth();if(m===11||m<=1){document.documentElement.dataset.season='winter';}})();`}
        </Script>
      </head>
      <body className={inter.variable}>
        <NavigationProgress />
        {children}
        <ContactTicker />
        <SiteFooter />
        <Analytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
      </body>
    </html>
  );
}
