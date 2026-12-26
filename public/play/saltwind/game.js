// SALTWIND: the islands you see, and how you trade. The rules are in sim.js.
import * as S from "./sim.js";
import * as land from "./land.js";
import { crates as makeCrates, lighthouse, post, ship as makeShip, village, wharf } from "./models.js";
import { $, el, makeUI, num, signed, text } from "../shared/realm/ui.js";
import { Model } from "../shared/realm/model.js";
import { hash } from "../shared/realm/shape.js";

const { ISLES, SHELF, isle } = land, PAINT = ["#1d5a52", "#8c2f2a", "#20344f", "#b0702a", "#3d2f2a", "#4d6b3a", "#6b3350", "#2f6f8a", "#1f1f24", "#9a4a2a", "#e6e0d0", "#5a4a86"], LONG = { sloop: 12, brig: 20, clipper: 31 }, SCALE = 1.25;
const ICONS = {
  coins: '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.2a5.300 5.300 0 1 1 0 10.600 5.300 5.300 0 0 1 0-10.600Z"/>', fleet: '<path d="M11 2v12H3.500C5 9 8 5 11 2Zm2 3c3 2 5 5 6 9h-6zM2 16h20l-3 5.500H5z"/>',
};
const ui = makeUI({
  id: "saltwind", name: "Saltwind", begin: "Set sail", again: "Return to your fleet", saved: "Your fleet",
  how: ["Tap a yellow island. A ship starts trading there by itself.", "Ships earn coins all the time.", "Spend coins on more islands and better ships.", "Tap floating crates for extra coins.", "Open every island and make every ship a clipper to win."],
  bar: [["coins", "Coins", ICONS.coins], ["fleet", "Islands", ICONS.fleet]], tools: [],
  goals: S.GOALS, finished: () => ["Master of the islands", "Every island trades with you."], fresh: S.fresh, valid: S.valid,
  title: { x: 60, z: 60, yaw: 0.75, pitch: 0.17, far: 210 }, opening: (s, tall) => ({ x: isle.rest.berth[0] - 10, z: isle.rest.berth[1] - 30, yaw: 0.35, pitch: 0.42, far: tall ? 250 : 190 }),
  world: { land: { url: new URL("./land.js", import.meta.url).href, L: land }, surfaces: ["brick", "render", "office", "glass", "plaster", "concrete", "metal", "tiles", "asphalt", "paving", "grass", "soil", "rock"], seg: 430, trees: 2900, treeKinds: [0, 1, 2], detail: 3.4, day: 480, fog: 0.00042, cover: 0.42, shallow: [0.1, 0.42, 0.4], deep: [0.01, 0.085, 0.13], limit: { x: 620, z: 600, near: 34, far: 760 },
    ground: `
  vec3 g = mix(texture2D(map, w / 11.).rgb, texture2D(map, w.yx / 37.).rgb, .45); g *= mix(vec3(.7,.95,.6), vec3(1.3,1.2,.75), smoothstep(.3,.7,a)) * (.95 + b * .8);
  float black = 1. - smoothstep(60., 135., length(w - vec2(125., -300.)));
  vec3 c = mix(g, rock * mix(vec3(1.1,1.,.88), vec3(.42,.36,.34), black), max(smoothstep(.17, .36, slope + (b - .5) * .12), smoothstep(62., 92., vW.y + (b - .5) * 30.)));
  c = mix(c, mix(vec3(.74,.64,.45), vec3(.2,.18,.17), black * .55) * (.78 + b * .42), smoothstep(3.7, 2.7, vW.y + (b - .5) * 1.2));` },
});
const name = (id) => isle[id].name;
let W, fleets, crateFleet, views = new Map(), courses = new Map(), beams;
const lotsOf = (s, i) => { const out = [], ry = Math.atan2(s.out[0], s.out[1]), C = Math.cos(ry), Z = Math.sin(ry); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 1; b++) { const u = a * 13.4, v = b * 13.4 - 3; if (Math.hypot(u, v) > SHELF + 4 || (a === 0 && b > -2)) continue; out.push([s.shelf[0] + u * C + v * Z, s.y, s.shelf[1] - u * Z + v * C, ry + (a === 0 ? 0 : a > 0 ? -1.5708 : 1.5708), Math.floor(hash(i, a, b) * 1000), Math.hypot(u, v)]); } return out.sort((p, q) => p[5] - q[5]); };
const LOTS = ISLES.map(lotsOf), spotAt = (s, u, v) => { const ry = Math.atan2(s.out[0], s.out[1]), C = Math.cos(ry), Z = Math.sin(ry); return [s.shelf[0] + u * C + v * Z, s.shelf[1] - u * Z + v * C]; };

ui.ready = (world) => {
  W = world; fleets = Object.fromEntries(Object.keys(S.SHIPS).map((k) => [k, W.fleet(makeShip(k), 14)])); crateFleet = W.fleet(makeCrates(), 4); W.rocks(land.reefs(), "#b8ab98");
  const T = W.THREE, geo = new T.ConeGeometry(9, 150, 20, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2); beams = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }), 9); beams.frustumCulled = false; beams.userData.noAO = true; beams.count = 0; W.scene.add(beams);
};
const lightSpot = (s) => { const [x, z] = spotAt(s, 27, 20); return [x, W.ground(x, z), z]; };
function dress(s, first) { // villages; only those that changed are built again
  let changed = false; ISLES.forEach((p, i) => {
    const big = S.size(s, p.id), q = { post: big > 1, light: big > 2 }, key = `${S.size(s, p.id)}${q.post}${q.light}`; let v = views.get(p.id); if (v?.key === key) return; changed = true; if (v) W.remove(v.group); if (v && !first) W.burst(p.shelf[0], p.y, p.shelf[1], 26, 50);
    const g = new Model(), lots = LOTS[i].filter((l, n) => !(q.post && n === 1)); wharf(g, p); village(g, lots, S.size(s, p.id)); if (q.post) { const l = LOTS[i][1]; post(g, l[0], p.y + 0.2, l[2], l[3]); } if (q.light) lighthouse(g, ...lightSpot(p)); views.set(p.id, { light: q.light, key, group: W.mesh(g), trees: g.trees, smoke: g.smoke });
  });
  if (!changed) return; W.plant(() => true, [...views.values()].flatMap((v) => v.trees)); W.lamps(ISLES.flatMap((p) => [[...at3(p, 7, 8, 5), 22], [...at3(p, -14, -4, 5), 20], [p.berth[0] - p.out[0] * 10, 5.5, p.berth[1] - p.out[1] * 10, 14]]));
}
const at3 = (p, u, v, h) => { const [x, z] = spotAt(p, u, v); return [x, p.y + h, z]; };
ui.restart = (s) => { courses = new Map(); dress(s, true); };

/* panels */
const goTo = (x, z, far = 260) => Object.assign(W.view, { x, z, far: Math.min(W.view.far, far) }), short = (need) => `You need ${num(need - ui.state.coins)} more coins`;
function openIsle(id) { // a new ship starts trading with this island
  const s = ui.state, cost = S.price(s); if (s.coins < cost) return ui.result(short(cost)); s.coins -= cost; const b = S.newShip(s.ships.length, id); s.ships.push(b); ui.shut(); ui.sound.build(); ui.say(`The ${b.name} now trades with ${name(id)}: +${num(S.earns(b))} coins a minute`, 4000); dress(s); ui.refresh(); ui.save();
}
function better(b) { const s = ui.state, p = S.upPrice(b); if (s.coins < p) return ui.result(short(p)); s.coins -= p; S.better(b); const c = S.place(b); W.burst(c.x, 2, c.z, 20, 14); ui.sound.build(); ui.say(`${S.SHIPS[b.kind].name}: +${num(S.earns(b))} coins a minute`); dress(s); ui.refresh(); ui.save(); }
ui.panels.ship = (b) => {
  const more = b.level < S.TOP; ui.add(el("h2", b.name), el("p", `${S.SHIPS[b.kind].name}, trading with ${name(b.isle)}.`)); ui.table([["Now", `+${num(S.earns(b))} coins a minute`], ...(more ? [["After upgrade", `+${num(S.earns(b, b.level + 1))} coins a minute`]] : [])]);
  if (more) ui.button(`Upgrade: ${num(S.upPrice(b))} coins`, () => { better(b); ui.shut(); }, { main: ui.state.coins >= S.upPrice(b) }); else ui.add(el("p", "This is the best ship.")); ui.button("Sail with this ship", () => follow(b));
};
function follow(b) {
  const eye = [0, 0, 0], look = [0, 0, 0]; let first = true; ui.ride(() => { const c = courses.get(b), L = LONG[b.kind] * SCALE, X = Math.sin(c.h), Z = Math.cos(c.h), e = [c.x - X * L * 2.3 + Z * L * 0.75, 4 + L * 0.7, c.z - Z * L * 2.3 - X * L * 0.75], k = [c.x + X * L * 0.8, 2 + L * 0.3, c.z + Z * L * 0.8], q = first ? 1 : 0.06; first = false; for (let i = 0; i < 3; i++) { eye[i] += (e[i] - eye[i]) * q; look[i] += (k[i] - look[i]) * q; } eye[1] = Math.max(eye[1], W.over(eye[0], eye[2]) + 3); return { eye, look }; }, "Leave the ship");
}

/* play */
ui.tap = (x, y) => { const s = ui.state, p = W.pointAt(x, y); if (!p) return ui.shut(); const b = s.ships.find((b) => { const c = courses.get(b); return c && Math.hypot(c.x - p.x, c.z - p.z) < LONG[b.kind] * 0.9; }); if (b) { ui.sound.tap(); return ui.show("ship", b); } const c = s.crates.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 14); if (c) return collect(c); const i = ISLES.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r * 1.1); if (i) return tapIsle(i.id); ui.shut(); };
const tapIsle = (id) => { ui.sound.tap(); if (!S.known(ui.state, id)) return openIsle(id); const b = S.shipOf(ui.state, id) ?? ui.state.ships[0]; b ? ui.show("ship", b) : ui.say("This is your home. Tap a yellow island."); };
function collect(c) { const s = ui.state; s.crates = s.crates.filter((q) => q !== c); s.coins += c.coins; ui.sound.coin(); ui.say(`+${num(c.coins)} coins`); ui.refresh(); ui.save(); }
ui.step = (s, dt) => { for (const [what] of S.step(s, dt)) if (what === "storm") ui.say("A storm is passing. Your ships are safe.", 3500); };
ui.hud = (s) => {
  const cost = S.price(s), soon = S.next(s).slice(0, 3), up = S.cheapest(s.ships), rich = s.coins >= cost; text("coins", num(s.coins)); text("coinsMore", `+${num(S.total(s.ships))}/min`); text("fleet", `${s.ships.length}/${S.TOTAL}`); text("fleetMore", "");
  const list = ISLES.map((p) => { const b = S.shipOf(s, p.id), on = S.known(s, p.id), n = soon.includes(p.id); return { id: p.id, name: name(p.id), sub: b && b === up && s.coins >= S.upPrice(b) ? `Upgrade: ${num(S.upPrice(b))} coins` : b ? `+${num(S.earns(b))} a minute` : on ? "Your home" : n ? `Open: ${num(cost)} coins` : "", look: b && b === up && s.coins >= S.upPrice(b) ? "hot" : on ? "" : n && rich ? "hot" : "quiet", at: [p.shelf[0], p.y + 24, p.shelf[1]], tap: () => tapIsle(p.id) }; });
  for (const c of s.crates) list.push({ id: `crate${c.id}`, name: "Crates", sub: `Tap: +${num(c.coins)}`, look: "hot", at: [c.x, 5, c.z], tap: () => collect(c) }); ui.labels(list);
};
const wait = (need) => ({ text: `Wait for ${num(need)} coins. Ships earn them.`, el: $("coins").parentElement });
const spot = (p, words) => ({ text: words, id: p.id + words, at: () => W.onScreen(p.shelf[0], p.y + 26, p.shelf[1]), go() { Object.assign(W.view, { x: p.x * 0.65, z: p.z * 0.65, pitch: 0.62, far: innerWidth < innerHeight ? 740 : 520 }); } });
ui.next = (s) => { // what a new player should tap
  if (s.goal > 3) return null; const up = S.cheapest(s.ships), p = isle[S.next(s)[0]]; if (s.goal === 2) return !up ? null : ui.open === "ship" ? { text: "Tap Upgrade", el: document.querySelector("#panel .main") } : s.coins < S.upPrice(up) ? wait(S.upPrice(up)) : spot(isle[up.isle], "Tap this island to upgrade its ship");
  if (ui.open === "ship") return { text: "Close this", el: document.querySelector("#panel .shut") }; if (ui.open) return null; return s.coins < S.price(s) ? wait(S.price(s)) : spot(p, s.goal ? "Now open this island" : "Tap this island to start trading");
};
ui.away = (s, seconds) => { const g = S.away(s, seconds); return { text: "Your ships kept trading.", rows: [["Coins", signed(g.coins)]] }; };

/* the sea */
ui.draw = (s, dt, playing) => {
  const now = W.clock(), slot = {}; for (const k in fleets) fleets[k].begin();
  s.ships.forEach((b, i) => {
    const p = S.place(b); let x = p.x, z = p.z, h = Math.atan2(p.dx, p.dz), c = courses.get(b); const L = LONG[b.kind] * SCALE; if (b.at) { const n = (slot[b.at] = (slot[b.at] ?? -1) + 1), side = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 15; x += p.dz * side + p.dx * (L * 0.5 + (n > 2 ? 14 : 0)); z += -p.dx * side + p.dz * (L * 0.5 + (n > 2 ? 14 : 0)); }
    if (!c) courses.set(b, (c = { x, z, h, r: 0 })); const e = 1 - Math.exp(-dt * (b.at ? 1.1 : 2.2)), ox = c.x, oz = c.z; if (Math.hypot(x - c.x, z - c.z) > 160) { c.x = x; c.z = z; c.h = h; } c.x += (x - c.x) * e; c.z += (z - c.z) * e; let t = h - c.h; t = Math.atan2(Math.sin(t), Math.cos(t)); const q = t * (1 - Math.exp(-dt * 0.9)); c.h += q; c.r += (-q / Math.max(dt, 0.001) * 0.25 - c.r) * e;
    const rough = S.inStorm(s, c) ? 3 : 1, v = Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 0.001); fleets[b.kind].add(c.x, Math.sin(now * 0.9 + i) * 0.22 * rough, c.z, c.h, Math.sin(now * 0.8 + i * 2) * 0.022 * rough - 0.01, c.r + Math.sin(now * 0.65 + i) * 0.03 * rough + (b.at ? 0 : 0.05), SCALE, PAINT[i % PAINT.length]);
    if (v > 3) { const X = Math.sin(c.h), Z = Math.cos(c.h); if (Math.random() < dt * 14) for (const w of [1, -1]) W.puff({ x: c.x + X * L * 0.36 + Z * w * L * 0.1, y: 0.35, z: c.z + Z * L * 0.36 - X * w * L * 0.1, vx: Z * w * 1.7, vy: 0.05, vz: -X * w * 1.7, s: 0.9, g: 1.1, a: 0.5, life: 2.3, c: [0.95, 0.97, 0.98] }); if (Math.random() < dt * 9) W.puff({ x: c.x - X * L * 0.5, y: 0.25, z: c.z - Z * L * 0.5, vy: 0, s: 1.6, g: 1.1, a: 0.34, life: 4, c: [0.9, 0.95, 0.96] }); }
  });
  for (const k in fleets) fleets[k].end(); crateFleet.begin(); for (const c of s.crates) crateFleet.add(c.x, Math.sin(now * 1.1 + c.x) * 0.2, c.z, c.x + now * 0.05, Math.sin(now + c.z) * 0.08, 0, 1.5); crateFleet.end();
  if (Math.random() < dt * 1.6) W.puff({ x: isle.cinder.x + (Math.random() - 0.5) * 9, y: 96, z: isle.cinder.z + (Math.random() - 0.5) * 9, vx: Math.cos(s.wind) * 3, vy: 5, vz: Math.sin(s.wind) * 3, s: 9, g: 5, a: 0.34, life: 9, c: [0.5, 0.49, 0.5] });
  const m = s.storm, close = m ? Math.max(0, 1 - Math.max(0, Math.hypot(W.camera.position.x - m.x, W.camera.position.z - m.z) - m.r * 0.8) / 260) : 0; Object.assign(W.weather, { dim: close * 0.75, haze: close * 0.25, rain: close > 0.45 ? 1 : 0, cover: 0.42 + close * 0.7, swell: 1 + close * 1.1 });
  if (m && Math.random() < dt * 26) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * m.r; W.puff({ x: m.x + Math.cos(a) * d, y: 66 + Math.random() * 14, z: m.z + Math.sin(a) * d, vx: Math.cos(s.wind) * 5, vy: 0, vz: Math.sin(s.wind) * 5, s: 44, g: 6, a: 0.5, life: 6, c: [0.2, 0.22, 0.26] }); }
  { let n = 0; const o = new W.THREE.Object3D(); for (const p of ISLES) if (views.get(p.id)?.light) { const [x, y, z] = lightSpot(p); o.position.set(x, y + 20.8, z); o.rotation.set(0.03, now * 0.5 + n, 0, "YXZ"); o.updateMatrix(); beams.setMatrixAt(n++, o.matrix); } beams.count = n; beams.instanceMatrix.needsUpdate = true; beams.material.opacity = W.night.value * 0.16; beams.visible = n > 0 && W.night.value > 0.02; }
};
ui.start();
