"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import GameCard from "@/components/GameCard";
import { useGames } from "@/components/GamesContext";
import { randomGame, type Game } from "@/lib/games";
import { recentGames, savedGames } from "@/lib/deviceList";
import { GAMES_PATH } from "@/lib/site";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

const BEFORE_BOARD = 6; // fills whole rows with two or three games side by side

// Every game, with the first one large. On a computer the high score board is at the top. On smaller
// screens it would hide the games, so there it comes after the first few.
function GameWall({ board }: { board: ReactNode }) {
  const router = useRouter();
  const games = useGames();
  const [first, ...rest] = games;
  return (
    <section>
      <h1 className="font-display text-xl font-semibold sm:text-2xl">Free online games</h1>
      <p className="mb-4 mt-1 text-paper/75">Tap a game to play. No download, no sign-up.</p>
      <div className={grid}>
        <div className="col-span-2 sm:col-span-3 lg:col-span-2 lg:row-span-2">
          <GameCard game={first} featured sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        {rest.slice(0, BEFORE_BOARD).map((g) => (
          <GameCard key={g.slug} game={g} />
        ))}
        {board && <div className="col-span-full min-w-0 lg:order-first">{board}</div>}
        {rest.slice(BEFORE_BOARD).map((g) => (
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

export default function GameBrowser({ board }: { board?: ReactNode }) {
  const games = useGames();
  const [mine, setMine] = useState<{ title: string; list: Game[] }[]>([]);

  useEffect(() => {
    const find = (slugs: string[]) => slugs.flatMap((slug) => games.find((g) => g.slug === slug) ?? []);
    setMine([
      { title: "Saved games", list: find(savedGames()) },
      { title: "Continue playing", list: find(recentGames()).slice(0, 4) },
    ]);
  }, [games]);

  return (
    <>
      <GameWall board={board} />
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
