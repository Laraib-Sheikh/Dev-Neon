"use client";

import { useEffect, useRef, useState } from "react";
import { minutes, stamp, type Range } from "@/components/admin/dates";
import {
  Bars, clock, country, day, label, link, many, moment, pageName, Panel, percent, quiet, spent, Table, Tiles, time, whole, within,
  type Load, type Names, type Save,
} from "@/components/admin/parts";
import { MAX_VISITORS, type ActivityEvent, type ActivityReport, type VisitorRow } from "@/lib/activity";

type Props = { report: ActivityReport; range: Range; names: Names; load: Load; save: Save; visitor: VisitorRow | null; setVisitor: (v: VisitorRow | null) => void };

export default function VisitorsView({ report, range, names, load, save, visitor, setVisitor }: Props) {
  if (visitor) return <Timeline key={visitor.id} visitor={visitor} range={range} names={names} load={load} onBack={() => setVisitor(null)} />;
  const t = report.totals;
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {([["Countries", report.countries], ["Devices", report.devices], ["Browsers", report.browsers]] as const).map(([title, rows]) => (
          <Panel key={title} title={title}>
            <Bars
              first={5}
              empty="No visitors in these dates."
              rows={rows.map((r) => ({ id: r.name, name: title === "Countries" ? country(r.name) : r.name, value: r.visitors, shown: whole(r.visitors), share: percent(r.visitors, t.visitors) }))}
            />
          </Panel>
        ))}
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
        note={`Newest first. Choose one to see everything they did.${t.visitors > MAX_VISITORS ? ` Showing the latest ${whole(MAX_VISITORS)}.` : ""}`}
      >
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
                  <button type="button" onClick={(e) => { e.stopPropagation(); setVisitor(v); }} className={link}>{label(v.id)}</button>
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
    </div>
  );
}

function Timeline({ visitor, range, names, onBack, load }: { visitor: VisitorRow; range: Range; names: Names; onBack: () => void; load: Load }) {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
    window.scrollTo({ top: 0, behavior: "instant" });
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
      <button type="button" onClick={onBack} className={quiet}>Back to all visitors</button>
      <h2 ref={title} tabIndex={-1} className="mt-5 font-display text-2xl font-semibold !outline-none">{label(visitor.id)}</h2>
      <p className="mt-1 text-sm text-paper/70">
        {[visitor.device, visitor.browser, visitor.country ? country(visitor.country) : "country unknown", `came from ${visitor.source}`].filter(Boolean).join(" · ")}
      </p>
      <div className="my-5">
        <Tiles
          items={[
            { name: "Time on site", value: spent(visitor.ms) },
            { name: "Time played", value: time(visitor.playMs) },
            { name: "Games started", value: whole(visitor.plays) },
            { name: "Pages opened", value: whole(visitor.views) },
          ]}
        />
      </div>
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
                    <span className={e.kind === "play" ? "font-semibold" : ""}>
                      {e.kind === "play" ? `Played ${names[e.name] ?? e.name}` : pageName(e.name, names)}
                    </span>
                    {e.kind === "view" && <span className="block break-words text-paper/55">{e.name}</span>}
                    {e.ready !== undefined && <span className="block text-paper/70">Game loaded after {within(e.ready)}</span>}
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
