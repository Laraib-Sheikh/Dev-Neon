// Single source of truth for brand identity used in links and structured data.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://devsneon.com";

// How Dev Neon describes itself to search engines.
export const SITE_DESCRIPTION =
  "Dev Neon is a gaming startup making free online games you play in your browser. No download and no sign-up, on phone, tablet or computer.";

export const socials = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/dev-neon-a03703426" },
  { name: "Instagram", href: "https://www.instagram.com/devsneongames" },
  { name: "TikTok", href: "https://www.tiktok.com/@devsneongames" },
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
  logo: `${SITE_URL}/logo-512.png`,
  email: "hello@devneon.com",
  description: SITE_DESCRIPTION,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Lahore",
    addressCountry: "PK",
  },
  sameAs: socials.map((s) => s.href),
};

// Tells Google to show "Dev Neon" as the site name in search results.
export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "Dev Neon",
  alternateName: ["Dev Neon Games", "devsneon.com"],
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#organization` },
};

// Google AdSense account. Also set in public/ads.txt and public/play/shared/ads.js.
export const ADSENSE_CLIENT = "ca-pub-6409571054352762";

// Address of the games section. If you change it, also rename app/devsneongames
// and update the redirects in next.config.mjs.
export const GAMES_PATH = "/devsneongames";

// Address of a category page, for example /category/puzzle-games.
export const categoryPath = (genre: string) => `/category/${genre.toLowerCase()}-games`;

// Longest feedback message a player can send.
export const MAX_FEEDBACK = 1000;
