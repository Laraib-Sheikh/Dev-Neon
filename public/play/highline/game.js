// HIGHLINE: the railway you see, and how you play it. The rules are in sim.js and the track building in track.js.
import * as S from "./sim.js";
import * as land from "./land.js";
import { cuts, lay, plan } from "./track.js";
import { cars as makeCars, engines as makeEngines, industry, station, town } from "./models.js";
import { $, el, makeUI, num, signed, text } from "../shared/realm/ui.js";
import { Model } from "../shared/realm/model.js";
import { along } from "../shared/realm/path.js";
import { clamp, hash } from "../shared/realm/shape.js";

const { STOPS, PAD } = land, PAINT = ["#1f5d4c", "#8c2f2a", "#274c77", "#7a4a1e", "#4b3f72", "#2f6f73", "#a3532a", "#3f5a2a", "#62303f"], ENGINE_LENGTH = [15, 11.5, 12.5];
const ICONS = {
  coins: '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.2a5.3 5.3 0 1 1 0 10.600 5.300 5.300 0 0 1 0-10.600Z"/>', 
  lines: '<path d="M7 2h10a3 3 0 0 1 3 3v9a4 4 0 0 1-4 4l3 4h-3l-3-4h-2l-3 4H5l3-4a4 4 0 0 1-4-4V5a3 3 0 0 1 3-3Zm0 3v6h10V5zm1 8.500a1.500 1.500 0 1 0 0 .01zm8 0a1.500 1.500 0 1 0 0 .01z"/>',
};
const ui = makeUI({
  id: "highline", name: "Highline", begin: "Open the railway", again: "Return to your railway", saved: "Your railway",
  how: ["Tap a yellow station. The track builds itself and a train starts running.", "Trains earn coins by themselves.", "Spend coins on more stations and better trains.", "Join every station and make every train electric to win. You can ride any train."],
  bar: [["coins", "Coins", ICONS.coins], ["lines", "Stations", ICONS.lines]], tools: [],
  goals: S.GOALS, finished: () => ["The valley runs on time", "Every station is joined, and the towns keep growing."], fresh: S.fresh, valid: S.valid,
  title: { x: 0, z: 0, yaw: -0.5, pitch: 0.2, far: 330 }, opening: (s, tall) => (s.lines.length ? { x: 0, z: -40, yaw: 0.2, pitch: 0.62, far: tall ? 640 : 520 } : { x: -20, z: -60, yaw: 0.25, pitch: 0.55, far: tall ? 560 : 430 }),
  world: { land: { url: new URL("./land.js", import.meta.url).href, L: land }, surfaces: ["brick", "render", "office", "glass", "plaster", "concrete", "metal", "tiles", "asphalt", "paving", "grass", "soil", "rock"], seg: 420, trees: 6500, detail: 2.6, day: 600, fog: 0.00042, cover: 0.5, limit: { x: 540, z: 520, near: 40, far: 800 } },
});
const byId = S.stop, name = (id) => byId[id].name, lineName = (l) => `${name(l.a)} to ${name(l.b)}`, pathOf = (l) => plan(byId[l.a], byId[l.b]);
let W, tracks, view = new Map(), engines, wagons, trains = new Map(), tiers = "";

ui.ready = (world) => { W = world; engines = makeEngines().map((g) => W.fleet(g, 40)); wagons = Object.fromEntries(Object.entries(makeCars()).map(([k, g]) => [k, W.fleet(g, 160)])); };
/* places for buildings around each station, nearest first */
const lotsOf = (s, seedAt) => { const out = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = i * 13.2, b = j * 13.2, d = Math.hypot(a, b); if (d < 21 || d > PAD - 8) continue; out.push([a, b, Math.abs(a) > Math.abs(b) ? (a > 0 ? -1.5708 : 1.5708) : b > 0 ? 3.1416 : 0, Math.floor(hash(seedAt, i, j) * 1000), d + hash(seedAt, i, j, 4) * 9]); } return out.sort((p, q) => p[4] - q[4]); };
const LOTS = STOPS.map((s, i) => lotsOf(s, i + 3));
const tier = (s) => STOPS.map((p) => (p.kind === "town" ? Math.floor(s.pop[p.id] / 170) : 0)).join();
let lampSpots = [];
function dress(s) { // towns and work places; only those that changed are built again
  const now = tier(s).split(","); let smoke = [], trees = [], lamps = [...lampSpots];
  STOPS.forEach((p, i) => {
    const near = s.lines.filter((l) => l.a === p.id || l.b === p.id), key = `${now[i]}|${near.map((l) => l.a + l.b).join()}`; let v = view.get(p.id);
    if (v?.key !== key) {
      if (v) { W.remove(v.group); if (s.lines.length && playingFor > 3) W.burst(p.x, p.y, p.z, 16, 60); } const g = new Model(), pts = near.flatMap((l) => pathOf(l).points.filter(([x, z]) => Math.hypot(x - p.x, z - p.z) < PAD + 12));
      const lots = LOTS[i].filter(([a, b]) => !pts.some(([x, z]) => Math.hypot(x - p.x - a, z - p.z - b) < 11.5)); station(g, p.x, p.y, p.z); if (p.kind === "town") town(g, lots, p.x, p.y, p.z, s.pop[p.id]); else industry(g, p.kind, lots, p.x, p.y, p.z);
      view.set(p.id, (v = { key, group: W.mesh(g), smoke: g.smoke, trees: g.trees }));
    }
    smoke.push(...v.smoke); trees.push(...v.trees); lamps.push([p.x + 9, p.y + 4, p.z + 9, 26], [p.x - 9, p.y + 4, p.z - 9, 26]);
  });
  tiers = now.join(); chimneys = smoke; cityTrees = trees; W.lamps(lamps);
}
let chimneys = [], cityTrees = [], playingFor = 0;
function railway(s) { // lays every track again and shapes the ground to fit
  const paths = s.lines.map(pathOf); W.carve(paths.flatMap(cuts)); W.remove(tracks); const g = new Model(); for (const p of paths) lay(g, p, W.ground); tracks = W.mesh(g); lampSpots = [];
  dress(s); const busy = new Set(); for (const p of paths) p.points.forEach(([x, z], i) => { if (p.kind[i] < 2) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) busy.add(`${Math.round(x / 8) + a},${Math.round(z / 8) + b}`); }); W.plant((x, z) => !busy.has(`${Math.round(x / 8)},${Math.round(z / 8)}`), cityTrees);
  for (const l of trains.keys()) if (!s.lines.includes(l)) trains.delete(l); s.lines.forEach((l, i) => { if (!trains.has(l)) trains.set(l, { d: 60, dir: 1, wait: 2, v: 0, c: PAINT[i % PAINT.length], b: 0 }); });
}
ui.restart = (s) => railway(s);
/* buying and panels */
const goTo = (x, z, far) => Object.assign(W.view, { x, z, far: Math.min(W.view.far, far ?? 999) }), short = (need) => `You need ${num(need - ui.state.coins)} more coins`;
function connect(id) { // joins a station to the nearest part of the railway
  const s = ui.state, cost = S.price(s); if (s.coins < cost) return ui.result(short(cost)); const [, p, from] = S.near(s, id).slice(0, 2).map(([q]) => { const w = plan(byId[q], byId[id]); return [w.long + w.bridge + w.tunnel * 1.5, w, q]; }).sort((a, b) => a[0] - b[0])[0];
  s.coins -= cost; const l = S.makeLine(from, id, s.lines.length, p.long); s.lines.push(l); ui.shut(); ui.say(`${name(id)} joined: +${num(S.earns(l))} coins a minute`, 3500); goTo((byId[from].x + byId[id].x) / 2, (byId[from].z + byId[id].z) / 2);
  railway(s); for (let i = 0; i < p.points.length; i += 5) W.burst(p.points[i][0], p.points[i][2], p.points[i][1], 3, 8); ui.sound.build(); whistle(); ui.refresh(); ui.save();
}
function better(l) { const s = ui.state, p = S.upPrice(l); if (s.coins < p) return ui.result(short(p)); s.coins -= p; S.better(l); ui.sound.build(); whistle(); ui.say(`${S.ENGINES[l.engine].name}: +${num(S.earns(l))} coins a minute`); ui.refresh(); ui.save(); }
ui.panels.line = (l) => {
  const more = l.level < S.TOP; ui.add(el("h2", lineName(l)), el("p", S.ENGINES[l.engine].name)); ui.table([["Now", `+${num(S.earns(l))} coins a minute`], ...(more ? [["After upgrade", `+${num(S.earns(l, l.level + 1))} coins a minute`]] : [])]);
  if (more) ui.button(`Upgrade: ${num(S.upPrice(l))} coins`, () => { better(l); ui.shut(); }, { main: ui.state.coins >= S.upPrice(l) }); else ui.add(el("p", "This is the best train.")); ui.button("Ride this train", () => board(l));
};
const whistle = () => { for (const [q, at, long] of [[587, 0, 0.35], [740, 0, 0.35], [587, 0.42, 0.9], [740, 0.42, 0.9]]) ui.sound.note(q, at, long, 0.045, "triangle"); };
function board(l) {
  const t = trains.get(l), eye = [0, 0, 0], look = [0, 0, 0]; let first = true; whistle();
  ui.ride(() => { const p = pathOf(l), front = t.dir > 0 ? t.d : t.d - long(l), a = along(p, front - t.dir * 15), b = along(p, front + t.dir * 26), deep = p.kind[along(p, front).i] === 2; document.getElementById("dark").classList.toggle("on", deep);
    const e = [a.x - a.dx * t.dir * 5 + a.dz * 1.6, a.y + 7.4, a.z - a.dz * t.dir * 5 - a.dx * 1.6], k = [b.x, b.y + 2.4, b.z], s = first ? 1 : 0.09; first = false; for (let i = 0; i < 3; i++) { eye[i] += (e[i] - eye[i]) * s; look[i] += (k[i] - look[i]) * s; } if (!deep) eye[1] = Math.max(eye[1], W.over(eye[0], eye[2]) + 2.2); return { eye, look }; }, "Leave the train");
}

/* play */
const tapStop = (id) => { ui.sound.tap(); if (!S.joined(ui.state, id)) return connect(id); const l = ui.state.lines.find((q) => q.b === id) ?? ui.state.lines[0]; l ? ui.show("line", l) : ui.say("Your railway starts here. Tap a yellow station."); };
ui.tap = (x, y) => { const p = W.pointAt(x, y); if (!p) return ui.shut(); const s = STOPS.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < PAD); if (s) return tapStop(s.id); const l = ui.state.lines.find((q) => pathOf(q).points.some(([a, b]) => Math.hypot(a - p.x, b - p.z) < 14)); if (l) { ui.sound.tap(); return ui.show("line", l); } ui.shut(); };
ui.step = (s, dt) => { S.step(s, dt); playingFor += dt; if (tier(s) !== tiers) dress(s); };
ui.hud = (s) => {
  const cost = S.price(s), soon = S.next(s).slice(0, 3), up = S.cheapest(s.lines), rich = s.coins >= cost; text("coins", num(s.coins)); text("coinsMore", `+${num(S.total(s.lines))}/min`); text("lines", `${s.lines.length + 1}/${STOPS.length}`); text("linesMore", "");
  const list = STOPS.map((p) => { const l = s.lines.find((q) => q.b === p.id), on = S.joined(s, p.id), n = soon.includes(p.id); return { id: p.id, name: p.name, sub: l && l === up && s.coins >= S.upPrice(l) ? `Upgrade: ${num(S.upPrice(l))} coins` : l ? `+${num(S.earns(l))} a minute` : on ? "Your first station" : n ? `Join: ${num(cost)} coins` : "", look: l && l === up && s.coins >= S.upPrice(l) ? "hot" : on ? "" : n && rich ? "hot" : "quiet", at: [p.x, p.y + 25, p.z], tap: () => tapStop(p.id) }; });
  ui.labels(list);
};
const wait = (need) => ({ text: `Wait for ${num(need)} coins. Trains earn them.`, el: $("coins").parentElement });
const spot = (s, id, words) => ({ text: words, id: id + words, at: () => W.onScreen(byId[id].x, byId[id].y + 27, byId[id].z), go() { const n = byId[S.near(s, id).find(([q]) => q !== id)[0]], q = byId[id]; Object.assign(W.view, { x: n.x * 0.35 + q.x * 0.65, z: n.z * 0.35 + q.z * 0.65, far: innerWidth < innerHeight ? 760 : 520 }); } });
ui.next = (s) => { // what a new player should tap
  if (s.goal > 3) return null; const up = S.cheapest(s.lines), id = S.next(s)[0]; if (s.goal === 2) return !up ? null : ui.open === "line" ? { text: "Tap Upgrade", el: document.querySelector("#panel .main") } : s.coins < S.upPrice(up) ? wait(S.upPrice(up)) : spot(s, up.b, "Tap this station to upgrade its train");
  if (ui.open === "line") return { text: "Close this", el: document.querySelector("#panel .shut") }; if (ui.open) return null; return s.coins < S.price(s) ? wait(S.price(s)) : spot(s, id, s.goal ? "Now join this station" : "Tap this station to build your first railway");
};
ui.away = (s, seconds) => { const g = S.away(s, seconds); return { text: "The trains kept running.", rows: [["Coins", signed(g.coins)]] }; };

/* trains */
const long = (l) => ENGINE_LENGTH[l.engine] + l.cars * 9.7 - 3;
const LOADS = { farm: "grain", timber: "timber", sawmill: "planks", ore: "ore", steel: "steel" }, cargo = (l, i) => (i % 2 ? "people" : LOADS[byId[l.b].kind] ?? LOADS[byId[l.a].kind] ?? "people");
ui.draw = (s, dt) => {
  for (const e of engines) e.begin(); for (const k in wagons) wagons[k].begin();
  for (const l of s.lines) {
    const t = trains.get(l); if (!t) continue; const p = pathOf(l), L = p.long, len = long(l), top = S.ENGINES[l.engine].speed, end = t.dir > 0 ? L - t.d - 1 : t.d - len - 1;
    let want = Math.min(top, Math.sqrt(Math.max(0, end) * 2 * 1.6) + 0.4);
    if (t.wait > 0) { t.wait -= dt; t.v = 0; } else { t.v += clamp(want - t.v, -dt * 5, dt * 1.9); t.d += t.v * t.dir * dt; if (end < 0.6) { t.dir *= -1; t.wait = 4; t.v = 0; } } t.d = clamp(t.d, len, L - 0.5);
    const place = (d, half) => { const a = along(p, d - half), b = along(p, d + half); return [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z), -Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), p.kind[b.i] === 2 && p.kind[a.i] === 2]; };
    const nose = l.engine === 0 ? 4.6 : ENGINE_LENGTH[l.engine] / 2, q = place(t.d - nose, 3.4); if (!q[5] || W.ride) engines[l.engine].add(q[0], q[1] + 0.06, q[2], q[3], q[4], 0, 1, t.c);
    for (let i = 0; i < l.cars; i++) { const c = place(t.d - ENGINE_LENGTH[l.engine] - 2.2 - i * 9.7, 2.9); if (!c[5] || W.ride) wagons[cargo(l, i)].add(c[0], c[1] + 0.06, c[2], c[3], c[4], 0, 1, t.c); }
    if (l.engine < 2 && !q[5] && Math.random() < dt * (l.engine ? 5 : 4 + t.v)) { const h = l.engine ? 3.9 : 4.4, fwd = l.engine ? -1.6 : 3.5, X = Math.sin(q[3]), Z = Math.cos(q[3]); W.puff({ x: q[0] + X * fwd, y: q[1] + h, z: q[2] + Z * fwd, vx: X * t.dir * t.v * 0.25 + 0.6, vy: 3.2, vz: Z * t.dir * t.v * 0.25, s: 0.9, g: l.engine ? 0.9 : 2.1, a: l.engine ? 0.16 : 0.5, life: l.engine ? 1.4 : 3.2, c: l.engine ? [0.3, 0.3, 0.3] : [0.86, 0.87, 0.88] }); }
  }
  for (const e of engines) e.end(); for (const k in wagons) wagons[k].end();
  for (const [x, y, z] of chimneys) if (Math.random() < dt * 0.9) W.puff({ x, y, z, vx: 1.1, vy: 2.3, vz: 0.5, s: 1.5, g: 1.6, a: 0.28, life: 5 });
};
ui.start();
