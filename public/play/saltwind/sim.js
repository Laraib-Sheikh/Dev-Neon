// SALTWIND rules, kept simple: open an island, a ship trades there by itself, buy a better ship. Nothing can go wrong.
import { HALF, ISLES, heightAt, isle } from "./land.js";
import { route, soften, along } from "../shared/realm/path.js";
import { OPEN, TOP, awayCoins, total } from "../shared/realm/links.js";
export * from "../shared/realm/links.js";
export const SHIPS = { sloop: { name: "Sloop" }, brig: { name: "Brig" }, clipper: { name: "Clipper" } }, KIND = ["sloop", "brig", "clipper"], SPEED = [18, 23, 30];
export const NAMES = ["Sparrow", "Bright Anne", "Heron", "Wild Thyme", "Marigold", "Kestrel", "Northern Star", "Good Hope"], TOTAL = ISLES.length - 1;
export const newShip = (n, to) => ({ n, isle: to, name: NAMES[n], level: 1, kind: "sloop", at: "rest", from: "rest", to: null, d: 0, wait: 1.5 });
export const better = (b) => { b.level++; b.kind = KIND[b.level - 1]; };
export const fresh = () => ({ v: 2, coins: 100, t: 0, wind: 0.6, ships: [], storm: null, stormIn: 240, crates: [], crateIn: 45, goal: 0 });
export const valid = (s) => s.v === 2 && Number.isFinite(s.coins) && Array.isArray(s.ships) && s.ships.every((b) => SHIPS[b.kind] && isle[b.isle] && b.level >= 1 && b.level <= TOP && (isle[b.at] || (isle[b.from] && isle[b.to])));
export const shipOf = (s, id) => s.ships.find((b) => b.isle === id), known = (s, id) => id === "rest" || !!shipOf(s, id), price = (s) => OPEN[s.ships.length];
export const size = (s, id) => (id === "rest" ? Math.min(3, 1 + Math.floor(s.ships.length / 3)) : shipOf(s, id)?.level ?? 1); // villages grow with their ship
export const next = (s) => ISLES.filter((i) => !known(s, i.id)).map((i) => [i.id, Math.hypot(i.x, i.z)]).sort((a, b) => a[1] - b[1]).map((i) => i[0]); // islands still to open, nearest first

/* the way ships sail around the islands */
const CELL = 20, N = Math.ceil((HALF * 2) / CELL) + 1; let sea = null; const ways = new Map();
export function way(a, b) {
  const k = `${a}>${b}`; if (ways.has(k)) return ways.get(k); if (ways.has(`${b}>${a}`)) { const w = ways.get(`${b}>${a}`), r = { ...w, points: [...w.points].reverse() }; ways.set(k, r); return r; }
  sea ??= Uint8Array.from({ length: N * N }, (_, i) => (heightAt((i % N) * CELL - HALF, Math.floor(i / N) * CELL - HALF) < -5.5 ? 1 : 0)); const cell = (x, z) => sea[Math.round((x + HALF) / CELL) + Math.round((z + HALF) / CELL) * N];
  const end = isle[b].berth, w = soften(route(isle[a].berth, end, { half: HALF, cell: CELL, cost: (x0, z0, x1, z1) => (cell(x1, z1) && cell((x0 + x1) / 2, (z0 + z1) / 2) ? Math.hypot(x1 - x0, z1 - z0) : Math.hypot(x1 - end[0], z1 - end[1]) < 45 || Math.hypot(x0 - isle[a].berth[0], z0 - isle[a].berth[1]) < 45 ? 60 : 4000) }), 5, 4); ways.set(k, w); return w;
}
export const place = (b) => (b.at ? { x: isle[b.at].berth[0], z: isle[b.at].berth[1], dx: isle[b.at].out[0], dz: isle[b.at].out[1] } : along(way(b.from, b.to), b.d));
export const inStorm = (s, p) => !!s.storm && Math.hypot(p.x - s.storm.x, p.z - s.storm.z) < s.storm.r;

export function step(s, dt) {
  const out = []; s.t += dt; s.wind += Math.sin(s.t / 90) * 0.004 * dt; s.coins += (total(s.ships) * dt) / 60;
  for (const b of s.ships) { // every ship sails between home and its island, for ever
    if (b.at) { if ((b.wait -= dt) <= 0) { b.from = b.at; b.to = b.at === "rest" ? b.isle : "rest"; b.at = null; b.d = 0; } continue; }
    b.d += SPEED[b.level - 1] * dt; if (b.d >= way(b.from, b.to).long) { b.at = b.to; b.to = null; b.wait = 5; }
  }
  // Storms are only for looks.
  if (s.storm) { const m = s.storm; m.x += Math.cos(s.wind) * 5 * dt; m.z += Math.sin(s.wind) * 5 * dt; if ((m.left -= dt) <= 0) { s.storm = null; s.stormIn = 200 + Math.random() * 160; } }
  else if ((s.stormIn -= dt) <= 0) { const i = ISLES[Math.floor(Math.random() * ISLES.length)], a = Math.random() * 6.28; s.storm = { x: i.x * 0.7 + Math.cos(a) * 170, z: i.z * 0.7 + Math.sin(a) * 170, r: 125, left: 60 }; out.push(["storm"]); }
  if (s.ships.length && (s.crateIn -= dt) <= 0) { s.crateIn = 40 + Math.random() * 30; if (s.crates.length < 2) for (let n = 0; n < 40; n++) { const x = (Math.random() - 0.5) * 460, z = (Math.random() - 0.5) * 460; if (heightAt(x, z) < -9) { s.crates.push({ id: Math.floor(s.t * 10), x, z, coins: Math.round(20 + total(s.ships) * 0.4), left: 90 }); break; } } }
  s.crates = s.crates.filter((c) => (c.left -= dt) > 0); return out;
}
export function away(s, seconds) { const coins = awayCoins(s.ships, seconds); s.coins += coins; s.storm = null; s.crates = []; return { coins }; }
const G = (text, hint, done) => ({ text, hint, done }), ships = (n) => (s) => s.ships.length >= n, level = (n, all) => (s) => s.ships.length > 0 && s.ships[all ? "every" : "some"]((b) => b.level >= n);
export const GOALS = [G("Open your first island", "Tap a yellow island. A ship starts trading there.", ships(1)), G("Open another island", "Ships earn coins by themselves. Coins open more islands.", ships(2)), G("Get a better ship", "Tap an open island, then Upgrade.", level(2)), G("Open 4 islands", "Each new island earns more than the last. Tap floating crates for extra coins.", ships(4)), G("Open 6 islands", "Upgrade ships to earn faster.", ships(6)), G("Open every island", "Eight islands, all trading with you.", ships(TOTAL)), G("Make every ship a clipper", "The last step. Upgrade every ship twice.", level(3, true))];
