// FIRST RAIN rules, kept simple: buildings make supplies, supplies pay for more buildings, and towers warm the planet. Nothing can go wrong.
export { REACH } from "./land.js";
import { REACH } from "./land.js";
// make is supplies a minute and warm is percent a minute, both at level 1.
export const KINDS = {
  hub: { name: "Lander", about: "The ship you came in.", make: 120 },
  solar: { name: "Solar field", price: 50, make: 50, about: "Makes supplies from sunlight." },
  drill: { name: "Ice drill", price: 130, make: 130, about: "Melts ice into supplies." },
  green: { name: "Greenhouse", price: 400, make: 300, about: "Grows plenty of supplies." },
  tower: { name: "Climate tower", price: 1200, warm: 1.2, about: "Warms the planet. Reach 100% and it rains." },
  mine: { name: "Mine", price: 2500, make: 1050, about: "Digs up a lot of supplies." },
  hab: { name: "Habitat", price: 7000, make: 2700, people: 8, about: "A home for new people, who make the most supplies." },
};
export const ORDER = Object.keys(KINDS).slice(1), PRICE = [1, 3, 9], POWER = [1, 3.5, 11], NAMES = ["", "Better", "Best"];
const list = (s) => s.split(" ").map((p) => p.split(",").map(Number));
export const ICE = list("1,1 -2,0 0,3 3,-1 -3,3 4,3 -1,-4 -4,-2 2,5 5,0 -5,4"), ORE = list("-1,1 2,-1 0,-3 -3,-1 3,2 -2,4 4,-4 -5,1 1,-5 5,5"); // only for looks
export const at = (s, i, j) => s.mods.find((m) => m.i === i && m.j === j), count = (s, k) => s.mods.filter((m) => m.kind === k).length;
export const fresh = () => ({ v: 2, metal: 120, people: 4, terra: 0, mods: [{ i: 0, j: 0, kind: "hub", level: 1, on: 1 }], storm: { wait: 170, left: 0 }, goal: 0 });
export const valid = (s) => s.v === 2 && Array.isArray(s.mods) && s.mods.length > 0 && s.mods.every((m) => KINDS[m.kind]) && ["metal", "people", "terra"].every((k) => Number.isFinite(s[k]));
export const price = (s, kind) => Math.round((KINDS[kind].price * 1.16 ** count(s, kind)) / 5) * 5, upPrice = (m) => KINDS[m.kind].price * PRICE[m.level];
export const makes = (m, l = m.level) => (KINDS[m.kind].make ?? 0) * POWER[l - 1], warms = (m, l = m.level) => (KINDS[m.kind].warm ?? 0) * [1, 2.2, 5][l - 1];
export const open = (s, kind) => { const n = ORDER.indexOf(kind); return n < 1 || count(s, kind) > 0 || count(s, ORDER[n - 1]) > 0; }; // one new building at a time
export const report = (s) => ({ make: s.mods.reduce((n, m) => n + makes(m), 0), warm: s.mods.reduce((n, m) => n + warms(m), 0) });
export const best = (s) => s.mods.filter((m) => m.kind !== "hub" && m.level < 3).sort((a, b) => upPrice(a) - upPrice(b))[0];
export function step(s, seconds, away = false) {
  const r = report(s), t = seconds / 60, out = [], before = s.terra; s.metal += r.make * t * (away ? 0.06 : 1); s.terra = Math.min(100, s.terra + r.warm * t * (away ? 0.06 : 1));
  for (const n of [25, 50, 75, 100]) if (before < n && s.terra >= n) out.push(["terra", n]);
  const w = s.storm; if (w.left > 0) { if ((w.left -= seconds) <= 0) { w.left = 0; w.wait = 240 + Math.random() * 150; out.push(["clear"]); } } else if (!away && s.terra < 75 && (w.wait -= seconds) <= 0) { w.left = 35; out.push(["storm"]); } // storms are only for looks
  return out;
}
export function build(s, i, j, kind) {
  if (Math.abs(i) > REACH || Math.abs(j) > REACH) return "That is too far away"; if (at(s, i, j)) return "There is already a building here"; if (!at(s, i + 1, j) && !at(s, i - 1, j) && !at(s, i, j + 1) && !at(s, i, j - 1)) return "Tap one of the marked squares";
  const p = price(s, kind); if (s.metal < p) return `You need ${Math.ceil(p - s.metal).toLocaleString("en")} more supplies`; s.metal -= p; s.people += KINDS[kind].people ?? 1; s.mods.push({ i, j, kind, level: 1, on: 1 }); return null;
}
export function upgrade(s, m) { if (m.level >= 3) return "This is already the best"; const p = upPrice(m); if (s.metal < p) return `You need ${Math.ceil(p - s.metal).toLocaleString("en")} more supplies`; s.metal -= p; m.level++; return null; }
export function away(s, seconds) { const was = { ...s }; step(s, seconds, true); return { metal: s.metal - was.metal, terra: s.terra - was.terra }; }
const has = (k, text, hint) => [text, hint, (s) => count(s, k) > 0];
export const GOALS = [
  has("solar", "Build a solar field", "It makes supplies. Supplies pay for everything."), has("drill", "Build an ice drill", "It makes more supplies."), ["Upgrade a building", "Tap any building, then Upgrade.", (s) => s.mods.some((m) => m.level > 1)], has("green", "Build a greenhouse", "Save supplies, then build it."),
  has("tower", "Build a climate tower", "Towers warm the planet. That is how you win."), ["Warm the planet to 25%", "Build and upgrade climate towers.", (s) => s.terra >= 25], ["Warm the planet to 50%", "A lake is filling the crater.", (s) => s.terra >= 50], ["Warm the planet to 75%", "Grass will grow.", (s) => s.terra >= 75], ["Make it rain", "Warm the planet to 100%.", (s) => s.terra >= 100],
].map(([text, hint, done]) => ({ text, hint, done }));
