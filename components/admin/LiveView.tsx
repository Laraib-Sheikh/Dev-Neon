"use client";

import { useCallback, useEffect, useState } from "react";
import type { LiveRow } from "@/lib/activity";
import { card, country, Cover, label, many, pageName, spent, type AdminGame, type Call, type Names } from "@/components/admin/parts";

const EVERY = 20_000;

export default function LiveView({ call, names, games }: { call: Call; names: Names; games: AdminGame[] }) {
  const [rows, setRows] = useState<LiveRow[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      call<{ live: LiveRow[] }>("/api/admin/activity?live=1").then(
        (d) => {
          setRows(d.live);
          setError("");
        },
        (e: Error) => setError(e.message),
      ),
    [call],
  );

  // Only asks while this tab is on screen, to spare the free database.
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && load();
    look();
    const timer = setInterval(look, EVERY);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [load]);

  const game = (r: LiveRow) => games.find((g) => g.slug === (r.kind === "play" ? r.name : r.name.split("/")[2]));

  return (
    <div className="mt-5">
      {error && <p role="alert" className={`${card} mb-4 p-4 text-[#ffb4a2]`}>{error}</p>}
      {(rows || !error) && (
        <section className={`${card} p-4 sm:p-5`}>
          <p aria-live="polite" className="flex items-center gap-3 font-display text-xl font-semibold">
            {!!rows?.length && <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-neon" />}
            {!rows ? "Loading..." : rows.length ? `${many(rows.length, "visitor")} on the site now` : "Nobody is on the site right now"}
          </p>
          {!!rows?.length && (
            <ul className="mt-3 divide-y divide-white/[0.07]">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3 text-sm">
                  <Cover game={game(r)} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{r.kind === "play" ? `Playing ${names[r.name] ?? r.name}` : `Looking at ${pageName(r.name, names)}`}</span>
                    <span className="mt-0.5 block text-paper/65">
                      {[label(r.id), r.country ? country(r.country) : "Country unknown", r.device, r.browser].filter(Boolean).join(", ")}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">{r.ms < 1000 ? "Just arrived" : spent(r.ms)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <p className="mt-4 text-sm text-paper/65">Updates by itself every 20 seconds. Someone who leaves can stay on this list for up to 2 minutes.</p>
    </div>
  );
}
