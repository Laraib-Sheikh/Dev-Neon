"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import GameCard from "@/components/GameCard";
import { useGames } from "@/components/GamesContext";
import { genresOf, randomGame, type Game } from "@/lib/games";
import { recentGames, savedGames } from "@/lib/deviceList";
import { GAMES_PATH } from "@/lib/site";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

// Every game, with the first one large. Also shown before the browser code
// loads, so search engines always see the full list.
export function GameWall() {
  const router = useRouter();
  const games = useGames();
  const [first, ...rest] = games;
  return (
    <section>
      <h1 className="mb-3 font-display text-xl font-semibold">Free online games</h1>
      <div className={grid}>
        <div className="col-span-2 sm:col-span-3 lg:col-span-2 lg:row-span-2">
          <GameCard game={first} featured sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        {rest.map((g) => (
          <GameCard key={g.slug} game={g} />
        ))}
        <button
          type="button"
          onClick={() => router.push(`${GAMES_PATH}/${randomGame(games).slug}`)}
          className="flex min-h-24 flex-col sm:col-span-2 lg:col-span-3 justify-end rounded-xl bg-neon p-3 text-left text-night transition-colors hover:bg-paper focus-visible:outline-neon"
        >
          <span className="font-display text-lg font-semibold leading-tight sm:text-xl">Random game</span>
          <span className="text-sm">Pick one for me</span>
        </button>
      </div>
    </section>
  );
}

export default function GameBrowser() {
  const wanted = useSearchParams().get("genre");
  const games = useGames();
  const genre = genresOf(games).find((g) => g.toLowerCase() === wanted);
  const [mine, setMine] = useState<{ title: string; list: Game[] }[]>([]);

  useEffect(() => {
    const find = (slugs: string[]) => slugs.flatMap((slug) => games.find((g) => g.slug === slug) ?? []);
    setMine([
      { title: "Saved games", list: find(savedGames()) },
      { title: "Continue playing", list: find(recentGames()).slice(0, 4) },
    ]);
  }, [games]);

  if (genre)
    return (
      <section>
        <h1 className="mb-3 font-display text-xl font-semibold">{genre} games</h1>
        <div className={grid}>
          {games.filter((g) => g.genre === genre).map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
        <h2 className="mb-3 mt-10 font-display text-xl font-semibold">Other games</h2>
        <div className={grid}>
          {games.filter((g) => g.genre !== genre).map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
      </section>
    );

  return (
    <>
      <GameWall />
      {mine.filter((row) => row.list.length > 0).map((row) => (
        <section key={row.title} className="mt-10">
          <h2 className="mb-3 font-display text-xl font-semibold">{row.title}</h2>
          <div className={grid}>
            {row.list.map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
