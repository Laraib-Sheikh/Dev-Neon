// AFTERWORLD rules, kept simple: buildings earn coins, coins pay for more buildings, and homes bring people who unlock new ones. Nothing can go wrong.
// No drawing and no browser features here, so the rules can be tested on their own.

// earn is coins a minute and cap is room for people, for each of the three levels. unlock is how many people you need first.
const grow = (n) => [n, n * 3.5, n * 11];
export const KINDS = {
  home: { name: "Homes", price: 60, levels: ["House", "Apartments", "Tower"], cap: [8, 26, 80], earn: grow(50), unlock: 0, about: "People live here. More people unlock new buildings." },
  farm: { name: "Farm", price: 130, levels: ["Field", "Farmstead", "Glasshouses"], earn: grow(110), unlock: 0, about: "Sells food." },
  shop: { name: "Shops", price: 300, levels: ["Corner shops", "Offices", "Glass tower"], earn: grow(230), unlock: 20, about: "Earn coins from your people." },
  wind: { name: "Wind power", price: 600, levels: ["Turbine", "Tall turbine", "Wind and solar"], earn: grow(430), unlock: 35, about: "Sells clean electricity." },
  works: { name: "Factory", price: 1400, levels: ["Workshop", "Factory", "Plant"], earn: grow(900), unlock: 60, about: "Sells goods." },
  park: { name: "Park", price: 3200, levels: ["Green", "Garden", "Lake park"], earn: grow(1900), unlock: 100, about: "Visitors pay to come here." },
  hall: { name: "City hall", price: 9000, levels: ["Town hall", "City hall", "Capitol"], earn: grow(5000), unlock: 160, only: 1, about: "The heart of your city. You can build one." },
  spire: { name: "World Spire", price: 110000, levels: ["World Spire"], earn: [50000], unlock: 300, only: 1, about: "The landmark of the new world. Build it to win." },
};
export const ERAS = [[0, "Camp"], [40, "Village"], [150, "Town"], [450, "City"], [1200, "Metropolis"]];
export const count = (c, kind) => c.lots.filter((b) => b.kind === kind).length;
const G = (text, hint, done) => ({ text, hint, done });
export const GOALS = [
  G("Build a home", "Choose Homes, then tap an empty lot.", (c) => count(c, "home") >= 2), G("Build a farm", "Every building earns coins.", (c) => count(c, "farm") >= 1), G("Reach 20 people", "Build more homes. People move in by themselves.", (c) => c.best >= 20),
  G("Open some shops", "Shops earn more than homes.", (c) => count(c, "shop") >= 1), G("Upgrade a building", "Tap a building, then Upgrade.", (c) => c.lots.some((b) => b.level > 1)), G("Reach 60 people", "Upgrade homes. Apartments hold three times as many people.", (c) => c.best >= 60),
  G("Build a factory", "It earns a lot of coins.", (c) => count(c, "works") >= 1), G("Reach 160 people", "Need more room? Tap the land next to your city.", (c) => c.best >= 160), G("Build the city hall", "You can only have one.", (c) => count(c, "hall") >= 1),
  G("Reach 300 people", "Upgrade homes to towers.", (c) => c.best >= 300), G("Build the World Spire", "The last great work. Build it to win.", (c) => count(c, "spire") >= 1),
];

export const REACH = 3; // districts run from -3 to 3 in both directions
export function hash(...n) { // the same inputs always give the same number from 0 to 1
  let h = 2166136261;
  for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
}
export const era = (c) => ERAS.filter(([n]) => c.best >= n).length - 1;
export const lotAt = (c, i, j, k) => c.lots.find((b) => b.i === i && b.j === j && b.k === k);
export const owns = (c, i, j) => c.land.some((d) => d[0] === i && d[1] === j);
export const newCity = (now, seed = Math.floor(Math.random() * 1e9)) => ({ v: 1, easy: 1, seed, born: now, seen: now, coins: 200, people: 6, best: 6, land: [[0, 0], [-1, 0], [0, -1], [-1, -1]], goal: 0, lots: [{ i: 0, j: 0, k: 0, kind: "home", level: 1, seed: 7 }] });
export const valid = (c) => c && c.v === 1 && Array.isArray(c.lots) && Array.isArray(c.land) && ["coins", "people", "seen"].every((k) => Number.isFinite(c[k])) && c.lots.every((b) => KINDS[b.kind]);
export function convert(c) { if (!c.easy) { c.easy = 1; c.goal = 0; c.best = Math.max(c.best ?? 0, c.people); while (GOALS[c.goal]?.done(c)) c.goal++; } return c; } // cities saved before the rules became simple

export const earns = (b, level = b.level) => KINDS[b.kind].earn[level - 1];
export const report = (c) => ({ cap: c.lots.reduce((n, b) => n + (KINDS[b.kind].cap?.[b.level - 1] ?? 0), 0), coins: c.lots.reduce((n, b) => n + earns(b), 0) });
export function step(c, minutes) { const r = report(c); c.coins += r.coins * minutes; c.people += Math.max(0, r.cap - c.people) * (1 - Math.exp(-5 * minutes)); if (r.cap - c.people < 0.5) c.people = Math.max(c.people, r.cap); c.best = Math.max(c.best, c.people); }

/* Prices and buying */
const need = (c, p) => `You need ${Math.ceil(p - c.coins).toLocaleString("en")} more coins`;
export function price(c, kind, level = 1) { const K = KINDS[kind]; return Math.round((K.price * [0, 1, 3, 9][level] * (level === 1 && !K.only ? 1.12 ** count(c, kind) : 1)) / 5) * 5; }
export const landPrice = (c) => Math.round((800 * 1.6 ** (c.land.length - 4)) / 50) * 50;
export const unlocked = (c, kind) => c.best >= KINDS[kind].unlock;
export const canClaim = (c, i, j) => Math.abs(i) <= REACH && Math.abs(j) <= REACH && !owns(c, i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => owns(c, i + x, j + y));
export function build(c, i, j, k, kind) {
  const p = price(c, kind); if (!owns(c, i, j)) return "You do not own this land yet"; if (lotAt(c, i, j, k)) return "Something is already here"; if (!unlocked(c, kind)) return `Needs ${KINDS[kind].unlock} people`; if (KINDS[kind].only && count(c, kind)) return "You can only have one"; if (c.coins < p) return need(c, p);
  c.coins -= p; c.lots.push({ i, j, k, kind, level: 1, seed: Math.floor(hash(c.seed, i, j, k, c.lots.length) * 1e6) }); return null;
}
export function upgrade(c, b) { if (b.level >= KINDS[b.kind].levels.length) return "This is already the best"; const p = price(c, b.kind, b.level + 1); if (c.coins < p) return need(c, p); c.coins -= p; b.level++; return null; }
export function clearLot(c, b) { c.coins += Math.round(price(c, b.kind, b.level) * 0.4); c.lots.splice(c.lots.indexOf(b), 1); }
export function claim(c, i, j) { const p = landPrice(c); if (!canClaim(c, i, j)) return "Claim land next to your city"; if (c.coins < p) return need(c, p); c.coins -= p; c.land.push([i, j]); return null; }
export function checkGoal(c) { const g = GOALS[c.goal]; if (!g || !g.done(c)) return null; c.goal++; return g; }

/* What the city earned while the player was away: up to eight hours, at a slower pace. */
export function catchUp(c, now) {
  const gone = Math.min(480, Math.max(0, (now - c.seen) / 6e4)), was = { ...c }; c.seen = now; step(c, gone * (gone < 2 ? 1 : 0.06)); return gone < 2 ? null : { minutes: (now - was.seen) / 6e4, coins: c.coins - was.coins, people: Math.floor(c.people) - Math.floor(was.people) };
}
