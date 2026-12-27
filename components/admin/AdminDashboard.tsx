"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import GamesManager from "@/components/admin/GamesManager";
import LiveView from "@/components/admin/LiveView";
import {
  Bars, button, card, clock, country, day, label, many, moment, pageName, Panel, quiet, spent, Table, Tiles, time, whole, within,
  type AdminGame, type Call, type Names,
} from "@/components/admin/parts";
import { DIRECT, KEEP_DAYS, MAX_VISITORS, type ActivityEvent, type ActivityReport, type Bucket, type VisitorRow } from "@/lib/activity";
import { setActivityOff } from "@/lib/activityTracker";
import { saveCsv } from "@/lib/csv";

type Range = { from: number; to: number };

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

/* ---------- Charts ---------- */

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

type Column = { key: string; name: string; value: number; shown: string; tip: string[]; under?: ReactNode };

// Columns on a scale. Pointing at one shows its details.
function Plot({ columns, isTime = false, height, showValues = false }: { columns: Column[]; isTime?: boolean; height: string; showValues?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const ticks = scale(Math.max(0, ...columns.map((c) => c.value)), isTime);
  const top = ticks[ticks.length - 1];
  return (
    <div className="mt-8 pl-9">
      <div onPointerLeave={() => setAt(null)} className={`relative flex ${height}`}>
        {ticks.map((t) => (
          <div key={t} aria-hidden className={`pointer-events-none absolute inset-x-0 border-t ${t ? "border-white/[0.07]" : "border-white/25"}`} style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="absolute -left-9 w-7 -translate-y-1/2 text-right text-xs tabular-nums text-paper/60">{isTime ? tickName(t) : whole(t)}</span>
          </div>
        ))}
        {columns.map((c, i) => (
          <button
            key={c.key}
            type="button"
            aria-label={`${c.name}: ${c.tip.join(", ")}`}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
            className={`relative flex h-full min-w-0 flex-1 items-end justify-center px-px focus-visible:outline-neon ${at === i ? "bg-white/5" : ""}`}
          >
            <span className="relative block w-full max-w-6 rounded-t bg-neon" style={{ height: c.value ? `max(3px, ${(c.value / top) * 100}%)` : 0 }}>
              {showValues && at !== i && c.value > 0 && (
                <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap text-sm font-semibold">{c.shown}</span>
              )}
            </span>
            {at === i && (
              <span className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-[#22382f] px-3 py-2 text-left text-sm shadow-lg ring-1 ring-white/15 ${i < columns.length / 2 ? "left-full ml-1" : "right-full mr-1"}`}>
                <span className="block font-semibold">{c.name}</span>
                {c.tip.map((line) => <span key={line} className="block text-paper/80">{line}</span>)}
              </span>
            )}
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-2 flex min-h-4 text-xs text-paper/65">
        {columns.map((c) => (
          <span key={c.key} className="flex min-w-0 flex-1 justify-center">{c.under && <span className="whitespace-nowrap text-center">{c.under}</span>}</span>
        ))}
      </div>
    </div>
  );
}

function Chart({ buckets, save }: { buckets: Bucket[]; save: () => void }) {
  const [measure, setMeasure] = useState<(typeof measures)[number]>(measures[0]);
  const few = buckets.length <= 7;
  const every = few ? 1 : Math.ceil(buckets.length / 6);
  const today = dateInput(Date.now());

  return (
    <section className={`${card} min-w-0 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">
          {measure.name} by {buckets[0]?.key.includes(" ") ? "hour" : "day"}
        </h2>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-lg bg-white/5">
            {measures.map((m) => (
              <button key={m.key} type="button" aria-pressed={m === measure} onClick={() => setMeasure(m)} className={`${button} !px-3 ${m === measure ? "bg-white/15" : "text-paper/70 hover:text-paper"}`}>
                {m.name}
              </button>
            ))}
          </div>
          <button type="button" onClick={save} aria-label="Download these numbers as a spreadsheet" className={quiet}>Download</button>
        </div>
      </div>
      {buckets.every((b) => !b[measure.key]) ? (
        <p className="grid h-40 place-items-center text-sm text-paper/65">
          {{ visitors: "No visitors in these dates.", plays: "No games started in these dates.", playMs: "No playing time in these dates." }[measure.key]}
        </p>
      ) : (
        <Plot
          height="h-48"
          isTime={measure.key === "playMs"}
          showValues={few}
          columns={buckets.map((b, i) => ({
            key: b.key,
            name: bucketName(b.key, true),
            value: b[measure.key],
            shown: measure.show(b[measure.key]),
            tip: [many(b.visitors, "visitor"), `${many(b.plays, "game")} started`, `${time(b.playMs)} played`],
            under:
              i % every !== 0 ? null : few ? (
                <>
                  <span className="block font-medium text-paper/85">{b.key === today ? "Today" : new Date(fromInput(b.key)).toLocaleDateString("en", { weekday: "short" })}</span>
                  <span className="hidden sm:inline">{bucketName(b.key)}</span>
                  <span className="sm:hidden">{Number(b.key.slice(8))}</span>
                </>
              ) : (
                bucketName(b.key)
              ),
          }))}
        />
      )}
    </section>
  );
}

const hourName = (h: number) => new Date(2000, 0, 1, h % 24).toLocaleTimeString("en", { hour: "numeric" });

function BusyHours({ hours }: { hours: number[] }) {
  const most = Math.max(...hours);
  const best = hours.flatMap((n, h) => (n === most ? [h] : []));
  return (
    <Panel
      title="Busiest hours"
      note={
        !most ? "No visitors in these dates." : best.length > 3 ? "No hour stands out yet." : `Most visitors come at ${best.map((h) => `${hourName(h)} to ${hourName(h + 1)}`).join(" and ")}. A good time to share a new game is just before.`
      }
    >
      {most > 0 && (
        <Plot
          height="h-32"
          columns={hours.map((n, h) => ({ key: String(h), name: `${hourName(h)} to ${hourName(h + 1)}`, value: n, shown: whole(n), tip: [many(n, "visitor")], under: h % 4 === 0 ? hourName(h) : null }))}
        />
      )}
    </Panel>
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
          { name: "Time on site", value: spent(visitor.ms) },
          { name: "Time played", value: time(visitor.playMs) },
          { name: "Games started", value: whole(visitor.plays) },
          { name: "Pages opened", value: whole(visitor.views) },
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

/* ---------- The page ---------- */

type Load = <T>(range: Range, visitor?: string) => Promise<T>;

const tabs = ["Activity", "Live now", "Games"] as const;

// "Up from 29", compared with the period before.
const compare = (now: number, before: number | undefined, show: (n: number) => string) =>
  before === undefined ? undefined : show(now) === show(before) ? "Same as before" : `${now > before ? "\u25B2 Up" : "\u25BC Down"} from ${show(before)}`;

export default function AdminDashboard({ games, connected }: { games: AdminGame[]; connected: boolean }) {
  const router = useRouter();
  const names = useMemo<Names>(() => Object.fromEntries(games.map((g) => [g.slug, g.name])), [games]);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Activity");
  const [preset, setPreset] = useState("Last 7 days");
  const [range, setRange] = useState<Range | null>(null);
  const [report, setReport] = useState<ActivityReport | null>(null);
  const [visitor, setVisitor] = useState<VisitorRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const call: Call = useCallback(
    async (path, body) => {
      const res = await fetch(path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      if (res?.status === 401) router.refresh(); // the session ended: back to the sign-in page
      const data = await res?.json().catch(() => null);
      if (!res?.ok) throw new Error(data?.error ?? "No connection. Please try again.");
      return data;
    },
    [router],
  );
  const load: Load = useCallback(
    (r, who) => {
      const q = new URLSearchParams({
        from: String(r.from),
        to: String(r.to),
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(who && { visitor: who }),
      });
      return call(`/api/admin/activity?${q}`);
    },
    [call],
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
  const b = report?.before;
  const dates = (from: number, to: number) => shortDate(from) + (shortDate(from) === shortDate(to - 1) ? "" : ` to ${shortDate(to - 1)}`);

  // Downloads. Times are in minutes, so a spreadsheet can add them up.
  const minutes = (ms: number) => Math.round(ms / 600) / 100;
  const stamp = (at: number) => `${dateInput(at)} ${new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  const save = (what: string, rows: (string | number)[][]) => range && saveCsv(`devneon-${what}-${dateInput(range.from)}-to-${dateInput(range.to - 1)}`, rows);

  const limits = useMemo(() => ({ min: dateInput(midnight(KEEP_DAYS - 1)), max: dateInput(Date.now()) }), []);

  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-16 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Dev Neon admin</h1>
        <div className="flex shrink-0 gap-2">
          {tab === "Activity" && <button type="button" onClick={refresh} disabled={busy} className={quiet}>{busy ? "Loading..." : "Refresh"}</button>}
          <button type="button" onClick={signOut} className={quiet}>Sign out</button>
        </div>
      </header>

      {connected && (
        <nav aria-label="Admin sections" className="mt-4 flex gap-1 border-b border-white/10">
          {tabs.map((name) => (
            <button key={name} type="button" aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)} className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium focus-visible:outline-neon ${tab === name ? "border-neon text-paper" : "border-transparent text-paper/65 hover:text-paper"}`}>
              {name}
              {name === "Live now" && !!t?.activeNow && <span className="ml-2 rounded-full bg-neon px-2 py-0.5 text-xs font-semibold text-night">{whole(t.activeNow)}</span>}
            </button>
          ))}
        </nav>
      )}
      {tab === "Live now" && <LiveView call={call} names={names} />}
      {tab === "Games" && <GamesManager call={call} games={games} />}

      {!connected && <p className={`${card} mt-5 p-5`}>The database is not connected, so nothing is being saved yet.</p>}
      {error && <p role="alert" className={`${card} mt-5 p-4 text-[#ffb4a2]`}>{error}</p>}

      {range && tab === "Activity" && (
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
              {dates(range.from, range.to)}
            </span>
          )}
        </div>
      )}

      {tab !== "Activity" ? null : visitor && range ? (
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
            {b && (
              <p className="mt-1 text-sm text-paper/65">
                Compared with {dates(b.from, b.to)}
                {range && range.to > Date.now() && ", up to this time of day"}.
              </p>
            )}
            <Tiles
              items={[
                {
                  name: "Visitors",
                  value: whole(t.visitors),
                  more: t.visitors ? `${whole(t.visitors - t.returning)} new, ${whole(t.returning)} came back` : "Each browser counts once",
                  change: compare(t.visitors, b?.visitors, whole),
                },
                {
                  name: "Pages opened",
                  value: whole(t.views),
                  more: t.visitors ? `${(t.views / t.visitors).toLocaleString("en", { maximumFractionDigits: 1 })} per visitor` : undefined,
                  change: compare(t.views, b?.views, whole),
                },
                {
                  name: "Average time on site",
                  value: t.visitors ? spent(t.ms / t.visitors) : "-",
                  more: t.ms >= 1000 ? `${time(t.ms)} in total` : undefined,
                  change: t.visitors && b?.visitors ? compare(t.ms / t.visitors, b.ms / b.visitors, within) : undefined,
                },
                {
                  name: "Games started",
                  value: whole(t.plays),
                  more: t.plays ? `${spent(t.playMs)} played in total` : "No playing time yet",
                  change: compare(t.plays, b?.plays, whole),
                },
              ]}
            />
            {report.dayFull && (
              <p className={`${card} mb-4 p-4 text-sm`}>One of these days reached its storage limit, so some later activity that day is missing.</p>
            )}

            <div className="grid gap-4">
              <Chart
                buckets={report.buckets}
                save={() => save("by-day", [["When", "Visitors", "Games started", "Minutes played"], ...report.buckets.map((x) => [x.key.includes(" ") ? `${x.key}:00` : x.key, x.visitors, x.plays, minutes(x.playMs)])])}
              />
              {report.buckets.length > 1 && !report.buckets[0].key.includes(" ") && <BusyHours hours={report.hours} />}

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel
                  title="Most played games"
                  save={report.games.length ? () => save("games", [["Game", "Times started", "Visitors", "Minutes played", "Longest play (minutes)"], ...report.games.map((g) => [names[g.slug] ?? g.slug, g.plays, g.visitors, minutes(g.ms), minutes(g.longest)])]) : undefined}
                >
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
                <Panel
                  title="Where visitors came from"
                  save={report.sources.length ? () => save("sources", [["Place", "Campaign", "Visitors", "Visits", "Games started", "Minutes played"], ...report.sources.map((x) => [x.name, x.campaign, x.visitors, x.visits, x.plays, minutes(x.playMs)])]) : undefined}
                >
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

              <Panel
                title="Each visitor"
                save={
                  report.visitors.length
                    ? () =>
                        save("visitors", [
                          ["Visitor", "First seen", "Last seen", "Came back", "Country", "Device", "Browser", "Came from", "Pages opened", "Minutes on site", "Games started", "Minutes played", "Games"],
                          ...report.visitors.map((v) => [
                            label(v.id), stamp(v.first), stamp(v.last), v.returning ? "Yes" : "No", country(v.country), v.device ?? "", v.browser ?? "", v.source,
                            v.views, minutes(v.ms), v.plays, minutes(v.playMs), v.games.map((g) => names[g] ?? g).join(", "),
                          ]),
                        ])
                    : undefined
                }
                note={`Newest first. Choose one to see everything they did.${t.visitors > MAX_VISITORS ? ` Showing the latest ${whole(MAX_VISITORS)}.` : ""}`}>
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
                          {v.returning && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-xs">Came back</span>}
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

              <Panel
                title="Most opened pages"
                save={report.pages.length ? () => save("pages", [["Page", "Address", "Times opened", "Visitors", "Minutes in total"], ...report.pages.map((x) => [pageName(x.path, names), x.path, x.views, x.visitors, minutes(x.ms)])]) : undefined}
              >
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
                  <li>&ldquo;Came back&rdquo; means the visitor was here on more than one day, looking back at least 30 days when that is still saved.</li>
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
