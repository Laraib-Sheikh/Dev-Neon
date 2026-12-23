// Marble Tilt — tip the board and roll the marble home. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, star, shape, mesh, scatter, plain, clamp, ease, between, shuffle, TAU } from "../shared/kit3d.js";

const CELL = 2.3, WALL = 0.3, R = 0.42, HOLE = 0.5, PULL = 17, LEAN = 0.2; // LEAN: how far the board tips, in radians
const s = { x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, cols: 4, rows: 5, level: 1, lives: 3, time: 0, walls: [], holes: [], stars: [], goal: null, home: null, fall: 0, won: 0, way: [] };
const board = new THREE.Group(), spin = new THREE.Quaternion(), axis = new THREE.Vector3();

const marbleShape = (() => { // stripes, so you can see it roll
  const g0 = ball(R, 3), p = g0.attributes.position.array, bits = [];
  for (let i = 0; i < p.length; i += 9) {
    const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, piece = new THREE.BufferGeometry();
    piece.setAttribute("position", new THREE.Float32BufferAttribute(p.slice(i, i + 9), 3));
    bits.push([piece, Math.abs(y) < 0.13 ? "#ffffff" : y > 0 ? "#ff4f6d" : "#e0314f"]);
  }
  return shape(...bits);
})();
const starShape = star(0.42, 0.16), starPaint = plain("#ffd23f", { emissive: "#c98a00", side: 2 });
const dark = plain("#160d12"), rim = plain("#8a5230");
const flag = shape([tube(0.05, 0.05, 2.2, 6), "#ffffff", [0, 1.1, 0]], [box(0.95, 0.6, 0.06), "#2fae8f", [0.5, 1.85, 0]], [ball(0.11), "#ffd23f", [0, 2.25, 0]]);
const parts = {};

const g = createGame({
  id: "marble-tilt", title: "Marble Tilt", state: s,
  text: "Tip the wooden board to roll the marble to the flag. Keep it out of the holes and be quick.",
  controls: ["Tip the board: arrows or W A S D.", "Drag anywhere to tip the board."],
  accent: "#ffd23f", ink: "#3a2030", sky: ["#4c8f8a", "#ffe6c4"], fog: [45, 110], fov: 40, wide: 32, shadow: 15, sun: [-8, 24, 8], stick: true,

  start() {
    s.level = 1; s.lives = 3;
    g.lives(3, 3);
    g.world.add(scatter(shape([tube(0.6, 0.8, 5, 6), "#a96e4a", [0, 0, 0]], [ball(2.2, 1), "#6fb08c", [0, 3.6, 0]], [ball(1.5, 1), "#86c49d", [1.4, 2.8, 0.6]]), 22, (i) => { const a = (i / 22) * TAU, r = between(21, 38); return [Math.cos(a) * r, -9, Math.sin(a) * r, a, between(0.8, 1.6)]; }));
    const floor = g.add(shape([tube(70, 70, 1, 24), "#a5cfa0"]), 0, -12.5, 0);
    floor.castShadow = false;
    build();
  },

  update(dt, playing) {
    const h = playing && !s.fall && !s.won ? g.held() : { x: 0, y: 0 };
    s.tx += (h.x - s.tx) * ease(7, dt); s.tz += (-h.y - s.tz) * ease(7, dt);
    if (!playing && !g.playing && !s.fall) { s.tx = Math.sin(g.clock * 0.8) * 0.4; s.tz = Math.cos(g.clock * 0.6) * 0.4; }
    board.rotation.set(s.tz * LEAN, 0, -s.tx * LEAN);

    if (s.won) { // the marble drops into the goal, then the next board comes in
      s.won += dt;
      s.x += (s.goal.x - s.x) * ease(12, dt); s.z += (s.goal.z - s.z) * ease(12, dt);
      if (s.won > 1.1 && playing) { s.won = 0.0001; g.between(() => { s.level++; build(); }); if (s.won === 0.0001) s.won = 0.5; }
    } else if (s.fall) {
      s.fall += dt;
      if (s.fall > 0.9 && playing) again();
    } else if (playing) {
      for (let i = 0; i < 4; i++) roll(dt / 4);
      s.time -= dt;
      g.bar(s.time / s.limit);
      if (s.time <= 0) { g.pop("Out of time"); lose(); }
    }
    const y = s.fall ? R - s.fall * s.fall * 18 : s.won ? R - Math.min(s.won * 1.5, 0.35) : R;
    parts.marble.position.set(s.x, y, s.z);
    const v = Math.hypot(s.vx, s.vz);
    if (v > 0.01 && playing && !s.won) parts.marble.quaternion.premultiply(spin.setFromAxisAngle(axis.set(s.vz / v, 0, -s.vx / v), (v * dt) / R));
    for (const t of s.stars) { t.body.rotation.y += dt * 2.5; t.body.position.y = 0.75 + Math.sin(g.clock * 3 + t.x) * 0.1; }
    parts.flag.rotation.y = Math.sin(g.clock * 3) * 0.25;

    const deep = s.rows * CELL, wide = s.cols * CELL, far = Math.max(deep * 1.32, (wide * 1.65) / Math.min(g.camera.aspect * 1.25, 1)) + 5;
    if (g.playing) g.look(0, far * 0.94, far * 0.42, 0, 0, -deep * 0.05);
    else g.look(Math.sin(g.clock * 0.25) * 6, far * 0.6, far * 0.75, 0, -2.5, 0);
  },
});

/* ---------- a board ---------- */
const spotX = (c) => (c - (s.cols - 1) / 2) * CELL, spotZ = (r) => (r - (s.rows - 1) / 2) * CELL;
function build() {
  const n = s.level;
  s.cols = Math.min(4 + Math.floor(n / 3), 7);
  s.rows = Math.min(5 + Math.floor((n - 1) / 2), 9);
  const { cols, rows } = s, id = (c, r) => r * cols + c, open = new Set(), join = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  // A maze first, so there is always a way. Then some walls come out again.
  const seen = new Set([0]), stack = [[0, 0]], parent = new Map(), WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [c, r] = stack.at(-1), next = shuffle(WAYS).map(([x, y]) => [c + x, r + y]).find(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && !seen.has(id(x, y)));
    if (!next) { stack.pop(); continue; }
    seen.add(id(...next));
    open.add(join(id(c, r), id(...next)));
    parent.set(id(...next), id(c, r));
    stack.push(next);
  }
  const end = id(cols - 1, rows - 1), way = [end];
  while (parent.has(way[0])) way.unshift(parent.get(way[0]));
  const cell = (i) => ({ c: i % cols, r: Math.floor(i / cols), x: spotX(i % cols), z: spotZ(Math.floor(i / cols)) });
  s.way = way.map(cell);
  s.home = cell(0); s.goal = cell(end);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) for (const [x, y] of [[1, 0], [0, 1]]) if (c + x < cols && r + y < rows && Math.random() < 0.22) open.add(join(id(c, r), id(c + x, r + y)));

  // Walls: every closed side of a cell, and the frame.
  const wide = cols * CELL, deep = rows * CELL, wood = [], high = 0.75;
  s.walls = [];
  const wall = (x, z, w, d, color = "#c98650") => { s.walls.push({ x, z, w: w / 2, d: d / 2 }); wood.push([box(w, high, d), color, [x, high / 2, z]]); };
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (c + 1 < cols && !open.has(join(id(c, r), id(c + 1, r)))) wall(spotX(c) + CELL / 2, spotZ(r), WALL, CELL + WALL);
    if (r + 1 < rows && !open.has(join(id(c, r), id(c, r + 1)))) wall(spotX(c), spotZ(r) + CELL / 2, CELL + WALL, WALL);
  }
  for (const side of [-1, 1]) { wall(side * (wide / 2 + 0.25), 0, 0.5, deep + 1, "#8a4f2c"); wall(0, side * (deep / 2 + 0.25), wide + 1, 0.5, "#8a4f2c"); }

  // Holes sit in the outside corner of a bend, or anywhere away from the way to the flag.
  const spots = [];
  s.way.forEach((p, i) => {
    const a = s.way[i - 1], b = s.way[i + 1];
    if (i > 1 && b && (a.c !== b.c && a.r !== b.r)) spots.push({ x: p.x + Math.sign(2 * p.c - a.c - b.c) * 0.58, z: p.z + Math.sign(2 * p.r - a.r - b.r) * 0.58 });
  });
  const used = new Set(way), rest = [];
  for (let i = 1; i < cols * rows; i++) if (!used.has(i)) rest.push(cell(i));
  s.holes = [...shuffle(spots).slice(0, Math.min(1 + Math.floor(n / 2), 7)), ...shuffle(rest).slice(0, Math.min(1 + Math.floor(n / 2), 6))];
  s.stars = shuffle(s.way.slice(1, -1)).slice(0, 3).map((p) => ({ x: p.x, z: p.z }));

  g.world.remove(board);
  board.clear();
  const base = mesh(shape([box(wide + 1, 0.5, deep + 1), "#f0c890", [0, -0.27, 0]], [box(wide + 1.1, 0.7, deep + 1.1), "#7a4526", [0, -0.88, 0]], [tube(0.8, 1.3, 9, 8), "#7a4526", [0, -5.6, 0]], ...wood));
  board.add(base);
  for (const o of s.holes) {
    const edge = mesh(tube(HOLE + 0.09, HOLE + 0.09, 0.02, 24), rim), pit = mesh(tube(HOLE, HOLE, 0.03, 24), dark);
    edge.position.set(o.x, 0, o.z); pit.position.set(o.x, 0.005, o.z);
    edge.castShadow = pit.castShadow = pit.receiveShadow = false;
    board.add(edge, pit);
  }
  const mark = mesh(tube(0.75, 0.75, 0.03, 28), plain("#2fae8f")), inner = mesh(tube(0.5, 0.5, 0.04, 28), plain("#bff3df"));
  mark.position.set(s.goal.x, 0, s.goal.z); inner.position.copy(mark.position);
  parts.flag = mesh(flag);
  parts.flag.position.set(s.goal.x + 0.62, 0, s.goal.z + 0.62);
  parts.marble = mesh(marbleShape);
  board.add(mark, inner, parts.flag, parts.marble);
  for (const t of s.stars) { t.body = mesh(starShape, starPaint); t.body.position.set(t.x, 0.75, t.z); board.add(t.body); }
  g.world.add(board);
  s.limit = 14 + s.way.length * 2.1;
  s.won = 0;
  again();
  g.sub(`Level ${n}`);
}
function again() {
  Object.assign(s, { x: s.home.x, z: s.home.z, vx: 0, vz: 0, tx: 0, tz: 0, fall: 0, time: s.limit });
  parts.marble.quaternion.identity();
  g.bar(1);
}

/* ---------- rolling ---------- */
function roll(dt) {
  s.vx += s.tx * PULL * dt; s.vz += s.tz * PULL * dt;
  const drag = Math.exp(-1.15 * dt);
  s.vx *= drag; s.vz *= drag;
  s.x += s.vx * dt; s.z += s.vz * dt;
  for (const w of s.walls) {
    const nx = clamp(s.x, w.x - w.w, w.x + w.w), nz = clamp(s.z, w.z - w.d, w.z + w.d), dx = s.x - nx, dz = s.z - nz, d = Math.hypot(dx, dz);
    if (d >= R || d === 0) continue;
    const ax = dx / d, az = dz / d, into = s.vx * ax + s.vz * az;
    s.x = nx + ax * R; s.z = nz + az * R;
    if (into >= 0) continue;
    s.vx -= ax * into * 1.35; s.vz -= az * into * 1.35; // a small bounce
    if (into < -2) g.tone(190 - into * 9, 0.06, "triangle", clamp(-into * 0.014, 0.03, 0.12), 130);
  }
  for (const t of s.stars) if (!t.got && Math.hypot(t.x - s.x, t.z - s.z) < 0.85) {
    t.got = true; t.body.visible = false;
    g.points(1);
    g.tone(780, 0.1, "triangle", 0.1); g.tone(1170, 0.25, "triangle", 0.1, 1170, 0.08);
    g.burst(t.x, 1, t.z, ["#ffd23f", "#fff6c9"], { count: 8, force: 3 });
  }
  if (s.holes.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < HOLE - 0.05)) { g.tone(420, 0.5, "sine", 0.13, 70); return lose(); }
  if (Math.hypot(s.goal.x - s.x, s.goal.z - s.z) < 0.55) {
    s.won = 0.01;
    const bonus = 5 + Math.floor(s.time / 5);
    g.points(bonus);
    g.pop(`Home +${bonus}`);
    g.chime(523, 659, 784, 1046);
    g.burst(s.goal.x, 1, s.goal.z, ["#2fae8f", "#ffd23f", "#ffffff", "#ff4f6d"], { count: 30, force: 6, lift: 10 });
  }
}
function lose() {
  if (s.fall || s.won) return;
  s.fall = 0.01;
  s.vx = s.vz = 0;
  s.lives--;
  g.lives(s.lives, 3);
  if (s.lives <= 0) g.end(`You reached level ${s.level}.`, 0.8);
  else if (s.lives === 1) g.pop("Last life");
}
g.run();
