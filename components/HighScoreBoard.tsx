import Image from "next/image";
import Link from "next/link";
import { countryName } from "@/lib/countries";
import type { Game } from "@/lib/games";
import { PLACES, type Board, type HighScore } from "@/lib/highScores";
import { GAMES_PATH } from "@/lib/site";

const ROWS = 5; // games in the list beside the big one
const MOST = 12; // games on the board at once
// Games that fill the board until enough others have a high score. Each one must have a score.
const CHALLENGES = ["fox-dash", "canyon-post", "bear-bakery", "slab-tower", "curve-kick", "penguin-slide"];

type Entry = { game: Game; top: HighScore[] };

const amber = "text-[#ffb02e]";
const digits = "font-mono font-semibold tabular-nums";

// One game in the list: its best player, or an invitation when nobody has a score yet.
function Row({ game, top, className = "" }: Entry & { className?: string }) {
  const best = top[0];
  return (
    <li className={className}>
      <Link href={`${GAMES_PATH}/${game.slug}`} className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.07] focus-visible:outline-neon">
        <Image src={game.cover} alt="" width={72} height={45} unoptimized={game.cover.endsWith(".svg")} className="h-10 w-16 shrink-0 rounded-md object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-snug">{best ? best.name : game.name}</span>
          <span className="block truncate text-sm leading-snug text-paper/65">
            {best ? [game.name, countryName(best.country)].filter(Boolean).join(", ") : "No high score yet"}
          </span>
        </span>
        {best ? (
          <span className={`shrink-0 text-lg ${digits} ${amber}`}>{best.score.toLocaleString("en")}</span>
        ) : (
          <span className="shrink-0 text-sm font-semibold text-neon">Play</span>
        )}
      </Link>
    </li>
  );
}

// The game with the newest record, shown large with its top three.
function Spotlight({ game, top }: Entry) {
  return (
    <Link href={`${GAMES_PATH}/${game.slug}`} className="group relative flex min-h-[280px] flex-col justify-end overflow-hidden rounded-lg focus-visible:outline-neon">
      <Image
        src={game.cover}
        alt=""
        fill
        unoptimized={game.cover.endsWith(".svg")}
        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        sizes="(max-width: 1024px) 100vw, 45vw"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-[#060d0a] from-15% via-[#060d0a]/75 via-55% to-transparent to-85%" />
      <span className="relative block p-4">
        <span className="flex items-end justify-between gap-3">
          <span className="min-w-0 truncate font-display text-xl font-semibold sm:text-2xl">{game.name}</span>
          <span className="shrink-0 rounded-md bg-neon px-3.5 py-1.5 text-sm font-semibold text-night transition-colors group-hover:bg-paper">
            {top.length ? "Beat it" : "Be the first"}
          </span>
        </span>
        <ol className="mt-2.5">
          {Array.from({ length: PLACES }, (_, i) => {
            const t = top[i];
            return (
              <li key={i} className={`flex items-baseline gap-3 border-t border-white/15 py-1.5 ${i ? "" : "text-lg"}`}>
                <span className={`w-4 shrink-0 ${digits} ${i ? "text-paper/70" : amber}`}>{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">
                  {t ? <span className="font-medium">{t.name}</span> : <span className="text-paper/65">Your name here</span>}
                  {t?.country && <span className="text-sm text-paper/70"> {countryName(t.country)}</span>}
                </span>
                {t && <span className={`shrink-0 ${digits} ${i ? "" : amber}`}>{t.score.toLocaleString("en")}</span>}
              </li>
            );
          })}
        </ol>
      </span>
    </Link>
  );
}

// The high score board on the home page. It keeps the same shape when it is empty.
export default function HighScoreBoard({ boards, games }: { boards: Board[]; games: Game[] }) {
  const find = (slug: string) => games.find((g) => g.slug === slug);
  const entries: Entry[] = boards.flatMap((b) => {
    const game = find(b.slug);
    return game ? [{ game, top: b.top }] : [];
  });
  const fill = CHALLENGES.flatMap((slug) => {
    const game = find(slug);
    return game && !entries.some((e) => e.game === game) ? [{ game, top: [] }] : [];
  });
  const all = [...entries, ...fill.slice(0, Math.max(0, ROWS + 1 - entries.length))].slice(0, MOST);
  if (!all.length) return null;
  const [first, ...rest] = all;
  const more = rest.slice(ROWS);

  return (
    <section id="high-scores" aria-labelledby="high-scores-title" className="mb-5 scroll-mt-20 overflow-hidden rounded-xl bg-[#0c1814] ring-1 ring-[#ffb02e]/35">
      {/* A row of light bulbs, like the sign above an arcade machine. */}
      <div aria-hidden className="h-3.5 bg-[#ffb02e]/10 bg-[radial-gradient(circle,#ffd48a_0_2px,rgba(255,176,46,0.35)_2.5px_4px,transparent_5px)] bg-[length:18px_14px] bg-center" />
      <div className="p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
          <h2 id="high-scores-title" className={`font-display text-2xl font-bold leading-tight sm:text-3xl ${amber}`}>High scores</h2>
          <p className="text-sm text-paper/75">Reach the top three in a game to put your name here.</p>
        </div>
        <div className="grid grid-cols-1 gap-x-4 gap-y-2 lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]">
          <Spotlight {...first} />
          <ul className="flex flex-col justify-between">
            {rest.slice(0, ROWS).map((e, i) => (
              // Phones have less room, so there the list is shorter while games have no score.
              <Row key={e.game.slug} {...e} className={i > 1 && !e.top.length ? "hidden lg:block" : ""} />
            ))}
          </ul>
        </div>
        {more.length > 0 && (
          <details className="mt-1">
            <summary className="w-fit cursor-pointer rounded px-2 py-2 text-sm font-medium text-neon hover:text-paper focus-visible:outline-neon">More high scores</summary>
            <ul className="grid grid-cols-1 gap-x-4 lg:grid-cols-2">
              {more.map((e) => <Row key={e.game.slug} {...e} />)}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}
