// Torch Maze — find the gems before your torch burns out. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, mesh, scatter, plain, solid, clamp, mix, ease, between, pick, shuffle, TAU } from "../shared/kit3d.js";

const CELL = 2.8, SPEED = 5.6, SIZE = 0.62, BURN = 48;
const s = { level: 1, lives: 3, grid: [], n: 11, x: 0, z: 0, yaw: 0, torch: 1, items: [], ghosts: [], gems: 0, door: null, home: null, safe: 0, leaving: 0 };

const GEMS = ["#ff4f7b", "#3fd0ff", "#8cf05a"];
const gem = GEMS.map((c) => plain(c, { emissive: c, emissiveIntensity: 0.55 }));
const gemShape = new THREE.OctahedronGeometry(0.55, 0);
const hero = {
  body: shape([tube(0.4, 0.62, 1.05, 8), "#4a63c9", [0, 0.72, 0]], [ball(0.42, 2), "#f2c79c", [0, 1.55, 0]], [cone(0.52, 0.95, 8), "#3b4fa8", [0, 2, -0.08], [-0.2, 0, 0]], [box(0.86, 0.12, 0.86), "#ffb52e", [0, 0.62, 0]], [ball(0.06), "#1c1416", [-0.15, 1.56, 0.4]], [ball(0.06), "#1c1416", [0.15, 1.56, 0.4]]),
  torch: shape([tube(0.07, 0.1, 0.9, 6), "#8a5a37", [0, 0, 0]], [tube(0.16, 0.1, 0.22, 6), "#5b3a26", [0, 0.5, 0]]),
};
const flame = mesh(shape([cone(0.2, 0.6, 6), "#ffb020", [0, 0.3, 0]], [cone(0.11, 0.35, 5), "#fff2a8", [0, 0.24, 0.02]]), new THREE.MeshBasicMaterial({ vertexColors: true }));
const ember = shape([cone(0.3, 0.8, 6), "#ff8a1f", [0, 0.5, 0]], [cone(0.18, 0.5, 5), "#ffe27a", [0, 0.42, 0]], [tube(0.4, 0.3, 0.2, 8), "#5b5560", [0, 0.1, 0]]), emberSkin = new THREE.MeshBasicMaterial({ vertexColors: true });
const ghost = shape([ball(0.62, 2), "#dff3ff", [0, 1.15, 0]], [tube(0.62, 0.7, 0.8, 10), "#dff3ff", [0, 0.75, 0]], ...[0, 1, 2, 3, 4].map((i) => [ball(0.2), "#dff3ff", [Math.cos(i * 1.257) * 0.5, 0.35, Math.sin(i * 1.257) * 0.5]]), [ball(0.12), "#20304a", [-0.22, 1.25, 0.55]], [ball(0.12), "#20304a", [0.22, 1.25, 0.55]]);
const ghostSkin = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#5aa8ff", emissiveIntensity: 0.45, transparent: true, opacity: 0.85 });
const pointer = plain("#ffe27a", { emissive: "#ffb020" });
const parts = {};

const g = createGame({
  id: "torch-maze", title: "Torch Maze", state: s,
  text: "Find three gems in a dark maze, then leave through the door. Your torch burns down, so pick up fire bowls, and keep away from the ghosts.",
  controls: ["Walk: arrows or W A S D. The yellow arrow points to what you need next.", "Drag anywhere to walk. The yellow arrow points to what you need next."],
  accent: "#ffb52e", ink: "#120e22", sky: ["#0b0a1c", "#171330"], fog: [18, 38], fov: 46, wide: 34, shadow: 18, sun: [-6, 26, 9], stick: true,

  start() {
    s.level = 1; s.lives = 3;
    g.hemi.intensity = 0.5; g.sun.intensity = 0.35; g.sun.color.set("#8fa0ff");
    dig();
    g.lives(3, 3);
  },

  update(dt, playing) {
    const h = playing ? g.held() : { x: 0, y: 0 };
    s.safe -= dt;
    walk(s, h.x * SPEED * dt, -h.y * SPEED * dt);
    const moving = Math.hypot(h.x, h.y) > 0.1;
    if (moving) { let d = Math.atan2(h.x, -h.y) - s.yaw; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; s.yaw += d * ease(12, dt); }
    if (playing) {
      s.torch -= dt / BURN;
      g.bar(s.torch);
      if (s.torch < 0.25 && !s.warned) { s.warned = true; g.toast("Your torch is burning out", 2); }
      if (s.torch <= 0) hurt("The torch went out");
    } else if (!s.lives) s.torch = Math.max(0.02, s.torch - dt);

    const flick = 1 + Math.sin(g.clock * 17) * 0.05 + Math.sin(g.clock * 29) * 0.04, power = 0.3 + 0.7 * Math.sqrt(clamp(s.torch, 0, 1));
    parts.hero.position.set(s.x, moving ? Math.abs(Math.sin(g.clock * 11)) * 0.14 : 0, s.z);
    parts.hero.rotation.y = s.yaw;
    parts.hero.visible = !(s.safe > 0 && playing && Math.floor(g.clock * 12) % 2);
    parts.fire.scale.setScalar(flick * mix(0.4, 1.3, power));
    parts.light.position.set(s.x, 3.1, s.z + 0.3);
    parts.light.intensity = 95 * power * flick;
    parts.light.distance = mix(5, 19, power);

    for (const i of s.items) {
      i.body.rotation.y += dt * 2;
      i.body.position.y = i.high + Math.sin(g.clock * 3 + i.x) * 0.12;
      if (!i.gone && playing && Math.hypot(i.x - s.x, i.z - s.z) < 1.15) take(i);
    }
    const goal = s.gems < 3 ? s.items.filter((i) => i.gem && !i.gone).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0] : s.door;
    if (goal) { const a = Math.atan2(goal.x - s.x, goal.z - s.z); parts.arrow.position.set(s.x + Math.sin(a) * 1.5, 0.25, s.z + Math.cos(a) * 1.5); parts.arrow.rotation.set(0, a, 0); }
    parts.arrow.visible = playing;
    parts.gate.position.y += ((s.gems >= 3 ? -2.6 : 0) - parts.gate.position.y) * ease(3, dt);
    if (playing && s.gems >= 3 && Math.hypot(s.door.x - s.x, s.door.z - s.z) < 1) leave();

    for (const b of s.ghosts) haunt(b, dt, playing);
    if (g.playing) g.look(s.x, 14.5, s.z + 8, s.x, 0, s.z - 0.3);
    else g.look(s.x + Math.sin(g.clock * 0.25) * 4, 8.5, s.z + 8.5, s.x, 0.2, s.z + 0.9);
    g.focus.set(s.x, 0, s.z);
  },
});

const wall = (c, r) => s.grid[r]?.[c] !== 0, pos = (c) => (c - (s.n - 1) / 2) * CELL, cell = (v) => Math.round(v / CELL + (s.n - 1) / 2);
// Moves something round through the maze and slides it along the walls.
function walk(o, dx, dz) {
  const free = (x, z) => [-SIZE, SIZE].every((a) => [-SIZE, SIZE].every((b) => !wall(cell(x + a), cell(z + b))));
  if (free(o.x + dx, o.z)) o.x += dx;
  else if (dx && Math.abs(dz) < 0.01) { const m = pos(cell(o.z)) - o.z, k = clamp(m, -Math.abs(dx), Math.abs(dx)); if (!wall(cell(o.x) + Math.sign(dx), cell(o.z)) && free(o.x, o.z + k)) o.z += k; } // helps round corners
  if (free(o.x, o.z + dz)) o.z += dz;
  else if (dz && Math.abs(dx) < 0.01) { const m = pos(cell(o.x)) - o.x, k = clamp(m, -Math.abs(dz), Math.abs(dz)); if (!wall(cell(o.x), cell(o.z) + Math.sign(dz)) && free(o.x + k, o.z)) o.x += k; }
}

function dig() {
  g.world.clear();
  const n = (s.n = Math.min(9 + s.level * 2, 19)), grid = (s.grid = Array.from({ length: n }, () => Array(n).fill(1)));
  const steps = [[2, 0], [-2, 0], [0, 2], [0, -2]], stack = [[1, 1]];
  grid[1][1] = 0;
  while (stack.length) {
    const [c, r] = stack[stack.length - 1], next = shuffle(steps).find(([a, b]) => grid[r + b]?.[c + a] === 1 && r + b > 0 && c + a > 0 && r + b < n - 1 && c + a < n - 1);
    if (!next) { stack.pop(); continue; }
    grid[r + next[1] / 2][c + next[0] / 2] = 0;
    grid[r + next[1]][c + next[0]] = 0;
    stack.push([c + next[0], r + next[1]]);
  }
  // Open some extra walls, so there is more than one way round a ghost.
  for (let i = 0; i < n * 1.6; i++) {
    const c = 1 + Math.floor(Math.random() * (n - 2)), r = 1 + Math.floor(Math.random() * (n - 2));
    if (grid[r][c] && ((!grid[r][c - 1] && !grid[r][c + 1] && grid[r - 1][c] && grid[r + 1][c]) || (!grid[r - 1][c] && !grid[r + 1][c] && grid[r][c - 1] && grid[r][c + 1]))) grid[r][c] = 0;
  }
  const walls = [], rooms = [];
  grid.forEach((row, r) => row.forEach((w, c) => (w ? walls : rooms).push([c, r])));
  g.add(shape([box(n * CELL, 0.4, n * CELL), "#5c5470", [0, -0.2, 0]]));
  g.world.add(scatter(shape([box(CELL * 0.98, 0.06, CELL * 0.98), "#7a6f8f"], [box(CELL * 0.4, 0.07, CELL * 0.4), "#6d6283", [0.4, 0, -0.4]]), rooms.length, (i) => [pos(rooms[i][0]), 0, pos(rooms[i][1])]));
  g.world.add(scatter(shape([box(CELL, 1.1, CELL), "#6a5fa0", [0, 0.55, 0]], [box(CELL * 0.94, 0.24, CELL * 0.94), "#8a7fc4", [0, 1.15, 0]], [box(CELL * 1.02, 0.16, CELL * 1.02), "#554b86", [0, 0.6, 0]]), walls.length, (i) => [pos(walls[i][0]), 0, pos(walls[i][1])]));

  s.x = pos(1); s.z = pos(1); s.home = [s.x, s.z];
  const far = rooms.filter(([c, r]) => c % 2 && r % 2 && c + r > 5), way = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const exit = [n - 2, n - 2], spots = shuffle(far.filter((q) => way(q, exit) > 2));
  const gems = [];
  for (const q of spots) if (gems.length < 3 && gems.every((p) => way(p, q) > n * 0.33)) gems.push(q);
  for (const q of spots) if (gems.length < 3 && !gems.includes(q)) gems.push(q);
  s.items = gems.map(([c, r], i) => ({ gem: true, x: pos(c), z: pos(r), high: 1, body: g.add(gemShape, pos(c), 1, pos(r), gem[i]) }));
  for (const [c, r] of spots.filter((q) => !gems.includes(q)).slice(0, 2 + Math.ceil(s.level * 1.3))) s.items.push({ x: pos(c), z: pos(r), high: 0.1, body: g.add(ember, pos(c), 0.1, pos(r), emberSkin) });
  s.door = { x: pos(exit[0]), z: pos(exit[1]) };
  g.add(shape([box(2.2, 0.1, 2.2), "#ffd76a", [0, 0.03, 0]], [box(1.7, 0.12, 1.7), "#fff2c4", [0, 0.03, 0]]), s.door.x, 0, s.door.z, new THREE.MeshBasicMaterial({ vertexColors: true }));
  parts.gate = g.add(shape(...[-0.9, -0.45, 0, 0.45, 0.9].flatMap((v) => [[tube(0.08, 0.08, 2, 5), "#c9b46a", [v, 1, -1]], [tube(0.08, 0.08, 2, 5), "#c9b46a", [v, 1, 1]], [tube(0.08, 0.08, 2, 5), "#c9b46a", [-1, 1, v]], [tube(0.08, 0.08, 2, 5), "#c9b46a", [1, 1, v]]])), s.door.x, 0, s.door.z);
  const dark = rooms.filter(([c, r]) => c % 2 && r % 2 && c + r > n * 0.7);
  s.ghosts = shuffle(dark).slice(0, Math.min(1 + Math.floor(s.level * 0.8), 5)).map(([c, r]) => ({ c, r, x: pos(c), z: pos(r), tc: c, tr: r, dir: [0, 0], angry: 0, body: g.add(ghost, 0, 0, 0, ghostSkin) }));

  parts.hero = g.add(hero.body);
  const arm = mesh(hero.torch);
  arm.position.set(0.62, 1.15, 0.25);
  parts.fire = flame;
  flame.castShadow = false;
  flame.position.set(0, 0.55, 0);
  arm.add(flame);
  parts.hero.add(arm);
  parts.light = new THREE.PointLight("#ffb765", 150, 18, 1.7);
  g.world.add(parts.light);
  parts.arrow = g.add(shape([box(0.5, 0.08, 0.5), "#ffe27a", [0, 0, 0.1], [0, Math.PI / 4, 0]], [box(0.24, 0.08, 0.5), "#ffe27a", [0, 0, -0.35]]), 0, 0, 0, pointer);
  Object.assign(s, { torch: 1, gems: 0, warned: false, safe: 1.5 });
  g.task(`Level ${s.level}`, "0 of 3 gems");
}

function take(i) {
  i.gone = true; i.body.visible = false;
  if (!i.gem) {
    s.torch = Math.min(1, s.torch + 0.45); s.warned = false;
    g.pop("More light"); g.tone(220, 0.35, "triangle", 0.12, 440);
    return g.burst(i.x, 1, i.z, ["#ff8a1f", "#ffe27a"]);
  }
  s.gems++;
  g.points(3);
  g.task(`Level ${s.level}`, s.gems < 3 ? `${s.gems} of 3 gems` : "Go to the door");
  g.pop(s.gems < 3 ? "Gem +3" : "The door is open");
  g.chime(523, 659, 784);
  g.burst(i.x, 1.2, i.z, ["#ffffff", ...GEMS]);
}
function haunt(b, dt, playing) {
  const c = cell(s.x), r = cell(s.z), tx = pos(b.tc), tz = pos(b.tr), d = Math.hypot(tx - b.x, tz - b.z), pace = (b.angry > 0 ? 3.5 : 2.3) + Math.min(s.level * 0.12, 0.9);
  b.angry -= dt;
  if (d < 0.05) { // at the middle of a tile: choose where to go
    b.c = b.tc; b.r = b.tr;
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, e]) => !wall(b.c + a, b.r + e));
    let way = null;
    if (playing && s.safe <= 0) for (const [a, e] of ways) for (let k = 1; k < 6 && !wall(b.c + a * k, b.r + e * k); k++) if (b.c + a * k === c && b.r + e * k === r) way = [a, e]; // sees you
    if (way && b.angry <= 0) g.tone(500, 0.4, "sine", 0.06, 260);
    if (way) b.angry = 1.5;
    b.dir = way ?? pick(ways.length > 1 ? ways.filter(([a, e]) => a !== -b.dir[0] || e !== -b.dir[1]) : ways);
    b.tc = b.c + b.dir[0]; b.tr = b.r + b.dir[1];
  } else { const k = Math.min((pace * dt) / d, 1); b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; }
  b.body.position.set(b.x, 0.25 + Math.sin(g.clock * 2.5 + b.c) * 0.15, b.z);
  b.body.rotation.y = Math.atan2(b.dir[0], b.dir[1]);
  if (playing && s.safe <= 0 && Math.hypot(b.x - s.x, b.z - s.z) < 1.1) hurt("A ghost got you");
}
function hurt(text) {
  s.lives--;
  g.lives(s.lives, 3);
  g.shake();
  g.tone(240, 0.5, "sawtooth", 0.09, 60);
  g.burst(s.x, 1.2, s.z, ["#dff3ff", "#ffb52e"], { count: 18 });
  if (s.lives <= 0) return g.end(`You reached level ${s.level} of the maze.`, 1.5);
  g.pop(text);
  [s.x, s.z] = s.home;
  s.safe = 2.5; s.torch = Math.max(s.torch, 0.7); s.warned = false;
}
function leave() {
  g.points(10);
  g.pop("Out of the maze +10");
  g.chime(523, 659, 784, 1046, 1318);
  g.between(() => { s.level++; dig(); });
}
g.run();
