// Single source of truth for brand identity used in links and structured data.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://devsneon.com";

export const socials = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/dev-neon-a03703426" },
  { name: "Instagram", href: "https://www.instagram.com/devneon.ai" },
  { name: "Facebook", href: "https://www.facebook.com/profile.php?id=61592324324373" },
] as const;

export type SocialName = (typeof socials)[number]["name"];

// Organization schema: tells Google these social profiles officially belong to Dev Neon.
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Dev Neon",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  email: "hello@devneon.com",
  description:
    "Dev Neon builds SaaS platforms, web apps, mobile applications, and AI-powered solutions for startups and growing businesses.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Lahore",
    addressCountry: "PK",
  },
  sameAs: socials.map((s) => s.href),
};

// Google AdSense account. Also set in public/ads.txt and public/play/shared/ads.js.
export const ADSENSE_CLIENT = "ca-pub-6409571054352762";

// Address of the games section. If you change it, also rename app/devsneongames
// and update the redirects in next.config.mjs.
export const GAMES_PATH = "/devsneongames";

// Longest feedback message a player can send.
export const MAX_FEEDBACK = 1000;
