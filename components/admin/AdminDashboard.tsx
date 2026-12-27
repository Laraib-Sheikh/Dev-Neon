"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DIRECT, KEEP_DAYS, MAX_VISITORS, type ActivityEvent, type ActivityReport, type Bucket, type VisitorRow } from "@/lib/activity";
import { setActivityOff } from "@/lib/activityTracker";

type Names = Record<string, string>;
type Range = { from: number; to: number };

/* ---------- Words and numbers ---------- */

const whole = (n: number) => n.toLocaleString("en");
function time(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m ${s % 60}s` : `${whole(Math.floor(m / 60))}h ${m % 60}m`;
}
const spent = (ms: number) => (ms < 1000 ? "Under 1s" : time(ms));
const within = (ms: number) => spent(ms).replace("U", "u"); // in the middle of a sentence
const many = (n: number, one: string) => `${whole(n)} ${one}${n === 1 ? "" : "s"}`;
const clock = (t: number) => new Date(t).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
const day = (t: number) => new Date(t).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
const moment = (t: number) => `${day(t)}, ${clock(t)}`;
const label = (id: string) => `Visitor ${id.slice(0, 6).toUpperCase()}`;

const regions = new Intl.DisplayNames("en", { type: "region" });
const country = (code?: string) => {
  if (!code || code === "Unknown") return "Unknown";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
};

function pageName(path: string, names: Names) {
  if (path === "/") return "Home page";
  const [where, query] = path.split("?genre=");
  if (query) return `${query[0].toUpperCase()}${query.slice(1)} games`;
  const [, folder, slug] = where.split("/");
  if (slug && names[slug]) return folder === "fullscreen" ? `${names[slug]} (full screen)` : `${names[slug]} page`;
  return ({ "/devsneongames": "All games", "/about": "About", "/privacy": "Privacy policy" } as Names)[where] ?? where;
}

/* ---------- Dates ---------- */

const midnight = (daysAgo: number, base = new Date()) => new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo).getTime();
const CUSTOM = "Choose dates";
// "words" finishes the summary sentence: "3 visitors came ...".
const presets: { name: string; words: string; range: () => Range }[] = [
  { name: "Today", words: "today", range: () => ({ from: midnight(0), to: midnight(-1) }) },
  { name: "Yesterday", words: "yesterday", range: () => ({ from: midnight(1), to: midnight(0) }) },
  ...[7, 30, KEEP_DAYS].map((n) => ({ name: `Last ${n} days`, words: `in the last ${n} days`, range: () => ({ from: midnight(n - 1), to: midnight(-1) }) })),
];
const shortDate = (t: number) => new Date(t).toLocaleDateString("en", { day: "numeric", month: "short" });
const dateInput = (t: number) => new Date(t).toLocaleDateString("en-CA");
const fromInput = (v: string, add = 0) => {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d + add).getTime();
};

/* ---------- Pieces ---------- */

const card = "rounded-xl bg-[#10201a] ring-1 ring-white/10";
const button = "h-10 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-neon";
const quiet = `${button} bg-white/10 hover:bg-white/20`;

function Panel({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {note && <p className="mt-1 max-w-[80ch] text-sm text-paper/65">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

type Bar = { id: string; name: string; value: number; shown: string; more?: string };

// A ranked list. The bar under each name compares it with the biggest one.
function Bars({ rows, empty }: { rows: Bar[]; empty: string }) {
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

type Column<T> = { head: string; cell: (row: T) => ReactNode; number?: boolean };

function Table<T>({ rows, columns, id, empty, onPick }: { rows: T[]; columns: Column<T>[]; id: (row: T) => string; empty: string; onPick?: (row: T) => void }) {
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

const measures = [
  { key: "visitors", name: "Visitors", show: whole },
  { key: "plays", name: "Games started", show: whole },
  { key: "playMs", name: "Time played", show: time },
] as const;

function bucketName(key: string, long = false) {
  const [date, hour] = key.split(" ");
  if (hour) return new Date(2000, 0, 1, Number(hour)).toLocaleTimeString("en", { hour: "numeric" });
  return new Date(fromInput(date)).toLocaleDateString("en", { day: "numeric", month: "short", ...(long && { weekday: "short" }) });
}

// Round steps for the scale: 1, 2, 5, 10... for counts, and whole minutes or hours for time.
function scale(top: number, isTime: boolean) {
  const steps = isTime
    ? [15e3, 30e3, 60e3, 2 * 60e3, 5 * 60e3, 10 * 60e3, 15 * 60e3, 30 * 60e3, ...[1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].map((h) => h * 36e5)]
    : Array.from({ length: 21 }, (_, i) => [1, 2, 5][i % 3] * 10 ** Math.floor(i / 3));
  const step = steps.find((x) => top / x <= 4) ?? top / 4;
  return Array.from({ length: Math.max(1, Math.ceil(top / step)) + 1 }, (_, i) => i * step);
}
const tickName = (ms: number) => (ms === 0 ? "0" : ms < 60e3 ? `${ms / 1e3}s` : ms < 36e5 ? `${ms / 60e3}m` : `${whole(ms / 36e5)}h`);

function Chart({ buckets }: { buckets: Bucket[] }) {
  const [measure, setMeasure] = useState<(typeof measures)[number]>(measures[0]);
  const [at, setAt] = useState<number | null>(null);
  const highest = Math.max(0, ...buckets.map((b) => b[measure.key]));
  const isTime = measure.key === "playMs";
  const ticks = scale(highest, isTime);
  const top = ticks[ticks.length - 1];
  const few = buckets.length <= 7;
  const every = few ? 1 : Math.ceil(buckets.length / 6);
  const today = dateInput(Date.now());

  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">
          {measure.name} by {buckets[0]?.key.includes(" ") ? "hour" : "day"}
        </h2>
        <div className="flex rounded-lg bg-white/5">
          {measures.map((m) => (
            <button key={m.key} type="button" aria-pressed={m === measure} onClick={() => setMeasure(m)} className={`${button} ${m === measure ? "bg-white/15" : "text-paper/70 hover:text-paper"}`}>
              {m.name}
            </button>
          ))}
        </div>
      </div>
      {!highest ? (
        <p className="grid h-40 place-items-center text-sm text-paper/65">
          {{ visitors: "No visitors in these dates.", plays: "No games started in these dates.", playMs: "No playing time in these dates." }[measure.key]}
        </p>
      ) : (
        <div className="mt-8 pl-9">
          <div onPointerLeave={() => setAt(null)} className="relative flex h-48">
            {ticks.map((t) => (
              <div key={t} aria-hidden className={`pointer-events-none absolute inset-x-0 border-t ${t ? "border-white/[0.07]" : "border-white/25"}`} style={{ bottom: `${(t / top) * 100}%` }}>
                <span className="absolute -left-9 w-7 -translate-y-1/2 text-right text-xs tabular-nums text-paper/60">{isTime ? tickName(t) : whole(t)}</span>
              </div>
            ))}
            {buckets.map((b, i) => (
              <button
                key={b.key}
                type="button"
                aria-label={`${bucketName(b.key, true)}: ${many(b.visitors, "visitor")}, ${many(b.plays, "game")} started, ${time(b.playMs)} played`}
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
                onBlur={() => setAt(null)}
                className={`relative flex h-full min-w-0 flex-1 items-end justify-center px-px focus-visible:outline-neon ${at === i ? "bg-white/5" : ""}`}
              >
                <span className="relative block w-full max-w-6 rounded-t bg-neon" style={{ height: b[measure.key] ? `max(3px, ${(b[measure.key] / top) * 100}%)` : 0 }}>
                  {few && at !== i && b[measure.key] > 0 && (
                    <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap text-sm font-semibold">{measure.show(b[measure.key])}</span>
                  )}
                </span>
                {at === i && (
                  <span className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-[#22382f] px-3 py-2 text-left text-sm shadow-lg ring-1 ring-white/15 ${i < buckets.length / 2 ? "left-full ml-1" : "right-full mr-1"}`}>
                    <span className="block font-semibold">{bucketName(b.key, true)}</span>
                    <span className="block text-paper/80">{many(b.visitors, "visitor")}</span>
                    <span className="block text-paper/80">{many(b.plays, "game")} started</span>
                    <span className="block text-paper/80">{time(b.playMs)} played</span>
                  </span>
                )}
              </button>
            ))}
          </div>
          <div aria-hidden className="mt-2 flex h-8 text-xs text-paper/65">
            {buckets.map((b, i) => (
              <span key={b.key} className="flex min-w-0 flex-1 justify-center">
                {i % every === 0 && (
                  <span className="whitespace-nowrap text-center">
                    {few && !b.key.includes(" ") && (
                      <span className="block font-medium text-paper/85">{b.key === today ? "Today" : new Date(fromInput(b.key)).toLocaleDateString("en", { weekday: "short" })}</span>
                    )}
                    {few && !b.key.includes(" ") ? (
                      <>
                        <span className="hidden sm:inline">{bucketName(b.key)}</span>
                        <span className="sm:hidden">{Number(b.key.slice(8))}</span>
                      </>
                    ) : (
                      bucketName(b.key)
                    )}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function Timeline({ visitor, range, names, onBack, load }: { visitor: VisitorRow; range: Range; names: Names; onBack: () => void; load: Load }) {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
    window.scrollTo(0, 0);
    let live = true;
    load<{ events: ActivityEvent[] }>(range, visitor.id).then(
      (d) => live && setEvents(d.events),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [visitor.id, range, load]);

  const days = new Map<string, ActivityEvent[]>();
  events?.forEach((e) => days.set(day(e.start), [...(days.get(day(e.start)) ?? []), e]));

  return (
    <div>
      <button type="button" onClick={onBack} className={quiet}>Back to all activity</button>
      <h2 ref={title} tabIndex={-1} className="mt-5 font-display text-2xl font-semibold !outline-none">{label(visitor.id)}</h2>
      <p className="mt-1 text-sm text-paper/70">
        {[visitor.device, visitor.browser, visitor.country ? country(visitor.country) : "country unknown", `came from ${visitor.source}`].filter(Boolean).join(" · ")}
      </p>
      <Tiles
        items={[
          ["Time on site", spent(visitor.ms)],
          ["Time played", time(visitor.playMs)],
          ["Games started", whole(visitor.plays)],
          ["Pages opened", whole(visitor.views)],
        ]}
      />
      <Panel title="Timeline" note="Oldest first. The time on a game's page includes the time spent playing there.">
        {error && <p role="alert" className="text-sm text-[#ffb4a2]">{error}</p>}
        {!events && !error && <p className="text-sm text-paper/65">Loading...</p>}
        {Array.from(days, ([name, list]) => (
          <div key={name} className="mb-6 last:mb-0">
            <h3 className="text-sm font-semibold text-paper/70">{name}</h3>
            <ol className="mt-2">
              {list.map((e) => (
                <li key={e.id} className="grid grid-cols-[4.75rem_minmax(0,1fr)_auto] gap-x-3 border-b border-white/5 py-2.5 text-sm">
                  <span className="tabular-nums text-paper/60">{clock(e.start)}</span>
                  <span className="min-w-0">
                    <span className={e.kind === "play" ? "font-semibold text-neon" : ""}>
                      {e.kind === "play" ? `Played ${names[e.name] ?? e.name}` : pageName(e.name, names)}
                    </span>
                    {e.kind === "view" && <span className="block break-words text-paper/55">{e.name}</span>}
                    {e.source && <span className="block text-paper/70">Visit began here, from {e.source}{e.campaign && ` (${e.campaign})`}</span>}
                  </span>
                  <span className="tabular-nums">{spent(e.ms)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Panel>
    </div>
  );
}

const Tiles = ({ items }: { items: [name: string, value: string, more?: string][] }) => (
  <dl className="my-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {items.map(([name, value, more]) => (
      <div key={name} className={`${card} p-4 sm:p-5`}>
        <dt className="text-sm text-paper/75">{name}</dt>
        <dd className="mt-1 text-3xl font-semibold">{value}</dd>
        {more && <dd className="mt-1 text-sm text-paper/60">{more}</dd>}
      </div>
    ))}
  </dl>
);

/* ---------- The page ---------- */

type Load = <T>(range: Range, visitor?: string) => Promise<T>;

export default function AdminDashboard({ names, connected }: { names: Names; connected: boolean }) {
  const router = useRouter();
  const [preset, setPreset] = useState("Last 7 days");
  const [range, setRange] = useState<Range | null>(null);
  const [report, setReport] = useState<ActivityReport | null>(null);
  const [visitor, setVisitor] = useState<VisitorRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load: Load = useCallback(
    async (r, who) => {
      const q = new URLSearchParams({
        from: String(r.from),
        to: String(r.to),
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(who && { visitor: who }),
      });
      const res = await fetch(`/api/admin/activity?${q}`).catch(() => null);
      if (res?.status === 401) router.refresh(); // the session ended: back to the sign-in page
      const data = await res?.json().catch(() => null);
      if (!res?.ok) throw new Error(data?.error ?? "No connection. Please try again.");
      return data;
    },
    [router],
  );

  // Dates depend on this browser's clock, so they are chosen after the page loads.
  // This browser belongs to the admin: its visits stop counting, even after signing out.
  useEffect(() => {
    setActivityOff(true);
    setRange(presets[2].range());
  }, []);

  useEffect(() => {
    if (!range || !connected) return;
    const turn = ++latest.current;
    setBusy(true);
    setError("");
    load<ActivityReport>(range)
      .then((d) => turn === latest.current && setReport(d), (e: Error) => turn === latest.current && setError(e.message))
      .finally(() => turn === latest.current && setBusy(false));
  }, [range, connected, load]);

  const pick = (name: string, r: Range) => {
    setPreset(name);
    setRange(r);
    setVisitor(null);
  };
  const setDates = (first: string, last: string) => {
    if (!first || !last) return;
    pick(CUSTOM, first <= last ? { from: fromInput(first), to: fromInput(last, 1) } : { from: fromInput(last), to: fromInput(first, 1) });
  };
  const refresh = () => {
    const p = presets.find((x) => x.name === preset);
    setRange((r) => (p ? p.range() : r && { ...r }));
  };
  const signOut = async () => {
    const res = await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    if (res?.ok) router.refresh();
    else setError("Sign-out failed. Please try again.");
  };

  const t = report?.totals;
  const words = presets.find((p) => p.name === preset)?.words ?? "in the dates you chose";
  const limits = useMemo(() => ({ min: dateInput(midnight(KEEP_DAYS - 1)), max: dateInput(Date.now()) }), []);

  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-16 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="font-display text-2xl font-semibold">Visitor activity</h1>
          {t && (
            <p className="flex items-center gap-2 text-sm text-paper/75">
              <span aria-hidden className={`h-2 w-2 rounded-full ${t.activeNow ? "bg-neon" : "bg-white/30"}`} />
              {t.activeNow ? `${whole(t.activeNow)} on the site now` : "Nobody on the site now"}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={refresh} disabled={busy} className={quiet}>{busy ? "Loading..." : "Refresh"}</button>
          <button type="button" onClick={signOut} className={quiet}>Sign out</button>
        </div>
      </header>

      {!connected && <p className={`${card} mt-5 p-5`}>The database is not connected, so nothing is being saved yet.</p>}
      {error && <p role="alert" className={`${card} mt-5 p-4 text-[#ffb4a2]`}>{error}</p>}

      {range && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button key={p.name} type="button" aria-pressed={preset === p.name} onClick={() => pick(p.name, p.range())} className={`${button} ${preset === p.name ? "bg-neon text-night" : "bg-white/10 hover:bg-white/20"}`}>
              {p.name}
            </button>
          ))}
          <button type="button" aria-pressed={preset === CUSTOM} onClick={() => setPreset(CUSTOM)} className={`${button} ${preset === CUSTOM ? "bg-neon text-night" : "bg-white/10 hover:bg-white/20"}`}>
            {CUSTOM}
          </button>
          {preset === CUSTOM ? (
            <div className="flex items-center gap-2 text-sm text-paper/70">
              <input type="date" aria-label="First day" {...limits} value={dateInput(range.from)} onChange={(e) => setDates(e.target.value, dateInput(range.to - 1))} className="h-10 min-w-0 rounded-lg bg-white/10 px-2.5 text-paper focus-visible:outline-neon" />
              to
              <input type="date" aria-label="Last day" {...limits} value={dateInput(range.to - 1)} onChange={(e) => setDates(dateInput(range.from), e.target.value)} className="h-10 min-w-0 rounded-lg bg-white/10 px-2.5 text-paper focus-visible:outline-neon" />
            </div>
          ) : (
            <span className="px-1 text-sm text-paper/65">
              {shortDate(range.from)}
              {shortDate(range.from) !== shortDate(range.to - 1) && ` to ${shortDate(range.to - 1)}`}
            </span>
          )}
        </div>
      )}

      {visitor && range ? (
        <div className="mt-6">
          <Timeline key={visitor.id} visitor={visitor} range={range} names={names} load={load} onBack={() => setVisitor(null)} />
        </div>
      ) : (
        report && t && (
          <div className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <p className="mt-7 max-w-[70ch] font-display text-xl font-semibold leading-snug sm:text-2xl">
              {t.visitors ? `${many(t.visitors, "visitor")} came ${words}. ` : `No visitors ${words}.`}
              {t.visitors > 0 && (t.plays ? `They started ${many(t.plays, "game")}.` : "No games were started.")}
            </p>
            <Tiles
              items={[
                ["Visitors", whole(t.visitors), "Each browser counts once"],
                ["Pages opened", whole(t.views), t.visitors ? `${(t.views / t.visitors).toLocaleString("en", { maximumFractionDigits: 1 })} per visitor` : undefined],
                ["Average time on site", t.visitors ? spent(t.ms / t.visitors) : "-", t.ms >= 1000 ? `${time(t.ms)} in total` : undefined],
                ["Games started", whole(t.plays), t.plays ? `${spent(t.playMs)} played in total` : "No playing time yet"],
              ]}
            />
            {report.dayFull && (
              <p className={`${card} mb-4 p-4 text-sm`}>One of these days reached its storage limit, so some later activity that day is missing.</p>
            )}

            <div className="grid gap-4">
              <Chart buckets={report.buckets} />

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Most played games">
                  <Bars
                    empty="No games were started in these dates."
                    rows={report.games.map((g) => ({
                      id: g.slug,
                      name: names[g.slug] ?? g.slug,
                      value: g.ms,
                      shown: spent(g.ms),
                      more: `Started ${many(g.plays, "time")} by ${many(g.visitors, "visitor")}. Average ${within(g.ms / g.plays)}, longest ${within(g.longest)}.`,
                    }))}
                  />
                </Panel>
                <Panel title="Where visitors came from">
                  <Bars
                    empty="No visits in these dates."
                    rows={report.sources.map((x) => ({
                      id: `${x.name}|${x.campaign}`,
                      name: x.campaign ? `${x.name} (${x.campaign})` : x.name,
                      value: x.visitors,
                      shown: many(x.visitors, "visitor"),
                      more: `${many(x.visits, "visit")}, ${many(x.plays, "game")} started${x.plays ? `, ${within(x.playMs)} played` : ""}.`,
                    }))}
                  />
                  <details className="mt-4 text-sm text-paper/65">
                    <summary className="cursor-pointer hover:text-paper focus-visible:outline-neon">Why does it say &ldquo;{DIRECT}&rdquo;?</summary>
                    <p className="mt-2 max-w-[70ch]">
                      Apps often hide where a visitor came from. To be sure, put a tag on the links you share, for example{" "}
                      <code className="break-all text-paper/85">/?utm_source=youtube&amp;utm_campaign=video-name</code>.
                    </p>
                  </details>
                </Panel>
              </div>

              <Panel title="Each visitor" note={`Newest first. Choose one to see everything they did.${t.visitors > MAX_VISITORS ? ` Showing the latest ${whole(MAX_VISITORS)}.` : ""}`}>
                <Table
                  rows={report.visitors}
                  id={(v) => v.id}
                  empty="No visitors in these dates."
                  onPick={setVisitor}
                  columns={[
                    {
                      head: "Visitor",
                      cell: (v) => (
                        <>
                          <button type="button" onClick={(e) => { e.stopPropagation(); setVisitor(v); }} className="font-medium text-neon underline-offset-4 hover:underline focus-visible:outline-neon">{label(v.id)}</button>
                          <span className="block text-paper/65">{[v.country ? country(v.country) : "Country unknown", v.device, v.browser].filter(Boolean).join(", ")}</span>
                        </>
                      ),
                    },
                    { head: "Last seen", cell: (v) => moment(v.last) },
                    { head: "Came from", cell: (v) => v.source },
                    {
                      head: "Games played",
                      cell: (v) =>
                        v.games.length ? (
                          <>
                            {v.games.slice(0, 2).map((g) => names[g] ?? g).join(", ")}
                            {v.games.length > 2 && ` +${v.games.length - 2}`}
                            <span className="block text-paper/65">{spent(v.playMs)} played</span>
                          </>
                        ) : (
                          <span className="text-paper/65">None</span>
                        ),
                    },
                    { head: "Time on site", number: true, cell: (v) => <>{spent(v.ms)}<span className="block text-paper/65">{many(v.views, "page")}</span></> },
                  ]}
                />
              </Panel>

              <Panel title="Most opened pages">
                <Bars
                  empty="No pages opened in these dates."
                  rows={report.pages.map((p) => ({
                    id: p.path,
                    name: pageName(p.path, names),
                    value: p.views,
                    shown: `Opened ${many(p.views, "time")}`,
                    more: `${many(p.visitors, "visitor")}, average ${within(p.ms / p.views)}${p.views > 1 ? `, ${within(p.ms)} in total` : ""}.`,
                  }))}
                />
              </Panel>
              <div className="grid gap-4 md:grid-cols-3">
                {([["Countries", report.countries], ["Devices", report.devices], ["Browsers", report.browsers]] as const).map(([title, rows]) => (
                  <Panel key={title} title={title}>
                    <Bars empty="No visitors in these dates." rows={rows.map((r) => ({ id: r.name, name: title === "Countries" ? country(r.name) : r.name, value: r.visitors, shown: many(r.visitors, "visitor") }))} />
                  </Panel>
                ))}
              </div>

              <details className={`${card} p-4 text-sm text-paper/75 sm:p-5`}>
                <summary className="cursor-pointer font-medium text-paper focus-visible:outline-neon">How these numbers are counted</summary>
                <ul className="mt-3 grid max-w-[80ch] list-disc gap-1.5 pl-5">
                  <li>A visitor is one browser, not a named person. The same person on a phone and a laptop counts as two.</li>
                  <li>Time only counts while the page is on screen and in use. Time on a game&rsquo;s page includes playing there.</li>
                  <li>Your own visits in this browser are left out. Some ad blockers hide visitors.</li>
                  <li>Times are in your own time zone. Activity is deleted after {KEEP_DAYS} days.</li>
                </ul>
              </details>
            </div>
          </div>
        )
      )}
    </div>
  );
}
