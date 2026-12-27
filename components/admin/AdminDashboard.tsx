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
const presets: { name: string; range: () => Range }[] = [
  { name: "Today", range: () => ({ from: midnight(0), to: midnight(-1) }) },
  { name: "Yesterday", range: () => ({ from: midnight(1), to: midnight(0) }) },
  { name: "7 days", range: () => ({ from: midnight(6), to: midnight(-1) }) },
  { name: "30 days", range: () => ({ from: midnight(29), to: midnight(-1) }) },
  { name: `${KEEP_DAYS} days`, range: () => ({ from: midnight(KEEP_DAYS - 1), to: midnight(-1) }) },
];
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
  { key: "plays", name: "Plays", show: whole },
  { key: "playMs", name: "Time played", show: time },
] as const;

function bucketName(key: string, long = false) {
  const [date, hour] = key.split(" ");
  if (hour) return new Date(2000, 0, 1, Number(hour)).toLocaleTimeString("en", { hour: "numeric" });
  return new Date(fromInput(date)).toLocaleDateString("en", { day: "numeric", month: "short", ...(long && { weekday: "short" }) });
}

function Chart({ buckets }: { buckets: Bucket[] }) {
  const [measure, setMeasure] = useState<(typeof measures)[number]>(measures[0]);
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...buckets.map((b) => b[measure.key]));
  const over = at === null ? null : buckets[at];
  const labels = Array.from(new Set([0, Math.floor((buckets.length - 1) / 2), buckets.length - 1]));

  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">
          {measure.name} by {buckets[0]?.key.includes(" ") ? "hour" : "day"}
        </h2>
        <div className="flex gap-1">
          {measures.map((m) => (
            <button key={m.key} type="button" aria-pressed={m === measure} onClick={() => setMeasure(m)} className={`${button} ${m === measure ? "bg-white/15 text-neon" : "text-paper/75 hover:bg-white/10"}`}>
              {m.name}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="mt-2 h-5 text-sm text-paper/75">
        {over ? `${bucketName(over.key, true)}: ${measure.show(over[measure.key])}` : `Highest: ${measure.show(top === 1 && !buckets.some((b) => b[measure.key]) ? 0 : top)}`}
      </p>
      <div onPointerLeave={() => setAt(null)} className="mt-2 flex h-40 items-end border-b border-white/20">
        {buckets.map((b, i) => (
          <button
            key={b.key}
            type="button"
            aria-label={`${bucketName(b.key, true)}: ${measure.show(b[measure.key])}`}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
            className="flex h-full min-w-0 flex-1 items-end justify-center px-px focus-visible:outline-neon"
          >
            <span
              className={`block w-full max-w-6 rounded-t bg-neon ${at !== null && at !== i ? "opacity-50" : ""}`}
              style={{ height: b[measure.key] ? `max(3px, ${(b[measure.key] / top) * 100}%)` : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-paper/60">
        {labels.map((i) => buckets[i] && <span key={i}>{bucketName(buckets[i].key)}</span>)}
      </div>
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
          ["Time on site", time(visitor.ms)],
          ["Time played", time(visitor.playMs)],
          ["Plays", whole(visitor.plays)],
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
                  <span className="tabular-nums">{time(e.ms)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Panel>
    </div>
  );
}

const Tiles = ({ items }: { items: [string, string][] }) => (
  <dl className={`my-4 grid grid-cols-2 gap-3 ${items.length > 4 ? "sm:grid-cols-3 xl:grid-cols-6" : "sm:grid-cols-4"}`}>
    {items.map(([name, value]) => (
      <div key={name} className={`${card} flex flex-col p-4`}>
        <dt className="text-sm text-paper/65">{name}</dt>
        <dd className="mt-1 text-2xl font-semibold">{value}</dd>
      </div>
    ))}
  </dl>
);

/* ---------- The page ---------- */

type Load = <T>(range: Range, visitor?: string) => Promise<T>;

export default function AdminDashboard({ names, connected }: { names: Names; connected: boolean }) {
  const router = useRouter();
  const [preset, setPreset] = useState("7 days");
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
    pick("", first <= last ? { from: fromInput(first), to: fromInput(last, 1) } : { from: fromInput(last), to: fromInput(first, 1) });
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
  const limits = useMemo(() => ({ min: dateInput(midnight(KEEP_DAYS - 1)), max: dateInput(Date.now()) }), []);

  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-16 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Visitor activity</h1>
        <div className="flex gap-2">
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
          <div className="flex items-center gap-2 text-sm text-paper/70">
            <input type="date" aria-label="First day" {...limits} value={dateInput(range.from)} onChange={(e) => setDates(e.target.value, dateInput(range.to - 1))} className="h-10 min-w-0 rounded-lg bg-white/10 px-2.5 text-paper focus-visible:outline-neon" />
            to
            <input type="date" aria-label="Last day" {...limits} value={dateInput(range.to - 1)} onChange={(e) => setDates(dateInput(range.from), e.target.value)} className="h-10 min-w-0 rounded-lg bg-white/10 px-2.5 text-paper focus-visible:outline-neon" />
          </div>
        </div>
      )}

      {visitor && range ? (
        <div className="mt-6">
          <Timeline key={visitor.id} visitor={visitor} range={range} names={names} load={load} onBack={() => setVisitor(null)} />
        </div>
      ) : (
        report && t && (
          <div className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <Tiles
              items={[
                ["Visitors", whole(t.visitors)],
                ["On the site now", whole(t.activeNow)],
                ["Plays", whole(t.plays)],
                ["Time played", time(t.playMs)],
                ["Pages opened", whole(t.views)],
                ["Time on site", time(t.ms)],
              ]}
            />
            <p className="mb-4 max-w-[90ch] text-sm text-paper/65">
              A visitor is one browser, not a named person. The same person on a phone and a laptop counts as two. Times are in your
              own time zone. Only time with the page on screen and in use is counted. Your own visits in this browser are left out,
              some ad blockers hide visitors, and activity is deleted after {KEEP_DAYS} days.
            </p>
            {report.dayFull && (
              <p className={`${card} mb-4 p-4 text-sm`}>One of these days reached its storage limit, so some later activity that day is missing.</p>
            )}

            <div className="grid gap-4">
              <Chart buckets={report.buckets} />

              <Panel title="Visitors" note={`Newest first. Choose a visitor to see everything they did.${t.visitors > MAX_VISITORS ? ` Showing the latest ${whole(MAX_VISITORS)}.` : ""}`}>
                <Table
                  rows={report.visitors}
                  id={(v) => v.id}
                  empty="No visitors in these dates."
                  onPick={setVisitor}
                  columns={[
                    { head: "Visitor", cell: (v) => <button type="button" onClick={(e) => { e.stopPropagation(); setVisitor(v); }} className="font-medium text-neon underline-offset-4 hover:underline focus-visible:outline-neon">{label(v.id)}</button> },
                    { head: "Last seen", cell: (v) => moment(v.last) },
                    { head: "Games played", cell: (v) => v.games.slice(0, 2).map((g) => names[g] ?? g).join(", ") + (v.games.length > 2 ? ` +${v.games.length - 2}` : "") || "None" },
                    { head: "Time played", number: true, cell: (v) => time(v.playMs) },
                    { head: "Time on site", number: true, cell: (v) => time(v.ms) },
                    { head: "Pages", number: true, cell: (v) => whole(v.views) },
                    { head: "Came from", cell: (v) => v.source },
                    { head: "Country", cell: (v) => country(v.country) },
                    { head: "Device", cell: (v) => [v.device, v.browser].filter(Boolean).join(", ") },
                  ]}
                />
              </Panel>

              <Panel title="Games" note="Most played time first.">
                <Table
                  rows={report.games}
                  id={(g) => g.slug}
                  empty="No games played in these dates."
                  columns={[
                    { head: "Game", cell: (g) => names[g.slug] ?? g.slug },
                    { head: "Plays", number: true, cell: (g) => whole(g.plays) },
                    { head: "Visitors", number: true, cell: (g) => whole(g.visitors) },
                    { head: "Time played", number: true, cell: (g) => time(g.ms) },
                    { head: "Average play", number: true, cell: (g) => time(g.ms / g.plays) },
                    { head: "Longest play", number: true, cell: (g) => time(g.longest) },
                  ]}
                />
              </Panel>

              <Panel
                title="Where visitors came from"
                note={
                  <>
                    Apps often hide this, and then it says &ldquo;{DIRECT}&rdquo;. Put a tag on the links you share to be sure, for example{" "}
                    <code className="break-all text-paper/85">/?utm_source=youtube&amp;utm_campaign=video-name</code>.
                  </>
                }
              >
                <Table
                  rows={report.sources}
                  id={(s) => `${s.name}|${s.campaign}`}
                  empty="No visits in these dates."
                  columns={[
                    { head: "Place", cell: (s) => s.name },
                    { head: "Campaign", cell: (s) => s.campaign || "-" },
                    { head: "Visitors", number: true, cell: (s) => whole(s.visitors) },
                    { head: "Visits", number: true, cell: (s) => whole(s.visits) },
                    { head: "Plays", number: true, cell: (s) => whole(s.plays) },
                    { head: "Time played", number: true, cell: (s) => time(s.playMs) },
                  ]}
                />
              </Panel>

              <Panel title="Pages" note="The time on a game's page includes the time spent playing there.">
                <Table
                  rows={report.pages}
                  id={(p) => p.path}
                  empty="No pages opened in these dates."
                  columns={[
                    { head: "Page", cell: (p) => pageName(p.path, names) },
                    { head: "Address", cell: (p) => <span className="text-paper/65">{p.path}</span> },
                    { head: "Opened", number: true, cell: (p) => whole(p.views) },
                    { head: "Visitors", number: true, cell: (p) => whole(p.visitors) },
                    { head: "Total time", number: true, cell: (p) => time(p.ms) },
                    { head: "Average time", number: true, cell: (p) => time(p.ms / p.views) },
                  ]}
                />
              </Panel>

              <div className="grid gap-4 md:grid-cols-3">
                {([["Countries", report.countries], ["Devices", report.devices], ["Browsers", report.browsers]] as const).map(([title, rows]) => (
                  <Panel key={title} title={title}>
                    <Table
                      rows={rows}
                      id={(r) => r.name}
                      empty="Nothing yet."
                      columns={[
                        { head: "Name", cell: (r) => (title === "Countries" ? country(r.name) : r.name) },
                        { head: "Visitors", number: true, cell: (r) => whole(r.visitors) },
                      ]}
                    />
                  </Panel>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
