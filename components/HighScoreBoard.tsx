import Image from "next/image";
import Link from "next/link";
import { countryName } from "@/lib/countries";
import type { Game } from "@/lib/games";
import { PLACES, type Board } from "@/lib/highScores";
import { GAMES_PATH } from "@/lib/site";

const MOST = 12; // games on the board at once

// The top three players of each game, with the newest record first.
export default function HighScoreBoard({ boards, games }: { boards: Board[]; games: Game[] }) {
  const shown = boards
    .flatMap((b) => {
      const game = games.find((g) => g.slug === b.slug);
      return game ? [{ game, top: b.top }] : [];
    })
    .slice(0, MOST);

  return (
    <section id="high-scores" aria-labelledby="high-scores-title" className="mb-5 scroll-mt-20 rounded-xl bg-[#10201a] p-3 sm:p-4">
      <h2 id="high-scores-title" className="flex items-center gap-2 font-display text-lg font-semibold">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-[#ffb02e]">
          <path d="M7 4h10v5a5 5 0 0 1-10 0ZM12 14v4M8.5 20h7M7 6H4a3 3 0 0 0 3.5 4M17 6h3a3 3 0 0 1-3.5 4" />
        </svg>
        High scores
      </h2>
      <p className="mt-0.5 text-sm text-paper/75">
        {shown.length ? "Can you beat them? Reach the top three in a game to add your name." : "Nobody is on the board yet. Get a high score in a game and be the first."}
      </p>
      {shown.length > 0 && (
        <ul className="-mx-1 mt-3 flex snap-x gap-3 overflow-x-auto px-1 pb-2 pt-1">
          {shown.map(({ game, top }) => (
            <li key={game.slug} className="w-[264px] shrink-0 snap-start">
              <Link href={`${GAMES_PATH}/${game.slug}`} className="block h-full rounded-lg bg-white/[0.06] p-3 transition-colors hover:bg-white/[0.11] focus-visible:outline-neon">
                <span className="flex items-center gap-2.5">
                  <Image src={game.cover} alt="" width={64} height={40} unoptimized={game.cover.endsWith(".svg")} className="h-9 w-[3.6rem] rounded object-cover" />
                  <span className="min-w-0 truncate font-display font-semibold">{game.name}</span>
                </span>
                <ol className="mt-2.5 grid gap-1.5 text-sm">
                  {top.map((t, i) => (
                    <li key={i} className="flex items-baseline gap-2">
                      <span className={`w-3 shrink-0 font-semibold tabular-nums ${i ? "text-paper/70" : "text-[#ffb02e]"}`}>{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{t.name}</span>
                        {t.country && <span className="text-paper/65"> {countryName(t.country)}</span>}
                      </span>
                      <span className={`shrink-0 font-semibold tabular-nums ${i ? "" : "text-[#ffb02e]"}`}>{t.score.toLocaleString("en")}</span>
                    </li>
                  ))}
                  {Array.from({ length: PLACES - top.length }, (_, i) => (
                    <li key={`free-${i}`} className="flex items-baseline gap-2 text-paper/60">
                      <span className="w-3 shrink-0 font-semibold tabular-nums">{top.length + i + 1}</span>
                      Free place
                    </li>
                  ))}
                </ol>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
