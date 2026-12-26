// HIGHLINE rules: who travels, what the trains carry, and what it pays. No drawing here, so the rules can be tested alone.
import { STOPS } from "./land.js";
export const stop = Object.fromEntries(STOPS.map((s) => [s.id, s]));
export const ENGINES = [{ name: "Steam engine", speed: 15, price: 0 }, { name: "Diesel engine", speed: 24, price: 1100 }, { name: "Electric engine", speed: 38, price: 5200 }], MAXCARS = 8;
export const GOODS = { people: { name: "Passengers", rate: 1.3 }, grain: { name: "Grain", rate: 1.2 }, timber: { name: "Timber", rate: 0.8 }, ore: { name: "Iron ore", rate: 0.8 }, planks: { name: "Planks", rate: 1.7 }, steel: { name: "Steel", rate: 2.1 } };
export const ABOUT = { town: "People here want to travel, and need grain, planks and steel to grow.", farm: "Grows grain for the towns.", timber: "Cuts timber for the sawmill.", sawmill: "Turns timber into planks for the towns.", ore: "Digs iron ore for the steelworks.", steel: "Turns iron ore into steel for the towns." };
export const LABEL = { farm: "Grain", timber: "Timber", sawmill: "Timber to planks", ore: "Iron ore", steel: "Ore to steel" };
const TOWNS = STOPS.filter((s) => s.kind === "town");
export const fresh = () => ({ v: 1, coins: 900, pop: Object.fromEntries(TOWNS.map((t) => [t.id, t.pop])), lines: [], order: null, orderIn: 100, slipIn: 260, goal: 0, moved: 0, orders: 0 });
export const valid = (s) => s.v === 1 && Number.isFinite(s.coins) && Array.isArray(s.lines) && s.lines.every((l) => stop[l.a] && stop[l.b] && l.long > 0) && TOWNS.every((t) => s.pop[t.id] > 0);
export const between = (s, a, b) => s.lines.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
export const linesAt = (s, id) => s.lines.filter((l) => l.a === id || l.b === id);
export const price = (p) => Math.round((p.long * 1.5 + p.bridge * 3 + p.tunnel * 5) / 10) * 10;
export const carPrice = (l) => 130 * l.cars;
export const capacity = (l) => (l.cars * 10 * ENGINES[l.engine].speed * 60) / (l.long + ENGINES[l.engine].speed * 8);
export const people = (s) => Object.values(s.pop).reduce((a, b) => a + b, 0);
const far = (a, b) => Math.hypot(stop[a].x - stop[b].x, stop[a].z - stop[b].z) / 100;

function ways(s, from) { // the quickest way from one stop to all the others
  const best = { [from]: 0 }, via = {}, todo = new Set([from]);
  while (todo.size) { let at = null; for (const t of todo) if (at === null || best[t] < best[at]) at = t; todo.delete(at); for (const l of linesAt(s, at)) { if (l.blocked) continue; const to = l.a === at ? l.b : l.a, d = best[at] + l.long / ENGINES[l.engine].speed + 8; if (!(to in best) || d < best[to] - 1e-6) { best[to] = d; via[to] = [l, at]; todo.add(to); } } }
  return (to) => { if (!(to in best)) return null; const out = []; for (let p = to; p !== from; p = via[p][1]) out.push(via[p][0]); return out; };
}
export function joined(s, a, b) { return !!ways(s, a)(b); }
export function flow(s) {
  const out = { load: new Map(s.lines.map((l) => [l, 0])), pay: new Map(s.lines.map((l) => [l, 0])), kinds: new Map(s.lines.map((l) => [l, {}])), total: 0, carried: 0, town: {}, trips: [] }, trips = [], way = Object.fromEntries(STOPS.map((p) => [p.id, ways(s, p.id)]));
  const add = (kind, a, b, q, after) => { const path = way[a](b); if (path?.length) trips.push({ kind, a, b, q, path, after, d: far(a, b) }); };
  TOWNS.forEach((a, i) => TOWNS.slice(i + 1).forEach((b) => add("people", a.id, b.id, 0.02 * Math.sqrt(s.pop[a.id] * s.pop[b.id]))));
  const share = (kind, from, q, after) => { const to = TOWNS.filter((t) => way[from](t.id)), sum = to.reduce((n, t) => n + Math.sqrt(s.pop[t.id]), 0); for (const t of to) add(kind, from, t.id, (q * Math.sqrt(s.pop[t.id])) / sum, after); };
  const grow = 1 + people(s) / 6000; share("grain", "farms", 13 * grow); add("timber", "pinewood", "sawmill", 13 * grow); add("ore", "ironpit", "steelworks", 13 * grow);
  if (way.pinewood("sawmill")) share("planks", "sawmill", 13 * grow, "timber"); if (way.ironpit("steelworks")) share("steel", "steelworks", 13 * grow, "ore");
  const got = { timber: 1, ore: 1 }; // crowded lines carry less, and that also slows the makers
  for (let n = 0; n < 4; n++) {
    for (const l of s.lines) out.load.set(l, 0); for (const t of trips) for (const l of t.path) out.load.set(l, out.load.get(l) + t.q * (t.after ? got[t.after] : 1));
    for (const t of trips) { t.part = Math.min(1, ...t.path.map((l) => capacity(l) / Math.max(1e-6, out.load.get(l)))); if (t.kind in got) got[t.kind] = t.part; }
  }
  for (const t of trips) { const q = t.q * t.part * (t.after ? got[t.after] : 1), pay = q * t.d * GOODS[t.kind].rate; out.total += pay; out.carried += q; out.trips.push({ ...t, moved: q, pay }); for (const l of t.path) { out.pay.set(l, out.pay.get(l) + pay / t.path.length); const k = out.kinds.get(l); k[t.kind] = (k[t.kind] ?? 0) + q; } for (const id of [t.a, t.b]) if (stop[id].kind === "town") { const w = (out.town[id] ??= { travel: 0, goods: new Set() }); if (t.kind === "people") w.travel += q; else w.goods.add(t.kind); } }
  return out;
}
export function step(s, seconds, away = false) {
  const f = flow(s), t = seconds / 60, out = []; s.coins += f.total * t; s.moved += f.carried * t;
  for (const p of TOWNS) { const w = f.town[p.id]; if (w) s.pop[p.id] = Math.min(9000, s.pop[p.id] * (1 + (Math.min(0.02, w.travel * 0.0004 + 0.004) + w.goods.size * 0.006) * t * (away ? 0.35 : 1))); }
  if (away) return out;
  if (s.order) { const o = s.order; o.left -= seconds; if (joined(s, o.a, o.b)) { s.coins += o.pay; s.orders++; s.order = null; s.orderIn = 150; out.push(["paid", o]); } else if (o.left <= 0) { s.order = null; s.orderIn = 120; out.push(["late", o]); } }
  else if (s.lines.length && (s.orderIn -= seconds) <= 0) {
    const pairs = STOPS.flatMap((a, i) => STOPS.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => (linesAt(s, a.id).length || linesAt(s, b.id).length) && !joined(s, a.id, b.id) && Math.hypot(a.x - b.x, a.z - b.z) < 430); s.orderIn = 90;
    if (pairs.length) { const [a, b] = pairs[Math.floor(Math.random() * pairs.length)]; s.order = { a: a.id, b: b.id, left: 300, pay: Math.round((120 + far(a.id, b.id) * 90 + f.total * 1.5) / 10) * 10 }; out.push(["order", s.order]); }
  }
  if (s.lines.length > 1 && (s.slipIn -= seconds) <= 0) { s.slipIn = 200 + Math.random() * 160; const free = s.lines.filter((l) => !l.blocked); if (free.length > 1) { const l = free[Math.floor(Math.random() * free.length)]; l.blocked = 0.3 + Math.random() * 0.4; out.push(["slip", l]); } }
  return out;
}
export function away(s, seconds) { const was = { coins: s.coins, people: people(s), moved: s.moved }; for (const l of s.lines) l.blocked = 0; s.order = null; for (let t = 0; t < seconds; t += 60) step(s, 60, true); return { coins: s.coins - was.coins, people: people(s) - was.people, moved: s.moved - was.moved }; }
const G = (text, hint, done, coins) => ({ text, hint, done, gift: coins ? `${coins.toLocaleString("en")} coins` : "", give: (s) => { s.coins += coins; } });
export const GOALS = [
  G("Build your first line", "Tap a town, choose where the track goes, then build it. Two towns are a good start.", (s) => s.lines.length >= 1, 250), G("Join three towns", "Every new town adds journeys to all the others.", (s) => TOWNS.filter((t) => joined(s, "millbrook", t.id) || TOWNS.some((u) => u !== t && joined(s, u.id, t.id))).length >= 3, 350),
  G("Add a carriage", "Tap a line in Network. More carriages carry more people.", (s) => s.lines.some((l) => l.cars > 2), 150), G("Bring grain to a town", "Join Green Farms to your network.", (s) => TOWNS.some((t) => joined(s, "farms", t.id)), 400), G("Move timber to the sawmill", "Join Pinewood and Old Sawmill, in any way.", (s) => joined(s, "pinewood", "sawmill"), 600),
  G("Join all five towns", "Tunnels and bridges cost more, but shorter lines are faster.", (s) => TOWNS.every((t) => joined(s, "millbrook", t.id)), 1000), G("Move iron ore to the steelworks", "Join Iron Pit and Steelworks.", (s) => joined(s, "ironpit", "steelworks"), 1000), G("Run a diesel engine", "Faster trains make more trips.", (s) => s.lines.some((l) => l.engine > 0), 600),
  G("Reach 5,000 people", "Towns grow when people can travel and goods arrive.", (s) => people(s) >= 5000, 1500), G("Join every station", "All ten stations, one railway.", (s) => STOPS.every((p) => p.id === "millbrook" || joined(s, "millbrook", p.id)), 3000), G("Run an electric engine", "The fastest train in the valley.", (s) => s.lines.some((l) => l.engine > 1), 2000), G("Reach 20,000 people", "Keep crowded lines moving with better trains.", (s) => people(s) >= 20000, 10000),
];
