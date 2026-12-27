"use client";

import { useEffect, useState } from "react";
import type { GameChange, GameSettings } from "@/lib/gameSettings";
import { card, many, quiet, type AdminGame, type Call } from "@/components/admin/parts";

export default function GamesManager({ call, games }: { call: Call; games: AdminGame[] }) {
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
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
  const q = query.trim().toLowerCase();
  const list = games
    .filter((g) => `${g.name} ${g.genre}`.toLowerCase().includes(q))
    // The featured game first, then the hidden ones, so both are easy to find.
    .sort((a, b) => Number(b.slug === settings?.featured) - Number(a.slug === settings?.featured) || Number(hidden.includes(b.slug)) - Number(hidden.includes(a.slug)));

  return (
    <>
      <p className="mt-7 font-display text-xl font-semibold leading-snug sm:text-2xl">
        {settings ? `${many(games.length - hidden.length, "game")} on the site${hidden.length ? `, ${hidden.length} hidden` : ""}.` : error ? "" : "Loading..."}
      </p>
      <p className="mt-1 max-w-[80ch] text-sm text-paper/65">
        A hidden game leaves the home page, menu, search and sitemap, and its page says &ldquo;not found&rdquo;. Nothing is deleted, so you can show it
        again at any time. The featured game is the big one on the home page.
      </p>
      {error && <p role="alert" className={`${card} mt-4 p-4 text-[#ffb4a2]`}>{error}</p>}
      <p role="status" className={done ? `${card} mt-4 p-4 text-sm` : "sr-only"}>{done && `${done} Visitors see it the next time they open a page.`}</p>
      {settings && (
        <>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a game"
            aria-label="Find a game"
            className="mt-5 h-10 w-full max-w-sm rounded-lg bg-white/10 px-3.5 text-paper placeholder:text-paper/60 focus-visible:outline-neon"
          />
          {!list.length && <p className="mt-5 text-sm text-paper/65">No game matches that.</p>}
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {list.map((g) => {
              const isHidden = hidden.includes(g.slug);
              const isFeatured = g.slug === settings.featured;
              return (
                <li key={g.slug} className={`${card} flex min-w-0 flex-wrap items-center gap-3 p-3`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.cover} alt="" loading="lazy" className={`h-12 w-[4.8rem] shrink-0 rounded-md object-cover ${isHidden ? "opacity-40 grayscale" : ""}`} />
                  <span className="min-w-[8rem] flex-1 text-sm">
                    <span className="block font-medium">{g.name}</span>
                    <span className={isFeatured ? "text-neon" : "text-paper/65"}>{isHidden ? "Hidden" : isFeatured ? "Featured" : g.genre}</span>
                  </span>
                  <span className="flex gap-2">
                    {!isHidden && (
                      <button type="button" disabled={busy} aria-label={`${isFeatured ? "Stop featuring" : "Feature"} ${g.name}`} onClick={() => change(g, isFeatured ? "unfeature" : "feature")} className={`${quiet} disabled:opacity-50`}>
                        {isFeatured ? "Stop featuring" : "Feature"}
                      </button>
                    )}
                    <button type="button" disabled={busy} aria-label={`${isHidden ? "Show" : "Hide"} ${g.name}`} onClick={() => change(g, isHidden ? "show" : "hide")} className={`${quiet} disabled:opacity-50`}>
                      {isHidden ? "Show" : "Hide"}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
