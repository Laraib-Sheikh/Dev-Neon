// The software-company version of this page is in the git history, before December 2026.
import type { Metadata } from "next";
import Link from "next/link";
import GamesLayout from "@/app/devsneongames/layout";
import GameCard from "@/components/GameCard";
import { games as allGames, genresOf } from "@/lib/games";
import { visibleGames } from "@/lib/gameSettings";
import { SITE_DESCRIPTION } from "@/lib/site";

const title = "About Dev Neon | Gaming Startup";

export const metadata: Metadata = {
  title,
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { title, description: SITE_DESCRIPTION, url: "/about", type: "website", siteName: "Dev Neon", images: [allGames[0].shareImage] },
  twitter: { card: "summary_large_image" },
};

const link = "text-neon underline underline-offset-4 hover:text-paper";
const heading = "mt-9 mb-2 font-display text-xl font-semibold text-paper";

export const revalidate = 300;

export default async function AboutPage() {
  const games = await visibleGames();
  return (
    <GamesLayout>
      <article className="leading-relaxed text-paper/80">
        <div className="max-w-[68ch]">
          <h1 className="font-display text-3xl font-semibold text-paper">About Dev Neon</h1>
          <p className="mt-6">
            Dev Neon is a gaming startup from Lahore, Pakistan. We make free games that you play in your
            browser, on a phone, tablet or computer. There is nothing to download and no account to create.
          </p>

          <h2 className={heading}>What we make</h2>
          <p>
            There are {games.length} games on the site today, in {genresOf(games).length} categories, from puzzle and word
            games to racing, flying and cooking. We design and build every one ourselves, and we keep adding
            new ones.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {games.slice(0, 6).map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
        <p className="mt-4">
          <Link className={link} href="/">See all games</Link>
        </p>

        <div className="max-w-[68ch]">
          <h2 className={heading}>How the games stay free</h2>
          <p>
            The site is supported by ads, so playing costs you nothing. Our{" "}
            <Link className={link} href="/privacy">privacy policy</Link> explains how ads work here and what is
            saved on your device.
          </p>

          <h2 className={heading}>Contact</h2>
          <p>
            Found a problem, or have an idea for a game? Email{" "}
            <a className={link} href="mailto:hello@devneon.com">hello@devneon.com</a>.
          </p>
        </div>
      </article>
    </GamesLayout>
  );
}
