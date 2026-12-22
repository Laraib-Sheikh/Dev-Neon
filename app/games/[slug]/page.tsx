import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import TagLabel from "@/components/TagLabel";
import GameCard from "@/components/GameCard";
import GamePlayer from "@/components/GamePlayer";
import { games } from "@/lib/games";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return games.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = games.find((x) => x.slug === params.slug);
  if (!g) return {};
  return {
    title: `${g.name} — Free ${g.genre.toLowerCase()} game — Dev Neon`,
    description: g.tagline,
    alternates: { canonical: `/games/${g.slug}` },
  };
}

export default function GamePage({ params }: { params: { slug: string } }) {
  const g = games.find((x) => x.slug === params.slug);
  if (!g) notFound();

  const more = games.filter((x) => x.slug !== g.slug).slice(0, 3);

  const gameJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: g.name,
    description: g.description,
    url: `${SITE_URL}/games/${g.slug}`,
    genre: g.genre,
    gamePlatform: "Web browser",
    author: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <article className="max-w-wrap mx-auto px-6 pt-12 pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gameJsonLd) }} />

      <Link
        href="/games"
        className="text-sm text-soft hover:text-green mb-6 inline-flex items-center gap-1 group"
      >
        <span className="transition-transform group-hover:-translate-x-1">←</span> All games
      </Link>
      <h1 className="font-display text-4xl font-semibold leading-[1.1] mb-6">{g.name}</h1>

      <GamePlayer name={g.name} src={g.src} cover={g.cover} />

      <div className="mt-14 grid gap-10 md:grid-cols-3">
        <div>
          <TagLabel>about</TagLabel>
          <p className="text-[0.95rem] text-soft leading-relaxed">{g.description}</p>
          <div className="flex flex-wrap gap-1.5 mt-5">
            {g.builtWith.map((s) => (
              <span key={s} className="text-xs font-mono text-soft bg-panel px-2 py-1 rounded">
                {s}
              </span>
            ))}
          </div>
        </div>
        <div>
          <TagLabel>controls</TagLabel>
          <dl className="space-y-3 text-[0.95rem]">
            {g.controls.map((c) => (
              <div key={c.input} className="flex justify-between gap-4 border-b hairline pb-3">
                <dt className="font-medium">{c.input}</dt>
                <dd className="text-soft text-right">{c.action}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <TagLabel>tips</TagLabel>
          <ul className="space-y-3 text-[0.95rem] text-soft leading-relaxed">
            {g.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      {more.length > 0 && (
        <div className="mt-24">
          <p className="font-display text-xl font-semibold mb-5">More games</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {more.map((x) => (
              <GameCard key={x.slug} game={x} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
