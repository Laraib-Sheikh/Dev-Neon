// Duck Parade — lead lost ducklings across busy roads to the pond. By Dev Neon.
import { createGame, box, tube, cone, ball, shape, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const CELL = 1.7, SIDE = 4; // columns run from -SIDE to SIDE
const HOP = 0.13, SPAN = 34, POND = 9; // seconds per hop, length of a road, rows between ponds
const s = { col: 0, row: 0, from: null, hop: 1, face: 0, lives: 3, safe: 0, rows: new Map(), last: 0, path: 0, trail: [], ducks: [], waiting: [], saved: 0, back: 0, far: 0, eye: 0, pan: 0 };

const duckling = shape([ball(0.32, 1), "#ffd83d", [0, 0.32, 0.05], [0, 0, 0], [1, 0.85, 1.15]], [ball(0.23, 1), "#ffe15e", [0, 0.68, -0.17]], [cone(0.09, 0.2, 4), "#ff8b2b", [0, 0.65, -0.44], [-Math.PI / 2, 0, 0]],
  [ball(0.04, 0), "#22201f", [-0.13, 0.75, -0.34]], [ball(0.04, 0), "#22201f", [0.13, 0.75, -0.34]], [cone(0.12, 0.25, 4), "#f5c62c", [0, 0.42, 0.42], [1.1, 0, 0]]);
const mother = shape([ball(0.52, 1), "#ffffff", [0, 0.55, 0.05], [0, 0, 0], [1, 0.85, 1.25]], [tube(0.2, 0.26, 0.5, 7), "#ffffff", [0, 0.98, -0.34]], [ball(0.31, 1), "#ffffff", [0, 1.32, -0.38]], [cone(0.13, 0.32, 4), "#ff8b2b", [0, 1.28, -0.76], [-Math.PI / 2, 0, 0]],
  [ball(0.055, 0), "#22201f", [-0.18, 1.4, -0.6]], [ball(0.055, 0), "#22201f", [0.18, 1.4, -0.6]], [tube(0.29, 0.29, 0.13, 8), "#e5484d", [0, 1.04, -0.35]], [cone(0.2, 0.4, 4), "#e9edf2", [0, 0.72, 0.68], [1.1, 0, 0]],
  [ball(0.3, 0), "#e9edf2", [-0.45, 0.6, 0.12], [0, 0, 0], [0.4, 0.7, 1.2]], [ball(0.3, 0), "#e9edf2", [0.45, 0.6, 0.12], [0, 0, 0], [0.4, 0.7, 1.2]]);
const wheels = (x, z) => [-x, x].flatMap((a) => [-z, z].map((b) => [tube(0.27, 0.27, 0.2, 9), "#26242e", [a, 0.27, b], [Math.PI / 2, 0, 0]]));
// Cars point along +x.
const car = (color) => [shape([box(2.2, 0.5, 1.05), color, [0, 0.5, 0]], [box(1.2, 0.42, 0.92), "#cdeefc", [-0.1, 0.94, 0]], [box(1.15, 0.1, 0.95), color, [-0.1, 1.18, 0]], [box(0.08, 0.16, 0.8), "#fff6c4", [1.11, 0.55, 0]], [box(0.08, 0.14, 0.8), "#c22f35", [-1.11, 0.55, 0]], ...wheels(0.68, 0.5)), 1.1];
const VEHICLES = [car("#e5484d"), car("#3d8bfd"), car("#ff9f1c"), car("#8e5bd6"),
  [shape([box(3.1, 1.35, 1.15), "#ffc93c", [0, 1.02, 0]], [box(2.6, 0.45, 1.18), "#cdeefc", [-0.1, 1.3, 0]], [box(0.06, 0.6, 1), "#cdeefc", [1.55, 1.2, 0]], [box(3.14, 0.12, 1.18), "#35313f", [0, 0.72, 0]], ...wheels(1, 0.52)), 1.55],
  [shape([box(1, 1.1, 1.1), "#2fae8f", [1.15, 0.9, 0]], [box(0.06, 0.45, 0.9), "#cdeefc", [1.66, 1.1, 0]], [box(2.3, 1.5, 1.15), "#fff3dc", [-0.6, 1.12, 0]], ...wheels(1.1, 0.52)), 1.75]];
const bushes = [
  shape([ball(0.68, 1), "#4f9e4a", [0, 0.55, 0]], [ball(0.42, 1), "#66b85a", [0.4, 0.4, 0.3]], [ball(0.1, 0), "#ff6b8b", [0.2, 1.1, 0.32]], [ball(0.1, 0), "#ff6b8b", [-0.35, 0.85, 0.45]]),
  shape([tube(0.17, 0.24, 1, 6), "#8a5a37", [0, 0.5, 0]], [cone(0.85, 1.4, 7), "#3f8f4f", [0, 1.5, 0]], [cone(0.62, 1.2, 7), "#52a65c", [0, 2.2, 0]]),
  shape([ball(0.62, 0), "#9aa4ad", [0, 0.35, 0], [0.3, 0.5, 0], [1.1, 0.8, 1]], [ball(0.3, 0), "#b4bdc5", [0.45, 0.2, 0.35]]),
];
const lily = shape([tube(0.62, 0.62, 0.08, 9), "#4fae5b", [0, 0.06, 0]], [cone(0.2, 0.3, 6), "#ff9ec4", [0.1, 0.22, 0]]);
const parts = {};

const g = createGame({
  id: "duck-parade", title: "Duck Parade", state: s,
  text: "Lost ducklings are waiting between the roads. Pick them up, keep the line away from the cars and lead everyone to the pond.",
  controls: ["Move: arrows or W A S D. Space hops forward.", "Tap to hop forward. Swipe to go another way."],
  accent: "#ffd83d", ink: "#1f3b2c", sky: ["#58a9e8", "#d9f3d0"], fog: [34, 75], fov: 38, wide: 33, shadow: 18, sun: [-9, 24, 10], tap: true,

  start() {
    Object.assign(s, { col: 0, row: 0, from: { x: 0, z: 0 }, hop: 1, face: 0, lives: 3, safe: 0, rows: new Map(), last: -6, path: 0, trail: [], ducks: [], waiting: [], saved: 0, back: 0, far: 0, eye: 0, pan: 0, next: null });
    parts.mother = g.add(mother);
    while (s.last < 24) addRow();
    g.lives(3, 3);
    status();
  },

  update(dt, playing) {
    s.safe -= dt;
    for (const r of s.rows.values()) for (const c of r.cars) {
      c.x += r.speed * dt;
      if (Math.abs(c.x) > SPAN / 2) c.x -= Math.sign(c.x) * SPAN;
      c.body.position.x = c.x;
    }
    // The mother hops from cell to cell, and every duckling takes the place of the one in front.
    if (s.hop < 1) {
      s.hop = Math.min(1, s.hop + dt / HOP);
      if (s.hop === 1) arrive(playing);
    } else if (s.next && playing) { const w = s.next; s.next = null; step(w); }
    const lift = Math.sin(s.hop * Math.PI) * 0.55, x = mix(s.from.x, s.col * CELL, s.hop), z = mix(s.from.z, -s.row * CELL, s.hop);
    parts.mother.position.set(x, lift + (atPond(s.row) ? -0.18 : 0), z);
    parts.mother.rotation.y += turnTo(parts.mother.rotation.y, s.face) * ease(18, dt);
    parts.mother.visible = !(s.safe > 0 && playing && Math.floor(g.clock * 12) % 2);
    s.ducks.forEach((d, i) => {
      const at = s.trail[i], was = s.trail[i + 1] ?? at;
      if (!at) return;
      const k = clamp(s.hop * 1.25 - i * 0.05, 0, 1);
      d.x = mix(was.col, at.col, k) * CELL; d.z = -mix(was.row, at.row, k) * CELL; d.row = k > 0.5 ? at.row : was.row;
      d.body.position.set(d.x, Math.sin(k * Math.PI) * 0.4 + Math.abs(Math.sin(g.clock * 7 + i)) * 0.05, d.z);
      if (at.col !== was.col || at.row !== was.row) d.body.rotation.y += turnTo(d.body.rotation.y, Math.atan2(was.col - at.col, at.row - was.row)) * ease(14, dt);
    });
    for (const w of s.waiting) { w.body.position.y = Math.abs(Math.sin(g.clock * 5 + w.col)) * 0.28; w.body.rotation.y = Math.sin(g.clock * 2 + w.row) * 0.7; }
    for (const l of [...parts.leaving ?? []]) {
      l.t += dt;
      l.body.position.x += l.vx * dt; l.body.position.y += (l.pond ? 0 : 5) * dt; l.body.position.z += l.vz * dt;
      l.body.rotation.y += dt * (l.pond ? 1 : 9);
      if (l.t > (l.pond ? 9 : 2)) { g.world.remove(l.body); parts.leaving.splice(parts.leaving.indexOf(l), 1); }
    }
    if (playing) traffic(x, z);

    s.eye += (Math.max(s.row, 0) * CELL - s.eye) * ease(4.5, dt);
    s.pan += (x * 0.55 - s.pan) * ease(4, dt);
    if (g.playing) g.look(s.pan + 3.4, 16.5, -s.eye + 11.5, s.pan, 0, -s.eye - 3.4);
    else g.look(Math.sin(g.clock * 0.2) * 3 + 5, 9, -s.eye + 12, 0, 0, -s.eye - 5);
    g.focus.set(0, 0, -s.eye - 4);
  },

  press() { step("up"); },
  swipe(way) { step(way); },
});

const atPond = (row) => s.rows.get(row)?.kind === "pond";
const turnTo = (from, to) => ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
const status = () => g.sub(s.ducks.length ? `${s.ducks.length} following` : `Best ${g.best}`);

/* ---------- the way ahead ---------- */
function addRow() {
  const row = ++s.last, hard = clamp(row / 110, 0, 1), before = s.rows.get(row - 1)?.kind;
  const kind = row > 0 && row % POND === 0 ? "pond" : row < 2 || before === "pond" || row % POND === POND - 4 ? "grass" : Math.random() < mix(0.66, 0.86, hard) ? "road" : "grass";
  const r = { kind, row, cars: [], blocked: new Set(), speed: 0, bodies: [] }, z = -row * CELL;
  const put = (geometry, x, y, zz = z) => { const m = g.add(geometry, x, y, zz); r.bodies.push(m); return m; };
  const color = { grass: row % 2 ? "#8fce6b" : "#86c663", road: "#5a5966", pond: "#4bb8e0" }[kind];
  const ground = put(shape([box(46, 1, CELL), color]), 0, kind === "grass" ? -0.5 : -0.56); // roads and ponds sit a little lower
  ground.castShadow = false;
  s.rows.set(row, r);

  if (kind === "road") {
    if (before === "road") for (let x = -21; x <= 21; x += 3) { const m = put(shape([box(1.3, 0.02, 0.12), "#f2efe2"]), x, -0.04, z + CELL / 2); m.castShadow = false; }
    r.speed = mix(2.6, 5.4, hard) * between(0.8, 1.35) * pick([-1, 1]);
    const count = Math.round(mix(2, 4, hard) + Math.random()), start = Math.random() * SPAN;
    for (let i = 0; i < count; i++) {
      const [geometry, half] = pick(VEHICLES), x = ((start + (i * SPAN) / count + between(-1.5, 1.5)) % SPAN) - SPAN / 2, body = put(geometry, x, 0);
      body.rotation.y = r.speed > 0 ? 0 : Math.PI;
      r.cars.push({ x, half, body });
    }
  } else if (kind === "pond") {
    for (let i = 0; i < 7; i++) { const x = (i < 4 ? -1 : 1) * between(5.4, 13) * 1.2; put(lily, x, -0.06, z + between(-0.4, 0.4)).rotation.y = Math.random() * TAU; }
    for (const side of [-1, 1]) put(sign, side * (SIDE + 1.3) * CELL, 0, z + 0.4);
  } else {
    // A clear path always leads on: nothing grows on it, or between its old and new column.
    const old = s.path;
    s.path = clamp(old + Math.floor(between(-2, 3)), -SIDE, SIDE);
    const low = Math.min(old, s.path), high = Math.max(old, s.path);
    const wild = row < 1 ? 0 : 3;
    for (let i = 0; i < wild; i++) {
      const c = Math.floor(between(-SIDE, SIDE + 1));
      if (c < low || c > high) r.blocked.add(c);
    }
    if (row >= 2 && Math.random() < 0.85) {
      const col = clamp(s.path + pick([-1, 0, 1]), -SIDE, SIDE);
      r.blocked.delete(col);
      s.waiting.push({ col, row, body: g.add(duckling, col * CELL, 0, z) });
    }
    for (const c of r.blocked) put(pick(bushes), c * CELL, 0).rotation.y = Math.random() * TAU;
    for (const side of [-1, 1]) for (let c = SIDE + 1; c < 12; c += 1 + Math.floor(Math.random() * 2)) put(pick(bushes), side * c * CELL, 0).rotation.y = Math.random() * TAU;
  }
}
const sign = shape([tube(0.08, 0.08, 1.4, 5), "#8a5a37", [0, 0.7, 0]], [box(1.3, 0.7, 0.12), "#fff3dc", [0, 1.5, 0]], [ball(0.2, 1), "#ffd83d", [-0.12, 1.45, 0.08], [0, 0, 0], [1.2, 0.8, 0.5]], [ball(0.13, 1), "#ffd83d", [0.16, 1.63, 0.08], [0, 0, 0], [1, 1, 0.5]]);

/* ---------- moving ---------- */
const WAY = { up: [0, 1, 0], down: [0, -1, Math.PI], left: [-1, 0, Math.PI / 2], right: [1, 0, -Math.PI / 2] };
function step(way) {
  if (!g.playing) return;
  if (s.hop < 1) { s.next = way; return; } // remember one quick press
  const [dx, dy, face] = WAY[way], col = s.col + dx, row = s.row + dy;
  s.face = face;
  if (Math.abs(col) > SIDE || row < Math.max(s.far - 5, 0) || s.rows.get(row)?.blocked.has(col)) return g.tone(150, 0.07, "triangle", 0.07, 110);
  s.trail.unshift({ col: s.col, row: s.row });
  s.trail.length = Math.min(s.trail.length, 40);
  s.from = { x: s.col * CELL, z: -s.row * CELL };
  s.col = col; s.row = row; s.hop = 0;
  g.tone(300, 0.09, "sine", 0.08, 430);
}

function arrive(playing) {
  s.far = Math.max(s.far, s.row);
  while (s.last < s.row + 24) addRow();
  for (const [row, r] of s.rows) if (row < s.far - 9) { r.bodies.forEach((b) => g.world.remove(b)); s.rows.delete(row); }
  s.waiting = s.waiting.filter((w) => { if (w.row >= s.far - 9 && !w.got) return true; if (!w.got) g.world.remove(w.body); return false; });
  if (!playing) return;
  const found = s.waiting.find((w) => w.col === s.col && w.row === s.row);
  if (found) {
    found.got = true;
    s.waiting.splice(s.waiting.indexOf(found), 1);
    s.ducks.push({ body: found.body, x: found.col * CELL, z: -found.row * CELL, row: found.row });
    while (s.trail.length < s.ducks.length + 1) s.trail.push({ ...(s.trail.at(-1) ?? { col: s.col, row: s.row }) });
    const note = 520 * 2 ** (Math.min(s.ducks.length, 12) / 12);
    g.tone(note, 0.12, "triangle", 0.12, note * 1.3); g.tone(note * 1.5, 0.14, "triangle", 0.1, note * 1.6, 0.09);
    g.burst(found.body.position.x, 0.7, found.body.position.z, ["#ffd83d", "#ffffff"], { count: 8, force: 3 });
    status();
  }
  if (atPond(s.row) && s.ducks.length) deliver();
}

function deliver() {
  const n = s.ducks.length, points = (n * (n + 1)) / 2;
  parts.leaving ??= [];
  s.ducks.forEach((d, i) => {
    d.body.position.set(clamp(s.col * CELL + (i - (n - 1) / 2) * 1.1, -9, 9), -0.12, -s.row * CELL);
    parts.leaving.push({ body: d.body, t: 0, vx: i % 2 ? 0.7 : -0.7, vz: 0, pond: true });
  });
  s.ducks = [];
  s.saved += n;
  g.points(points);
  let text = n === 1 ? "1 duckling home" : `${n} ducklings home +${points}`;
  if (n >= 4 && s.lives < 3) { s.lives++; g.lives(s.lives, 3); text += ", and a life"; }
  g.pop(text);
  g.chime(523, 659, 784, ...(n > 2 ? [1046] : []));
  g.burst(s.col * CELL, 0.6, -s.row * CELL, ["#ffffff", "#bdeaff", "#ffd83d"], { count: 12 + n * 4, force: 6, lift: 9 });
  status();
}

/* ---------- cars ---------- */
const hit = (row, x, room) => { const r = s.rows.get(row); return r?.kind === "road" && r.cars.some((c) => Math.abs(c.x - x) < c.half + room); };
function traffic(x, z) {
  if (s.safe <= 0 && hit(Math.round(-z / CELL), x, 0.28)) return struck(x, z);
  const lost = s.ducks.findIndex((d) => s.safe <= 0 && hit(d.row, d.x, 0.1));
  if (lost < 0) return;
  // Everyone behind the gap flies off too, so a long line is a risk.
  const gone = s.ducks.splice(lost);
  parts.leaving ??= [];
  gone.forEach((d, i) => { parts.leaving.push({ body: d.body, t: 0, vx: (i % 2 ? 1 : -1) * 3, vz: 2 }); g.burst(d.x, 0.6, d.z, ["#ffd83d", "#fff3b0"], { count: 6, force: 3 }); });
  g.pop(gone.length === 1 ? "A duckling flew off" : `${gone.length} ducklings flew off`);
  g.tone(620, 0.3, "triangle", 0.12, 240);
  status();
}
function struck(x, z) {
  s.lives--;
  s.safe = 1.6;
  g.lives(s.lives, 3);
  g.shake(1);
  g.tone(220, 0.35, "sawtooth", 0.1, 70);
  g.burst(x, 0.8, z, ["#ffffff", "#e9edf2"], { count: 22, force: 6, lift: 8, fall: 9 });
  if (s.lives <= 0) return g.end(`You led ${s.saved} ${s.saved === 1 ? "duckling" : "ducklings"} home.`);
  g.pop(s.lives === 1 ? "Last life" : "Watch the cars");
}
g.run();
