import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GameFrame from "@/components/GameFrame";
import { games } from "@/lib/games";
import { visibleGames } from "@/lib/gameSettings";
import { GAMES_PATH } from "@/lib/site";
import { statsReady } from "@/lib/statsStore";

// The game alone, filling the window. For iPhones, which cannot put part of a page in fullscreen.
export const revalidate = 300;
export const generateStaticParams = () => games.map((g) => ({ slug: g.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = games.find((x) => x.slug === params.slug);
  return { title: g?.name, robots: { index: false }, alternates: { canonical: `${GAMES_PATH}/${params.slug}` } };
}

export default async function FullscreenPage({ params }: { params: { slug: string } }) {
  const g = (await visibleGames()).find((x) => x.slug === params.slug);
  if (!g) notFound();
  return (
    <div className="games-shell fixed inset-0 bg-night">
      <GameFrame slug={g.slug} name={g.name} src={g.src} counted={statsReady} />
    </div>
  );
}
