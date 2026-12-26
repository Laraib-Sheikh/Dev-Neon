// HIGHLINE rules, kept simple: join a station, its train earns coins, buy a better train. Nothing can go wrong.
import { STOPS } from "./land.js";
import { OPEN, TOP, awayCoins, total } from "../shared/realm/links.js";
export * from "../shared/realm/links.js";
export const stop = Object.fromEntries(STOPS.map((s) => [s.id, s])), HOME = "millbrook";
export const ENGINES = [{ name: "Steam train", speed: 15 }, { name: "Diesel train", speed: 24 }, { name: "Electric train", speed: 38 }];
const TOWNS = STOPS.filter((s) => s.kind === "town");
export const fresh = () => ({ v: 2, coins: 100, pop: Object.fromEntries(TOWNS.map((t) => [t.id, t.pop])), lines: [], goal: 0 });
export const makeLine = (a, b, n, long) => ({ a, b, n, long, level: 1, engine: 0, cars: 2 }); // b is the station that was joined
export const better = (l) => { l.level++; l.engine = l.level - 1; l.cars = l.level * 2; };
export const valid = (s) => s.v === 2 && Number.isFinite(s.coins) && Array.isArray(s.lines) && s.lines.every((l) => stop[l.a] && stop[l.b] && l.long > 0 && l.level >= 1 && l.level <= TOP) && TOWNS.every((t) => s.pop[t.id] > 0);
export const joined = (s, id) => id === HOME || s.lines.some((l) => l.b === id), price = (s) => OPEN[s.lines.length];
const far = (a, b) => Math.hypot(stop[a].x - stop[b].x, stop[a].z - stop[b].z);
export const near = (s, id) => STOPS.filter((q) => joined(s, q.id)).map((q) => [q.id, far(q.id, id)]).sort((a, b) => a[1] - b[1]);
export const next = (s) => STOPS.filter((q) => !joined(s, q.id)).map((q) => [q.id, near(s, q.id)[0][1]]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); // stations still to join, nearest first
export function step(s, seconds) { const t = seconds / 60; s.coins += total(s.lines) * t; for (const p of TOWNS) if (joined(s, p.id) && s.lines.length) s.pop[p.id] = Math.min(9000, s.pop[p.id] * (1 + 0.09 * t)); }
export function away(s, seconds) { const coins = awayCoins(s.lines, seconds); s.coins += coins; return { coins }; }
const G = (text, hint, done) => ({ text, hint, done }), lines = (n) => (s) => s.lines.length >= n, level = (n, all) => (s) => s.lines.length > 0 && s.lines[all ? "every" : "some"]((l) => l.level >= n);
export const GOALS = [G("Join your first station", "Tap a yellow station. The track builds itself.", lines(1)), G("Join another station", "Trains earn coins by themselves. Coins pay for more track.", lines(2)), G("Get a better train", "Tap a joined station, then Upgrade.", level(2)), G("Join 4 stations", "Each new line earns more than the last.", lines(4)), G("Join 6 stations", "Upgrade trains to earn faster.", lines(6)), G("Join every station", "Nine lines and the whole valley is connected.", lines(9)), G("Make every train electric", "The last step. Upgrade every train twice.", level(3, true))];
