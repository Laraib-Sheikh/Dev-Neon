import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import GameCard from "@/components/GameCard";
import { games } from "@/lib/games";
import { GAMES_PATH, SITE_URL } from "@/lib/site";

const title = "Free Online Games: Play in Your Browser | Dev Neon";
const description =
  "Play free online games by Dev Neon: puzzle, arcade, reflex and runner games. No download and no sign-up, on phone, tablet or computer.";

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
  const [featured, ...rest] = games;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd) }} />

      <h1 className="font-display text-2xl sm:text-3xl font-semibold mb-5">Free online games</h1>

      <Link
        href={`${GAMES_PATH}/${featured.slug}`}
        className="group relative flex min-h-[340px] sm:min-h-[420px] items-end overflow-hidden rounded-xl ring-1 ring-white/10 hover:ring-2 hover:ring-neon focus-visible:outline-neon"
      >
        <Image
          src={featured.cover}
          alt={`${featured.name}, a free online ${featured.genre.toLowerCase()} game`}
          fill
          priority
          unoptimized={featured.cover.endsWith(".svg")}
          className="object-cover"
          sizes="(max-width: 1440px) 100vw, 1440px"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-transparent" />
        <span className="relative block p-6 sm:p-8">
          <span className="block font-display text-3xl sm:text-4xl font-semibold">{featured.name}</span>
          <span className="mt-2 mb-5 block max-w-[48ch] text-paper/80 leading-relaxed">{featured.tagline}</span>
          <span className="inline-block bg-neon text-night px-7 py-3 rounded-md font-semibold transition-colors group-hover:bg-paper">
            Play now
          </span>
        </span>
      </Link>

      <h2 className="font-display text-xl font-semibold mt-12 mb-5">More games</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {rest.map((g) => (
          <GameCard key={g.slug} game={g} />
        ))}
      </div>

      <section className="mt-16 max-w-[68ch] text-paper/75 leading-relaxed">
        <h2 className="font-display text-xl font-semibold text-paper mb-3">Games made by Dev Neon</h2>
        <p>
          Every game here is original, designed and built by our studio. They run in your browser on a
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
