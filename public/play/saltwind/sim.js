// SALTWIND rules: prices, wind, voyages, storms and trade on its own. No drawing here, so the rules can be tested alone.
import { HALF, ISLES, heightAt, isle } from "./land.js";
import { route, soften, along } from "../shared/realm/path.js";
import { clamp, hash } from "../shared/realm/shape.js";

export const GOODS = { fruit: { name: "Fruit", base: 8 }, timber: { name: "Timber", base: 14 }, cloth: { name: "Cloth", base: 24 }, tools: { name: "Tools", base: 36 }, spice: { name: "Spice", base: 58 }, silver: { name: "Silver", base: 105 } };
export const TRADE = {
  rest: { sells: ["tools", "fruit"], wants: ["spice", "timber"], about: "Your home port, with the only shipyard." }, palm: { sells: ["fruit"], wants: ["cloth", "tools"], about: "White sand and orchards." }, timber: { sells: ["timber"], wants: ["fruit", "tools"], about: "Tall forest and busy axes." },
  cinder: { sells: ["spice"], wants: ["timber", "cloth"], about: "Rich black soil under a sleeping volcano." }, weaver: { sells: ["cloth"], wants: ["timber", "spice"], about: "Every house has a loom." }, silver: { sells: ["silver"], wants: ["tools", "fruit"], about: "Mines run deep into the hook of the island." },
  lantern: { sells: ["cloth", "spice"], wants: ["silver", "tools"], about: "Old sailors and older stories." }, sanct: { sells: ["spice", "fruit"], wants: ["silver", "cloth"], about: "A quiet island with full stores." }, mist: { sells: ["silver", "timber"], wants: ["spice", "cloth"], about: "Hard to see, and worth the voyage." },
};
export const SHIPS = { sloop: { name: "Sloop", hold: 20, speed: 10, price: 700, about: "Small and handy" }, brig: { name: "Brig", hold: 50, speed: 12, price: 3600, about: "Two masts and a deep hold" }, clipper: { name: "Clipper", hold: 110, speed: 18, price: 16000, about: "The fastest ship on the sea" } };
export const POST = 900, LIGHT = 1500, NAMES = ["Sparrow", "Bright Anne", "Heron", "Wild Thyme", "Marigold", "Kestrel", "Northern Star", "Silver Tern", "Good Hope", "Little Fox", "Morning Tide", "Old Oak"], MAXSHIPS = 12;
export const fresh = () => ({ v: 1, coins: 300, t: 0, wind: 0.6, turn: 0.004, isles: Object.fromEntries(ISLES.map((s) => [s.id, { known: ["rest", "palm", "timber"].includes(s.id) ? 1 : 0, post: 0, light: 0, traded: 0, press: {} }])), ships: [newShip("sloop", 0)], storm: null, stormIn: 150, crates: [], crateIn: 25, goal: 0, sold: 0, found: 0 });
export function newShip(kind, n, at = "rest") { return { name: NAMES[n % NAMES.length], kind, at, to: null, d: 0, cargo: {}, plan: null, wait: 0, hurt: 0 }; }
export const valid = (s) => s.v === 1 && Number.isFinite(s.coins) && ISLES.every((i) => s.isles?.[i.id]?.press) && Array.isArray(s.ships) && s.ships.length > 0 && s.ships.every((b) => SHIPS[b.kind] && (isle[b.at] || (isle[b.from] && isle[b.to])));
export const size = (s, id) => { const t = s.isles[id].traded; return t > 30000 ? 3 : t > 4000 ? 2 : 1; };
export const load = (b) => Object.values(b.cargo).reduce((a, n) => a + n, 0), room = (b) => SHIPS[b.kind].hold - load(b);

/* prices move slowly by themselves, and each trade pushes them */
const STEP = 0.011;
const pushOf = (s, id) => STEP / [1, 1.8, 3][size(s, id) - 1];
export function price(s, id, good) { const T = TRADE[id], k = T.sells.includes(good) ? 0.62 : T.wants.includes(good) ? 1.42 : 0.95, drift = 1 + 0.13 * Math.sin(s.t / 95 + hash(id.length, id.charCodeAt(0), good.charCodeAt(1)) * 6.28); return Math.max(1, GOODS[good].base * k * drift * (1 + (s.isles[id].press[good] ?? 0))); }
export const cost = (s, id, good, n) => Math.ceil(price(s, id, good) * n * (1 + (pushOf(s, id) * n) / 2)), gain = (s, id, good, n) => Math.floor(price(s, id, good) * n * Math.max(0.3, 1 - (pushOf(s, id) * n) / 2));
export function most(s, id, good, b) { let n = room(b); while (n > 0 && cost(s, id, good, n) > s.coins) n--; return n; }
const push = (s, id, good, n) => { const p = s.isles[id].press; p[good] = clamp((p[good] ?? 0) + n * pushOf(s, id), -0.55, 0.8); };
export function buy(s, b, good, n = most(s, b.at, good, b)) { if (n <= 0) return room(b) ? "You need more coins" : "The hold is full"; const c = cost(s, b.at, good, n); s.coins -= c; s.isles[b.at].traded += c; push(s, b.at, good, n); b.cargo[good] = (b.cargo[good] ?? 0) + n; return null; }
export function sell(s, b, good) { const n = b.cargo[good] ?? 0; if (!n) return "Nothing to sell"; const c = gain(s, b.at, good, n); s.coins += c; s.sold += c; s.isles[b.at].traded += c; push(s, b.at, good, -n); delete b.cargo[good]; return null; }

/* voyages */
const CELL = 20, N = Math.ceil((HALF * 2) / CELL) + 1; let sea = null; const ways = new Map();
export function way(a, b) {
  const k = `${a}>${b}`; if (ways.has(k)) return ways.get(k); if (ways.has(`${b}>${a}`)) { const w = ways.get(`${b}>${a}`), r = { ...w, points: [...w.points].reverse() }; ways.set(k, r); return r; }
  sea ??= Uint8Array.from({ length: N * N }, (_, i) => (heightAt((i % N) * CELL - HALF, Math.floor(i / N) * CELL - HALF) < -5.5 ? 1 : 0)); const cell = (x, z) => sea[Math.round((x + HALF) / CELL) + Math.round((z + HALF) / CELL) * N];
  const end = isle[b].berth, w = soften(route(isle[a].berth, end, { half: HALF, cell: CELL, cost: (x0, z0, x1, z1) => (cell(x1, z1) && cell((x0 + x1) / 2, (z0 + z1) / 2) ? Math.hypot(x1 - x0, z1 - z0) : Math.hypot(x1 - end[0], z1 - end[1]) < 45 || Math.hypot(x0 - isle[a].berth[0], z0 - isle[a].berth[1]) < 45 ? 60 : 4000) }), 5, 4); ways.set(k, w); return w;
}
export const place = (b) => (b.at ? { x: isle[b.at].berth[0], z: isle[b.at].berth[1], dx: isle[b.at].out[0], dz: isle[b.at].out[1] } : along(way(b.from, b.to), b.d));
export const speedIn = (s, dx, dz) => 0.62 + 0.5 * (0.5 + 0.5 * (dx * Math.cos(s.wind) + dz * Math.sin(s.wind))); // running before the wind is almost twice as fast
export function time(s, b, to) { const w = way(b.at, to); let t = 0; for (let d = 0; d < w.long; d += 25) { const p = along(w, d); t += 25 / (SHIPS[b.kind].speed * speedIn(s, p.dx, p.dz)); } return t; }
export function sail(s, b, to) { if (!b.at || b.at === to) return "This ship is already there"; b.from = b.at; b.to = to; b.at = null; b.d = 0; return null; }
export const inStorm = (s, p) => !!s.storm && Math.hypot(p.x - s.storm.x, p.z - s.storm.z) < s.storm.r;

/* trade on its own between two islands that both have a trading post */
export function best(s, a, b, hold) { let top = null; for (const g of TRADE[a].sells) { const v = gain(s, b, g, hold) - cost(s, a, g, hold); if (v > 0 && (!top || v > top[1])) top = [g, v]; } return top; }
function trade(s, b) { const [p, q] = b.plan, next = b.at === p ? q : p; for (const g of Object.keys(b.cargo)) sell(s, b, g); const g = best(s, b.at, next, SHIPS[b.kind].hold); if (g) buy(s, b, g[0]); sail(s, b, next); }
export function earns(s, b) { if (!b.plan) return 0; const [p, q] = b.plan, h = SHIPS[b.kind].hold, v = (best(s, p, q, h)?.[1] ?? 0) + (best(s, q, p, h)?.[1] ?? 0); return (v * 60) / ((2 * way(p, q).long) / (SHIPS[b.kind].speed * 0.87) + 12); }

export function step(s, dt) {
  const out = []; s.t += dt; s.wind += s.turn * dt; if (Math.random() < dt / 40) s.turn = (Math.random() - 0.5) * 0.022;
  for (const i of ISLES) { const p = s.isles[i.id].press; for (const g in p) { p[g] *= Math.exp(-dt / 170); if (Math.abs(p[g]) < 0.002) delete p[g]; } }
  for (const b of s.ships) {
    if (b.at) { if (b.plan && (b.wait -= dt) <= 0) { b.wait = 0; trade(s, b); } continue; }
    const w = way(b.from, b.to), p = along(w, b.d), bad = inStorm(s, p); b.d += SHIPS[b.kind].speed * speedIn(s, p.dx, p.dz) * (bad ? 0.5 : 1) * dt;
    if (bad && !s.isles[b.to].light) { b.hurt += dt; if (b.hurt > 6) { b.hurt = 0; const k = Object.keys(b.cargo); if (k.length) { const g = k[0], n = Math.min(b.cargo[g], Math.ceil(SHIPS[b.kind].hold * 0.05)); b.cargo[g] -= n; if (!b.cargo[g]) delete b.cargo[g]; out.push(["lost", b, n, g]); } } }
    if (b.d >= w.long) { b.at = b.to; b.to = null; b.wait = 6; if (!s.isles[b.at].known) { s.isles[b.at].known = 1; s.found++; const gift = 150 + s.found * 100; s.coins += gift; out.push(["found", b, gift]); } else out.push(["port", b]); }
  }
  if (s.storm) { const m = s.storm; m.x += Math.cos(s.wind) * 5 * dt; m.z += Math.sin(s.wind) * 5 * dt; if ((m.left -= dt) <= 0) { s.storm = null; s.stormIn = 140 + Math.random() * 160; out.push(["calm"]); } }
  else if (s.sold > 600 && (s.stormIn -= dt) <= 0) { const i = ISLES[Math.floor(Math.random() * ISLES.length)], a = Math.random() * 6.28; s.storm = { x: i.x * 0.7 + Math.cos(a) * 170, z: i.z * 0.7 + Math.sin(a) * 170, r: 125, left: 70 }; out.push(["storm"]); }
  if ((s.crateIn -= dt) <= 0) { s.crateIn = 50 + Math.random() * 50; if (s.crates.length < 2) for (let n = 0; n < 30; n++) { const x = (Math.random() - 0.5) * 760, z = (Math.random() - 0.5) * 760; if (heightAt(x, z) < -9) { s.crates.push({ id: Math.floor(s.t * 10), x, z, coins: Math.round(50 + Math.random() * 90 + Math.min(900, s.sold * 0.004)), left: 110 }); break; } } }
  s.crates = s.crates.filter((c) => (c.left -= dt) > 0); return out;
}
export function away(s, seconds) { let sum = 0; for (const b of s.ships) { if (!b.at) { b.at = b.to; b.to = null; s.isles[b.at].known = 1; } sum += earns(s, b) * 0.45 * (seconds / 60); } sum = Math.round(sum); s.coins += sum; s.sold += sum; s.storm = null; s.stormIn = 120; s.crates = []; for (const i of ISLES) s.isles[i.id].press = {}; return { coins: sum, busy: s.ships.filter((b) => b.plan).length }; }
const G = (text, hint, done, coins) => ({ text, hint, done, gift: coins ? `${coins.toLocaleString("en")} coins` : "", give: (s) => { s.coins += coins; } }), posts = (s) => ISLES.filter((i) => s.isles[i.id].post).length;
export const GOALS = [
  G("Buy tools at Harbour Rest", "Tap the island, then Buy next to Tools.", (s) => s.sold > 0 || s.ships.some((b) => b.cargo.tools), 0), G("Sell something for a profit", "Timberness and Palm Cay pay well for tools.", (s) => s.sold > 0, 100), G("Discover a new island", "Sail to an unknown island to see what it trades.", (s) => s.found >= 1, 100),
  G("Build a trading post", "Ships can trade on their own between two posts.", (s) => posts(s) >= 1, 200), G("Own two ships", "The shipyard is at Harbour Rest.", (s) => s.ships.length >= 2, 300), G("Let a ship trade on its own", "Build a second post, then open a ship in port and choose a route.", (s) => s.ships.some((b) => b.plan), 500), G("Discover six islands", "Distant islands sell silver and spice.", (s) => ISLES.filter((i) => s.isles[i.id].known).length >= 6, 700),
  G("Own a brig", "It carries more than twice as much as a sloop.", (s) => s.ships.some((b) => b.kind !== "sloop"), 800), G("Build a lighthouse", "Ships on their way to it lose nothing in storms.", (s) => ISLES.some((i) => s.isles[i.id].light), 600), G("Map every island", "Nine islands, one chart.", (s) => ISLES.every((i) => s.isles[i.id].known), 2500), G("Own a clipper", "Nothing on the sea is faster.", (s) => s.ships.some((b) => b.kind === "clipper"), 4000),
  G("Build a post on every island", "Then your ships can trade anywhere.", (s) => posts(s) === ISLES.length, 8000), G("Sell goods worth 500,000 coins", "Keep the whole fleet busy.", (s) => s.sold >= 500000, 25000),
];
