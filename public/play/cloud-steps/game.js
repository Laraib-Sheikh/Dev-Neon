// Cloud Steps — jump from island to island high in the sky. By Dev Neon.
import { createGame, box, tube, cone, ball, star, shape, mesh, scatter, solid, glowing, plain, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const SPEED = 7.4, JUMP = 12, GRAVITY = 27, SPRING = 19;
const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: null, lives: 3, islands: [], stars: [], edge: 0, count: 0, home: null, late: 0, early: 0, yaw: Math.PI, flags: 0, twice: false };

const island = (w, d, top = "#7fd069", side = "#c98f5e") => shape(
  [box(w, 0.7, d), top, [0, -0.35, 0]], [box(w * 0.94, 0.8, d * 0.94), side, [0, -1.1, 0]], [box(w * 0.66, 0.9, d * 0.66), "#b57a4e", [0, -1.95, 0]], [cone(Math.min(w, d) * 0.3, 1.8, 5), "#9d6741", [0, -3.2, 0], [Math.PI, 0, 0]],
  [ball(0.22, 0), "#a5e58a", [w * 0.36, 0.08, d * 0.3]], [ball(0.18, 0), "#ffffff", [-w * 0.36, 0.1, -d * 0.33]], [ball(0.16, 0), "#ffd23f", [-w * 0.3, 0.08, d * 0.36]]);
const shapes = {
  big: [island(6, 6), 3, 3], mid: [island(4.4, 4.4), 2.2, 2.2], small: [island(3.2, 3.2), 1.6, 1.6],
  move: [island(3.8, 3.4, "#8fb7ff", "#6d86c9"), 1.9, 1.7], fall: [island(3.6, 3.6, "#ffb27a", "#d97b52"), 1.8, 1.8],
  spring: [shape([box(3.6, 0.7, 3.6), "#7fd069", [0, -0.35, 0]], [box(3.2, 1, 3.2), "#c98f5e", [0, -1.1, 0]], [tube(1.1, 1.3, 0.35, 12), "#ff5d8f", [0, 0.1, 0]], [tube(0.7, 0.7, 0.37, 12), "#ffffff", [0, 0.12, 0]]), 1.8, 1.8],
};
const flag = shape([tube(0.08, 0.08, 3.6, 6), "#ffffff", [0, 1.8, 0]], [box(1.5, 0.9, 0.08), "#ff5d8f", [0.8, 3.1, 0]], [ball(0.17), "#ffd23f", [0, 3.7, 0]]);
const cloud = shape([ball(2), "#ffffff"], [ball(1.5), "#ffffff", [2.2, -0.3, 0]], [ball(1.4), "#f1f6ff", [-2.1, -0.4, 0.2]], [ball(1), "#ffffff", [3.8, -0.6, 0]]);
const starShape = star(0.6, 0.22), blob = plain("#2b3f63", { transparent: true, opacity: 0.3, depthWrite: false });
const hero = {
  body: shape([tube(0.42, 0.52, 0.85, 8), "#ff7a3c", [0, 0.85, 0]], [ball(0.5, 2), "#ffdcb8", [0, 1.65, 0]], [ball(0.53, 2), "#5b3a8c", [0, 1.78, -0.1], [0, 0, 0], [1, 0.9, 1]], [box(0.62, 0.66, 0.35), "#3fb8c9", [0, 0.95, -0.5]],
    [ball(0.07), "#1c1416", [-0.17, 1.62, 0.46]], [ball(0.07), "#1c1416", [0.17, 1.62, 0.46]], [box(0.95, 0.16, 0.95), "#ffd23f", [0, 1.24, 0]]),
  leg: shape([box(0.24, 0.5, 0.26), "#38406e", [0, -0.22, 0]], [box(0.26, 0.18, 0.4), "#ffffff", [0, -0.45, 0.06]]),
  arm: shape([box(0.18, 0.6, 0.2), "#ff7a3c", [0, -0.25, 0]], [ball(0.13), "#ffdcb8", [0, -0.6, 0]]),
};
const parts = {};

const g = createGame({
  id: "cloud-steps", title: "Cloud Steps", state: s,
  text: "Jump across islands floating in the sky. Collect the stars and reach each flag. Blue islands move, orange ones fall away.",
  controls: ["Move: arrows or W A S D. Jump: Space. Press again in the air for a second jump.", "Drag to move and tap Jump. Tap again in the air for a second jump."],
  accent: "#ffd23f", ink: "#2b3f73", sky: ["#4a7de0", "#ffe3ee"], fog: [40, 110], fov: 52, wide: 36, shadow: 20, sun: [-8, 30, 8], stick: true, button: "Jump",

  start() {
    Object.assign(s, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: null, lives: 3, islands: [], stars: [], count: 0, late: 0, early: 0, yaw: Math.PI, flags: 0, twice: false, edge: { x: 0, y: 0, z: 3 } });
    parts.clouds = scatter(cloud, 46, (i) => cloudAt(i));
    parts.clouds.castShadow = false;
    g.world.add(parts.clouds);
    parts.hero = g.add(hero.body);
    parts.legs = [-0.2, 0.2].map((x) => { const l = mesh(hero.leg); l.position.set(x, 0.55, 0); parts.hero.add(l); return l; });
    parts.arms = [-0.55, 0.55].map((x) => { const l = mesh(hero.arm); l.position.set(x, 1.15, 0); parts.hero.add(l); return l; });
    parts.shade = g.add(tube(0.55, 0.55, 0.02, 14), 0, 0, 0, blob);
    parts.shade.castShadow = false;
    s.home = addIsland("big", 0, 0, 0);
    while (s.edge.z > -60) grow();
    g.lives(3, 3);
  },

  update(dt, playing) {
    const h = playing ? g.held() : { x: 0, y: 0 };
    for (const i of s.islands) {
      const x = i.x, y = i.y;
      if (i.kind === "move") i.x = i.at + Math.sin(g.clock * i.pace + i.turn) * i.reach;
      if (i.kind === "fall" && i.touched) { i.touched += dt; if (i.touched > 0.75) i.y -= (i.touched - 0.75) * 26 * dt; }
      if (i.touched > 4) { i.touched = 0; i.y = i.top; } // it comes back
      i.dip += (0 - i.dip) * ease(7, dt);
      i.body.position.set(i.x + (i.touched && i.touched < 0.75 ? Math.sin(g.clock * 60) * 0.06 : 0), i.y - i.dip, i.z);
      if (s.on === i) { s.x += i.x - x; s.y = i.y; } // ride along
    }
    s.vx += (h.x * SPEED - s.vx) * ease(s.on ? 14 : 7, dt);
    s.vz += (-h.y * SPEED - s.vz) * ease(s.on ? 14 : 7, dt);
    s.x += s.vx * dt; s.z += s.vz * dt;
    s.late -= dt; s.early -= dt;
    if (s.on && !over(s.on)) { s.on = null; s.late = 0.12; } // a short time to still jump after the edge
    if (s.early > 0 && (s.on || s.late > 0)) leap(JUMP);
    if (!s.on) {
      const y = s.y;
      s.vy -= GRAVITY * dt;
      s.y += s.vy * dt;
      if (s.vy < 0) for (const i of s.islands) if (y >= i.y - 0.35 && s.y <= i.y && over(i)) { landOn(i, playing); break; }
    }
    if (s.y < (s.home?.top ?? 0) - 16 && s.lives > 0) fell(playing);

    for (const t of s.stars) {
      t.body.rotation.y += dt * 3;
      t.body.position.set(t.home.x + t.dx, t.home.y + t.up, t.home.z + t.dz);
      if (!t.gone && Math.hypot(t.body.position.x - s.x, t.body.position.z - s.z) < 1.2 && Math.abs(t.body.position.y - s.y - 1) < 1.5) {
        t.gone = true; t.body.visible = false;
        g.points(1);
        g.tone(780, 0.1, "triangle", 0.1); g.tone(1170, 0.25, "triangle", 0.1, 1170, 0.08);
        g.burst(t.body.position.x, t.body.position.y, t.body.position.z, ["#ffd23f", "#fff6c9"], { count: 8 });
      }
    }
    while (s.edge.z > s.z - 70) grow();
    s.islands = s.islands.filter((i) => { if (i.z < s.z + 34 || i === s.home) return true; g.world.remove(i.body); return false; });
    s.stars = s.stars.filter((t) => { if (t.home.z < s.z + 34) return true; g.world.remove(t.body); return false; });
    for (let i = 0; i < 46; i++) parts.clouds.put(i, cloudAt(i));

    const moving = Math.hypot(s.vx, s.vz), step = g.clock * 13;
    if (moving > 0.6) { let d = Math.atan2(s.vx, s.vz) - s.yaw; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; s.yaw += d * ease(14, dt); }
    parts.hero.position.set(s.x, s.y - (s.on?.dip ?? 0) + (s.on && moving > 1 ? Math.abs(Math.sin(step)) * 0.12 : 0), s.z);
    parts.hero.rotation.set(0, s.yaw, 0);
    parts.legs.forEach((l, i) => { l.rotation.x = s.on ? (moving > 0.6 ? Math.sin(step + i * Math.PI) * 0.9 : 0) : i ? 0.7 : -0.5; });
    parts.arms.forEach((l, i) => { l.rotation.set(s.on ? (moving > 0.6 ? -Math.sin(step + i * Math.PI) * 0.8 : 0) : 0, 0, s.on ? (i ? 0.15 : -0.15) : (i ? 1 : -1) * 2.2); });
    const below = s.islands.filter((i) => over(i) && i.y <= s.y + 0.4).sort((a, b) => b.y - a.y)[0];
    parts.shade.visible = Boolean(below);
    if (below) parts.shade.position.set(s.x, below.y + 0.03 - below.dip, s.z);
    const base = s.on ? s.y : Math.max(s.y - 1, s.home.top - 6);
    s.eye = (s.eye ?? 0) + (base - (s.eye ?? 0)) * ease(3.5, dt);
    s.pan = (s.pan ?? 0) + (s.x * 0.8 - (s.pan ?? 0)) * ease(5, dt);
    if (g.playing) g.look(s.pan, s.eye + 8.5, s.z + 11.5, s.pan, s.eye + 0.6, s.z - 5);
    else g.look(Math.sin(g.clock * 0.2) * 7 + 3, s.eye + 4, s.z + 9, 0, s.eye - 0.4, s.z - 5);
    g.focus.set(s.x, s.eye, s.z - 5);
  },

  press() {
    if (s.on || s.late > 0) leap(JUMP);
    else if (!s.twice) { s.twice = true; leap(JUMP * 0.86); g.burst(s.x, s.y, s.z, ["#ffffff"], { count: 7, lift: 1, size: 1.4, fall: 0 }); }
    else s.early = 0.14; // pressed just before landing
  },
});

const cloudAt = (i) => { const d = i * 3.2, z = s.z + 20 - (((d + s.z * 0.6) % 147) + 147) % 147; return [Math.sin(i * 7.3) * 46, -13 + Math.sin(i * 3.1) * 7 + (s.eye ?? 0) * 0.9, z, i, 1 + (i % 4) * 0.5]; };
const over = (i) => Math.abs(s.x - i.x) < i.w + 0.25 && Math.abs(s.z - i.z) < i.d + 0.25;

function addIsland(kind, x, y, z, more = {}) {
  const [geometry, w, d] = shapes[kind], i = { kind, x, y, z, w, d, top: y, at: x, dip: 0, touched: 0, turn: Math.random() * TAU, reach: 0, pace: 1, body: g.add(geometry, x, y, z), ...more };
  s.islands.push(i);
  s.edge = { x, y, z: z - d };
  return i;
}
// Places the next island within reach of the last one.
function grow() {
  const n = ++s.count, hard = Math.min(n / 60, 1), from = s.edge, isFlag = n % 10 === 0;
  const high = s.islands[s.islands.length - 1]?.kind === "spring";
  const kind = isFlag ? "big" : n < 4 ? "mid" : pick(["mid", "small", "small", "move", "fall", "spring", ...(hard > 0.4 ? ["move", "fall"] : ["mid"])]);
  const [, , d] = shapes[kind], gap = mix(1.8, 4, hard) * between(0.75, 1.1) + (high ? 1.5 : 0);
  const x = clamp(from.x + between(-3.4, 3.4), -9, 9), y = clamp(from.y + (high ? between(3.5, 5) : between(-1.4, 1.5)), -8, 14);
  const i = addIsland(kind, x, y, from.z - gap - d, kind === "move" ? { reach: between(1.6, 2.8), pace: between(0.9, 1.4) } : {});
  if (isFlag) { i.flag = mesh(flag); i.flag.position.set(-2, 0, -2); i.body.add(i.flag); }
  else if (Math.random() < 0.7) {
    const t = { home: i, dx: between(-0.8, 0.8), dz: between(-0.8, 0.8), up: kind === "spring" ? 5 : between(1, 1.6), body: g.add(starShape, 0, 0, 0, starPaint) };
    s.stars.push(t);
  }
}
const starPaint = plain("#ffd23f", { emissive: "#c98a00", side: 2 });

function leap(v) { s.vy = v; s.on = null; s.late = s.early = 0; g.tone(v > 14 ? 260 : 340, 0.22, "sine", 0.1, v > 14 ? 900 : 640); }
function landOn(i, playing) {
  s.y = i.y; s.twice = false;
  i.dip = Math.min(-s.vy * 0.018, 0.4);
  if (i.kind === "spring") { i.dip = 0.35; return leap(SPRING); }
  s.vy = 0; s.on = i;
  if (i.kind === "fall" && !i.touched) i.touched = 0.001;
  else if (i.kind !== "move") s.home = i;
  if (s.early > 0) return leap(JUMP);
  g.tone(160, 0.08, "triangle", 0.08, 100);
  if (i.flag && !i.won && playing) {
    i.won = true;
    s.flags++;
    g.points(5);
    if (s.lives < 3) { s.lives++; g.lives(s.lives, 3); g.pop("Flag +5, and a life back"); } else g.pop("Flag +5");
    g.chime(523, 659, 784, 1046);
    g.burst(i.x - 2, i.y + 3, i.z - 2, ["#ff5d8f", "#ffd23f", "#ffffff"], { count: 26, force: 7, lift: 9 });
  }
}
function fell(playing) {
  if (!playing) return;
  s.lives--;
  g.lives(s.lives, 3);
  g.tone(400, 0.6, "sine", 0.1, 90);
  if (s.lives <= 0) return g.end(`You reached ${s.flags} ${s.flags === 1 ? "flag" : "flags"}.`, 0.6);
  g.pop(s.lives === 1 ? "Last life" : "Try again");
  Object.assign(s, { x: s.home.x, y: s.home.top + 3, z: s.home.z, vx: 0, vy: 0, vz: 0, on: null, twice: false });
}
g.run();
