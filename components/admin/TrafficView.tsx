"use client";

import { BusyHours } from "@/components/admin/charts";
import { minutes } from "@/components/admin/dates";
import { Bars, many, pageName, Panel, percent, whole, within, type Names, type Save } from "@/components/admin/parts";
import { DIRECT, type ActivityReport } from "@/lib/activity";

export default function TrafficView({ report, names, save }: { report: ActivityReport; names: Names; save: Save }) {
  const { totals: t, sources, pages } = report;
  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel
          title="Where visitors came from"
          save={sources.length ? () => save("sources", [["Place", "Campaign", "Visitors", "Visits", "Games started", "Minutes played"], ...sources.map((x) => [x.name, x.campaign, x.visitors, x.visits, x.plays, minutes(x.playMs)])]) : undefined}
        >
          <Bars
            empty="No visits in these dates."
            rows={sources.map((x) => ({
              id: `${x.name}|${x.campaign}`,
              name: x.campaign ? `${x.name} (${x.campaign})` : x.name,
              value: x.visitors,
              shown: whole(x.visitors),
              share: percent(x.visitors, t.visitors),
              more: `${many(x.visits, "visit")}, ${many(x.plays, "game")} started${x.plays ? `, ${within(x.playMs)} played` : ""}`,
            }))}
          />
          <details className="mt-5 text-sm text-paper/65">
            <summary className="cursor-pointer hover:text-paper focus-visible:outline-neon">Why does it say &ldquo;{DIRECT}&rdquo;?</summary>
            <p className="mt-2 max-w-[70ch]">
              Apps often hide where a visitor came from. To be sure, put a tag on the links you share, for example{" "}
              <code className="break-all text-paper/85">/?utm_source=youtube&amp;utm_campaign=video-name</code>.
            </p>
          </details>
        </Panel>
        <Panel
          title="Most opened pages"
          save={pages.length ? () => save("pages", [["Page", "Address", "Times opened", "Visitors", "Minutes in total"], ...pages.map((x) => [pageName(x.path, names), x.path, x.views, x.visitors, minutes(x.ms)])]) : undefined}
        >
          <Bars
            empty="No pages opened in these dates."
            rows={pages.map((p) => ({
              id: p.path,
              name: pageName(p.path, names),
              value: p.views,
              shown: whole(p.views),
              more: `${many(p.visitors, "visitor")}, average ${within(p.ms / p.views)}`,
            }))}
          />
        </Panel>
      </div>
      {report.buckets.length > 1 && !report.buckets[0].key.includes(" ") && <BusyHours hours={report.hours} />}
    </div>
  );
}
