"use client";

import type { ReactNode } from "react";
import { bestHours, DailyChart, hoursText } from "@/components/admin/charts";
import { minutes } from "@/components/admin/dates";
import {
  Bars, compare, link, many, moment, Panel, percent, spent, Tiles, whole, within,
  type AdminGame, type Names, type Save,
} from "@/components/admin/parts";
import { isUnclear, type ActivityReport } from "@/lib/activity";

type Props = { report: ActivityReport; games: AdminGame[]; names: Names; save: Save; open: (section: "games" | "traffic" | "visitors") => void };

// The answer to "how is the site doing?". The details are in the other sections.
export default function Overview({ report, games, names, save, open }: Props) {
  const { totals: t, before: b } = report;
  const game = (slug: string) => games.find((g) => g.slug === slug);
  const share = (n: number) => `${Math.round(n * 100)}%`;
  const more = (section: Parameters<typeof open>[0], text: string) => (
    <button type="button" onClick={() => open(section)} className={`${link} shrink-0 text-sm`}>{text}</button>
  );

  const top = report.games[0];
  // One place can have several campaigns. A visitor belongs to only one of them, so they can be added up.
  const places = new Map<string, number>();
  report.sources.forEach((s) => !isUnclear(s.name) && places.set(s.name, (places.get(s.name) ?? 0) + s.visitors));
  const [from] = Array.from(places).sort((x, y) => y[1] - x[1]);
  const best = bestHours(report.hours);
  const left = t.visitors - t.players;
  const facts: { title: string; text: ReactNode }[] = [];
  if (top) facts.push({ title: `${names[top.slug] ?? top.slug} is the favourite`, text: `${spent(top.ms)} played by ${many(top.visitors, "visitor")}.` });
  if (from) facts.push({ title: `${from[0]} brings the most visitors`, text: `${whole(from[1])} of ${whole(t.visitors)}, not counting visits from an unknown place.` });
  if (left > 0) facts.push({ title: `${many(left, "visitor")} did not play`, text: `That is ${percent(left, t.visitors)} of everyone who came.` });
  if (t.visitors >= 10 && best.length) facts.push({ title: `Busiest time: ${hoursText(best)}`, text: "Share a new game just before." });

  const s = report.steps;
  const steps = [
    { name: "Came to the site", visitors: t.visitors },
    { name: "Opened a game", visitors: s.opened },
    // Left out until there is something to show, because it would look as if nothing ever loaded.
    ...(s.loadedSince ? [{ name: "The game finished loading", visitors: s.loaded, extra: s.loadMs === null ? "" : `Usually ready after ${within(s.loadMs)}.` }] : []),
    { name: "Started playing", visitors: t.players },
  ];

  return (
    <div className="grid gap-4">
      <Tiles
        items={[
          {
            name: "Visitors",
            value: whole(t.visitors),
            more: t.visitors ? `${whole(t.visitors - t.returning)} new, ${whole(t.returning)} came back` : "Each browser counts once",
            change: compare(t.visitors, b?.visitors, whole),
          },
          {
            name: "Played a game",
            value: t.visitors ? percent(t.players, t.visitors) : "-",
            more: t.visitors ? `${whole(t.players)} of ${many(t.visitors, "visitor")}` : undefined,
            change: t.visitors && b?.visitors ? compare(t.players / t.visitors, b.players / b.visitors, share) : undefined,
          },
          {
            name: "Games started",
            value: whole(t.plays),
            more: t.plays ? `${spent(t.playMs)} played in total` : "No playing time yet",
            change: compare(t.plays, b?.plays, whole),
          },
          {
            name: "Average time on site",
            value: t.visitors ? spent(t.ms / t.visitors) : "-",
            more: t.ms >= 1000 ? `${spent(t.ms)} in total` : undefined,
            change: t.visitors && b?.visitors ? compare(t.ms / t.visitors, b.ms / b.visitors, within) : undefined,
          },
        ]}
      />

      <div className={`grid gap-4 ${facts.length ? "xl:grid-cols-[minmax(0,1fr)_320px]" : ""}`}>
        <DailyChart
          buckets={report.buckets}
          save={() => save("by-day", [["When", "Visitors", "Games started", "Minutes played"], ...report.buckets.map((x) => [x.key.includes(" ") ? `${x.key}:00` : x.key, x.visitors, x.plays, minutes(x.playMs)])])}
        />
        {facts.length > 0 && (
          <Panel title="What stands out">
            <ul className="divide-y divide-white/[0.07]">
              {facts.map((f) => (
                <li key={f.title} className="py-3 text-sm first:pt-0 last:pb-0">
                  <p className="font-semibold">{f.title}</p>
                  <p className="mt-0.5 text-paper/65">{f.text}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      {t.visitors > 0 && (
        <Panel
          title="Steps to playing"
          note={
            s.loadedSince && s.loadedSince > report.from
              ? `Where visitors stop. Loading is recorded since ${moment(s.loadedSince)}. Before that, only visitors who played count as loaded.`
              : "Where visitors stop before they play."
          }
        >
          <Bars
            empty=""
            rows={steps.map(({ name, visitors, extra }, n) => {
              const lost = n ? steps[n - 1].visitors - visitors : 0;
              return {
                id: name,
                name,
                value: visitors,
                shown: whole(visitors),
                share: percent(visitors, t.visitors),
                more: [lost > 0 && `${many(lost, "visitor")} stopped before this.`, extra].filter(Boolean).join(" ") || undefined,
              };
            })}
          />
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Most played games" more={report.games.length > 0 && more("games", "All games")}>
          <Bars
            empty="No games were started in these dates."
            rows={report.games.slice(0, 5).map((g) => ({ id: g.slug, name: names[g.slug] ?? g.slug, cover: game(g.slug), value: g.ms, shown: spent(g.ms) }))}
          />
        </Panel>
        <Panel title="Where visitors came from" more={report.sources.length > 0 && more("traffic", "All traffic")}>
          <Bars
            empty="No visits in these dates."
            rows={report.sources.slice(0, 5).map((x) => ({
              id: `${x.name}|${x.campaign}`,
              name: x.campaign ? `${x.name} (${x.campaign})` : x.name,
              value: x.visitors,
              shown: whole(x.visitors),
              share: percent(x.visitors, t.visitors),
              more: `${many(x.plays, "game")} started`,
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
