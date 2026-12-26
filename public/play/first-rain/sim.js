// FIRST RAIN rules: air, water, food, power, storms and warming the planet. No drawing here, so the rules can be tested alone.
import { REACH } from "./land.js";
import { clamp } from "../shared/realm/shape.js";

// make and use are per minute, at level 1. Higher levels multiply them.
export const KINDS = {
  hub: { name: "Lander", about: "The ship you came in. It makes a little of everything.", make: { power: 10, air: 5, water: 4, food: 2 }, cap: 4 },
  solar: { name: "Solar field", metal: 20, about: "Makes power in daylight. Dust storms block it.", make: { power: 18 } },
  battery: { name: "Batteries", metal: 25, about: "Keep power for the night.", keeps: 120 },
  drill: { name: "Ice drill", metal: 30, about: "Melts ice into water. Build it on pale ice.", make: { water: 13 }, use: { power: 3 }, jobs: 1, on: "ice" },
  air: { name: "Air plant", metal: 35, about: "Turns water into air to breathe.", make: { air: 16 }, use: { power: 4, water: 3 }, jobs: 1 },
  green: { name: "Greenhouse", metal: 40, about: "Grows food and a little air.", make: { food: 11, air: 2 }, use: { power: 3, water: 4 }, jobs: 1 },
  hab: { name: "Habitat", metal: 40, about: "Room for more people.", cap: 6, use: { power: 2 } },
  mine: { name: "Mine", metal: 35, about: "Digs metal for building. Build it on dark ore.", make: { metal: 24 }, use: { power: 4 }, jobs: 2, on: "ore" },
  tower: { name: "Climate tower", metal: 150, people: 10, about: "Warms the planet. This is how you reach rain.", make: { terra: 0.7 }, use: { power: 12, water: 7 }, jobs: 2 },
  reactor: { name: "Reactor", metal: 240, people: 18, about: "Strong power, day and night.", make: { power: 75 }, jobs: 3 },
};
export const POWER = [1, 2.2, 4.6], NAMES = ["", "Improved", "Advanced"];
const list = (s) => s.split(" ").map((p) => p.split(",").map(Number));
export const ICE = list("1,1 -2,0 0,3 3,-1 -3,3 4,3 -1,-4 -4,-2 2,5 5,0 -5,4"), ORE = list("-1,1 2,-1 0,-3 -3,-1 3,2 -2,4 4,-4 -5,1 1,-5 5,5");
export const under = (i, j) => (ICE.some(([a, b]) => a === i && b === j) ? "ice" : ORE.some(([a, b]) => a === i && b === j) ? "ore" : null);
export const at = (s, i, j) => s.mods.find((m) => m.i === i && m.j === j);
export const count = (s, k) => s.mods.filter((m) => m.kind === k).length;

export const fresh = () => ({ v: 1, power: 60, air: 90, water: 90, food: 90, metal: 170, people: 4, terra: 0, mods: [{ i: 0, j: 0, kind: "hub", level: 1, on: 1 }], ship: 50, storm: { wait: 170, left: 0 }, choke: 0, goal: 0, stage: 0 });
export const valid = (s) => s.v === 1 && Array.isArray(s.mods) && s.mods.length && s.mods.every((m) => KINDS[m.kind]) && ["power", "air", "water", "food", "metal", "people", "terra"].every((k) => Number.isFinite(s[k]));
export const price = (kind, level = 1) => Math.round(KINDS[kind].metal * [1, 2.4, 5.5][level - 1]);

export function report(s, sun) {
  const r = { make: {}, use: {}, cap: 0, keeps: 60, jobs: 0, store: 150 }, green = s.terra >= 50 ? 1.3 : 1;
  for (const m of s.mods) {
    const K = KINDS[m.kind], p = POWER[m.level - 1]; r.store += 25 * m.level; r.keeps += (K.keeps ?? 0) * p; r.cap += Math.round((K.cap ?? 0) * p); if (!m.on) continue; r.jobs += (K.jobs ?? 0) * m.level;
    for (const k in K.make) r.make[k] = (r.make[k] ?? 0) + K.make[k] * p * (m.kind === "solar" ? sun * (s.storm.left > 0 ? 0.2 : 1) : m.kind === "green" ? green : 1);
    for (const k in K.use) r.use[k] = (r.use[k] ?? 0) + K.use[k] * p;
  }
  r.staff = r.jobs ? Math.min(1, s.people / r.jobs) : 1;
  const need = r.use.power ?? 0, have = r.make.power ?? 0; r.lit = need <= have || s.power > 0.5 ? 1 : have / need;
  const work = r.staff * r.lit, dry = s.water < 0.5 ? 0.35 : 1; r.work = work; r.net = { power: have - need * r.staff };
  const hub = KINDS.hub.make; // the lander always runs
  for (const k of ["air", "food", "water", "metal", "terra"]) { const h = hub[k] ?? 0, wet = k === "water" || k === "metal" ? 1 : dry; r.net[k] = h + ((r.make[k] ?? 0) - h) * work * wet; }
  r.net.water -= (r.use.water ?? 0) * work * dry + s.people * 0.7; r.net.air -= s.people * (s.terra >= 85 ? 0.4 : 1); r.net.food -= s.people * 0.85;
  return r;
}
export function step(s, seconds, sun, away = false) {
  const r = report(s, sun), t = seconds / 60, out = [];
  s.power = clamp(s.power + r.net.power * t, 0, r.keeps); for (const k of ["air", "water", "food"]) s[k] = clamp(s[k] + r.net[k] * t, 0, Math.max(r.store, s[k] > r.store ? s[k] - 1 : 0));
  s.metal += r.net.metal * t; const before = s.terra; s.terra = Math.min(100, s.terra + r.net.terra * t * (away ? 0.3 : 1));
  for (const n of [25, 50, 75, 100]) if (before < n && s.terra >= n) out.push(["terra", n]);
  const bad = ["air", "water", "food"].filter((k) => s[k] <= 0);
  if (!away) {
    if (bad.length && s.people > 2) { s.choke += seconds; if (s.choke > 25) { s.choke = 0; s.people--; out.push(["left", bad[0]]); } } else s.choke = Math.max(0, s.choke - seconds);
    const w = s.storm; if (w.left > 0) { if ((w.left -= seconds) <= 0) { w.left = 0; w.wait = 190 + Math.random() * 150; out.push(["clear"]); } }
    else if (s.terra < 75) { const was = w.wait; w.wait -= seconds; if (was > 20 && w.wait <= 20) out.push(["soon"]); if (w.wait <= 0) { w.left = 45 + Math.random() * 20; out.push(["storm"]); } }
  }
  s.ship -= seconds; if (s.ship <= 0) { s.ship = 75; const room = r.cap - s.people; if (room > 0 && !bad.length && Math.min(s.air, s.water, s.food) > 25) { const n = Math.min(room, 2 + Math.floor(s.people / 12)); s.people += n; out.push(["ship", n]); } }
  return out;
}
export function build(s, i, j, kind) {
  const K = KINDS[kind];
  if (Math.abs(i) > REACH || Math.abs(j) > REACH) return "That is too far from the colony";
  if (at(s, i, j)) return "There is already a building here";
  if (!at(s, i + 1, j) && !at(s, i - 1, j) && !at(s, i, j + 1) && !at(s, i, j - 1)) return "Build next to another building, so people can walk there";
  if (K.on && under(i, j) !== K.on) return K.on === "ice" ? "Ice drills need pale ice" : "Mines need dark ore";
  if (s.metal < price(kind)) return `You need ${price(kind)} metal`;
  s.metal -= price(kind); s.mods.push({ i, j, kind, level: 1, on: 1 }); return null;
}
export function upgrade(s, m) { const p = price(m.kind, m.level + 1); if (m.level >= 3) return "This is fully upgraded"; if (s.metal < p) return `You need ${p} metal`; s.metal -= p; m.level++; return null; }
// Everything must stay joined to the lander after a building is removed.
export function removable(s, m) {
  if (m.kind === "hub") return false; const left = s.mods.filter((o) => o !== m), seen = new Set([left[0]]), q = [left[0]];
  while (q.length) { const a = q.pop(); for (const b of left) if (!seen.has(b) && Math.abs(a.i - b.i) + Math.abs(a.j - b.j) === 1) { seen.add(b); q.push(b); } }
  return seen.size === left.length;
}
export function away(s, seconds) {
  const was = { ...s }; s.storm = { wait: 120, left: 0 };
  for (let t = 0; t < seconds; t += 10) step(s, 10, 0.42, true);
  for (const k of ["air", "water", "food"]) s[k] = Math.max(s[k], 30); s.power = Math.max(s.power, 30);
  return Object.fromEntries(["people", "metal", "food", "water", "air", "terra"].map((k) => [k, s[k] - was[k]]));
}
export const GOALS = [
  ["Build a solar field", "Choose Solar field below, then a marked square. Build toward the pale ice.", (s) => count(s, "solar") >= 1, 20], ["Build an ice drill on pale ice", "Buildings must touch each other, so work your way to the ice.", (s) => count(s, "drill") >= 1, 20], ["Build a mine on dark ore", "Every building costs metal.", (s) => count(s, "mine") >= 1, 30],
  ["Build an air plant", "Air is the first thing to run out.", (s) => count(s, "air") >= 1, 30], ["Build a greenhouse", "The food from Earth will not last.", (s) => count(s, "green") >= 1, 30], ["Build batteries", "Solar fields stop at night.", (s) => count(s, "battery") >= 1, 30],
  ["Build a habitat", "A ship brings new people when there is room.", (s) => count(s, "hab") >= 1, 40], ["Reach 10 people", "Keep air, water and food above zero.", (s) => s.people >= 10, 80], ["Build a climate tower", "It slowly warms the planet.", (s) => count(s, "tower") >= 1, 60],
  ["Warm the planet to 25%", "Clouds will form. More and better towers work faster.", (s) => s.terra >= 25, 150], ["Reach 25 people", "Upgrade habitats to hold more.", (s) => s.people >= 25, 200], ["Warm the planet to 50%", "The ice under the basin will melt into a lake.", (s) => s.terra >= 50, 300], ["Warm the planet to 75%", "Grass will grow on the crater floor.", (s) => s.terra >= 75, 500], ["Make it rain", "Warm the planet to 100%.", (s) => s.terra >= 100, 0],
].map(([text, hint, done, metal]) => ({ text, hint, done, gift: metal ? `${metal} metal` : "", give: (s) => { s.metal += metal; } }));
