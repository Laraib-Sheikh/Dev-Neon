// HIGHLINE: the railway you see, and how you play it. The rules are in sim.js and the track building in track.js.
import * as S from "./sim.js";
import * as land from "./land.js";
import { cuts, lay, plan } from "./track.js";
import { cars as makeCars, engines as makeEngines, industry, station, town } from "./models.js";
import { el, makeUI, num, signed, text } from "../shared/realm/ui.js";
import { Model, geometry } from "../shared/realm/model.js";
import { along } from "../shared/realm/path.js";
import { clamp, hash } from "../shared/realm/shape.js";

const { STOPS, PAD } = land, PAINT = ["#1f5d4c", "#8c2f2a", "#274c77", "#7a4a1e", "#4b3f72", "#2f6f73", "#a3532a", "#3f5a2a", "#62303f"], ENGINE_LENGTH = [15, 11.5, 12.5];
const ICONS = {
  coins: '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.2a5.3 5.3 0 1 1 0 10.600 5.300 5.300 0 0 1 0-10.600Z"/>', people: '<circle cx="12" cy="7.5" r="4.2"/><path d="M3.500 21c0-5 3.800-7.600 8.500-7.600s8.500 2.600 8.500 7.600z"/>',
  lines: '<path d="M7 2h10a3 3 0 0 1 3 3v9a4 4 0 0 1-4 4l3 4h-3l-3-4h-2l-3 4H5l3-4a4 4 0 0 1-4-4V5a3 3 0 0 1 3-3Zm0 3v6h10V5zm1 8.500a1.500 1.500 0 1 0 0 .01zm8 0a1.500 1.500 0 1 0 0 .01z"/>',
};
const ui = makeUI({
  id: "highline", name: "Highline", begin: "Open the railway", again: "Return to your railway", saved: "Your railway",
  bar: [["coins", "Coins"], ["people", "People in all towns"], ["lines", "Railway lines"]].map(([k, t]) => [k, t, ICONS[k]]), tools: [["Network", "network"]],
  goals: S.GOALS, finished: () => ["The valley runs on time", "Every station is joined, and the towns keep growing."], fresh: S.fresh, valid: S.valid,
  title: { x: 0, z: 0, yaw: -0.5, pitch: 0.2, far: 330 }, opening: (s, tall) => (s.lines.length ? { x: 0, z: -40, yaw: 0.2, pitch: 0.62, far: tall ? 640 : 520 } : { x: -20, z: -60, yaw: 0.25, pitch: 0.55, far: tall ? 560 : 430 }),
  world: { land: { url: new URL("./land.js", import.meta.url).href, L: land }, surfaces: ["brick", "render", "office", "glass", "plaster", "concrete", "metal", "tiles", "asphalt", "paving", "grass", "soil", "rock"], seg: 420, trees: 6500, detail: 2.6, day: 600, fog: 0.00042, cover: 0.5, limit: { x: 540, z: 520, near: 40, far: 800 } },
});
const byId = S.stop, name = (id) => byId[id].name, lineName = (l) => `${name(l.a)} to ${name(l.b)}`, pathOf = (l) => plan(byId[l.a], byId[l.b]);
let W, tracks, view = new Map(), engines, wagons, trains = new Map(), f = S.flow(ui.state), tiers = "", ghost = null, chosen = null;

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
ui.restart = (s) => { f = S.flow(s); clearGhost(); railway(s); };
function clearGhost() { if (!ghost) return; W.scene.remove(ghost); ghost.geometry.dispose(); ghost = null; }
function showGhost(p, colour) { // the way a new line would take
  clearGhost(); const g = new Model(); for (let i = 0; i < p.points.length - 1; i++) { const [a, b] = [p.points[i], p.points[i + 1]]; g.beam("w", [a[0], a[2] + 1.6, a[1]], [b[0], b[2] + 1.6, b[1]], p.kind[i] ? 2.2 : 4, 0.4, p.kind[i] === 2 ? "#f08a4b" : p.kind[i] === 1 ? "#7fc7e8" : colour); }
  const T = W.THREE; ghost = new T.Mesh(geometry(g.parts.w), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false, toneMapped: false })); ghost.renderOrder = 9; ghost.frustumCulled = false; ghost.userData.noAO = true; W.scene.add(ghost);
}
ui.closed = (panel) => { if (panel === "route" || panel === "line") clearGhost(); if (panel === "stop") chosen = null; };

/* panels */
const goTo = (x, z, far) => Object.assign(W.view, { x, z, far: Math.min(W.view.far, far ?? 999) });
const crowd = (l) => (f.load.get(l) ?? 0) / S.capacity(l);
const busyText = (l) => (l.blocked ? "Blocked by a landslide" : crowd(l) > 1.02 ? `Too full: ${Math.round(crowd(l) * 100)}%` : `${Math.round(crowd(l) * 100)}% full`);
ui.panels.stop = (id) => {
  const s = ui.state, p = byId[id]; chosen = id; ui.add(el("h2", p.name), el("p", S.ABOUT[p.kind]));
  if (p.kind === "town") { const w = f.town[id]; ui.table([["People", num(s.pop[id])], ["Journeys a minute", num(w?.travel ?? 0)], ["Goods arriving", w?.goods.size ? [...w.goods].map((k) => S.GOODS[k].name).join(", ") : "None"]]); }
  else { const made = f.trips.filter((t) => t.a === id || t.b === id), sum = made.reduce((n, t) => n + t.moved, 0); ui.table([["Goods moved a minute", num(sum)], ["Earns a minute", `${num(made.reduce((n, t) => n + t.pay, 0))} coins`]]); }
  const mine = S.linesAt(s, id); if (mine.length) { ui.add(el("h3", "Lines from here")); for (const l of mine) ui.button(`${name(l.a === id ? l.b : l.a)}: ${busyText(l).toLowerCase()}`, () => ui.show("line", l)); }
  const free = STOPS.filter((q) => q.id !== id && !S.between(s, id, q.id)).map((q) => [q, Math.hypot(q.x - p.x, q.z - p.z)]).sort((a, b) => a[1] - b[1]).slice(0, 6); ui.add(el("h3", "Lay track to")); for (const [q, d] of free) ui.button(`${q.name}, ${Math.round(d / 10) * 10} m`, () => ui.show("route", [id, q.id]));
};
ui.panels.route = ([a, b]) => {
  const s = ui.state, p = plan(byId[a], byId[b]), cost = S.price(p); showGhost(p, "#ffe08a"); goTo((byId[a].x + byId[b].x) / 2, (byId[a].z + byId[b].z) / 2); W.view.far = clamp(p.long * 1.5, 330, 700);
  const next = { ...s, lines: [...s.lines, { a, b, long: p.long, engine: 0, cars: 2, blocked: 0 }] }, more = S.flow(next).total - f.total;
  ui.add(el("h2", `${name(a)} to ${name(b)}`)); ui.table([["Length", `${num(p.long)} m`], ["Bridges", p.bridge ? `${num(p.bridge)} m` : "None"], ["Tunnels", p.tunnel ? `${num(p.tunnel)} m` : "None"], ["Price", `${num(cost)} coins`], ["Adds a minute", more > 0.5 ? `about ${num(more)} coins` : "Nothing yet"]]); if (more <= 0.5) ui.add(el("p", S.joined(s, a, b) ? "Trains can already get there another way, so this only helps when other lines are full." : "This line earns once both ends have something to send or need."));
  ui.button(`Build for ${num(cost)} coins`, () => { if (s.coins < cost) return ui.result(`You need ${num(cost)} coins`); s.coins -= cost; const l = { a, b, long: p.long, engine: 0, cars: 2, blocked: 0 }; s.lines.push(l); ui.shut(); ui.say("Laying the track", 1500); setTimeout(() => { railway(s); for (let i = 0; i < p.points.length; i += 5) W.burst(p.points[i][0], p.points[i][2], p.points[i][1], 3, 8); ui.sound.build(); whistle(); f = S.flow(s); ui.refresh(); ui.save(); }, 60); }, { main: true, off: s.coins < cost });
  ui.button("Back", () => ui.show("stop", a));
};
ui.panels.line = (l) => {
  const s = ui.state, E = S.ENGINES[l.engine], up = S.ENGINES[l.engine + 1], kinds = Object.entries(f.kinds.get(l) ?? {}).sort((a, b) => b[1] - a[1]); showGhost(pathOf(l), "#ffe08a"); ui.add(el("h2", lineName(l)), el("p", busyText(l)));
  ui.table([["Engine", E.name], ["Carriages", String(l.cars)], ["Can carry a minute", num(S.capacity(l))], ["Wants to travel a minute", num(f.load.get(l) ?? 0)], ["Earns a minute", `${num(f.pay.get(l) ?? 0)} coins`], ...kinds.map(([k, q]) => [S.GOODS[k].name, `${num(q)} a minute`])]);
  if (l.blocked) ui.button("Clear the landslide", () => { clear(l); ui.show("line", l); }, { main: true });
  ui.button("Ride this train", () => board(l), { main: !l.blocked, off: !!l.blocked });
  if (l.cars < S.MAXCARS) ui.button(`Add a carriage: ${num(S.carPrice(l))} coins`, () => { const c = S.carPrice(l); if (ui.result(s.coins < c && `You need ${num(c)} coins`)) { s.coins -= c; l.cars++; ui.sound.build(); f = S.flow(s); ui.refresh(); ui.show("line", l); ui.save(); } }, { off: s.coins < S.carPrice(l) });
  if (up) ui.button(`${up.name}: ${num(up.price)} coins`, () => { if (ui.result(s.coins < up.price && `You need ${num(up.price)} coins`)) { s.coins -= up.price; l.engine++; ui.sound.build(); whistle(); f = S.flow(s); ui.refresh(); ui.show("line", l); ui.save(); } }, { off: s.coins < up.price });
};
ui.panels.network = () => {
  const s = ui.state; ui.add(el("h2", "Your network")); if (!s.lines.length) return ui.add(el("p", "No lines yet. Tap a town on the map to lay your first track."));
  ui.table([["Earns a minute", `${num(f.total)} coins`], ["Carries a minute", num(f.carried)], ["Special orders finished", num(s.orders)]]); if (s.lines.some((l) => crowd(l) > 1.02)) ui.add(el("p", "Some lines are too full. More carriages or a faster engine will earn more."));
  for (const l of [...s.lines].sort((a, b) => crowd(b) - crowd(a))) { const r = el("div", null, "row"), t = el("div"); t.append(el("b", lineName(l)), el("small", `${busyText(l)}, ${num(f.pay.get(l) ?? 0)} coins a minute`)); r.append(t); ui.add(r); ui.button("Open", () => { const p = pathOf(l), m = p.points[p.points.length >> 1]; goTo(m[0], m[1]); ui.show("line", l); }, { to: r }); ui.button("Ride", () => board(l), { to: r, off: !!l.blocked }); }
};
function clear(l) { l.blocked = 0; ui.sound.build(); ui.say("The line is open again"); const q = slipAt(l); f = S.flow(ui.state); W.burst(q.x, q.y, q.z, 30, 12); ui.refresh(); ui.save(); }
const slipAt = (l) => { const p = pathOf(l); let i = Math.floor((l.blocked || 0.5) * p.points.length); while (p.kind[i] === 2 && i < p.points.length - 3) i++; const [x, z, y] = p.points[i]; return { x, z, y }; };
const whistle = () => { for (const [q, at, long] of [[587, 0, 0.35], [740, 0, 0.35], [587, 0.42, 0.9], [740, 0.42, 0.9]]) ui.sound.note(q, at, long, 0.045, "triangle"); };
function board(l) {
  const t = trains.get(l), eye = [0, 0, 0], look = [0, 0, 0]; let first = true; whistle();
  ui.ride(() => { const p = pathOf(l), front = t.dir > 0 ? t.d : t.d - long(l), a = along(p, front - t.dir * 15), b = along(p, front + t.dir * 26), deep = p.kind[along(p, front).i] === 2; document.getElementById("dark").classList.toggle("on", deep);
    const e = [a.x - a.dx * t.dir * 5 + a.dz * 1.6, a.y + 7.4, a.z - a.dz * t.dir * 5 - a.dx * 1.6], k = [b.x, b.y + 2.4, b.z], s = first ? 1 : 0.09; first = false; for (let i = 0; i < 3; i++) { eye[i] += (e[i] - eye[i]) * s; look[i] += (k[i] - look[i]) * s; } if (!deep) eye[1] = Math.max(eye[1], W.over(eye[0], eye[2]) + 2.2); return { eye, look }; }, "Leave the train");
}

/* play */
ui.tap = (x, y) => { const p = W.pointAt(x, y); if (!p) return ui.shut(); const s = STOPS.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < PAD); if (s) { ui.sound.tap(); return ui.show("stop", s.id); } for (const l of ui.state.lines) if (pathOf(l).points.some(([a, b]) => Math.hypot(a - p.x, b - p.z) < 11)) { ui.sound.tap(); return ui.show("line", l); } ui.shut(); };
ui.step = (s, dt) => {
  for (const [what, o] of S.step(s, dt)) {
    if (what === "order") { ui.sound.coin(); ui.say(`Special order: join ${name(o.a)} and ${name(o.b)} within 5 minutes for ${num(o.pay)} coins.`, 6000); } if (what === "paid") { ui.sound.win(); ui.say(`Order finished. You receive ${num(o.pay)} coins.`, 4500); } if (what === "late") ui.say("The special order has ended");
    if (what === "slip") { ui.sound.warn(); ui.say(`A landslide blocks ${lineName(o)}. Tap the red sign to clear it.`, 5000); }
  }
  f = S.flow(s); playingFor += dt; if (tier(s) !== tiers) { dress(s); }
};
ui.hud = (s) => {
  text("coins", num(s.coins)); text("coinsMore", `${signed(f.total)}/min`); text("people", num(S.people(s))); text("lines", num(s.lines.length)); const full = s.lines.filter((l) => crowd(l) > 1.02).length; text("linesMore", full ? `${full} too full` : "", full > 0);
  const o = s.order, list = STOPS.map((p) => { const hot = o && (o.a === p.id || o.b === p.id); return { id: p.id, name: p.name, sub: hot ? `Order: ${num(o.pay)} coins, ${Math.ceil(o.left)} s` : p.kind === "town" ? `${num(s.pop[p.id])} people` : S.LABEL[p.kind], look: ui.spot === p.id || chosen === p.id ? "on" : hot ? "hot" : S.linesAt(s, p.id).length || !s.lines.length ? "" : "quiet", at: [p.x, p.y + 25, p.z], tap: () => { goTo(p.x, p.z); ui.show("stop", p.id); } }; });
  for (const l of s.lines) if (l.blocked) { const q = slipAt(l); list.push({ id: `slip${l.a}${l.b}`, name: "Landslide", sub: "Tap to clear", look: "warn", at: [q.x, q.y + 7, q.z], tap: () => clear(l) }); } ui.labels(list);
};
ui.away = (s, seconds) => { const g = S.away(s, seconds); return { text: "The trains kept running.", rows: [["Coins", signed(g.coins)], ["People", signed(g.people)], ["Journeys and loads", num(g.moved)]] }; };

/* trains */
const long = (l) => ENGINE_LENGTH[l.engine] + l.cars * 9.7 - 3;
function cargo(l, i) { const k = Object.entries(f.kinds.get(l) ?? {}).sort((a, b) => b[1] - a[1]); if (!k.length) return byId[l.a].kind === "town" ? "people" : "grain"; const sum = k.reduce((n, q) => n + q[1], 0); let at = ((i + 0.5) / l.cars) * sum; for (const [n, q] of k) if ((at -= q) <= 0) return n; return k[0][0]; }
ui.draw = (s, dt) => {
  for (const e of engines) e.begin(); for (const k in wagons) wagons[k].begin();
  for (const l of s.lines) {
    const t = trains.get(l); if (!t) continue; const p = pathOf(l), L = p.long, len = long(l), top = S.ENGINES[l.engine].speed, end = t.dir > 0 ? L - t.d - 1 : t.d - len - 1;
    let want = Math.min(top, Math.sqrt(Math.max(0, end) * 2 * 1.6) + 0.4); if (l.blocked) { const q = l.blocked * L, gap = t.dir > 0 ? q - t.d : t.d - len - q; if (gap > -4 && gap < 45) want = Math.min(want, Math.max(0, (gap - 12) * 0.4)); }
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
