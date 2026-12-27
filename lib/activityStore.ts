import "server-only";
import {
  DIRECT,
  KEEP_DAYS,
  MAX_VISITORS,
  type ActivityEvent,
  type ActivityReport,
  type CountRow,
  type GameRow,
  type PageRow,
  type SourceRow,
  type VisitorRow,
} from "@/lib/activity";
import { exec, type Command } from "@/lib/statsStore";

// Each day is one Redis hash that deletes itself after KEEP_DAYS. An event uses three fields:
//   <visitor>|<id>    what it was (written once)
//   <visitor>|<id>|t  time spent, in milliseconds
//   <visitor>|<id>|l  when it was last seen
const DAY = 24 * 60 * 60 * 1000;
const MAX_EVENTS_PER_DAY = 5000; // stops spam from filling the free database
const FIELDS = 3;

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const keyOf = (day: string) => `activity:${day}`;

export type Hit = Pick<ActivityEvent, "id" | "kind" | "name"> & {
  begun: number; // the visitor's own clock; only chooses the day, so one event stays in one place
  ms: number; // time spent since the last message
  source?: string;
  campaign?: string;
};
export type About = Pick<ActivityEvent, "visitor" | "country" | "device" | "browser">;

let size = { key: "", fields: 0, at: 0 };
async function isFull(key: string) {
  if (size.key !== key || Date.now() - size.at > 60_000) {
    const [fields] = await exec([["HLEN", key]]);
    size = { key, fields: Number(fields), at: Date.now() };
  }
  return size.fields >= MAX_EVENTS_PER_DAY * FIELDS;
}

export async function saveHits({ visitor, ...about }: About, hits: Hit[]) {
  const now = Date.now();
  const commands: Command[] = [];
  const keys = new Set<string>();
  for (const { id, begun, ms, ...what } of hits) {
    const key = keyOf(dayOf(Math.abs(now - begun) < DAY ? begun : now));
    if (await isFull(key)) continue;
    keys.add(key);
    const field = `${visitor}|${id}`;
    commands.push(
      ["HSETNX", key, field, JSON.stringify({ ...what, ...about, start: now - ms })],
      ["HINCRBY", key, `${field}|t`, ms],
      ["HSET", key, `${field}|l`, now],
    );
  }
  keys.forEach((key) => commands.push(["EXPIRE", key, (KEEP_DAYS + 1) * 24 * 60 * 60]));
  if (commands.length) await exec(commands);
}

async function readEvents(from: number, to: number) {
  // A day on each side, because a visitor's clock or time zone may be a little off.
  const keys: string[] = [];
  const last = Math.min(to, Date.now()) + DAY;
  for (let t = Math.max(from, Date.now() - KEEP_DAYS * DAY) - DAY; dayOf(t) <= dayOf(last); t += DAY) keys.push(keyOf(dayOf(t)));

  const groups: string[][] = [];
  for (let i = 0; i < keys.length; i += 10) groups.push(keys.slice(i, i + 10));
  const days = (await Promise.all(groups.map((g) => exec(g.map((k) => ["HGETALL", k]))))).flat() as string[][];

  const events: ActivityEvent[] = [];
  let dayFull = false;
  for (const flat of days) {
    const fields = new Map<string, string>();
    for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) fields.set(flat[i], String(flat[i + 1]));
    if (fields.size >= MAX_EVENTS_PER_DAY * FIELDS) dayFull = true;
    fields.forEach((value, field) => {
      const [visitor, id, extra] = field.split("|");
      if (extra) return;
      try {
        const what = JSON.parse(value);
        if (what.start < from || what.start >= to) return;
        const lastSeen = Number(fields.get(`${field}|l`) ?? what.start);
        // Nobody can spend longer on something than the time since it began.
        const ms = Math.min(Number(fields.get(`${field}|t`) ?? 0), Math.max(0, lastSeen - what.start));
        events.push({ ...what, id, visitor, last: lastSeen, ms });
      } catch {
        // One damaged row must not hide the rest.
      }
    });
  }
  return { events: events.sort((a, b) => a.start - b.start), dayFull };
}

export const readVisitor = async (visitor: string, from: number, to: number) =>
  (await readEvents(from, to)).events.filter((e) => e.visitor === visitor);

// Groups rows by a key, counting each visitor once per group.
function group<T extends object>(blank: () => T) {
  const rows = new Map<string, { row: T; seen: Set<string> }>();
  return {
    at(key: string, visitor: string) {
      let found = rows.get(key);
      if (!found) rows.set(key, (found = { row: blank(), seen: new Set() }));
      found.seen.add(visitor);
      return found.row;
    },
    list: () => Array.from(rows, ([key, { row, seen }]) => ({ ...row, key, visitors: seen.size })),
  };
}

// Dates in the time zone of the person reading the dashboard. One day is shown by the hour.
function bucketNamer(from: number, to: number, timeZone: string) {
  const hourly = to - from <= 1.1 * DAY;
  const format = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(hourly && { hour: "2-digit", hourCycle: "h23" }),
  });
  const name = (t: number) => {
    const p = Object.fromEntries(format.formatToParts(t).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}${hourly ? ` ${p.hour}` : ""}`;
  };
  const all = new Set<string>();
  for (let t = from; t < to; t += hourly ? DAY / 48 : DAY / 4) all.add(name(t));
  return { name, all: Array.from(all) };
}

export async function readReport(from: number, to: number, timeZone: string): Promise<ActivityReport> {
  const { events, dayFull } = await readEvents(from, to);
  const when = bucketNamer(from, to, timeZone);

  const buckets = group(() => ({ plays: 0, playMs: 0 }));
  const games = group(() => ({ plays: 0, ms: 0, longest: 0 }));
  const pages = group(() => ({ views: 0, ms: 0 }));
  const visitors = new Map<string, VisitorRow & { campaign: string; visits: number }>();

  for (const e of events) {
    let v = visitors.get(e.visitor);
    if (!v)
      visitors.set(e.visitor, (v = {
        id: e.visitor, first: e.start, last: e.last, views: 0, plays: 0, ms: 0, playMs: 0, games: [], source: "", campaign: "", visits: 0,
      }));
    v.last = Math.max(v.last, e.last);
    v.country = e.country ?? v.country;
    v.device = e.device ?? v.device;
    v.browser = e.browser ?? v.browser;

    const bucket = buckets.at(when.name(e.start), e.visitor);
    if (e.kind === "play") {
      const g = games.at(e.name, e.visitor);
      g.plays++;
      g.ms += e.ms;
      g.longest = Math.max(g.longest, e.ms);
      bucket.plays++;
      bucket.playMs += e.ms;
      v.plays++;
      v.playMs += e.ms;
      if (!v.games.includes(e.name)) v.games.push(e.name);
    } else {
      const p = pages.at(e.name, e.visitor);
      p.views++;
      p.ms += e.ms;
      v.views++;
      v.ms += e.ms;
      if (e.source) {
        v.visits++;
        // The first known place wins: a later direct visit does not hide "Instagram".
        if (!v.source || v.source === DIRECT) {
          v.source = e.source;
          v.campaign = e.campaign ?? "";
        }
      }
    }
  }

  const people = Array.from(visitors.values());
  const sources = group(() => ({ name: "", campaign: "", visits: 0, plays: 0, playMs: 0 }));
  const count = (pick: (v: VisitorRow) => string | undefined): CountRow[] => {
    const g = group(() => ({}));
    people.forEach((v) => g.at(pick(v) ?? "Unknown", v.id));
    return g.list().map(({ key, visitors }) => ({ name: key, visitors })).sort((a, b) => b.visitors - a.visitors);
  };
  for (const v of people) {
    v.source ||= DIRECT;
    const s = sources.at(`${v.source}|${v.campaign}`, v.id);
    s.name = v.source;
    s.campaign = v.campaign;
    s.visits += Math.max(1, v.visits);
    s.plays += v.plays;
    s.playMs += v.playMs;
  }

  const found = new Map(buckets.list().map((b) => [b.key, b]));
  const sum = (pick: (v: VisitorRow) => number) => people.reduce((n, v) => n + pick(v), 0);
  return {
    totals: {
      visitors: people.length,
      views: sum((v) => v.views),
      plays: sum((v) => v.plays),
      ms: sum((v) => v.ms),
      playMs: sum((v) => v.playMs),
      activeNow: people.filter((v) => Date.now() - v.last < 2 * 60_000).length,
    },
    buckets: when.all.map((key) => found.get(key) ?? { key, visitors: 0, plays: 0, playMs: 0 }),
    games: games.list().map(({ key, ...g }): GameRow => ({ slug: key, ...g })).sort((a, b) => b.ms - a.ms || b.plays - a.plays),
    pages: pages.list().map(({ key, ...p }): PageRow => ({ path: key, ...p })).sort((a, b) => b.views - a.views).slice(0, 200),
    sources: sources.list().map(({ key: _, ...s }): SourceRow => s).sort((a, b) => b.visitors - a.visitors).slice(0, 100),
    countries: count((v) => v.country),
    devices: count((v) => v.device),
    browsers: count((v) => v.browser),
    visitors: people.sort((a, b) => b.last - a.last).slice(0, MAX_VISITORS).map(({ campaign: _, visits: __, ...v }) => v),
    dayFull,
  };
}
