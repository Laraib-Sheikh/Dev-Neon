"use client";

import { useState, type ReactNode } from "react";
import { dateInput, fromInput, hourName } from "@/components/admin/dates";
import { card, Download, many, Panel, segment, time, whole } from "@/components/admin/parts";
import type { Bucket } from "@/lib/activity";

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
            <span className={`relative block w-full max-w-6 rounded-t transition-colors ${at === i ? "bg-[#8ff0d3]" : "bg-neon"}`} style={{ height: c.value ? `max(3px, ${(c.value / top) * 100}%)` : 0 }}>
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

export function DailyChart({ buckets, save }: { buckets: Bucket[]; save: () => void }) {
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
          <div className="flex rounded-lg bg-white/5 p-1">
            {measures.map((m) => (
              <button key={m.key} type="button" aria-pressed={m === measure} onClick={() => setMeasure(m)} className={segment(m === measure)}>
                {m.name}
              </button>
            ))}
          </div>
          <Download what="these numbers" save={save} />
        </div>
      </div>
      {buckets.every((b) => !b[measure.key]) ? (
        <p className="grid h-40 place-items-center text-sm text-paper/65">
          {{ visitors: "No visitors in these dates.", plays: "No games started in these dates.", playMs: "No playing time in these dates." }[measure.key]}
        </p>
      ) : (
        <Plot
          height="h-56"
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

// The hours with the most visitors, or none when no hour stands out.
export function bestHours(hours: number[]) {
  const most = Math.max(...hours);
  const best = most ? hours.flatMap((n, h) => (n === most ? [h] : [])) : [];
  return best.length > 3 ? [] : best;
}
// "1 PM to 3 PM and 8 PM to 9 PM". Hours that follow each other are joined.
export const hoursText = (best: number[]) =>
  best
    .filter((h) => !best.includes(h - 1))
    .map((h) => {
      let end = h + 1;
      while (best.includes(end)) end++;
      return `${hourName(h)} to ${hourName(end)}`;
    })
    .join(" and ");

export function BusyHours({ hours }: { hours: number[] }) {
  const most = Math.max(...hours);
  const best = bestHours(hours);
  return (
    <Panel
      title="Busiest hours"
      note={!most ? "No visitors in these dates." : !best.length ? "No hour stands out yet." : `Most visitors come at ${hoursText(best)}. A good time to share a new game is just before.`}
    >
      {most > 0 && (
        <Plot
          height="h-36"
          columns={hours.map((n, h) => ({ key: String(h), name: `${hourName(h)} to ${hourName(h + 1)}`, value: n, shown: whole(n), tip: [many(n, "visitor")], under: h % 4 === 0 ? hourName(h) : null }))}
        />
      )}
    </Panel>
  );
}
