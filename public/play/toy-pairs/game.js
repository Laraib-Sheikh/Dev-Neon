// Toy Pairs — open gift boxes and remember which toys match. By Dev Neon.
import { createGame, box, tube, cone, ball, torus, star, shape, mesh, scatter, plain, clamp, mix, ease, between, shuffle, smooth, TAU } from "../shared/kit3d.js";

const CELL = 3, SIZES = [[3, 2], [4, 2], [4, 3], [4, 4], [5, 4], [6, 4]];
const s = { gifts: [], cols: 3, rows: 2, level: 1, tries: 0, open: [], wait: 0, peek: 0, row: 0, at: 0, keys: false };

const RED = "#e8453c", BLUE = "#3f8fe0", GREEN = "#3fae6a", YELLOW = "#ffc933", WHITE = "#fffaf0", DARK = "#33303f", BROWN = "#8a5a3c", PINK = "#ff86a8";
const wheels = (r, z, x) => [-z, z].flatMap((b) => [-1, 1].map((a) => [tube(r, r, 0.2, 10), DARK, [a * x, r, b], [0, 0, Math.PI / 2]]));
const toys = [
  shape([box(0.9, 0.4, 1.7), RED, [0, 0.45, 0]], [box(0.75, 0.4, 0.8), "#bfe9ff", [0, 0.82, 0.1]], ...wheels(0.27, 0.52, 0.45)), // car
  shape([tube(0.5, 0.35, 0.5, 6), BROWN, [0, 0.3, 0], [0, 0, 0], [1, 1, 1.7]], [tube(0.05, 0.05, 1.5, 5), WHITE, [0, 1.2, 0]], [cone(0.6, 1.1, 3), BLUE, [0, 1.3, 0.25], [0, Math.PI / 2, 0], [1, 1, 0.3]]), // boat
  shape([tube(0.34, 0.4, 1, 8), WHITE, [0, 0.8, 0]], [cone(0.36, 0.6, 8), RED, [0, 1.6, 0]], [ball(0.15), BLUE, [0, 1, 0.34]], ...[0, 1, 2].map((i) => [box(0.08, 0.5, 0.45), RED, [Math.sin(i * 2.1) * 0.45, 0.4, Math.cos(i * 2.1) * 0.45], [0, i * 2.1, 0]])), // rocket
  shape([tube(0.14, 0.2, 0.6, 6), BROWN, [0, 0.3, 0]], [cone(0.75, 0.9), GREEN, [0, 0.9, 0]], [cone(0.55, 0.8), "#57c482", [0, 1.4, 0]], [ball(0.13), YELLOW, [0, 1.88, 0]]), // tree
  shape([ball(0.55, 2), YELLOW, [0, 0.55, 0.1], [0, 0, 0], [1, 0.8, 1.25]], [ball(0.36, 2), YELLOW, [0, 1.2, -0.35]], [cone(0.14, 0.32, 5), "#ff8a2b", [0, 1.15, -0.78], [-Math.PI / 2, 0, 0]], [ball(0.06), DARK, [-0.18, 1.3, -0.64]], [ball(0.06), DARK, [0.18, 1.3, -0.64]]), // duck
  shape([tube(0.25, 0.32, 0.8, 8), "#fff0d8", [0, 0.4, 0]], [ball(0.72, 2), RED, [0, 0.95, 0], [0, 0, 0], [1, 0.62, 1]], [ball(0.13), WHITE, [0.3, 1.28, 0.25]], [ball(0.15), WHITE, [-0.3, 1.25, 0.3]], [ball(0.12), WHITE, [0, 1.35, -0.3]]), // mushroom
  shape([tube(0.75, 0.75, 0.5, 14), PINK, [0, 0.3, 0]], [tube(0.5, 0.5, 0.45, 12), WHITE, [0, 0.77, 0]], [tube(0.06, 0.06, 0.4, 5), BLUE, [0, 1.15, 0]], [cone(0.08, 0.2, 5), YELLOW, [0, 1.42, 0]]), // cake
  shape([star(0.85, 0.3), YELLOW, [0, 0.85, 0], [-0.3, 0, 0]]), // star
  shape([box(1.2, 0.9, 1), "#ffdca8", [0, 0.45, 0]], [cone(1, 0.7, 4), "#d9563f", [0, 1.25, 0], [0, Math.PI / 4, 0]], [box(0.3, 0.55, 0.05), BROWN, [0, 0.28, 0.52]], [box(0.22, 0.22, 0.05), BLUE, [0.38, 0.55, 0.52]]), // house
  shape([torus(0.55, 0.26, 18, 8), "#e0a060", [0, 0.8, 0], [-0.4, 0, 0]], [torus(0.55, 0.2, 18, 8), PINK, [0, 0.84, 0.12], [-0.4, 0, 0]]), // doughnut
  shape([ball(0.6, 2), GREEN, [0, 0.55, 0], [0, 0, 0], [1.1, 0.65, 1.3]], [ball(0.26), "#8fd46a", [0, 0.65, -0.95]], ...[-1, 1].flatMap((x) => [-0.45, 0.45].map((z) => [ball(0.2), "#8fd46a", [x * 0.6, 0.15, z]])), [ball(0.05), DARK, [-0.12, 0.75, -1.16]], [ball(0.05), DARK, [0.12, 0.75, -1.16]]), // turtle
  shape([tube(0.62, 0.62, 0.8, 14), BLUE, [0, 0.45, 0]], [tube(0.66, 0.66, 0.1, 14), YELLOW, [0, 0.82, 0]], [tube(0.66, 0.66, 0.1, 14), YELLOW, [0, 0.1, 0]], [box(0.08, 0.08, 1.1), BROWN, [0.2, 0.95, 0], [0.2, 0.6, 0]], [box(0.08, 0.08, 1.1), BROWN, [-0.2, 0.98, 0], [0.2, -0.6, 0]]), // drum
];
const bow = (c) => [[torus(0.28, 0.1, 12, 5), c, [-0.3, 0.42, 0], [0, 0.5, 0]], [torus(0.28, 0.1, 12, 5), c, [0.3, 0.42, 0], [0, -0.5, 0]], [ball(0.16), c, [0, 0.3, 0]]];
const boxes = [["#7b5be0", "#ffd84a"], ["#2fa5b8", "#ffffff"], ["#ef6a4c", "#ffe9a8"], ["#e35d95", "#ffffff"], ["#4d79e8", "#ffd84a"], ["#3aa76d", "#fff3c4"]].map(([a, b]) => ({
  base: shape([box(2.1, 0.75, 2.1), a, [0, 0.38, 0]], [box(0.36, 0.77, 2.13), b, [0, 0.38, 0]], [box(2.13, 0.77, 0.36), b, [0, 0.38, 0]], [box(1.8, 0.03, 1.8), "#2a2036", [0, 0.76, 0]]),
  lid: shape([box(2.3, 0.4, 2.3), a, [0, 0, 0]], [box(0.38, 0.42, 2.33), b, [0, 0, 0]], [box(2.33, 0.42, 0.38), b, [0, 0, 0]], ...bow(b)),
}));
const frame = plain("#ffffff");

const g = createGame({
  id: "toy-pairs", title: "Toy Pairs", state: s,
  text: "Every toy is hidden twice. Watch where they are, then open two gift boxes at a time and find all the pairs.",
  controls: ["Click a box to open it. Or arrow keys and Space.", "Tap a box to open it."],
  accent: "#ffd84a", ink: "#3b2459", sky: ["#b78cf0", "#ffe7d1"], fog: [45, 110], fov: 40, wide: 34, shadow: 16,

  start() { s.level = 1; s.keys = false; deal(); },

  update(dt, playing) {
    if (s.peek > 0 && (s.peek -= dt) <= 0) { for (const q of s.gifts) q.up = false; if (playing) g.toast(s.level === 1 ? "Now find the pairs" : "", 2); }
    if (s.wait > 0 && (s.wait -= dt) <= 0) settle(playing);
    s.gifts.forEach((q, i) => {
      q.t += ((q.up || q.done ? 1 : 0) - q.t) * ease(9, dt);
      const lift = smooth(0, 1, q.t);
      q.lid.position.set(q.x, 0.95 + lift * 2.6, q.z - lift * 0.8);
      q.lid.rotation.set(-lift * 0.6, lift * 1.2, 0);
      q.lid.scale.setScalar(Math.max(1 - lift, 0.001));
      q.toy.visible = q.t > 0.05;
      q.toy.position.set(q.x, mix(-0.6, 0.85, lift) + (q.done ? Math.abs(Math.sin(g.clock * 3 + i)) * 0.25 : 0), q.z);
      q.toy.scale.setScalar(mix(0.4, 1.2, lift));
      q.toy.rotation.y = q.done ? q.toy.rotation.y + dt * 1.5 : 0.5 + Math.sin(g.clock * 1.4) * 0.35;
      q.lid.visible = q.t < 0.97;
    });
    const c = s.gifts[s.at];
    s.frame.visible = s.keys && playing && Boolean(c);
    if (c) s.frame.position.set(c.x, 0.06, c.z);
    const size = Math.max((s.cols * CELL) / (g.tall ? 5.6 : 12), (s.rows * CELL) / (g.tall ? 13 : 8.2), 0.8), sway = Math.sin(g.clock * 0.3) * (g.playing ? 0.5 : 3);
    g.look(sway * size, 14.5 * size, 11 * size, 0, 0, g.tall ? 0 : g.playing ? 0.1 : 1.6 * size);
  },

  press(p) {
    if (p.key) { s.keys = true; return open(s.gifts[s.at]); }
    s.keys = false;
    const at = g.pick(p, "y", 0.7), near = s.gifts.map((q) => [Math.max(Math.abs(q.x - at.x), Math.abs(q.z - at.z)), q]).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < 1.45) open(near[1]);
  },
  key(code) {
    const [x, z] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[code] ?? [0, 0];
    if (!x && !z) return;
    s.keys = true;
    const c = clamp((s.at % s.cols) + x, 0, s.cols - 1), r = clamp(Math.floor(s.at / s.cols) + z, 0, s.rows - 1);
    s.at = r * s.cols + c;
  },
});

function deal() {
  g.world.clear();
  const [a, b] = SIZES[Math.min(s.level, SIZES.length) - 1];
  [s.cols, s.rows] = g.tall ? [b, a] : [a, b];
  const count = (a * b) / 2, set = shuffle(toys.map((_, i) => i)).slice(0, count), list = shuffle([...set, ...set]), paper = shuffle(boxes);
  g.add(shape([box(120, 1, 120), "#f3b98f", [0, -0.5, 0]], [box(s.cols * CELL + 2, 0.12, s.rows * CELL + 2), "#8f6fd6", [0, 0, 0]], [box(s.cols * CELL + 1.4, 0.14, s.rows * CELL + 1.4), "#a98be8", [0, 0, 0]]));
  g.world.add(scatter(shape([ball(0.5, 1), "#ffffff"]), 16, (i) => { const t = (i / 16) * TAU; return [Math.cos(t) * (s.cols * 1.5 + 5 + (i % 3) * 2), 0.4, Math.sin(t) * (s.rows * 1.5 + 5 + (i % 2) * 3), 0, 1 + (i % 3) * 0.4]; }, plain("#ff9d7a")));
  s.gifts = list.map((kind, i) => {
    const x = ((i % s.cols) - (s.cols - 1) / 2) * CELL, z = (Math.floor(i / s.cols) - (s.rows - 1) / 2) * CELL, p = paper[(i + Math.floor(i / s.cols)) % 6];
    g.add(p.base, x, 0, z);
    return { kind, x, z, up: true, t: 0, done: false, seen: false, lid: g.add(p.lid, x, 1, z), toy: g.add(toys[kind], x, 0, z) };
  });
  s.frame = g.add(box(2.7, 0.12, 2.7), 0, 0, 0, frame);
  Object.assign(s, { open: [], wait: 0, row: 0, at: 0, peek: g.playing ? 1.6 + count * 0.28 : 1e9, tries: 2 + Math.floor(count * 1.1) });
  tell();
  if (g.playing) g.toast("Remember where the toys are", s.peek);
}
function tell() { g.task(`Level ${s.level}`, `${s.tries} ${s.tries === 1 ? "miss" : "misses"} left`); }
function open(q) {
  if (!q || s.peek > 0 || s.open.length > 1 || q.up || q.done) return;
  q.up = true;
  s.open.push(q);
  g.tone(330 + q.kind * 32, 0.16, "triangle", 0.11, 420 + q.kind * 32);
  if (s.open.length === 2) s.wait = s.open[0].kind === s.open[1].kind ? 0.4 : 0.95;
}
function settle(playing) {
  if (s.next) { s.next = false; return g.between(() => { s.level++; deal(); }); }
  const [a, b] = s.open;
  s.open = [];
  if (a.kind === b.kind) {
    a.done = b.done = true;
    s.row++;
    const n = 1 + s.row;
    g.points(n);
    g.pop(s.row > 1 ? `Pair +${n}, ${s.row} in a row` : `Pair +${n}`);
    g.chime(523 + s.row * 40, 784 + s.row * 40);
    for (const q of [a, b]) g.burst(q.x, 1.6, q.z, ["#ffd84a", "#ffffff", "#ff86a8"], { count: 10 });
    if (s.gifts.every((q) => q.done)) { s.next = true; s.wait = 1.6; g.points(s.tries); g.toast(`Level done, +${s.tries} for misses left`, 1.6); g.chime(523, 659, 784, 1046); }
    return;
  }
  a.up = b.up = false;
  s.row = 0;
  s.tries--;
  tell();
  g.tone(220, 0.2, "triangle", 0.09, 150);
  if (s.tries < 0) { for (const q of s.gifts) q.up = true; g.end(`You reached level ${s.level}.`, 2); s.tries = 0; tell(); }
}
g.run();
