"use client";

import { useState, type ReactNode } from "react";

// Words, numbers and building blocks shared by the views of the admin page.
export type AdminGame = { slug: string; name: string; genre: string; cover: string };
// Asks the server. With a body it sends a change.
export type Call = <T>(path: string, body?: object) => Promise<T>;

export type Names = Record<string, string>;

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

export const card = "rounded-xl bg-[#10201a] ring-1 ring-white/10";
export const button = "h-10 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-neon";
export const quiet = `${button} bg-white/10 hover:bg-white/20`;

export function Panel({ title, note, save, children }: { title: string; note?: ReactNode; save?: () => void; children: ReactNode }) {
  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {save && <button type="button" onClick={save} aria-label={`Download ${title} as a spreadsheet`} className={quiet}>Download</button>}
      </div>
      {note && <p className="mt-1 max-w-[80ch] text-sm text-paper/65">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export type Bar = { id: string; name: string; value: number; shown: string; more?: string };

// A ranked list. The bar under each name compares it with the biggest one.
export function Bars({ rows, empty }: { rows: Bar[]; empty: string }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return <p className="py-2 text-sm text-paper/65">{empty}</p>;
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <>
      <ol className="grid gap-4">
        {(all ? rows : rows.slice(0, 6)).map((r) => (
          <li key={r.id} className="text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 break-words font-medium">{r.name}</span>
              <span className="shrink-0 tabular-nums">{r.shown}</span>
            </div>
            <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full bg-neon" style={{ width: r.value ? `max(6px, ${(r.value / top) * 100}%)` : 0 }} />
            </div>
            {r.more && <p className="mt-1.5 text-paper/65">{r.more}</p>}
          </li>
        ))}
      </ol>
      {rows.length > 6 && (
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

export type Tile = { name: string; value: string; more?: string; change?: string };
export const Tiles = ({ items }: { items: Tile[] }) => (
  <dl className="my-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {items.map(({ name, value, more, change }) => (
      <div key={name} className={`${card} p-4 sm:p-5`}>
        <dt className="text-sm text-paper/75">{name}</dt>
        <dd className="mt-1 text-3xl font-semibold">{value}</dd>
        {more && <dd className="mt-1 text-sm text-paper/60">{more}</dd>}
        {change && <dd className="mt-1 text-sm text-paper/85">{change}</dd>}
      </div>
    ))}
  </dl>
);
