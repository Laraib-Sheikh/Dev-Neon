import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import GameCard from "@/components/GameCard";
import { MIN_LISTED, categoryOf } from "@/lib/categories";
import { games, genresOf, type Game } from "@/lib/games";
import { visibleGames } from "@/lib/gameSettings";
import { GAMES_PATH, SITE_URL, categoryPath } from "@/lib/site";

type Props = { params: { name: string } };

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return genresOf(games).map((genre) => ({ name: categoryPath(genre).split("/").pop()! }));
}

function find(shown: Game[], name: string) {
  const genre = genresOf(shown).find((g) => categoryPath(g).endsWith(`/${name}`));
  return genre && { genre, list: shown.filter((g) => g.genre === genre), ...categoryOf(genre) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = find(await visibleGames(), params.name);
  if (!c) return {};
  const title = `Free Online ${c.label} Games: Play in Your Browser | Dev Neon`;
  const url = categoryPath(c.genre);
  return {
    title,
    description: c.description,
    alternates: { canonical: url },
    ...(c.list.length < MIN_LISTED && { robots: { index: false, follow: true } }),
    openGraph: { title, description: c.description, url, type: "website", siteName: "Dev Neon", images: [c.list[0].shareImage] },
    twitter: { card: "summary_large_image" },
  };
}

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";
const heading = "mb-3 mt-10 font-display text-xl font-semibold";

export default async function CategoryPage({ params }: Props) {
  const shown = await visibleGames();
  const c = find(shown, params.name);
  if (!c) notFound();

  const title = `${c.label} games`;
  const url = `${SITE_URL}${categoryPath(c.genre)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description: c.description,
      url,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: c.list.map((g, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: g.name,
          url: `${SITE_URL}${GAMES_PATH}/${g.slug}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Games", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: title, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <p className="mb-5 mt-2 max-w-[68ch] leading-relaxed text-paper/75">{c.intro}</p>
      <div className={grid}>
        {c.list.map((g) => (
          <GameCard key={g.slug} game={g} />
        ))}
      </div>

      <section className="max-w-[68ch]">
        <h2 className={heading}>About these games</h2>
        <ul className="space-y-3 leading-relaxed text-paper/75">
          {c.list.map((g) => (
            <li key={g.slug}>
              <Link href={`${GAMES_PATH}/${g.slug}`} className="font-medium text-neon underline underline-offset-4 hover:text-paper">
                {g.name}
              </Link>
              : {g.tagline}
            </li>
          ))}
        </ul>
      </section>

      <h2 className={heading}>Other games</h2>
      <div className={grid}>
        {shown.filter((g) => g.genre !== c.genre).slice(0, 8).map((g) => (
          <GameCard key={g.slug} game={g} />
        ))}
      </div>
      <p className="mt-5">
        <Link href="/" className="text-neon underline underline-offset-4 hover:text-paper">See all games</Link>
      </p>
    </>
  );
}
