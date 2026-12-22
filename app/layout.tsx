import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
// PORTFOLIO HIDDEN: uncomment these two imports, and <Navbar /> and <Footer /> below.
// import Navbar from "@/components/Navbar";
// import Footer from "@/components/Footer";
import { ADSENSE_CLIENT, SITE_URL, organizationJsonLd } from "@/lib/site";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const body = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_SITE_URL on your host once the real domain is live.
  metadataBase: new URL(SITE_URL),
  other: { "google-adsense-account": ADSENSE_CLIENT }, // proves to AdSense that you own the site
  title: "Dev Neon — Software. Designed for Growth.",
  description:
    "Dev Neon builds SaaS platforms, web apps, mobile applications, and AI-powered solutions for startups and growing businesses.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        {/* Google AdSense. A plain tag, so it is in the page source where Google looks for it. */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-body bg-paper text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {/* <Navbar /> */}
        <main>{children}</main>
        {/* <Footer /> */}
        {/* Visitor counts. See them under Analytics in the Vercel dashboard. */}
        <Analytics />
      </body>
    </html>
  );
}
