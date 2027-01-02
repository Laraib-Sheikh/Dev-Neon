"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Logo from "@/components/Logo";
import { CUSTOM, dateInput, dateRange, fromInput, midnight, presets, START, type Range } from "@/components/admin/dates";
import GamesManager from "@/components/admin/GamesManager";
import LiveView from "@/components/admin/LiveView";
import Overview from "@/components/admin/Overview";
import ScoresView from "@/components/admin/ScoresView";
import TrafficView from "@/components/admin/TrafficView";
import VisitorsView from "@/components/admin/VisitorsView";
import { card, clock, many, quiet, segment, whole, type AdminGame, type Call, type Load, type Names, type Save } from "@/components/admin/parts";
import { KEEP_DAYS, type ActivityReport, type VisitorRow } from "@/lib/activity";
import { setActivityOff } from "@/lib/activityTracker";
import { saveCsv } from "@/lib/csv";

// Each section answers one question. Its id is also the end of the address, as in /admin#games.
const sections = [
  { id: "overview", name: "Overview", icon: <path d="M4 20V11M10 20V4M16 20v-6M21 20H3" /> },
  { id: "games", name: "Games", icon: <><path d="M7 8h10a4 4 0 0 1 4 4.5l-.5 3.5a2.3 2.3 0 0 1-4 1l-1.5-2H9l-1.5 2a2.3 2.3 0 0 1-4-1L3 12.5A4 4 0 0 1 7 8Z" /><path d="M8 10.5v3M6.5 12h3M16 12h.01" /></> },
  { id: "traffic", name: "Traffic", icon: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="12" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="m8.3 7.1 7.4 3.8M8.3 16.9l7.4-3.8" /></> },
  { id: "visitors", name: "Visitors", icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8" /></> },
  { id: "scores", name: "Scores", icon: <path d="M7 4h10v5a5 5 0 0 1-10 0ZM12 14v4M8.5 20h7M7 6H4a3 3 0 0 0 3.5 4M17 6h3a3 3 0 0 1-3.5 4" /> },
  { id: "live", name: "Live now", icon: <><circle cx="12" cy="12" r="2" /><path d="M8 16a5.7 5.7 0 0 1 0-8M16 8a5.7 5.7 0 0 1 0 8M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14" /></> },
] as const;
type Section = (typeof sections)[number]["id"];

const EVERY = 2 * 60_000; // the numbers load again this often while the page is on screen

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{children}</svg>
);

export default function AdminDashboard({ games, connected }: { games: AdminGame[]; connected: boolean }) {
  const router = useRouter();
  const names = useMemo<Names>(() => Object.fromEntries(games.map((g) => [g.slug, g.name])), [games]);
  const [section, setSection] = useState<Section>("overview");
  const [preset, setPreset] = useState(START.name);
  const [range, setRange] = useState<Range | null>(null);
  const [report, setReport] = useState<ActivityReport | null>(null);
  const [updated, setUpdated] = useState(0);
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
    document.title = "Dev Neon admin";
    setRange(START.range());
  }, []);

  // The address keeps the section, so Refresh and Back work as expected.
  useEffect(() => {
    const follow = () => {
      setSection(sections.find((s) => `#${s.id}` === location.hash)?.id ?? "overview");
      setVisitor(null);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  useEffect(() => {
    if (!range || !connected) return;
    const turn = ++latest.current;
    setBusy(true);
    setError("");
    load<ActivityReport>(range)
      .then(
        (d) => {
          if (turn !== latest.current) return;
          setReport(d);
          setUpdated(Date.now());
        },
        (e: Error) => turn === latest.current && setError(e.message),
      )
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
  useEffect(() => {
    if (!updated || busy || section === "live" || section === "scores") return;
    const look = () => document.visibilityState === "visible" && Date.now() - updated >= EVERY && refresh();
    const timer = setInterval(look, 15_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updated, busy, section, preset]);
  const signOut = async () => {
    const res = await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    if (res?.ok) router.refresh();
    else setError("Sign-out failed. Please try again.");
  };
  const save: Save = (what, rows) => range && saveCsv(`devneon-${what}-${dateInput(range.from)}-to-${dateInput(range.to - 1)}`, rows);
  const limits = useMemo(() => ({ min: dateInput(midnight(KEEP_DAYS - 1)), max: dateInput(Date.now()) }), []);

  const t = report?.totals;
  const words = presets.find((p) => p.name === preset)?.words ?? "in the dates you chose";
  const summary: Record<Section, string> = {
    overview: `${!t ? "" : !t.visitors ? `No visitors ${words}.` : `${many(t.visitors, "visitor")} came ${words}${t.plays ? ` and started ${many(t.plays, "game")}` : ", but nobody started a game"}.`}${report?.bots ? ` ${many(report.bots, "bot")} left out.` : ""}`,
    games: report ? `${whole(report.games.length)} of ${many(games.length, "game")} played ${words}.` : "",
    traffic: t ? `${many(t.views, "page")} opened by ${many(t.visitors, "visitor")} ${words}.` : "",
    visitors: !t ? "" : !t.visitors ? `No visitors ${words}.` : `${whole(t.visitors - t.returning)} new and ${whole(t.returning)} returning ${words}.`,
    scores: "The top three players of each game, and how to reach them.",
    live: "Who is on the site at this moment, and what they are doing.",
  };
  const dated = section !== "live" && section !== "scores"; // the other sections follow the chosen dates
  const inputs = "h-10 min-w-0 rounded-lg bg-white/10 px-2.5 text-sm text-paper focus-visible:outline-neon";

  const menu = (phone: boolean) =>
    sections.map((s) => {
      const on = s.id === section;
      const live = s.id === "live" && !!t?.activeNow;
      return (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={on ? "page" : undefined}
          className={`relative flex items-center rounded-lg font-medium transition-colors focus-visible:outline-neon ${
            phone ? "min-w-0 flex-1 flex-col gap-1 py-2 text-[0.7rem]" : "gap-3 px-3 py-2.5 text-[0.95rem]"
          } ${on ? `text-neon ${phone ? "" : "bg-white/10"}` : "text-paper/75 hover:bg-white/5 hover:text-paper"}`}
        >
          <Icon>{s.icon}</Icon>
          {s.name}
          {live && (
            <span className={`rounded-full bg-neon px-1.5 text-xs font-semibold leading-5 text-night ${phone ? "absolute left-1/2 top-0.5 ml-1.5" : "ml-auto"}`}>
              {whole(t.activeNow)}<span className="sr-only"> on the site</span>
            </span>
          )}
        </a>
      );
    });

  return (
    <div className="lg:flex">
      <aside className="sticky top-0 hidden h-[100svh] w-[216px] shrink-0 flex-col border-r border-white/10 p-3 lg:flex">
        <p className="flex items-center gap-2.5 px-2 pb-6 pt-3 font-display text-[1.05rem] font-semibold"><Logo size={30} />Dev Neon admin</p>
        <nav aria-label="Admin sections" className="grid gap-1">{menu(false)}</nav>
        <div className="mt-auto grid gap-1 text-sm">
          <a href="/" target="_blank" className="rounded-lg px-3 py-2.5 text-paper/75 hover:bg-white/5 hover:text-paper focus-visible:outline-neon">Open the site</a>
          <button type="button" onClick={signOut} className="rounded-lg px-3 py-2.5 text-left text-paper/75 hover:bg-white/5 hover:text-paper focus-visible:outline-neon">Sign out</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1280px] px-3 pb-28 pt-4 sm:px-6 lg:pb-16 lg:pt-7">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <p className="flex items-center gap-2.5 font-display font-semibold"><Logo size={28} />Dev Neon admin</p>
            <button type="button" onClick={signOut} className={quiet}>Sign out</button>
          </div>

          <header className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold sm:text-3xl">{sections.find((s) => s.id === section)!.name}</h1>
              <p className="mt-1 min-h-6 text-paper/75">{summary[section]}</p>
            </div>
            {dated && connected && (
              <div className="flex shrink-0 items-center gap-3">
                {updated > 0 && <span className="hidden text-sm text-paper/60 sm:inline">Updated {clock(updated)}</span>}
                <button type="button" onClick={refresh} disabled={busy} className={quiet}>{busy ? "Loading..." : "Refresh"}</button>
              </div>
            )}
          </header>

          {!connected && <p className={`${card} mt-5 p-5`}>The database is not connected, so nothing is being saved yet.</p>}
          {error && <p role="alert" className={`${card} mt-5 p-4 text-[#ffb4a2]`}>{error}</p>}

          {connected && section === "live" && <LiveView call={call} names={names} games={games} />}

          {connected && section === "scores" && <ScoresView call={call} games={games} />}

          {connected && dated && range && (
            <>
              <div className="my-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                <div role="group" aria-label="Dates" className="flex flex-wrap rounded-lg bg-white/5 p-1">
                  {presets.map((p) => (
                    <button key={p.name} type="button" aria-pressed={preset === p.name} onClick={() => pick(p.name, p.range())} className={segment(preset === p.name)}>{p.name}</button>
                  ))}
                  <button type="button" aria-pressed={preset === CUSTOM} onClick={() => setPreset(CUSTOM)} className={segment(preset === CUSTOM)}>{CUSTOM}</button>
                </div>
                {preset === CUSTOM && (
                  <div className="flex items-center gap-2 text-sm text-paper/70">
                    <input type="date" aria-label="First day" {...limits} value={dateInput(range.from)} onChange={(e) => setDates(e.target.value, dateInput(range.to - 1))} className={inputs} />
                    to
                    <input type="date" aria-label="Last day" {...limits} value={dateInput(range.to - 1)} onChange={(e) => setDates(dateInput(range.from), e.target.value)} className={inputs} />
                  </div>
                )}
                <p className="text-sm text-paper/65">
                  {preset !== CUSTOM && dateRange(range)}
                  {section === "overview" && report?.before && `${preset === CUSTOM ? "C" : ", c"}ompared with ${dateRange(report.before)}${range.to > Date.now() ? " up to this time of day" : ""}`}
                </p>
              </div>

              {!report && !error && <p className="text-paper/65">Loading...</p>}
              {report && (
                <div className={`transition-opacity ${busy ? "opacity-60" : ""}`}>
                  {report.dayFull && <p className={`${card} mb-4 p-4 text-sm`}>One of these days reached its storage limit, so some later activity that day is missing.</p>}
                  {section === "overview" && <Overview report={report} games={games} names={names} save={save} open={(s) => (location.hash = s)} />}
                  {section === "games" && <GamesManager call={call} games={games} report={report} save={save} />}
                  {section === "traffic" && <TrafficView report={report} names={names} save={save} />}
                  {section === "visitors" && <VisitorsView report={report} range={range} names={names} load={load} save={save} visitor={visitor} setVisitor={setVisitor} />}
                </div>
              )}

              <details className="mt-8 text-sm text-paper/70">
                <summary className="cursor-pointer font-medium hover:text-paper focus-visible:outline-neon">How these numbers are counted</summary>
                <ul className="mt-3 grid max-w-[80ch] list-disc gap-1.5 pl-5">
                  <li>A visitor is one browser, not a named person. The same person on a phone and a laptop counts as two.</li>
                  <li>Time only counts while the page is on screen and in use. Time on a game&rsquo;s page includes playing there.</li>
                  <li>Your own visits in this browser are left out. Some ad blockers hide visitors.</li>
                  <li>&ldquo;Came back&rdquo; means the visitor was here on more than one day, looking back at least 30 days when that is still saved.</li>
                  <li>Times are in your own time zone. Activity is deleted after {KEEP_DAYS} days.</li>
                </ul>
              </details>
            </>
          )}
        </div>
      </div>

      <nav aria-label="Admin sections" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0c1814] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">{menu(true)}</nav>
    </div>
  );
}
