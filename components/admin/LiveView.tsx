"use client";

import { useCallback, useEffect, useState } from "react";
import type { LiveRow } from "@/lib/activity";
import { card, country, label, many, pageName, Panel, spent, type Call, type Names } from "@/components/admin/parts";

const EVERY = 20_000;

export default function LiveView({ call, names }: { call: Call; names: Names }) {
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

  return (
    <>
      <p aria-live="polite" className="mt-7 font-display text-xl font-semibold leading-snug sm:text-2xl">
        {rows ? (rows.length ? `${many(rows.length, "visitor")} on the site now.` : "Nobody is on the site right now.") : error ? "" : "Loading..."}
      </p>
      <p className="mb-5 mt-1 text-sm text-paper/65">Updates by itself every 20 seconds. Someone who leaves can stay on this list for up to 2 minutes.</p>
      {error && <p role="alert" className={`${card} mb-4 p-4 text-[#ffb4a2]`}>{error}</p>}
      {!!rows?.length && (
        <Panel title="What they are doing">
          <ul>
            {rows.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 border-b border-white/5 py-3 text-sm last:border-0">
                <span className="min-w-0">
                  <span className={`block font-medium ${r.kind === "play" ? "text-neon" : ""}`}>
                    {r.kind === "play" ? `Playing ${names[r.name] ?? r.name}` : `Looking at ${pageName(r.name, names)}`}
                  </span>
                  <span className="mt-0.5 block text-paper/65">
                    {[label(r.id), r.country ? country(r.country) : "Country unknown", r.device, r.browser].filter(Boolean).join(", ")}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">{r.ms < 1000 ? "Just arrived" : spent(r.ms)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
