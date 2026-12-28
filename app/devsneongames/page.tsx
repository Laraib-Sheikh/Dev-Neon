import type { Metadata } from "next";
import Link from "next/link";
import GameBrowser from "@/components/GameBrowser";
import HighScoreBoard from "@/components/HighScoreBoard";
import { visibleGames } from "@/lib/gameSettings";
import type { Game } from "@/lib/games";
import { readBoards } from "@/lib/highScoreStore";
import { GAMES_PATH, SITE_URL } from "@/lib/site";
import { statsReady } from "@/lib/statsStore";

const title = "Free Online Games: Play in Your Browser | Dev Neon";
const description =
  "Dev Neon is a gaming startup. Play our free online games in your browser: 3D, puzzle, racing, word, cooking and arcade. No download, no sign-up.";

export const revalidate = 300;

export const generateMetadata = async (): Promise<Metadata> => ({
  title,
  description,
  // PORTFOLIO HIDDEN: "/" shows this same page, so it is the main address for Google.
  // alternates: { canonical: GAMES_PATH },
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website", siteName: "Dev Neon", images: [(await visibleGames())[0].shareImage] },
  twitter: { card: "summary_large_image" },
});

const listJsonLd = (games: Game[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: games.map((g, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: g.name,
    url: `${SITE_URL}${GAMES_PATH}/${g.slug}`,
  })),
});

export default async function GamesPage() {
  const games = await visibleGames();
  // The home page must keep working without the database.
  const boards = statsReady
    ? await readBoards().catch((e) => {
        console.error("High scores not read:", e instanceof Error ? e.message : "unknown");
        return null;
      })
    : null;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd(games)) }} />

      <GameBrowser board={boards && <HighScoreBoard boards={boards} games={games} />} />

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
