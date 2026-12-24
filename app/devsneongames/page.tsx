import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import GameBrowser, { GameWall } from "@/components/GameBrowser";
import { games } from "@/lib/games";
import { GAMES_PATH, SITE_URL } from "@/lib/site";

const title = "Free Online Games: Play in Your Browser | Dev Neon";
const description =
  "Dev Neon is a gaming startup. Play our free online games in your browser: 3D, puzzle, racing, word, cooking and arcade. No download, no sign-up.";

export const metadata: Metadata = {
  title,
  description,
  // PORTFOLIO HIDDEN: "/" shows this same page, so it is the main address for Google.
  // alternates: { canonical: GAMES_PATH },
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website", siteName: "Dev Neon", images: [games[0].shareImage] },
  twitter: { card: "summary_large_image" },
};

const listJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: games.map((g, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: g.name,
    url: `${SITE_URL}${GAMES_PATH}/${g.slug}`,
  })),
};

export default function GamesPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd) }} />

      <Suspense fallback={<GameWall />}>
        <GameBrowser />
      </Suspense>

      <section className="mt-12 max-w-[68ch] text-paper/75 leading-relaxed">
        <h2 className="font-display text-xl font-semibold text-paper mb-3">Games made by Dev Neon</h2>
        <p>
          Dev Neon is a gaming startup. Every game here is original, designed and built by our studio. They run in your browser on a
          phone, tablet or computer. You don&apos;t need to download anything or create an account, and
          your best scores are saved on your own device.
        </p>
        <p className="mt-4">
          Want a game for your own brand or product?{" "}
          {/* PORTFOLIO HIDDEN: change the address back to "/contact". */}
          <Link href="mailto:hello@devneon.com" className="text-neon underline underline-offset-4 hover:text-paper">
            Email us about your project
          </Link>
          .
        </p>
      </section>
    </>
  );
}
