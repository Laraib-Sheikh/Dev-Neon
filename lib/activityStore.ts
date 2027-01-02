import "server-only";
import {
  DIRECT,
  KEEP_DAYS,
  LIVE_MS,
  MAX_VISITORS,
  UNCLEAR,
  type ActivityEvent,
  type ActivityReport,
  type CountRow,
  type GameRow,
  type LiveRow,
  type PageRow,
  type SourceRow,
  type Totals,
  type VisitorRow,
} from "@/lib/activity";
import { exec, type Command } from "@/lib/statsStore";
import { findBots } from "@/lib/visitorInfo";

// Each day is one Redis hash that deletes itself after KEEP_DAYS. An event uses up to four fields:
//   <visitor>|<id>    what it was (written once)
//   <visitor>|<id>|t  time spent, in milliseconds
//   <visitor>|<id>|l  when it was last seen
//   <visitor>|<id>|r  how long the game on this page took to load (written once)
const DAY = 24 * 60 * 60 * 1000;
const MAX_EVENTS_PER_DAY = 5000; // stops spam from filling the free database
const FIELDS = 4;

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const keyOf = (day: string) => `activity:${day}`;

export type Hit = Pick<ActivityEvent, "id" | "kind" | "name"> & {
  begun: number; // the visitor's own clock; only chooses the day, so one event stays in one place
  ms: number; // time spent since the last message
  source?: string;
  campaign?: string;
  ready?: number;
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
  for (const { id, begun, ms, ready, ...what } of hits) {
    const key = keyOf(dayOf(Math.abs(now - begun) < DAY ? begun : now));
    if (await isFull(key)) continue;
    keys.add(key);
    const field = `${visitor}|${id}`;
    commands.push(
      ["HSETNX", key, field, JSON.stringify({ ...what, ...about, start: now - ms })],
      ["HINCRBY", key, `${field}|t`, ms],
      ["HSET", key, `${field}|l`, now],
    );
    if (ready !== undefined) commands.push(["HSETNX", key, `${field}|r`, ready]);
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
  const fullDays: string[] = [];
  days.forEach((flat, n) => {
    const fields = new Map<string, string>();
    for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) fields.set(flat[i], String(flat[i + 1]));
    if (fields.size >= MAX_EVENTS_PER_DAY * FIELDS) fullDays.push(keys[n]);
    fields.forEach((value, field) => {
      const [visitor, id, extra] = field.split("|");
      if (extra) return;
      try {
        const what = JSON.parse(value);
        if (what.start < from || what.start >= to) return;
        const lastSeen = Number(fields.get(`${field}|l`) ?? what.start);
        // Nobody can spend longer on something than the time since it began.
        const ms = Math.min(Number(fields.get(`${field}|t`) ?? 0), Math.max(0, lastSeen - what.start));
        const ready = fields.get(`${field}|r`);
        events.push({ ...what, id, visitor, last: lastSeen, ms, ...(ready !== undefined && { ready: Number(ready) }) });
      } catch {
        // One damaged row must not hide the rest.
      }
    });
  });
  return { events: events.sort((a, b) => a.start - b.start), fullDays };
}

// Who is here now: the newest thing each visitor has open.
export async function readLive(): Promise<LiveRow[]> {
  const now = Date.now();
  const newest = new Map<string, ActivityEvent>();
  const { events } = await readEvents(now - DAY, now + DAY);
  const bots = findBots(events, now);
  for (const e of events) {
    if (now - e.last >= LIVE_MS || bots.has(e.visitor)) continue;
    const other = newest.get(e.visitor);
    // A game and its page report together, and then the game is the interesting one.
    if (!other || e.last > other.last || (e.last === other.last && e.kind === "play")) newest.set(e.visitor, e);
  }
  return Array.from(newest.values())
    .sort((a, b) => b.start - a.start)
    .map(({ visitor, kind, name, start, ms, country, device, browser }) => ({ id: visitor, kind, name, start, ms, country, device, browser }));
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
    hour: "2-digit",
    hourCycle: "h23",
  });
  // Every time zone changes on a quarter hour, so each quarter only needs working out once.
  const known = new Map<number, { day: string; hour: string }>();
  const at = (t: number) => {
    const quarter = Math.floor(t / (15 * 60_000));
    let found = known.get(quarter);
    if (!found) {
      const p = Object.fromEntries(format.formatToParts(t).map((x) => [x.type, x.value]));
      known.set(quarter, (found = { day: `${p.year}-${p.month}-${p.day}`, hour: p.hour }));
    }
    return found;
  };
  const name = (t: number) => (hourly ? `${at(t).day} ${at(t).hour}` : at(t).day);
  const all = new Set<string>();
  for (let t = from; t < to; t += hourly ? DAY / 48 : DAY / 4) all.add(name(t));
  return { at, name, all: Array.from(all) };
}

export async function readReport(from: number, to: number, timeZone: string): Promise<ActivityReport> {
  const now = Date.now();
  const oldest = now - KEEP_DAYS * DAY;
  // Compared with the same length of time just before. A day that is still running is
  // compared with the same hours, not with a whole day.
  const past = { from: from - (to - from), to: from - Math.max(0, to - Math.max(now, from)) };
  // Reads at least 30 days back, to know who has been here before.
  const read = await readEvents(Math.min(from, Math.max(oldest, Math.min(past.from, from - 30 * DAY))), to);
  const bots = findBots(read.events, now);
  const botsHere = new Set(read.events.filter((e) => e.start >= from && bots.has(e.visitor)).map((e) => e.visitor)).size;
  read.events = read.events.filter((e) => !bots.has(e.visitor));
  const events = read.events.filter((e) => e.start >= from);
  const dayFull = read.fullDays.some((key) => key >= keyOf(dayOf(from)) && key <= keyOf(dayOf(to - 1)));
  const when = bucketNamer(from, to, timeZone);

  const buckets = group(() => ({ plays: 0, playMs: 0 }));
  const games = group(() => ({ plays: 0, ms: 0, longest: 0 }));
  const pages = group(() => ({ views: 0, ms: 0 }));
  const hours = Array.from({ length: 24 }, () => new Set<string>());
  const daysHere = new Map<string, Set<string>>();
  for (const e of read.events) {
    const seen = daysHere.get(e.visitor) ?? new Set();
    daysHere.set(e.visitor, seen.add(when.at(e.start).day));
  }
  const visitors = new Map<string, VisitorRow & { campaign: string; visits: number; landing?: string }>();
  // Visitors from before these dates, with the first place we knew for them, if any.
  const known = new Map<string, string>();
  for (const e of read.events) if (e.start < from && !known.get(e.visitor)) known.set(e.visitor, e.source && e.source !== DIRECT ? e.source : "");

  for (const e of events) {
    let v = visitors.get(e.visitor);
    if (!v)
      visitors.set(e.visitor, (v = {
        id: e.visitor, first: e.start, last: e.last, views: 0, plays: 0, ms: 0, playMs: 0, games: [], source: "", campaign: "", visits: 0,
        returning: daysHere.get(e.visitor)!.size > 1,
      }));
    v.last = Math.max(v.last, e.last);
    v.country = e.country ?? v.country;
    v.device = e.device ?? v.device;
    v.browser = e.browser ?? v.browser;

    const { day, hour } = when.at(e.start);
    hours[Number(hour)].add(`${e.visitor}|${day}`);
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
        v.landing ??= e.name;
        // The first known place wins: a later direct visit does not hide "Instagram".
        if (!v.source || v.source === DIRECT) {
          v.source = e.source;
          v.campaign = e.campaign ?? "";
        }
      }
    }
  }

  // Whoever reached a later step also passed the earlier ones, even when those were not recorded.
  const opened = new Set<string>();
  const loaded = new Set<string>();
  const loadTimes: number[] = [];
  for (const e of events) {
    const isReady = e.ready !== undefined;
    if (isReady) loadTimes.push(e.ready!);
    if (isReady || e.kind === "play") loaded.add(e.visitor);
    if (isReady || e.kind === "play" || /^\/(devsneongames|fullscreen)\/./.test(e.name)) opened.add(e.visitor);
  }
  loadTimes.sort((a, b) => a - b);

  const people = Array.from(visitors.values());
  const sources = group(() => ({ name: "", campaign: "", visits: 0, plays: 0, playMs: 0 }));
  const count = (pick: (v: VisitorRow) => string | undefined): CountRow[] => {
    const g = group(() => ({}));
    people.forEach((v) => g.at(pick(v) ?? "Unknown", v.id));
    return g.list().map(({ key, visitors }) => ({ name: key, visitors })).sort((a, b) => b.visitors - a.visitors);
  };
  for (const v of people) {
    if (!v.source || v.source === DIRECT) {
      const before = known.get(v.id);
      if (before) {
        v.source = before;
        v.campaign = "came back";
      } else if (before === "") v.source = UNCLEAR.back;
      else if (!v.landing) v.source = UNCLEAR.reopened;
      else v.source = v.landing === "/" || v.landing === "/devsneongames" ? UNCLEAR.home : UNCLEAR.link;
    }
    const s = sources.at(`${v.source}|${v.campaign}`, v.id);
    s.name = v.source;
    s.campaign = v.campaign;
    s.visits += Math.max(1, v.visits);
    s.plays += v.plays;
    s.playMs += v.playMs;
  }

  const earlier = past.from < oldest ? [] : read.events.filter((e) => e.start >= past.from && e.start < past.to);
  const add = (kind: ActivityEvent["kind"]) => earlier.filter((e) => e.kind === kind).reduce((n, e) => n + e.ms, 0);
  const before: Totals = {
    visitors: new Set(earlier.map((e) => e.visitor)).size,
    players: new Set(earlier.filter((e) => e.kind === "play").map((e) => e.visitor)).size,
    views: earlier.filter((e) => e.kind === "view").length,
    plays: earlier.filter((e) => e.kind === "play").length,
    ms: add("view"),
    playMs: add("play"),
  };

  const found = new Map(buckets.list().map((b) => [b.key, b]));
  const sum = (pick: (v: VisitorRow) => number) => people.reduce((n, v) => n + pick(v), 0);
  return {
    totals: {
      visitors: people.length,
      players: people.filter((v) => v.plays > 0).length,
      views: sum((v) => v.views),
      plays: sum((v) => v.plays),
      ms: sum((v) => v.ms),
      playMs: sum((v) => v.playMs),
      activeNow: people.filter((v) => now - v.last < LIVE_MS).length,
      returning: people.filter((v) => v.returning).length,
    },
    from,
    steps: {
      opened: opened.size,
      loaded: loaded.size,
      loadMs: loadTimes[Math.floor(loadTimes.length / 2)] ?? null,
      loadedSince: read.events.find((e) => e.ready !== undefined)?.start ?? null,
    },
    before: earlier.length ? { ...before, ...past } : null,
    hours: hours.map((h) => h.size),
    buckets: when.all.map((key) => found.get(key) ?? { key, visitors: 0, plays: 0, playMs: 0 }),
    games: games.list().map(({ key, ...g }): GameRow => ({ slug: key, ...g })).sort((a, b) => b.ms - a.ms || b.plays - a.plays),
    pages: pages.list().map(({ key, ...p }): PageRow => ({ path: key, ...p })).sort((a, b) => b.views - a.views).slice(0, 200),
    sources: sources.list().map(({ key: _, ...s }): SourceRow => s).sort((a, b) => b.visitors - a.visitors).slice(0, 100),
    countries: count((v) => v.country),
    devices: count((v) => v.device),
    browsers: count((v) => v.browser),
    visitors: people.sort((a, b) => b.last - a.last).slice(0, MAX_VISITORS).map(({ campaign: _, visits: __, landing: ___, ...v }) => v),
    bots: botsHere,
    dayFull,
  };
}
