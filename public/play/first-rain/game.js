// FIRST RAIN: the colony you see, and how you play it. The rules are in sim.js.
import * as S from "./sim.js";
import * as land from "./land.js";
import { el, makeUI, num, signed, text } from "../shared/realm/ui.js";
import { EARTH } from "../shared/realm/world.js";
import { Model } from "../shared/realm/model.js";
import { clamp, hash, mix, smooth } from "../shared/realm/shape.js";
import { lander, make, person, rover, tunnel } from "./models.js";

const { PITCH, REACH, GROUND } = land, FLOOR = GROUND + 0.05;
const MARS = [[-0.35, "#0b0d18", "#201a20", "#a9b4d8", 1.4], [-0.1, "#1a1a26", "#4a3a3c", "#a9b2cf", 1.0], [-0.01, "#4a3c3c", "#7f93a8", "#b9cfe6", 0.9], [0.12, "#8a5f42", "#d8a478", "#ffd2a4", 3.1], [0.35, "#a8714a", "#dcab80", "#ffe0bc", 4.2], [1, "#a56c46", "#d9a478", "#ffeedb", 4.6]];
const green = { value: 0 }, wet = { value: -40 };
const GROUND_LOOK = /* glsl */`
  float grit = dot(texture2D(map, w / 8.).rgb, vec3(2.2)) * .5 + dot(texture2D(map, w.yx / 29.).rgb, vec3(2.2)) * .5; grit = pow(grit, 1.6) * .8;
  vec3 dust = mix(vec3(.60,.235,.105), vec3(.78,.40,.20), smoothstep(.3,.7,a)) * (.34 + grit * 1.5) * (.62 + b * .55);
  vec3 stone = rock * vec3(1.9,.92,.58);
  float steep = smoothstep(.1, .26, slope + (b - .5) * .1);
  vec3 c = mix(dust, stone, steep);
  vec3 g = mix(texture2D(uGrass, w / 11.).rgb, texture2D(uGrass, w.yx / 37.).rgb, .45) * mix(vec3(.8,1.,.72), vec3(1.4,1.25,.8), a);
  float grow = smoothstep(1. - uGreen, 1.12 - uGreen, a * .55 + b * .45 + .12) * (1. - steep * .8) * smoothstep(70., 25., vW.y) * step(.001, uGreen);
  c = mix(c, g, grow);
  c = mix(c, vec3(.33,.17,.09) * (.7 + b * .6), smoothstep(2.4, .3, vW.y - uWet) * .75);`;
const STAGES = [[0, "Red and dry"], [25, "Clouds forming"], [50, "The lake is back"], [75, "Green valleys"], [100, "A living planet"]];
const ICONS = {
  power: '<path d="M14 1.5 4.5 13.5H11L9.5 22.5 19.5 10H13z"/>', air: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3" fill="none" stroke="var(--key)" stroke-width="2.4" stroke-linecap="round"/>', water: '<path d="M12 2.5C8 8 5.5 11.2 5.5 15a6.5 6.5 0 0 0 13 0c0-3.800-2.500-7-6.500-12.500Z"/>',
  food: '<path d="M11 22v-6C6.500 16 4 13 4 8.500 8.500 8.500 11 11 11 14V9c-2-2-2-5 1-7 3 2 3 5 1 7v5c0-3 2.500-5.500 7-5.500 0 4.500-2.500 7.500-7 7.500v6z"/>', metal: '<path d="M12 2 21 6.500 12 11 3 6.500zM2.800 8.400 11 12.500v9.200l-8.200-4.200zM21.200 8.400 13 12.500v9.200l8.200-4.200z"/>', people: '<circle cx="12" cy="7.500" r="4.200"/><path d="M3.500 21c0-5 3.800-7.600 8.500-7.600s8.500 2.600 8.500 7.600z"/>', terra: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 3 3 2-1 3-4 1-1 4-3-2a7 7 0 0 1 6-8Zm6 6 2 1a7 7 0 0 1-5 7l-1-4z"/>',
};
const UNITS = { power: "Power", air: "Air", water: "Water", food: "Food", metal: "Metal", terra: "Warming" };

const ui = makeUI({
  id: "first-rain", name: "First Rain", begin: "Land on Mars", again: "Return to the colony", saved: "Your colony", keys: "Keys 1 to 9 choose a building.",
  bar: [["people", "People"], ["power", "Power stored"], ["air", "Air"], ["water", "Water"], ["food", "Food"], ["metal", "Metal"], ["terra", "How warm the planet is"]].map(([k, t]) => [k, t, ICONS[k]]),
  tools: [["Colony", "colony"]], shop: Object.entries(S.KINDS).filter(([k]) => k !== "hub").map(([k, K]) => [k, K.name, K.about]),
  goals: S.GOALS, finished: (s) => ["It rained on Mars", `${s.people} people live under a blue sky.`], fresh: S.fresh, valid: S.valid,
  title: { x: 0, z: 0, yaw: 0.5, pitch: 0.2, far: 92 }, opening: (s, tall) => ({ x: 0, z: 0, yaw: 0.62, pitch: 0.62, far: tall ? 105 : 84 }),
  world: { land: { url: new URL("./land.js", import.meta.url).href, L: land }, surfaces: ["concrete", "metal", "asphalt"], groundMap: "asphalt", ground: GROUND_LOOK, uniforms: { uGreen: green, uWet: wet }, keys: MARS, keys2: EARTH, seg: 340, trees: 1900, day: 260, fog: 0.00075, cover: 0, dust: [0.62, 0.36, 0.22], shallow: [0.16, 0.27, 0.24], deep: [0.02, 0.09, 0.12], limit: { x: 210, z: 320, near: 26, far: 300 } },
});
let W, colony, frost, marks, hover, squares, smokes = [], rising = [], ship = null, cars, walkers, crowd = [], grown = false, r = S.report(ui.state, 1), shown = 0;
const key = (i, j) => `${i},${j}`, X = (i) => i * PITCH;

ui.ready = (world) => {
  W = world; const T = W.THREE; W.rocks(land.boulders(ui.TOUCH ? 260 : 700), "#c4714a");
  const g = new Model(), ice = [], ore = []; // ice and ore in the ground
  for (const [list, out, n] of [[S.ICE, ice, 15], [S.ORE, ore, 17]]) for (const [i, j] of list) for (let k = 0; k < n; k++) { const a = hash(i, j, k) * 6.28, d = Math.sqrt(hash(i, j, k, 2)) * 7; out.push([X(i) + Math.cos(a) * d, GROUND - 0.05, X(j) + Math.sin(a) * d, 0.35 + hash(i, j, k, 3) ** 2 * 1.5]); }
  const patch = (list, colour, rough, metal) => { const at = []; for (const [i, j] of list) at.push([X(i), X(j)]); const el2 = document.createElement("canvas"); el2.width = el2.height = 128; const c = el2.getContext("2d"); for (let n = 0; n < 520; n++) { const a = hash(n, 5) * 6.28, d = Math.sqrt(hash(n, 6)) * 54, q = (1 - d / 60) * 0.5; c.fillStyle = `rgba(255,255,255,${q})`; c.beginPath(); c.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + hash(n, 7) * 8, 2 + hash(n, 8) * 6, a, 0, 7); c.fill(); }
    const m = new T.InstancedMesh(new T.PlaneGeometry(17.5, 17.5).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: colour, map: new T.CanvasTexture(el2), transparent: true, roughness: rough, metalness: metal, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), at.length), o = new T.Object3D(); at.forEach(([x, z], n) => { o.position.set(x, GROUND + 0.04, z); o.rotation.y = n * 1.57; o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); m.receiveShadow = true; m.userData.noAO = true; m.computeBoundingSphere(); W.scene.add(m); };
  patch(S.ICE, "#dcebf0", 0.25, 0); patch(S.ORE, "#3c2420", 0.6, 0.3);
  frost = [W.rocks(ice, "#ffffff"), W.rocks(ore, "#5a3a34")]; frost[0].material.map = null; frost[0].material.color.set("#d6eaf2"); frost[0].material.roughness = 0.2; frost[0].material.roughnessMap = frost[0].material.metalnessMap = null; frost[0].material.metalness = 0;
  const frame = new Model(); for (const s of [1, -1]) { frame.box("w", 0, 0, s * 7.8, 16, 0.1, 0.3); frame.box("w", s * 7.8, 0, 0, 0.3, 0.1, 16); }
  const line = (colour, max) => { const geo = W.mesh(frame, false); const base = geo.children[0].geometry; W.scene.remove(geo); const m = new T.InstancedMesh(base, new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), max); m.count = 0; m.frustumCulled = false; m.userData.noAO = true; W.scene.add(m); return m; };
  marks = line("#ffe2b8", 130); hover = line("#ffffff", 1);
  cars = W.fleet(rover(), 14); walkers = W.fleet(person(), 60); ship = { model: W.mesh(lander()), t: 99 }; ship.model.visible = false;
};
const o3 = () => new W.THREE.Object3D();
function frame(mesh, list) { const o = o3(); list.forEach(([i, j], n) => { o.position.set(X(i), FLOOR + 0.12, X(j)); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); }); mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; }
function rebuild(s) {
  const g = new Model(); smokes = []; const hide = new Set(rising.map((q) => key(q.m.i, q.m.j)));
  for (const m of s.mods) {
    if (!hide.has(key(m.i, m.j))) { g.put(make(m.kind, m.level), X(m.i), FLOOR, X(m.j)); }
    for (const [a, b] of [[1, 0], [0, 1]]) if (S.at(s, m.i + a, m.j + b)) tunnel(g, X(m.i), X(m.j), X(m.i + a), X(m.j + b), FLOOR);
  }
  for (const m of s.mods) for (const q of make(m.kind, m.level).smoke) smokes.push({ m, x: X(m.i) + q[0], y: FLOOR + q[1], z: X(m.j) + q[2], big: q[3] });
  W.remove(colony); colony = W.mesh(g); W.lamps(s.mods.flatMap((m) => [[X(m.i) + 5.8, FLOOR + 1.6, X(m.j) + 5.8, 13]]));
}
function raise(s, m) { const model = W.mesh(make(m.kind, m.level)); model.position.set(X(m.i), FLOOR, X(m.j)); rising.push({ m, model, t: 0 }); W.burst(X(m.i), FLOOR, X(m.j), 30, 14); rebuild(s); }
function planet(s, now) { // sky, lake and grass follow how warm the planet is
  const t = s.terra; shown = now ? t : shown + clamp(t - shown, -0.6, 0.06);
  W.blend = smooth(8, 100, shown) * 0.96; green.value = smooth(55, 100, shown) * 0.86; const sea = shown < 32 ? -40 : mix(-18, -0.7, smooth(32, 68, shown)); W.seaLevel = sea; wet.value = sea;
  const storm = s.storm.left > 0; Object.assign(W.weather, { dim: storm ? 0.62 : 0, haze: storm ? 1 : 0, cover: storm ? 0.1 : smooth(18, 60, shown) * 0.55 + (raining > 0 ? 0.4 : 0), rain: raining > 0 ? 1 : 0 }); if (raining > 0) W.weather.dim = 0.3;
  if (shown > 78 !== grown) { grown = shown > 78; W.plant(() => grown); }
}
let raining = 0;
ui.restart = (s) => { for (const q of rising) W.remove(q.model); rising = []; raining = s.terra >= 100 ? 25 : 0; grown = null; planet(s, true); if (W) { grown = shown > 78; W.plant(() => grown); } rebuild(s); r = S.report(s, W.sunUp); };
const open = (s) => { const out = []; for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) { if (S.at(s, i, j) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => S.at(s, i + a, j + b))) continue; const need = S.KINDS[ui.tool]?.on; if (!need || S.under(i, j) === need) out.push([i, j]); } return out; };
ui.chosen = (id) => frame(marks, id ? open(ui.state) : []);
ui.where = (id) => { const need = S.KINDS[id].on; return need && !open(ui.state).length ? `Build toward the ${need} first.` : `${ui.TOUCH ? "Tap" : "Click"} a marked square.`; };
ui.item = (id, s) => { const K = S.KINDS[id], p = S.price(id); return { locked: K.people > s.people && `${K.name}: needs ${K.people} people`, poor: s.metal < p, text: K.people > s.people ? `${K.people} people` : `${p} metal` }; };
const cell = (x, y) => { const p = W.pointAt(x, y); return p && { i: Math.round(p.x / PITCH), j: Math.round(p.z / PITCH) }; };
// Tall buildings hide the ground behind them, so look a little lower on the screen too
const pick = (x, y) => { const c = cell(x, y); if (c && !S.at(ui.state, c.i, c.j) && !ui.tool) for (const m of ui.state.mods) { const p = W.onScreen(X(m.i), FLOOR + (m.kind === "tower" ? 11 : 4), X(m.j)); if (p && Math.hypot(p.x - x, p.y - y) < (PITCH * 0.4 * innerHeight) / (p.d * 0.65)) return { i: m.i, j: m.j }; } return c; };
ui.hover = (x, y) => { const c = cell(x, y); frame(hover, c && Math.abs(c.i) <= REACH && Math.abs(c.j) <= REACH && (ui.tool || S.at(ui.state, c.i, c.j)) ? [[c.i, c.j]] : []); };
ui.tap = (x, y) => {
  const s = ui.state, c = pick(x, y); if (!c) return ui.shut(); const m = S.at(s, c.i, c.j);
  if (m) { ui.choose(null); ui.sound.tap(); return ui.show("place", m); }
  if (!ui.tool) { ui.shut(); const u = S.under(c.i, c.j); if (Math.abs(c.i) <= REACH && Math.abs(c.j) <= REACH) ui.say(u === "ice" ? "Ice. An ice drill can work here." : u === "ore" ? "Metal ore. A mine can work here." : "Choose a building below, then a square."); return; }
  if (!ui.result(S.build(s, c.i, c.j, ui.tool))) return; ui.sound.build(); raise(s, s.mods.at(-1)); if (s.metal < S.price(ui.tool)) ui.choose(null); else ui.chosen(ui.tool); ui.save();
};
const lines = (K, l, solar) => [...Object.entries(K.make ?? {}).map(([k, v]) => [`${UNITS[k]} made${solar && k === "power" ? " at noon" : ""}`, k === "terra" ? `${(v * S.POWER[l - 1]).toFixed(1)}% a minute` : num(v * S.POWER[l - 1])]), ...Object.entries(K.use ?? {}).map(([k, v]) => [`${UNITS[k]} used`, num(v * S.POWER[l - 1])]), ...(K.cap ? [["Room for people", num(Math.round(K.cap * S.POWER[l - 1]))]] : []), ...(K.keeps ? [["Power stored", num(K.keeps * S.POWER[l - 1])]] : []), ...(K.jobs ? [["Workers", num(K.jobs * l)]] : [])];
ui.panels.place = (m) => {
  const s = ui.state, K = S.KINDS[m.kind]; ui.add(el("h2", `${S.NAMES[m.level - 1]} ${K.name}`.trim()), el("p", K.about)); ui.table(lines(K, m.level, m.kind === "solar")); if (m.kind === "hub") return;
  if (K.jobs || K.use) ui.button(m.on ? "Turn off" : "Turn on", () => { m.on = m.on ? 0 : 1; ui.sound.tap(); ui.refresh(); ui.show("place", m); }, { on: !m.on });
  if (m.level < 3) { ui.add(el("h3", `Next: ${S.NAMES[m.level]} ${K.name}`)); ui.table(lines(K, m.level + 1, m.kind === "solar")); ui.button(`Upgrade for ${num(S.price(m.kind, m.level + 1))} metal`, () => { if (ui.result(S.upgrade(s, m))) { ui.sound.build(); raise(s, m); ui.show("place", m); ui.save(); } }, { main: true }); }
  const back = Math.round(S.price(m.kind, m.level) * 0.5); if (S.removable(s, m)) ui.sure("Remove", `Remove and get ${back} metal?`, () => { s.mods.splice(s.mods.indexOf(m), 1); s.metal += back; W.burst(X(m.i), FLOOR, X(m.j), 24, 13); rebuild(s); ui.shut(); ui.refresh(); ui.save(); });
};
ui.panels.colony = () => {
  const s = ui.state, n = STAGES.findLastIndex(([v]) => s.terra >= v), next = STAGES[n + 1]; ui.add(el("h2", STAGES[n][1]), el("p", next ? `${next[1]} at ${next[0]}%. You are at ${s.terra.toFixed(1)}%.` : "Rain falls on Mars. You did it."));
  ui.table(Object.keys(UNITS).filter((k) => k !== "terra").map((k) => [`${UNITS[k]} a minute`, signed(r.net[k])])); ui.table([["Warming a minute", `${(r.net.terra ?? 0).toFixed(1)}%`], ["Jobs filled", `${Math.round(r.staff * 100)}%`], ["Room for people", `${s.people} of ${r.cap}`], ["Storage", num(r.store)], ["Next ship", `${Math.max(0, Math.ceil(s.ship))} seconds`]]);
  const tips = [r.net.air < 0 && "People use more air than you make. Build an air plant.", r.net.water < 0 && "You use more water than you melt. Build an ice drill.", r.net.food < 0 && "Food is running down. Build a greenhouse.", r.lit < 1 && "There is not enough power. Add batteries, or turn something off.", r.staff < 0.9 && "There are more jobs than people. Build a habitat.", s.people >= r.cap && "There is no room for new people. Build or upgrade a habitat."].filter(Boolean);
  if (tips.length) { const u = el("ul"); tips.forEach((t) => u.append(el("li", t))); ui.add(u); }
};
const STAGE_TEXT = { 25: "Clouds are forming over the crater", 50: "The ice is melting. A lake is filling the basin.", 75: "Grass is growing, and the storms are over", 100: "It is raining on Mars" };
ui.step = (s, dt) => {
  for (const [what, n] of S.step(s, dt, W.sunUp)) {
    if (what === "terra") { ui.sound.win(); ui.say(STAGE_TEXT[n], 6000); if (n === 100) raining = 90; }
    if (what === "soon") { ui.sound.warn(); ui.say("Dust storm in 20 seconds. Solar fields will stop.", 5000); } if (what === "storm") { ui.say("The dust storm is here", 4000); ui.sound.wind(1.1); } if (what === "clear") { ui.say("The sky is clearing"); ui.sound.wind(0.28); }
    if (what === "left") { ui.sound.warn(); ui.say(`Someone went back to orbit. The colony has no ${n}.`, 4500); } if (what === "ship") { ship.t = 0; ship.n = n; }
  }
  if (s.terra >= 100) { raining -= dt; if (raining < -120) raining = 45; } r = S.report(s, W.sunUp);
};
ui.hud = (s) => {
  r = S.report(s, W?.sunUp ?? 1); text("people", num(s.people), s.people >= r.cap); text("peopleMore", `/ ${r.cap}`); text("terra", `${s.terra < 10 ? s.terra.toFixed(1) : Math.floor(s.terra)}%`); text("terraMore", "warm");
  text("power", num(s.power), r.lit < 1 || s.power < 5); text("powerMore", `${signed(r.net.power)}/min`, r.net.power < 0); for (const k of ["air", "water", "food"]) { text(k, num(s[k]), s[k] < 20); text(`${k}More`, `${signed(r.net[k])}/min`, r.net[k] < 0); } text("metal", num(s.metal)); text("metalMore", `${signed(r.net.metal)}/min`);
};
ui.away = (s, seconds) => { const g = S.away(s, seconds); return { text: "The colony carried on.", rows: [["People", signed(g.people)], ["Metal", signed(g.metal)], ["Food", signed(g.food)], ["Water", signed(g.water)], ["Warming", `${signed(g.terra)}%`]] }; };

/* people and rovers move around the buildings */
function wander(dt, s) {
  const lanes = s.mods.flatMap((m) => [[m.i - 0.5, m.j - 0.5], [m.i + 0.5, m.j - 0.5], [m.i - 0.5, m.j + 0.5], [m.i + 0.5, m.j + 0.5]]), ok = new Set(lanes.map((l) => l.join())), want = Math.min(60, s.people), cars2 = Math.min(14, 1 + (s.mods.length >> 2));
  const next = (w) => { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [w.b[0] + a, w.b[1] + b]).filter((p) => ok.has(p.join())); const f = o.filter((p) => p.join() !== w.a.join()), q = f.length ? f : o; return q[(Math.random() * q.length) | 0] ?? w.b; };
  while (crowd.length < want + cars2) { const a = lanes[(Math.random() * lanes.length) | 0], w = { a, b: a, t: 1, car: crowd.filter((c) => c.car).length < cars2, side: (Math.random() - 0.5) * 2, c: ["#d9743a", "#e9e6df", "#5f93a6", "#d9b23a"][(Math.random() * 4) | 0], x: X(a[0]), z: X(a[1]), h: 0 }; crowd.push(w); } crowd.length = want + cars2;
  cars.begin(); walkers.begin(); const storm = s.storm.left > 0;
  for (const w of crowd) {
    w.t += ((w.car ? 4.5 : 1.3) * (storm ? 0.3 : 1) * dt) / PITCH; if (w.t >= 1) { const b = next(w); w.a = w.b; w.b = b; w.t = 0; } const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], tx = X(mix(w.a[0], w.b[0], w.t)) - dz * (w.car ? 1.2 : 0.8 * w.side), tz = X(mix(w.a[1], w.b[1], w.t)) + dx * (w.car ? 1.2 : 0.8 * w.side), e = 1 - Math.exp(-dt * 3); w.x += (tx - w.x) * e; w.z += (tz - w.z) * e; if (dx || dz) { let q = Math.atan2(dx, dz) - w.h; q = Math.atan2(Math.sin(q), Math.cos(q)); w.h += q * e; }
    if (w.car) { cars.add(w.x, FLOOR - 0.05, w.z, w.h); if (Math.random() < dt * 5) W.puff({ x: w.x, y: FLOOR + 0.3, z: w.z, vy: 0.5, s: 1, g: 1.6, a: 0.16, life: 2, c: [0.62, 0.36, 0.22] }); } else walkers.add(w.x, FLOOR - 0.05 + Math.abs(Math.sin(w.t * 40)) * 0.05, w.z, w.h, 0, 0, 1, w.c);
  }
  cars.end(); walkers.end();
}
ui.draw = (s, dt) => {
  planet(s); wander(dt, s);
  for (let n = rising.length - 1; n >= 0; n--) { const q = rising[n]; q.t += dt / 1.4; q.model.scale.set(1, Math.max(0.01, 1 - (1 - Math.min(1, q.t)) ** 3), 1); if (q.t >= 1) { W.remove(q.model); rising.splice(n, 1); rebuild(s); } }
  for (const q of smokes) if (q.m.on && Math.random() < dt * (q.big ? 5 : 1.8) * r.work) W.puff({ x: q.x, y: q.y, z: q.z, vx: 1.3, vy: q.big ? 6 : 1.8, vz: 0.6, s: q.big ? 4 : 0.8, g: q.big ? 3.4 : 1.2, a: q.big ? 0.42 : 0.22, life: q.big ? 6 : 3, c: [0.95, 0.96, 0.97] });
  if (s.storm.left > 0) for (let n = 0; n < 3; n++) if (Math.random() < dt * 30) { const v = W.view, d = v.far * 0.9; W.puff({ x: v.x + (Math.random() - 0.8) * d, y: GROUND + Math.random() * 14, z: v.z + (Math.random() - 0.5) * d, vx: 26, vy: 0.5, vz: 7, s: 12, g: 8, a: 0.2, life: 2.6, c: [0.62, 0.34, 0.18] }); }
  if (ship.t < 14) { // a supply ship comes down, waits and leaves
    ship.t += dt; const t = ship.t, h = t < 6 ? 150 * (1 - t / 6) ** 2 : t < 9 ? 0 : 6 * (t - 9) ** 2 * 1.4, x = -X(REACH + 1.4), z = X(1.5), y = W.ground(x, z); ship.model.visible = t < 14; ship.model.position.set(x, y + h, z);
    if ((t < 6 && h < 60) || (t > 9 && h < 60)) for (let n = 0; n < 2; n++) { const a = Math.random() * 6.28; W.puff(h < 14 ? { x, y: y + 0.5, z, vx: Math.cos(a) * 9, vy: 0.8, vz: Math.sin(a) * 9, s: 2, g: 5, a: 0.3, life: 1.6, c: [0.62, 0.36, 0.22] } : { x, y: y + h, z, vy: -9, s: 1, g: 2, a: 0.5, life: 0.7, c: [1, 0.85, 0.6] }); } if (t > 6 && ship.n) { ui.say(`${ship.n} new people have arrived`); ui.sound.coin(); ship.n = 0; }
  }
};
ui.start();
