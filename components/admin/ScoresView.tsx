"use client";

import { useEffect, useState } from "react";
import { card, country, Cover, moment, quiet, whole, type AdminGame, type Call } from "@/components/admin/parts";
import type { PrivateScore } from "@/lib/highScores";

// Everybody on the high score board, with the private emails and a button to remove an entry.
export default function ScoresView({ call, games }: { call: Call; games: AdminGame[] }) {
  const [rows, setRows] = useState<PrivateScore[] | null>(null);
  const [sure, setSure] = useState(""); // the entry waiting for a second press
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    call<{ scores: PrivateScore[] }>("/api/admin/high-scores").then((d) => setRows(d.scores), (e: Error) => setError(e.message));
  }, [call]);

  const remove = async (r: PrivateScore) => {
    if (sure !== r.id) return setSure(r.id);
    setBusy(true);
    setError("");
    setDone("");
    try {
      setRows((await call<{ scores: PrivateScore[] }>("/api/admin/high-scores", { remove: r.id })).scores);
      setDone(`${r.name} was removed.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSure("");
      setBusy(false);
    }
  };

  const boards = games.flatMap((game) => {
    const top = rows?.filter((r) => r.slug === game.slug) ?? [];
    return top.length ? [{ game, top }] : [];
  });

  return (
    <div className="mt-5">
      {error && <p role="alert" className={`${card} mb-4 p-4 text-[#ffb4a2]`}>{error}</p>}
      <p role="status" className={done ? `${card} mb-4 p-4 text-sm` : "sr-only"}>{done}</p>
      {!rows && !error && <p className="text-paper/65">Loading...</p>}
      {rows && !boards.length && <p className={`${card} p-5`}>Nobody is on the board yet.</p>}
      <div className="grid gap-4">
        {boards.map(({ game, top }) => (
          <section key={game.slug} className={`${card} p-4 sm:p-5`}>
            <h2 className="flex items-center gap-3 font-display text-lg font-semibold"><Cover game={game} />{game.name}</h2>
            <ol className="mt-2 divide-y divide-white/[0.07]">
              {top.map((r, i) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                  <span className="w-4 font-semibold tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block break-words font-medium">{r.name}</span>
                    <span className="mt-0.5 block text-paper/65">{r.country ? country(r.country) : "No country"}, {moment(r.at)}</span>
                    {r.email ? <a href={`mailto:${r.email}`} className="mt-0.5 block break-all text-neon hover:underline focus-visible:outline-neon">{r.email}</a> : <span className="mt-0.5 block text-paper/65">No email given</span>}
                  </span>
                  <span className="font-semibold tabular-nums">{whole(r.score)}</span>
                  <button type="button" disabled={busy} onClick={() => remove(r)} aria-label={sure === r.id ? `Yes, remove ${r.name}` : `Remove ${r.name}`} className={`${quiet} disabled:opacity-50 ${sure === r.id ? "text-[#ffb4a2]" : ""}`}>
                    {sure === r.id ? "Yes, remove" : "Remove"}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <p className="mt-4 max-w-[80ch] text-sm text-paper/65">
        Visitors see the name, country and score, never the email. Scores are sent by the player&rsquo;s browser, so somebody with technical
        skill can fake one. If a score or name looks wrong, remove it. Removing cannot be undone. An entry is also deleted when three better scores push it off the board.
      </p>
    </div>
  );
}
