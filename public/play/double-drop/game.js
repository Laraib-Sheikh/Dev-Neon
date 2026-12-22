// Double Drop — drop number blocks so that equal ones meet and double. By Dev Neon.
import { createGame, box, tube, ball, cone, shape, mesh, scatter, label, plain, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const COLS = 5, ROWS = 7, CELL = 2.1;
const COLORS = ["", "#ffe3a8", "#ffc36b", "#ff9a5c", "#ff6f61", "#e8508a", "#b458d6", "#7a62e8", "#4a8df0", "#2fb8c9", "#35b36f", "#8cc63f", "#f0b400", "#e23d3d", "#33262b"];
const s = { grid: [], col: 2, now: 0, next: 0, busy: 0, chain: 0, top: 2, body: null, preview: null, fresh: null, settled: true };
const cube = box(1.94, 1.94, 1.94);
const skin = (p) => label(String(2 ** p), COLORS[Math.min(p, 14)], p > 4 ? "#ffffff" : "#5a2b1c");
const px = (c) => (c - (COLS - 1) / 2) * CELL, py = (r) => r * CELL + CELL / 2;

const g = createGame({
  id: "double-drop", title: "Double Drop", state: s,
  text: "Drop the number blocks into five columns. Blocks with the same number join when they touch and become one of double the value.",
  controls: ["Point and click a column. Or left and right arrows, then Space.", "Tap a column to drop the block. Slide first to aim."],
  accent: "#ffc36b", ink: "#3a2146", sky: ["#8f6fd6", "#ffe0d0"], fog: [50, 120], fov: 40, wide: 30, shadow: 15, sun: [-10, 24, 20], tap: true,

  start() {
    Object.assign(s, { grid: Array.from({ length: COLS }, () => []), col: 2, busy: 0, chain: 0, top: 2, fresh: null, settled: true, moves: 0 });
    const wide = COLS * CELL, high = ROWS * CELL;
    g.add(shape([box(wide + 1.6, 0.8, 4), "#6a3f86", [0, -0.42, 0]], [box(0.6, high + 0.6, 3), "#7d4f9c", [-wide / 2 - 0.42, high / 2, 0]], [box(0.6, high + 0.6, 3), "#7d4f9c", [wide / 2 + 0.42, high / 2, 0]],
      ...Array.from({ length: COLS }, (_, i) => [box(CELL - 0.12, high, 0.3), i % 2 ? "#f3d9ee" : "#e9c9e6", [px(i), high / 2, -1.4]]), [ball(0.6), "#ffc36b", [-wide / 2 - 0.42, high + 0.7, 0]], [ball(0.6), "#ffc36b", [wide / 2 + 0.42, high + 0.7, 0]],
      [box(140, 1, 90), "#d9a6cf", [0, -1.3, -20]]));
    g.world.add(scatter(shape([tube(0.4, 0.5, 2.4, 6), "#8a5a86", [0, 1.2, 0]], [ball(2.1), "#f59ab5", [0, 3.8, 0]], [ball(1.4), "#ffb7c6", [1.3, 3.2, 0.4]]), 22, (i) => { const x = (i - 10.5) * 4.2; return [x, -0.9, -13 - Math.abs(Math.sin(i * 9)) * 18, i, between(0.9, 2)]; }));
    s.now = 1; s.next = 2;
    s.body = g.add(cube, 0, py(ROWS) + 0.7, 0, skin(s.now));
    s.preview = g.add(cube, wide / 2 + 2.6, high - 0.8, 0, skin(s.next));
    s.preview.scale.setScalar(0.6);
    if (!g.playing) for (const [c, list] of [[4, 5, 1], [2, 6], [7, 3, 2, 1], [5, 4], [3, 2, 3]].entries()) for (const p of list) put(c, p); // the title picture
    if (g.playing) g.toast("Match the same numbers", 3);
  },

  update(dt, playing) {
    s.grid.forEach((col, c) => col.forEach((q, r) => {
      const b = q.body.position, y = py(r);
      b.x += (px(c) - b.x) * ease(20, dt);
      if (b.y > y) { q.v = (q.v ?? 0) + 90 * dt; b.y = Math.max(y, b.y - q.v * dt - 8 * dt); } else { b.y = y; q.v = 0; }
      q.pop = Math.max(0, (q.pop ?? 0) - dt * 4);
      q.body.scale.setScalar(1 + Math.sin(q.pop * Math.PI) * 0.22);
    }));
    if (s.busy > 0 && (s.busy -= dt) <= 0) resolve(playing);
    s.body.visible = s.settled;
    s.body.position.x += (px(s.col) - s.body.position.x) * ease(24, dt);
    s.body.position.y = py(ROWS) + 0.7 + Math.sin(g.clock * 3) * 0.12;
    s.preview.rotation.y = Math.sin(g.clock) * 0.3;
    const sway = Math.sin(g.clock * 0.3) * (g.playing ? 0.8 : 7);
    s.preview.visible = !g.tall;
    if (g.tall) g.look(sway, 10.5, 27, 0, 7.6, 0);
    else g.look(sway + (g.playing ? 1 : -3), 11, 28, g.playing ? 0.8 : -3, g.playing ? 8.4 : 5, 0);
    g.focus.set(0, 4, -4);
  },

  press(p) { if (!p.key) aim(p); drop(); },
  move: aim,
  swipe(way) { if (way === "left") s.col = Math.max(0, s.col - 1); else if (way === "right") s.col = Math.min(COLS - 1, s.col + 1); else if (way === "down") drop(); },
});

function aim(p) { s.col = clamp(Math.round(g.pick(p, "z", 1).x / CELL + (COLS - 1) / 2), 0, COLS - 1); }
function put(c, p, y) {
  const r = s.grid[c].length, q = { p, body: g.add(cube, px(c), y ?? py(r), 0, skin(p)), at: ++s.moves };
  s.grid[c].push(q);
  return q;
}
const open = (c) => s.grid[c].length < ROWS || s.grid[c][ROWS - 1].p === s.now;
function drop() {
  if (!s.settled) return;
  const c = s.col;
  if (!open(c)) { g.shake(0.4); g.pop("That column is full"); return g.tone(150, 0.15, "square", 0.05, 100); }
  put(c, s.now, s.body.position.y);
  s.settled = false; s.chain = 0; s.busy = 0.26;
  s.now = s.next;
  const most = clamp(s.top - 3, 3, 7);
  s.next = 1 + Math.floor(Math.random() ** 1.25 * most);
  s.body.material = skin(s.now);
  s.preview.material = skin(s.next);
  g.tone(260, 0.1, "sine", 0.08, 180);
}
// Joins the newest block that touches equal ones, then looks again until nothing matches.
function resolve(playing) {
  let best = null;
  s.grid.forEach((col, c) => col.forEach((q, r) => {
    const near = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([a, b]) => s.grid[a]?.[b]?.p === q.p);
    if (near.length && (!best || q.at > best.q.at)) best = { q, c, r, near };
  }));
  if (!best) {
    s.settled = true;
    if (![...Array(COLS).keys()].some(open)) g.end(`Your biggest block was ${2 ** s.top}.`);
    return;
  }
  const { q, c, near } = best;
  for (const [a, b] of [...near].sort((m, n) => n[1] - m[1])) { g.world.remove(s.grid[a][b].body); s.grid[a].splice(b, 1); }
  q.p += near.length;
  q.at = ++s.moves;
  q.pop = 1;
  q.body.material = skin(q.p);
  s.chain++;
  const worth = 2 ** q.p, record = q.p > s.top;
  if (playing) {
    g.points(worth);
    if (record && q.p > 4) g.pop(`New block: ${worth}`); else if (s.chain > 1) g.pop(`Chain x${s.chain}`);
    g.tone(262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(s.chain + near.length - 2, 8)] / 12), 0.3, "triangle", 0.14);
    g.burst(px(c), py(s.grid[c].indexOf(q)), 1.4, [COLORS[Math.min(q.p, 14)], "#ffffff"], { count: 8 + near.length * 5 });
  }
  if (record) s.top = q.p;
  s.busy = 0.24;
}
g.run();
