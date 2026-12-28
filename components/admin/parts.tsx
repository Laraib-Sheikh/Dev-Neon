"use client";

import { useState, type ReactNode } from "react";
import type { Range } from "@/components/admin/dates";

// Words, numbers and building blocks shared by the views of the admin page.
export type AdminGame = { slug: string; name: string; genre: string; cover: string };
// Asks the server. With a body it sends a change.
export type Call = <T>(path: string, body?: object) => Promise<T>;

export type Names = Record<string, string>;
export type Load = <T>(range: Range, visitor?: string) => Promise<T>;
// Downloads rows as a spreadsheet. The first row holds the headings.
export type Save = (what: string, rows: (string | number)[][]) => void;

/* ---------- Words and numbers ---------- */

export const whole = (n: number) => n.toLocaleString("en");
export function time(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m ${s % 60}s` : `${whole(Math.floor(m / 60))}h ${m % 60}m`;
}
export const spent = (ms: number) => (ms < 1000 ? "Under 1s" : time(ms));
export const within = (ms: number) => spent(ms).replace("U", "u"); // in the middle of a sentence
export const many = (n: number, one: string) => `${whole(n)} ${one}${n === 1 ? "" : "s"}`;
export const clock = (t: number) => new Date(t).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
export const day = (t: number) => new Date(t).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
export const moment = (t: number) => `${day(t)}, ${clock(t)}`;
export const label = (id: string) => `Visitor ${id.slice(0, 6).toUpperCase()}`;

const regions = new Intl.DisplayNames("en", { type: "region" });
export const country = (code?: string) => {
  if (!code || code === "Unknown") return "Unknown";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
};

export function pageName(path: string, names: Names) {
  if (path === "/") return "Home page";
  const [where, query] = path.split("?genre=");
  if (query) return `${query[0].toUpperCase()}${query.slice(1)} games`;
  const [, folder, slug] = where.split("/");
  if (folder === "category" && slug) return `${slug[0].toUpperCase()}${slug.slice(1).replace(/-/g, " ")}`;
  if (slug && names[slug]) return folder === "fullscreen" ? `${names[slug]} (full screen)` : `${names[slug]} page`;
  return ({ "/devsneongames": "All games", "/about": "About", "/privacy": "Privacy policy" } as Names)[where] ?? where;
}

/* ---------- Pieces ---------- */

export const card = "rounded-xl bg-[#10201a] ring-1 ring-white/[0.08]";
export const button = "h-10 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-neon";
export const quiet = `${button} bg-white/10 hover:bg-white/20`;
export const link = "font-medium text-neon underline-offset-4 hover:underline focus-visible:outline-neon";
// One choice in a row of choices.
export const segment = (on: boolean) =>
  `h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-sm font-medium transition-colors focus-visible:outline-neon sm:px-3 ${on ? "bg-white/15 text-paper" : "text-paper/70 hover:text-paper"}`;

export const Download = ({ what, save }: { what: string; save: () => void }) => (
  <button type="button" onClick={save} title="Download as a spreadsheet" aria-label={`Download ${what} as a spreadsheet`} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-paper/65 transition-colors hover:bg-white/10 hover:text-paper focus-visible:outline-neon">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />
    </svg>
  </button>
);

export const Cover = ({ game, faded = false, size = "h-10 w-16" }: { game?: AdminGame; faded?: boolean; size?: string }) =>
  game ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={game.cover} alt="" loading="lazy" className={`${size} shrink-0 rounded-md object-cover ${faded ? "opacity-40 grayscale" : ""}`} />
  ) : null;

export function Panel({ title, note, save, more, children }: { title: string; note?: ReactNode; save?: () => void; more?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {save && <Download what={title.toLowerCase()} save={save} />}
        {more}
      </div>
      {note && <p className="mt-1 max-w-[80ch] text-sm text-paper/65">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export type Bar = { id: string; name: string; value: number; shown: string; share?: string; more?: string; cover?: AdminGame };

// A ranked list. The bar under each name compares it with the biggest one.
export function Bars({ rows, empty, first = 6 }: { rows: Bar[]; empty: string; first?: number }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return <p className="py-2 text-sm text-paper/65">{empty}</p>;
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <>
      <ol className="grid gap-4">
        {(all ? rows : rows.slice(0, first)).map((r) => (
          <li key={r.id} className="flex items-center gap-3 text-sm">
            <Cover game={r.cover} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 break-words font-medium">{r.name}</span>
                <span className="shrink-0 tabular-nums">
                  {r.shown}
                  {r.share && <span className="ml-2 inline-block w-9 text-right text-paper/60">{r.share}</span>}
                </span>
              </div>
              <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-white/[0.07]">
                <div className="h-full rounded-full bg-neon" style={{ width: r.value ? `max(6px, ${(r.value / top) * 100}%)` : 0 }} />
              </div>
              {r.more && <p className="mt-1.5 text-paper/65">{r.more}</p>}
            </div>
          </li>
        ))}
      </ol>
      {rows.length > first && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`${quiet} mt-4`}>
          {all ? "Show fewer" : `Show all ${whole(rows.length)}`}
        </button>
      )}
    </>
  );
}

export type Column<T> = { head: string; cell: (row: T) => ReactNode; number?: boolean };

export function Table<T>({ rows, columns, id, empty, onPick }: { rows: T[]; columns: Column<T>[]; id: (row: T) => string; empty: string; onPick?: (row: T) => void }) {
  const [shown, setShown] = useState(15);
  if (!rows.length) return <p className="py-3 text-sm text-paper/65">{empty}</p>;
  const side = (c: Column<T>) => (c.number ? "text-right tabular-nums" : "text-left");
  return (
    <>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Table, scroll sideways for more">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="text-paper/60">
              {columns.map((c) => (
                <th key={c.head} scope="col" className={`border-b border-white/10 py-2 pr-5 font-medium last:pr-1 ${side(c)}`}>{c.head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((row) => (
              <tr key={id(row)} onClick={onPick && (() => onPick(row))} className={onPick ? "cursor-pointer hover:bg-white/5" : ""}>
                {columns.map((c) => (
                  <td key={c.head} className={`border-b border-white/5 py-2.5 pr-5 last:pr-1 ${side(c)}`}>{c.cell(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button type="button" onClick={() => setShown(shown + 50)} className={`${quiet} mt-3`}>
          Show more ({whole(rows.length - shown)} left)
        </button>
      )}
    </>
  );
}

export const percent = (part: number, all: number) => `${all ? Math.round((part / all) * 100) : 0}%`;

// "Up from 29", compared with the period before.
export type Change = { up: boolean | null; text: string };
export const compare = (now: number, before: number | undefined, show: (n: number) => string): Change | undefined =>
  before === undefined ? undefined : show(now) === show(before) ? { up: null, text: "Same as before" } : { up: now > before, text: `${now > before ? "Up" : "Down"} from ${show(before)}` };

export type Tile = { name: string; value: string; more?: string; change?: Change };
export const Tiles = ({ items }: { items: Tile[] }) => (
  <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
    {items.map(({ name, value, more, change }) => (
      <div key={name} className={`${card} min-w-0 p-4 sm:p-5`}>
        <dt className="text-sm font-medium text-paper/75">{name}</dt>
        <dd className="mt-2 text-[1.75rem] font-semibold leading-none sm:text-3xl xl:text-4xl">{value}</dd>
        {more && <dd className="mt-3 text-sm text-paper/65">{more}</dd>}
        {change && (
          <dd className="mt-1 text-sm text-paper/85">
            {change.up !== null && <span aria-hidden className={`mr-1.5 text-xs ${change.up ? "text-neon" : "text-[#ffb27a]"}`}>{change.up ? "\u25B2" : "\u25BC"}</span>}
            {change.text}
          </dd>
        )}
      </div>
    ))}
  </dl>
);
