"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import GameCard from "@/components/GameCard";
import { games, genres, randomGame, type Game } from "@/lib/games";
import { recentGames } from "@/lib/recentGames";
import { GAMES_PATH } from "@/lib/site";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

// Every game, with the first one large. Also shown before the browser code
// loads, so search engines always see the full list.
export function GameWall() {
  const router = useRouter();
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
          onClick={() => router.push(`${GAMES_PATH}/${randomGame().slug}`)}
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
  const genre = genres.find((g) => g.toLowerCase() === wanted);
  const [recent, setRecent] = useState<Game[]>([]);

  useEffect(() => {
    setRecent(recentGames().flatMap((slug) => games.find((g) => g.slug === slug) ?? []));
  }, []);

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
      {recent.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-semibold">Continue playing</h2>
          <div className={grid}>
            {recent.slice(0, 4).map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
