import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GameCard from "@/components/GameCard";
import GamePlayer from "@/components/GamePlayer";
import { games } from "@/lib/games";
import { gameQuestions } from "@/lib/gameQuestions";
import { visibleGames } from "@/lib/gameSettings";
import { categoryOf } from "@/lib/categories";
import { GAMES_PATH, SITE_URL, categoryPath } from "@/lib/site";
import { statsReady } from "@/lib/statsStore";

// The feedback form only opens once the private email settings exist. After changing them
// in Vercel, redeploy the site.
const feedback = !!process.env.RESEND_API_KEY && !!process.env.FEEDBACK_TO;

export const revalidate = 300;

export function generateStaticParams() {
  return games.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const g = (await visibleGames()).find((x) => x.slug === params.slug);
  if (!g) return {};
  const title = `${g.name}: ${g.searchTitle} | Dev Neon`;
  const description = g.searchText;
  const url = `${GAMES_PATH}/${g.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", siteName: "Dev Neon", images: [g.shareImage] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function GamePage({ params }: { params: { slug: string } }) {
  const shown = await visibleGames();
  const g = shown.find((x) => x.slug === params.slug);
  if (!g) notFound();

  // Up to three from the same category, then the games after this one, so every game gets linked from the others.
  const at = shown.indexOf(g);
  const others = [...shown.slice(at + 1), ...shown.slice(0, at)];
  const next = Array.from(new Set([...others.filter((x) => x.genre === g.genre).slice(0, 3), ...others])).slice(0, 6);
  const questions = gameQuestions[g.slug] ?? [];
  const category = `${categoryOf(g.genre).label} games`;
  const url = `${SITE_URL}${GAMES_PATH}/${g.slug}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: g.name,
      description: g.description,
      url,
      image: `${SITE_URL}${g.shareImage}`,
      genre: g.genre,
      gamePlatform: "Web browser",
      playMode: "SinglePlayer",
      isAccessibleForFree: true,
      author: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Games", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: category, item: `${SITE_URL}${categoryPath(g.genre)}` },
        { "@type": "ListItem", position: 3, name: g.name, item: url },
      ],
    },
  ];

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-paper/60">
        <Link href="/" className="hover:text-neon">Games</Link>
        <span aria-hidden="true" className="mx-2">/</span>
        <Link href={categoryPath(g.genre)} className="hover:text-neon">{category}</Link>
        <span aria-hidden="true" className="mx-2">/</span>
        <span className="text-paper">{g.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <GamePlayer slug={g.slug} name={g.name} genre={g.genre} src={g.src} cover={g.cover} controls={g.controls} feedback={feedback} counts={statsReady} />

          <div className="mt-8 grid gap-10 rounded-xl bg-[#10201a] p-6 sm:p-8 md:grid-cols-2">
            <section className="md:col-span-2 max-w-[68ch]">
              <h2 className="font-display text-xl font-semibold mb-3">About {g.name}</h2>
              <p className="text-paper/75 leading-relaxed">{g.description}</p>
              <p className="mt-3 text-paper/75 leading-relaxed">
                {g.name} is free and runs in your browser on a phone, tablet or computer. There is nothing to
                download.
              </p>
            </section>
            <section>
              <h2 className="font-display text-lg font-semibold mb-3">Controls</h2>
              <dl className="text-[0.95rem]">
                {g.controls.map((c) => (
                  <div key={c.input} className="flex justify-between gap-4 border-b border-white/10 py-2.5">
                    <dt className="font-medium">{c.input}</dt>
                    <dd className="text-paper/70 text-right">{c.action}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <h2 className="font-display text-lg font-semibold mb-3">Tips</h2>
              <ul className="space-y-3 text-[0.95rem] text-paper/75 leading-relaxed list-disc pl-5 marker:text-neon">
                {g.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
            {questions.length > 0 && (
              <section className="md:col-span-2">
                <h2 className="font-display text-lg font-semibold mb-4">Questions about {g.name}</h2>
                <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2 text-[0.95rem]">
                  {questions.map((x) => (
                    <div key={x.question}>
                      <dt className="font-medium">{x.question}</dt>
                      <dd className="mt-1.5 text-paper/75 leading-relaxed">{x.answer}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <p className="md:col-span-2 text-sm text-paper/60">Built with {g.builtWith.join(", ")}</p>
          </div>
        </div>

        <aside aria-label="Play next">
          <h2 className="font-display text-lg font-semibold mb-4">Play next</h2>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-5">
            {next.map((x) => (
              <GameCard key={x.slug} game={x} sizes="(max-width: 1024px) 50vw, 260px" />
            ))}
          </div>
        </aside>
      </div>
    </article>
  );
}
