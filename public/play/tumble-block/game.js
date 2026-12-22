// Tumble Block — roll a tall block into the hole. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, mesh, plain, clamp, mix, ease, between, pick, shuffle, load, save, TAU } from "../shared/kit3d.js";

const SAVE = "tumble-block:level", TURN = 0.17;
const s = { level: 1, cells: new Map(), at: null, goal: null, from: null, moves: 0, best: 0, roll: null, fall: 0, win: 0, size: 6, mid: [0, 0], queue: null };

// The block is { x, z, lie }: lie 0 stands on one tile, 1 covers x and x + 1, 2 covers z and z + 1.
const WAYS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function roll({ x, z, lie }, [dx, dz]) {
  if (lie === 0) return dx ? { x: dx > 0 ? x + 1 : x - 2, z, lie: 1 } : { x, z: dz > 0 ? z + 1 : z - 2, lie: 2 };
  if (lie === 1) return dx ? { x: dx > 0 ? x + 2 : x - 1, z, lie: 0 } : { x, z: z + dz, lie: 1 };
  return dz ? { x, z: dz > 0 ? z + 2 : z - 1, lie: 0 } : { x: x + dx, z, lie: 2 };
}
const tiles = ({ x, z, lie }) => [`${x},${z}`, ...(lie === 1 ? [`${x + 1},${z}`] : lie === 2 ? [`${x},${z + 1}`] : [])];
const centre = ({ x, z, lie }) => [x + (lie === 1 ? 0.5 : 0), lie ? 0.5 : 1, z + (lie === 2 ? 0.5 : 0)];
const name = (b) => `${b.x},${b.z},${b.lie}`;

// Fewest moves from the start to the hole, or 0 if there is no way. Also returns the route.
function solve(floor, from, goal) {
  const seen = new Map([[name(from), null]]), list = [from];
  for (const b of list) {
    if (!b.lie && b.x === goal.x && b.z === goal.z) { const way = []; let q = seen.get(name(b)); while (q) { way.unshift(q.way); q = seen.get(q.key); } return way; }
    for (const way in WAYS) {
      const n = roll(b, WAYS[way]), k = name(n);
      if (!seen.has(k) && tiles(n).every((t) => floor.has(t))) { seen.set(k, { way, key: name(b) }); list.push(n); }
    }
  }
  return [];
}
// Rolls a block at random and lays a tile wherever it has been, so every level can be solved.
function invent(level) {
  const target = Math.min(4 + Math.floor(level * 0.9), 20), wide = Math.min(6 + Math.floor(level / 2), 11), deep = Math.min(5 + Math.floor(level / 3), 8);
  let best = null;
  for (let n = 0; n < 220; n++) {
    const from = { x: Math.floor(Math.random() * wide), z: Math.floor(Math.random() * deep), lie: 0 }, floor = new Set(tiles(from));
    let b = from, last = null, steps = target + 2 + Math.floor(Math.random() * target);
    while (steps-- > 0 || b.lie) {
      const ways = Object.keys(WAYS).filter((w) => tiles(roll(b, WAYS[w])).every((t) => { const [x, z] = t.split(",").map(Number); return x >= 0 && z >= 0 && x < wide && z < deep; }));
      const way = last && ways.includes(last) && Math.random() < 0.35 ? last : pick(ways);
      b = roll(b, WAYS[way]); last = way;
      for (const t of tiles(b)) floor.add(t);
      if (steps < -40) break;
    }
    if (b.lie || (b.x === from.x && b.z === from.z)) continue;
    const goal = { x: b.x, z: b.z }, way = solve(floor, from, goal), off = Math.abs(way.length - target);
    if (way.length && (!best || off < best.off)) best = { floor, from, goal, way, off };
    if (best?.off === 0) break;
  }
  return best;
}

const PALETTES = [["#5cc8b8", "#46b3a4", "#ff7043"], ["#f2b84b", "#e3a337", "#4a6fe0"], ["#e98bb0", "#d9749c", "#2f9e8f"], ["#8f9ff0", "#7a8ae0", "#ffb02e"], ["#a5cf6b", "#90bd55", "#d1458a"]];
const parts = {};

const g = createGame({
  id: "tumble-block", title: "Tumble Block", state: s,
  text: "Roll the tall block across the tiles and drop it into the hole. It must stand upright on the hole to fall through. No timer, just think.",
  controls: ["Roll: arrows or W A S D. Start the level again: R.", "Swipe to roll the block."],
  accent: "#ffb02e", ink: "#22304f", sky: ["#6fa8dc", "#fbe6d4"], fog: [50, 120], fov: 36, wide: 30, shadow: 13, sun: [-9, 24, 12],

  start() { s.level = Math.max(1, Number(load(SAVE)) || 1); build(); },

  update(dt, playing) {
    if (s.roll) {
      s.roll.t = Math.min(s.roll.t + dt / TURN, 1);
      pose(s.roll, s.roll.t);
      if (s.roll.t >= 1) landed(playing);
    } else if (s.win) {
      s.win += dt;
      parts.block.position.y -= dt * (s.win - 0.1) * 26;
      if (s.win > 1.1) { s.win = 0; parts.block.visible = false; if (playing) g.between(() => { s.level++; save(SAVE, s.level); build(); }); }
    } else if (s.fall) {
      s.fall += dt;
      parts.block.position.y -= dt * s.fall * 24;
      parts.block.rotateX(dt * 3);
      if (s.fall > 0.9) { s.fall = 0; reset(); }
    } else if (!playing && Math.random() < dt * 1.2) { // the title screen plays by itself
      const way = solve(s.cells, s.at, s.goal)[0];
      if (way && s.moves < s.best - 1) go(way); else reset();
    }
    s.cells.forEach((c, k) => { c.rise = Math.min(c.rise + dt * 1.6, 1); const e = 1 - (1 - clamp(c.rise, 0, 1)) ** 3; c.body.position.y = mix(-9, -0.2, e) + (s.pressed?.includes(k) ? -0.05 : 0); });
    parts.block.visible = parts.block.visible && s.ready <= 0;
    if (s.ready > 0 && (s.ready -= dt) <= 0) parts.block.visible = true;
    parts.ring.material.emissiveIntensity = 0.35 + Math.sin(g.clock * 3) * 0.25;
    const d = Math.max((s.wide + 1.5) / (g.tall ? 6 : 11), (s.deep + 2) / (g.tall ? 11 : 7), 0.55), sway = g.playing ? 0 : Math.sin(g.clock * 0.3) * 4;
    g.look(s.mid[0] - 3.5 * d + sway, 13 * d, s.mid[1] + 12.5 * d, s.mid[0], 0, s.mid[1] + (g.playing ? -0.3 : 1.6) * d);
    g.focus.set(s.mid[0], 0, s.mid[1]);
  },

  swipe: go,
  key(code) { if (code === "KeyR") reset(); },
});

function build() {
  g.world.clear();
  const made = invent(s.level), [a, b, c] = PALETTES[(s.level - 1) % PALETTES.length];
  s.goal = made.goal; s.from = made.from; s.best = made.way.length;
  const tile = [a, b].map((t) => shape([box(0.96, 0.4, 0.96), t, [0, 0, 0]], [box(0.8, 0.02, 0.8), "#ffffff", [0, 0.2, 0], [0, 0, 0], [1, 0.1, 1]], [box(0.79, 0.03, 0.79), t, [0, 0.2, 0]]));
  s.cells = new Map();
  const xs = [], zs = [];
  for (const k of made.floor) {
    const [x, z] = k.split(",").map(Number), hole = x === s.goal.x && z === s.goal.z;
    xs.push(x); zs.push(z);
    const body = g.add(tile[(x + z) % 2], x, -9, z);
    body.visible = !hole;
    s.cells.set(k, { body, rise: -Math.random() * 0.35 - (x + z) * 0.03 });
  }
  const min = Math.min, max = Math.max;
  s.wide = max(...xs) - min(...xs) + 1; s.deep = max(...zs) - min(...zs) + 1;
  s.mid = [(max(...xs) + min(...xs)) / 2, (max(...zs) + min(...zs)) / 2];
  parts.ring = g.add(shape(...[[0, -0.46, 1, 0.08], [0, 0.46, 1, 0.08], [-0.46, 0, 0.08, 1], [0.46, 0, 0.08, 1]].map(([x, z, w, d]) => [box(w, 0.42, d), "#ffd76a", [x, 0, z]])), s.goal.x, -0.19, s.goal.z, plain("#ffd76a", { emissive: "#ff9d00" }));
  parts.block = g.add(shape([box(0.92, 1.96, 0.92), c, [0, 0, 0]], [box(0.94, 0.12, 0.94), "#fff6e0", [0, 0.6, 0]], [box(0.94, 0.12, 0.94), "#fff6e0", [0, -0.6, 0]]));
  // Low hills of blocks far below give the board some depth.
  for (let i = 0; i < 46; i++) { const h = between(2, 9), turn = Math.random() * TAU, far = between(17, 46), x = s.mid[0] + Math.cos(turn) * far, z = s.mid[1] - 14 + Math.sin(turn) * far; g.add(box(between(2, 5), h, between(2, 5)), x, -32 + h / 2, z, hill[i % 3]); }
  s.ready = 0.75;
  reset();
  parts.block.visible = false;
}
const hill = ["#ecc9b4", "#e4b8a8", "#d9a9a8"].map((c) => plain(c));

function reset() {
  Object.assign(s, { at: s.from, moves: 0, roll: null, fall: 0, win: 0, queue: null });
  parts.block.quaternion.set(0, 0, 0, 1);
  parts.block.position.set(...centre(s.from));
  parts.block.visible = true;
  tell();
}
function tell() {
  g.points(s.level - g.score);
  g.sub(`Level ${s.level}`);
  g.task(`${s.moves} ${s.moves === 1 ? "move" : "moves"}`, `Can be done in ${s.best}`);
}
function go(way) {
  if (s.win || s.fall || s.ready > 0) return;
  if (s.roll) { s.queue = way; return; } // remember one move ahead
  const [dx, dz] = WAYS[way], to = roll(s.at, WAYS[way]), p = parts.block.position.clone(), half = s.at.lie === 0 ? 0.5 : (s.at.lie === 1 && dx) || (s.at.lie === 2 && dz) ? 1 : 0.5;
  s.roll = { t: 0, to, start: p, turn: parts.block.quaternion.clone(), edge: new THREE.Vector3(p.x + dx * half, 0, p.z + dz * half), axis: new THREE.Vector3(dz, 0, -dx) };
  s.moves++;
  s.pressed = null;
}
function pose(r, t) {
  const q = new THREE.Quaternion().setFromAxisAngle(r.axis, (t * Math.PI) / 2);
  parts.block.position.copy(r.start).sub(r.edge).applyQuaternion(q).add(r.edge);
  parts.block.quaternion.copy(q).multiply(r.turn);
}
function landed(playing) {
  const { to } = s.roll;
  s.at = to; s.roll = null;
  parts.block.position.set(...centre(to));
  s.pressed = tiles(to);
  if (playing) { g.tone(to.lie ? 150 : 190, 0.1, "triangle", 0.16, 90); tell(); }
  if (!s.pressed.every((t) => s.cells.has(t))) { s.fall = 0.1; if (playing) g.tone(320, 0.6, "sine", 0.1, 70); return; }
  if (!to.lie && to.x === s.goal.x && to.z === s.goal.z) {
    s.win = 0.1;
    if (!playing) return;
    g.pop(s.moves <= s.best ? "Perfect" : "Level done");
    g.chime(523, 659, 784, ...(s.moves <= s.best ? [1046] : []));
    return g.burst(to.x, 0.4, to.z, ["#ffd76a", "#ffffff", "#ff7043"], { count: 24, force: 4, size: 0.7 });
  }
  if (s.queue) { const w = s.queue; s.queue = null; go(w); }
}
g.run();
