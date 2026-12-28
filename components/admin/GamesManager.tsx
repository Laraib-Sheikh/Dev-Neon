"use client";

import { useEffect, useState } from "react";
import { minutes } from "@/components/admin/dates";
import { card, Cover, Download, many, quiet, segment, spent, whole, type AdminGame, type Call, type Save } from "@/components/admin/parts";
import type { ActivityReport, GameRow } from "@/lib/activity";
import type { GameChange, GameSettings } from "@/lib/gameSettings";

const filters = ["All", "Played", "Not played", "Hidden"] as const;
const orders = {
  "Time played": (g?: GameRow) => g?.ms ?? 0,
  "Times started": (g?: GameRow) => g?.plays ?? 0,
  Players: (g?: GameRow) => g?.visitors ?? 0,
};

// Every game: how much it is played, and the buttons to hide or feature it.
export default function GamesManager({ call, games, report, save }: { call: Call; games: AdminGame[]; report: ActivityReport; save: Save }) {
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [order, setOrder] = useState<keyof typeof orders>("Time played");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    call<GameSettings>("/api/admin/games").then(setSettings, (e: Error) => setError(e.message));
  }, [call]);

  const change = async (game: AdminGame, what: GameChange) => {
    setBusy(true);
    setError("");
    setDone("");
    try {
      setSettings(await call<GameSettings>("/api/admin/games", { game: game.slug, change: what }));
      setDone(
        {
          hide: `${game.name} is now hidden.`,
          show: `${game.name} is visible again.`,
          feature: `${game.name} is now the big game on the home page.`,
          unfeature: "The home page shows the newest game large again.",
        }[what],
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const hidden = settings?.hidden ?? [];
  const played = new Map(report.games.map((g) => [g.slug, g]));
  const q = query.trim().toLowerCase();
  const fits = (g: AdminGame, f: typeof filter) =>
    f === "All" || (f === "Hidden" ? hidden.includes(g.slug) : played.has(g.slug) === (f === "Played"));
  const by = orders[order];
  const list = games
    .filter((g) => fits(g, filter) && `${g.name} ${g.genre}`.toLowerCase().includes(q))
    .sort((a, b) => by(played.get(b.slug)) - by(played.get(a.slug)));

  const columns = "lg:grid-cols-[minmax(0,1fr)_3.75rem_4rem_6rem_12.5rem] xl:grid-cols-[minmax(0,1fr)_5rem_5rem_6.5rem_6.5rem_13.5rem]";
  const stats = (g?: GameRow) => [
    ["Players", g ? whole(g.visitors) : "0"],
    ["Started", g ? whole(g.plays) : "0"],
    ["Time played", g ? spent(g.ms) : "-"],
    ["Average", g ? spent(g.ms / g.plays) : "-"],
  ];

  // On a small computer screen there is no room for the average.
  const narrow = (name: string) => (name === "Average" ? "lg:hidden xl:block" : "");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a game"
          aria-label="Find a game"
          className="h-10 w-full rounded-lg bg-white/10 px-3.5 text-paper placeholder:text-paper/60 focus-visible:outline-neon sm:w-56"
        />
        <div role="group" aria-label="Show" className="flex flex-wrap rounded-lg bg-white/5 p-1">
          {filters.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)} className={segment(f === filter)}>
              {f} <span className="ml-0.5 text-paper/60">{games.filter((g) => fits(g, f)).length}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 items-center justify-end gap-1">
          <label className="flex items-center gap-2 text-sm text-paper/65">
            Sort by
            <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} className="h-10 rounded-lg bg-[#1d2f28] px-2.5 text-paper focus-visible:outline-neon">
              {Object.keys(orders).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <Download
            what="all games"
            save={() =>
              save("games", [
                ["Game", "Category", "Players", "Times started", "Minutes played", "Longest play (minutes)", "Hidden"],
                ...games.map((g) => {
                  const p = played.get(g.slug);
                  return [g.name, g.genre, p?.visitors ?? 0, p?.plays ?? 0, minutes(p?.ms ?? 0), minutes(p?.longest ?? 0), hidden.includes(g.slug) ? "Yes" : "No"];
                }),
              ])
            }
          />
        </div>
      </div>

      {error && <p role="alert" className={`${card} mt-4 p-4 text-[#ffb4a2]`}>{error}</p>}
      <p role="status" className={done ? `${card} mt-4 p-4 text-sm` : "sr-only"}>{done && `${done} Visitors see it the next time they open a page.`}</p>

      <div className={`${card} mt-4`}>
        <div aria-hidden className={`hidden gap-4 border-b border-white/10 px-5 py-3 text-sm text-paper/60 lg:grid ${columns}`}>
          <span>Game</span>
          {stats().map(([name]) => <span key={name} className={`text-right ${narrow(name)}`}>{name}</span>)}
        </div>
        {!list.length && <p className="p-5 text-sm text-paper/65">{q ? "No game matches that." : filter === "Hidden" ? "No games are hidden." : "No games here in these dates."}</p>}
        <ul className="divide-y divide-white/[0.06]">
          {list.map((g) => {
            const isHidden = hidden.includes(g.slug);
            const isFeatured = g.slug === settings?.featured;
            return (
              <li key={g.slug} className={`grid items-center gap-x-4 gap-y-3 px-4 py-3 text-sm sm:px-5 ${columns}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <Cover game={g} faded={isHidden} size="h-12 w-[4.8rem]" />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {g.name}
                      {(isHidden || isFeatured) && (
                        <span className={`ml-2 inline-block rounded px-1.5 py-0.5 text-xs ${isFeatured ? "bg-neon text-night" : "bg-white/15"}`}>{isFeatured ? "Featured" : "Hidden"}</span>
                      )}
                    </p>
                    <p className="text-paper/60">{g.genre}</p>
                  </div>
                </div>
                <dl className="grid grid-cols-4 gap-2 lg:contents">
                  {stats(played.get(g.slug)).map(([name, value]) => (
                    <div key={name} className={`lg:text-right ${narrow(name)}`}>
                      <dt className="text-xs text-paper/60 lg:sr-only">{name}</dt>
                      <dd className={`tabular-nums ${played.has(g.slug) ? "" : "text-paper/60"}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
                {settings && (
                  <div className="flex gap-2 lg:justify-end">
                    {!isHidden && (
                      <button type="button" disabled={busy} aria-label={`${isFeatured ? "Stop featuring" : "Feature"} ${g.name}`} onClick={() => change(g, isFeatured ? "unfeature" : "feature")} className={`${quiet} disabled:opacity-50`}>
                        {isFeatured ? "Stop featuring" : "Feature"}
                      </button>
                    )}
                    <button type="button" disabled={busy} aria-label={`${isHidden ? "Show" : "Hide"} ${g.name}`} onClick={() => change(g, isHidden ? "show" : "hide")} className={`${quiet} disabled:opacity-50`}>
                      {isHidden ? "Show" : "Hide"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 max-w-[80ch] text-sm text-paper/65">
        The featured game is the big one on the home page. A hidden game leaves the home page, menu, search and sitemap, and its page says
        &ldquo;not found&rdquo;. Nothing is deleted, so you can show it again at any time. {settings && `${many(games.length - hidden.length, "game")} on the site now.`}
      </p>
    </>
  );
}
