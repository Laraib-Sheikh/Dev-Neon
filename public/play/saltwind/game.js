// SALTWIND: the islands you see, and how you trade. The rules are in sim.js.
import * as S from "./sim.js";
import * as land from "./land.js";
import { crates as makeCrates, lighthouse, post, ship as makeShip, village, wharf } from "./models.js";
import { el, makeUI, num, signed, text } from "../shared/realm/ui.js";
import { Model } from "../shared/realm/model.js";
import { hash } from "../shared/realm/shape.js";

const { ISLES, SHELF, isle } = land, PAINT = ["#1d5a52", "#8c2f2a", "#20344f", "#b0702a", "#3d2f2a", "#4d6b3a", "#6b3350", "#2f6f8a", "#1f1f24", "#9a4a2a", "#e6e0d0", "#5a4a86"], LONG = { sloop: 12, brig: 20, clipper: 31 }, SCALE = 1.25;
const ICONS = {
  coins: '<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.2a5.300 5.300 0 1 1 0 10.600 5.300 5.300 0 0 1 0-10.600Z"/>', fleet: '<path d="M11 2v12H3.500C5 9 8 5 11 2Zm2 3c3 2 5 5 6 9h-6zM2 16h20l-3 5.500H5z"/>', wind: '<path d="M12 2 19 13h-4.500v9h-5v-9H5z"/>',
};
const ui = makeUI({
  id: "saltwind", name: "Saltwind", begin: "Set sail", again: "Return to your fleet", saved: "Your fleet",
  bar: [["coins", "Coins"], ["fleet", "Ships in port and at sea"], ["wind", "Wind direction. Ships sail faster with the wind behind them"]].map(([k, t]) => [k, t, ICONS[k]]), tools: [["Fleet", "fleet"], ["Prices", "prices"]],
  goals: S.GOALS, finished: (s) => ["Master of the islands", `Goods worth ${num(s.sold)} coins have crossed the sea in your ships.`], fresh: S.fresh, valid: S.valid,
  title: { x: 60, z: 60, yaw: 0.75, pitch: 0.17, far: 210 }, opening: (s, tall) => ({ x: isle.rest.berth[0] - 10, z: isle.rest.berth[1] - 30, yaw: 0.35, pitch: 0.42, far: tall ? 250 : 190 }),
  world: { land: { url: new URL("./land.js", import.meta.url).href, L: land }, surfaces: ["brick", "render", "office", "glass", "plaster", "concrete", "metal", "tiles", "asphalt", "paving", "grass", "soil", "rock"], seg: 430, trees: 2900, treeKinds: [0, 1, 2], detail: 3.4, day: 480, fog: 0.00042, cover: 0.42, shallow: [0.1, 0.42, 0.4], deep: [0.01, 0.085, 0.13], limit: { x: 620, z: 600, near: 34, far: 760 },
    ground: `
  vec3 g = mix(texture2D(map, w / 11.).rgb, texture2D(map, w.yx / 37.).rgb, .45); g *= mix(vec3(.7,.95,.6), vec3(1.3,1.2,.75), smoothstep(.3,.7,a)) * (.95 + b * .8);
  float black = 1. - smoothstep(60., 135., length(w - vec2(125., -300.)));
  vec3 c = mix(g, rock * mix(vec3(1.1,1.,.88), vec3(.42,.36,.34), black), max(smoothstep(.17, .36, slope + (b - .5) * .12), smoothstep(62., 92., vW.y + (b - .5) * 30.)));
  c = mix(c, mix(vec3(.74,.64,.45), vec3(.2,.18,.17), black * .55) * (.78 + b * .42), smoothstep(3.7, 2.7, vW.y + (b - .5) * 1.2));` },
});
const name = (id) => (ui.state.isles[id].known ? isle[id].name : "Unknown island"), goods = (list) => list.map((g) => S.GOODS[g].name.toLowerCase()).join(" and ");
let W, fleets, crateFleet, views = new Map(), courses = new Map(), selected = 0, beams;
const lotsOf = (s, i) => { const out = [], ry = Math.atan2(s.out[0], s.out[1]), C = Math.cos(ry), Z = Math.sin(ry); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 1; b++) { const u = a * 13.4, v = b * 13.4 - 3; if (Math.hypot(u, v) > SHELF + 4 || (a === 0 && b > -2)) continue; out.push([s.shelf[0] + u * C + v * Z, s.y, s.shelf[1] - u * Z + v * C, ry + (a === 0 ? 0 : a > 0 ? -1.5708 : 1.5708), Math.floor(hash(i, a, b) * 1000), Math.hypot(u, v)]); } return out.sort((p, q) => p[5] - q[5]); };
const LOTS = ISLES.map(lotsOf), spotAt = (s, u, v) => { const ry = Math.atan2(s.out[0], s.out[1]), C = Math.cos(ry), Z = Math.sin(ry); return [s.shelf[0] + u * C + v * Z, s.shelf[1] - u * Z + v * C]; };

ui.ready = (world) => {
  W = world; fleets = Object.fromEntries(Object.keys(S.SHIPS).map((k) => [k, W.fleet(makeShip(k), 14)])); crateFleet = W.fleet(makeCrates(), 4); W.rocks(land.reefs(), "#b8ab98");
  const T = W.THREE, geo = new T.ConeGeometry(9, 150, 20, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2); beams = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }), 9); beams.frustumCulled = false; beams.userData.noAO = true; beams.count = 0; W.scene.add(beams);
};
const lightSpot = (s) => { const [x, z] = spotAt(s, 27, 20); return [x, W.ground(x, z), z]; };
function dress(s, first) { // villages; only those that changed are built again
  let changed = false; ISLES.forEach((p, i) => {
    const q = s.isles[p.id], key = `${S.size(s, p.id)}${q.post}${q.light}`; let v = views.get(p.id); if (v?.key === key) return; changed = true; if (v) W.remove(v.group); if (v && !first) W.burst(p.shelf[0], p.y, p.shelf[1], 26, 50);
    const g = new Model(), lots = LOTS[i].filter((l, n) => !(q.post && n === 1)); wharf(g, p); village(g, lots, S.size(s, p.id)); if (q.post) { const l = LOTS[i][1]; post(g, l[0], p.y + 0.2, l[2], l[3]); } if (q.light) lighthouse(g, ...lightSpot(p)); views.set(p.id, { key, group: W.mesh(g), trees: g.trees, smoke: g.smoke });
  });
  if (!changed) return; W.plant(() => true, [...views.values()].flatMap((v) => v.trees)); W.lamps(ISLES.flatMap((p) => [[...at3(p, 7, 8, 5), 22], [...at3(p, -14, -4, 5), 20], [p.berth[0] - p.out[0] * 10, 5.5, p.berth[1] - p.out[1] * 10, 14]]));
}
const at3 = (p, u, v, h) => { const [x, z] = spotAt(p, u, v); return [x, p.y + h, z]; };
ui.restart = (s) => { selected = 0; courses = new Map(); dress(s, true); };

/* panels */
const goTo = (p, far) => Object.assign(W.view, { x: p.x, z: p.z, ...(far && { far }) }), docked = (s, id) => s.ships.filter((b) => b.at === id), done = () => { ui.refresh(); ui.save(); };
const cargoText = (b) => { const k = Object.entries(b.cargo); return k.length ? k.map(([g, n]) => `${n} ${S.GOODS[g].name.toLowerCase()}`).join(", ") : "Empty hold"; };
const left = (s, b) => { const w = S.way(b.from, b.to), p = S.place(b); return Math.max(1, Math.round((w.long - b.d) / (S.SHIPS[b.kind].speed * S.speedIn(s, p.dx, p.dz)))); };
const about = (s, b) => (b.at ? (b.plan ? `Trading, at ${name(b.at)}` : `In port at ${name(b.at)}`) : `To ${name(b.to)}, ${left(s, b)} s`);
function openIsle(id) { const p = isle[id]; W.view.x = p.shelf[0]; W.view.z = p.shelf[1]; W.view.far = Math.min(W.view.far, 260); ui.show("isle", id); }
ui.panels.isle = (id) => {
  const s = ui.state, q = s.isles[id], T = S.TRADE[id], here = docked(s, id); if (!q.known) { ui.add(el("h2", "Unknown island"), el("p", "Nobody knows what they trade here. Send a ship to find out, and earn a reward.")); return callShip(s, id); }
  ui.add(el("h2", isle[id].name), el("p", `${T.about} Sells ${goods(T.sells)}. Pays well for ${goods(T.wants)}.`));
  let b = here.includes(s.ships[selected]) ? s.ships[selected] : here[0]; if (b) selected = s.ships.indexOf(b); if (here.length > 1) for (const k of here) ui.button(k.name, () => { selected = s.ships.indexOf(k); ui.show("isle", id); }, { on: k === b });
  if (b) {
    ui.add(el("h3", `Trade with the ${b.name}`), el("p", `${S.load(b)} of ${S.SHIPS[b.kind].hold} in the hold`));
    for (const [g, G] of Object.entries(S.GOODS)) {
      const have = b.cargo[g] ?? 0, sells = T.sells.includes(g); if (!sells && !have) continue; const p = S.price(s, id, g), r = el("div", null, "row"), t = el("div"), n = S.most(s, id, g, b); t.append(el("b", G.name), el("small", `${num(p)} coins each${have ? `, you have ${have}` : ""}`)); r.append(t); ui.add(r);
      if (sells) ui.button(n > 0 ? `Buy ${n}` : "Buy", () => { if (ui.result(S.buy(s, b, g))) { ui.sound.coin(); ui.show("isle", id); done(); } }, { to: r, off: n < 1 }); if (have) ui.button(`Sell ${have}`, () => { const c = S.gain(s, id, g, have); if (ui.result(S.sell(s, b, g), `Sold for ${num(c)} coins`)) { ui.sound.coin(); dress(s); ui.show("isle", id); done(); } }, { to: r, main: T.wants.includes(g) });
    }
    ui.button("Sail or set a route", () => ui.show("ship", b), { main: true });
  } else callShip(s, id);
  ui.add(el("h3", "Build here")); if (q.post) ui.add(el("p", "Your trading post is open.")); else ui.button(`Trading post: ${num(S.POST)} coins`, () => { if (!ui.result(s.coins < S.POST && `You need ${num(S.POST)} coins`)) return; s.coins -= S.POST; q.post = 1; ui.sound.build(); dress(s); ui.show("isle", id); done(); }, { off: s.coins < S.POST });
  if (q.light) ui.add(el("p", "The lighthouse keeps ships on their way here safe in storms.")); else ui.button(`Lighthouse: ${num(S.LIGHT)} coins`, () => { if (!ui.result(s.coins < S.LIGHT && `You need ${num(S.LIGHT)} coins`)) return; s.coins -= S.LIGHT; q.light = 1; ui.sound.build(); dress(s); ui.show("isle", id); done(); }, { off: s.coins < S.LIGHT });
  if (id === "rest") { ui.add(el("h3", "Shipyard")); if (s.ships.length >= S.MAXSHIPS) return ui.add(el("p", "Your fleet is complete.")); for (const [k, K] of Object.entries(S.SHIPS)) { const r = el("div", null, "row"), t = el("div"); t.append(el("b", K.name), el("small", `${K.about}. Holds ${K.hold}.`)); r.append(t); ui.add(r); ui.button(num(K.price), () => { if (!ui.result(s.coins < K.price && `You need ${num(K.price)} coins`)) return; s.coins -= K.price; const n = S.newShip(k, s.ships.length); s.ships.push(n); selected = s.ships.length - 1; ui.sound.build(); ui.say(`The ${n.name} is ready to sail`); ui.show("isle", id); done(); }, { to: r, off: s.coins < K.price }); } }
};
function callShip(s, id) { const free = s.ships.filter((b) => b.at && b.at !== id && !b.plan); ui.add(el("h3", "Send a ship here")); if (!free.length) return ui.add(el("p", "All your ships are busy.")); for (const b of free) ui.button(`${b.name}, ${Math.round(S.time(s, b, id))} s`, () => go(s, b, id)); }
function go(s, b, id) { if (!ui.result(S.sail(s, b, id))) return; b.plan = null; ui.sound.build(); ui.shut(); ui.say(`The ${b.name} sails to ${name(id)}`); done(); }
ui.panels.ship = (b) => {
  const s = ui.state, K = S.SHIPS[b.kind]; ui.add(el("h2", b.name), el("p", `${K.name}. ${about(s, b)}.`)); ui.table([["Cargo", cargoText(b)], ["Hold", `${S.load(b)} of ${K.hold}`], ...(b.plan ? [["Route", `${isle[b.plan[0]].name} and ${isle[b.plan[1]].name}`], ["Earns a minute", `about ${num(S.earns(s, b))} coins`]] : [])]);
  ui.button("Sail with this ship", () => follow(b), { main: !b.at }); if (b.at && !b.plan) ui.button(`Open ${name(b.at)}`, () => { selected = s.ships.indexOf(b); openIsle(b.at); });
  if (b.plan) return ui.button("Stop this route", () => { b.plan = null; ui.show("ship", b); done(); }); if (!b.at) return;
  ui.add(el("h3", "Sail to")); for (const [p, t] of ISLES.filter((p) => p.id !== b.at).map((p) => [p, S.time(s, b, p.id)]).sort((x, y) => x[1] - y[1])) ui.button(`${name(p.id)}, ${Math.round(t)} s`, () => go(s, b, p.id));
  ui.add(el("h3", "Trade on its own")); const mine = ISLES.filter((p) => s.isles[p.id].post).map((p) => p.id); if (mine.length < 2) return ui.add(el("p", "Build trading posts on two islands. The ship then buys, sails and sells by itself, also while you are away."));
  const pairs = []; mine.forEach((p, i) => mine.slice(i + 1).forEach((q) => pairs.push([p, q, S.earns(s, { ...b, plan: [p, q] })]))); for (const [p, q, v] of pairs.sort((x, y) => y[2] - x[2]).slice(0, 6)) ui.button(`${isle[p].name} and ${isle[q].name}: about ${num(v)} a minute`, () => { b.plan = [p, q]; b.wait = 0; if (b.at !== p && b.at !== q) S.sail(s, b, p); ui.sound.build(); ui.shut(); ui.say(`The ${b.name} now trades on its own`); done(); });
};
ui.panels.fleet = () => { const s = ui.state; ui.add(el("h2", "Your fleet"), el("p", `Goods sold so far: ${num(s.sold)} coins.`)); for (const b of s.ships) { const r = el("div", null, "row"), t = el("div"); t.append(el("b", b.name), el("small", `${about(s, b)}. ${cargoText(b)}`)); r.append(t); ui.add(r); ui.button("Open", () => { goTo(S.place(b), 170); ui.show("ship", b); }, { to: r }); ui.button("Follow", () => follow(b), { to: r }); } };
ui.panels.prices = () => {
  const s = ui.state, known = ISLES.filter((p) => s.isles[p.id].known); ui.add(el("h2", "Prices"), el("p", "Buy where a price is low and sell where it is high. Large trades move the price for a few minutes."));
  for (const [g, G] of Object.entries(S.GOODS)) { const from = known.filter((p) => S.TRADE[p.id].sells.includes(g)).sort((a, b) => S.price(s, a.id, g) - S.price(s, b.id, g)), to = [...known].sort((a, b) => S.price(s, b.id, g) - S.price(s, a.id, g))[0]; ui.add(el("h3", G.name)); ui.table([["Buy at", from.length ? `${from[0].name}, ${num(S.price(s, from[0].id, g))}` : "Not found yet"], ["Sell at", `${to.name}, ${num(S.price(s, to.id, g))}`]]); }
};
function follow(b) {
  const eye = [0, 0, 0], look = [0, 0, 0]; let first = true; ui.ride(() => { const c = courses.get(b), L = LONG[b.kind] * SCALE, X = Math.sin(c.h), Z = Math.cos(c.h), e = [c.x - X * L * 2.3 + Z * L * 0.75, 4 + L * 0.7, c.z - Z * L * 2.3 - X * L * 0.75], k = [c.x + X * L * 0.8, 2 + L * 0.3, c.z + Z * L * 0.8], q = first ? 1 : 0.06; first = false; for (let i = 0; i < 3; i++) { eye[i] += (e[i] - eye[i]) * q; look[i] += (k[i] - look[i]) * q; } eye[1] = Math.max(eye[1], W.over(eye[0], eye[2]) + 3); return { eye, look }; }, "Leave the ship");
}

/* play */
ui.tap = (x, y) => { const s = ui.state, p = W.pointAt(x, y); if (!p) return ui.shut(); const b = s.ships.find((b) => { const c = courses.get(b); return c && Math.hypot(c.x - p.x, c.z - p.z) < LONG[b.kind] * 0.9; }); if (b) { ui.sound.tap(); return ui.show("ship", b); } const c = s.crates.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 14); if (c) return collect(c); const i = ISLES.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r * 1.1); if (i) { ui.sound.tap(); return openIsle(i.id); } ui.shut(); };
function collect(c) { const s = ui.state, near = s.ships.some((b) => { const p = S.place(b); return Math.hypot(p.x - c.x, p.z - c.z) < 190; }); if (!near) return ui.result("No ship is close enough. They must come within 190 m."); s.crates = s.crates.filter((q) => q !== c); s.coins += c.coins; ui.sound.coin(); ui.say(`Your crew pulled in crates worth ${num(c.coins)} coins`); done(); }
ui.step = (s, dt) => {
  for (const [what, b, n, g] of S.step(s, dt)) {
    if (what === "found") { ui.sound.win(); ui.say(`You discovered ${isle[b.at].name}. You receive ${num(n)} coins.`, 5000); } if (what === "port" && !b.plan) { ui.sound.coin(); ui.say(`The ${b.name} has reached ${name(b.at)}`); if (!ui.open && !W.ride) { selected = s.ships.indexOf(b); } }
    if (what === "storm") { ui.sound.warn(); ui.say("A storm is building. Ships inside it are slow and lose cargo.", 5000); ui.sound.wind(0.7); } if (what === "calm") { ui.say("The storm has passed"); ui.sound.wind(0.28); } if (what === "lost") ui.say(`The ${b.name} lost ${n} ${S.GOODS[g].name.toLowerCase()} in the storm`);
  }
  dress(s); if (ui.open === "ship" && ui.spot && !ui.spot.at) { const p = document.querySelector("#panel p"); if (p) p.textContent = `${S.SHIPS[ui.spot.kind].name}. ${about(s, ui.spot)}.`; }
};
ui.hud = (s) => {
  const auto = s.ships.reduce((n, b) => n + S.earns(s, b), 0); text("coins", num(s.coins)); text("coinsMore", auto ? `${signed(auto)}/min` : ""); text("fleet", num(s.ships.length)); const idle = s.ships.filter((b) => b.at && !b.plan).length; text("fleetMore", idle ? `${idle} in port` : "all at sea"); text("wind", "Wind"); text("windMore", ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"][((Math.round(s.wind / 0.7854) % 8) + 8) % 8]);
  const list = ISLES.map((p) => { const T = S.TRADE[p.id], q = s.isles[p.id]; return { id: p.id, name: name(p.id), sub: q.known ? `Sells ${goods(T.sells)}` : "Send a ship", look: ui.open === "isle" && ui.spot === p.id ? "on" : q.known ? "" : "quiet", at: [p.shelf[0], p.y + 24, p.shelf[1]], tap: () => openIsle(p.id) }; });
  s.ships.forEach((b, i) => list.push({ id: `ship${i}`, name: b.name, sub: b.at ? (b.plan ? "Loading" : "In port") : `${name(b.to)}, ${left(s, b)} s`, look: ui.open === "ship" && ui.spot === b ? "on" : b.at && !b.plan ? "hot" : "", at: () => { const c = courses.get(b) ?? S.place(b); return [c.x, LONG[b.kind] * 1.55 + 2, c.z]; }, tap: () => (b.at && !b.plan ? ((selected = i), openIsle(b.at)) : ui.show("ship", b)) }));
  for (const c of s.crates) list.push({ id: `crate${c.id}`, name: "Drifting crates", sub: "Tap to collect", look: "hot", at: [c.x, 5, c.z], tap: () => collect(c) }); if (s.storm) list.push({ id: "storm", name: "Storm", sub: "Slow and dangerous", look: "warn", at: () => [ui.state.storm?.x ?? 0, 52, ui.state.storm?.z ?? 0], tap: () => goTo(s.storm, 300) }); ui.labels(list);
};
ui.away = (s, seconds) => { const g = S.away(s, seconds); return { text: g.busy ? "Your ships kept trading." : "Your ships waited in port. Give them a route and they will trade while you are away.", rows: [["Coins", signed(g.coins)], ["Ships trading on their own", num(g.busy)]] }; };

/* the sea */
ui.draw = (s, dt, playing) => {
  const now = W.clock(), icon = document.getElementById("windIcon"); if (icon) icon.style.transform = `rotate(${(s.wind + Math.PI / 2 + W.view.yaw) * 57.3}deg)`; for (const k in fleets) fleets[k].begin(); const slot = {};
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
  { let n = 0; const o = new W.THREE.Object3D(); for (const p of ISLES) if (s.isles[p.id].light) { const [x, y, z] = lightSpot(p); o.position.set(x, y + 20.8, z); o.rotation.set(0.03, now * 0.5 + n, 0, "YXZ"); o.updateMatrix(); beams.setMatrixAt(n++, o.matrix); } beams.count = n; beams.instanceMatrix.needsUpdate = true; beams.material.opacity = W.night.value * 0.16; beams.visible = n > 0 && W.night.value > 0.02; }
};
ui.start();
