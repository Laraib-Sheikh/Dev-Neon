// Penguin Slide — slide penguins down the ice and stop them on the target. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, mesh, scatter, plain, clamp, mix, ease, between } from "../shared/kit3d.js";

const HALF = 5.2, R = 0.62, DRAG = 5.4, SLOW = 9.5, FAST = 19.5, THROWS = 4; // half the width of the ice, penguin size, ice grip, slowest and fastest slide
const RINGS = [[1.05, 5], [2.15, 3], [3.4, 1]]; // radius, points
const s = { stage: 1, lives: 3, left: THROWS, need: 5, got: 0, aim: 0, power: 0, charge: 0, held: 0, birds: [], posts: [], fish: [], target: { x: 0, z: -18 }, moving: false, wait: 0, ready: null };

const penguin = shape( // lies on its belly, head towards -z
  [ball(0.62, 2), "#2b3350", [0, 0.5, 0.12], [0, 0, 0], [0.95, 0.72, 1.35]], [ball(0.56, 2), "#ffffff", [0, 0.36, 0.05], [0, 0, 0], [0.92, 0.66, 1.33]], [ball(0.42, 2), "#2b3350", [0, 0.82, -0.72]], [ball(0.33, 2), "#ffffff", [0, 0.76, -0.86], [0, 0, 0], [0.95, 0.8, 0.9]],
  [cone(0.13, 0.36, 5), "#ff9a2e", [0, 0.76, -1.24], [-Math.PI / 2, 0, 0]], [ball(0.06, 0), "#15161c", [-0.17, 0.92, -1.08]], [ball(0.06, 0), "#15161c", [0.17, 0.92, -1.08]],
  [box(0.6, 0.08, 0.3), "#2b3350", [-0.72, 0.42, 0], [0, 0.5, 0.25]], [box(0.6, 0.08, 0.3), "#2b3350", [0.72, 0.42, 0], [0, -0.5, -0.25]], [box(0.26, 0.09, 0.38), "#ff9a2e", [-0.22, 0.25, 1]], [box(0.26, 0.09, 0.38), "#ff9a2e", [0.22, 0.25, 1]]);
const HATS = ["#ff5d73", "#ffd23f", "#4fd1a5", "#b08cff"].map((c) => shape([cone(0.33, 0.5, 8), c, [0, 1.3, -0.66], [0.25, 0, 0]], [ball(0.12, 1), "#ffffff", [0, 1.56, -0.6]], [tube(0.36, 0.38, 0.13, 9), "#ffffff", [0, 1.1, -0.71], [0.25, 0, 0]]));
const snowman = shape([ball(0.72, 2), "#ffffff", [0, 0.55, 0]], [ball(0.5, 2), "#ffffff", [0, 1.45, 0]], [cone(0.1, 0.42, 5), "#ff9a2e", [0, 1.46, 0.62], [Math.PI / 2, 0, 0]], [ball(0.06, 0), "#22252e", [-0.17, 1.6, 0.43]], [ball(0.06, 0), "#22252e", [0.17, 1.6, 0.43]], [tube(0.32, 0.32, 0.36, 9), "#38406e", [0, 2.02, 0]], [tube(0.5, 0.5, 0.07, 10), "#38406e", [0, 1.85, 0]]);
const fishShape = shape([ball(0.3, 1), "#ffb52e", [0, 0.5, 0], [0, 0, 0], [1.4, 0.75, 0.5]], [cone(0.24, 0.34, 4), "#ff8b2b", [-0.5, 0.5, 0], [0, 0, -Math.PI / 2], [1, 1, 0.4]], [ball(0.05, 0), "#22252e", [0.24, 0.56, 0.13]]);
const pine = shape([tube(0.2, 0.3, 1, 6), "#7a5140", [0, 0.5, 0]], [cone(1.3, 2, 7), "#3f8a86", [0, 1.9, 0]], [cone(1, 1.7, 7), "#5aa39c", [0, 2.9, 0]], [cone(0.65, 1.3, 7), "#e8fbff", [0, 3.8, 0]]);
const paint = (color, opacity = 1) => plain(color, { transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
const dotPaint = paint("#2a4a86", 0.6), parts = { dots: [] };

const g = createGame({
  id: "penguin-slide", title: "Penguin Slide", state: s,
  text: "Slide four penguins over the ice and stop them on the target. Score enough points to reach the next stage.",
  controls: ["Aim: move the mouse, or left and right arrows. Hold Space or click for power, then let go.", "Drag sideways to aim. Hold for power, then let go."],
  accent: "#ffd23f", ink: "#1c2f5c", sky: ["#4d7fe0", "#ffd9e6"], fog: [38, 95], fov: 46, wide: 27, shadow: 20, sun: [-12, 24, 6],

  start() {
    s.stage = 1; s.lives = 3;
    g.lives(3, 3);
    const long = 44, ice = g.add(shape([box(HALF * 2, 1, long), "#cfeeff", [0, -0.5, -14]], [box(120, 1, 140), "#f6fbff", [0, -0.75, -20]]));
    ice.castShadow = false;
    for (const side of [-1, 1]) g.add(shape(...Array.from({ length: 22 }, (_, i) => [box(0.9, between(0.6, 1), 1.95), i % 2 ? "#ffffff" : "#e3f3ff", [side * (HALF + 0.45), 0.3, 7 - i * 2]])));
    g.add(shape([box(HALF * 2 + 1.8, 1.2, 1), "#ffffff", [0, 0.4, -36]]));
    g.world.add(scatter(pine, 44, (i) => [(i % 2 ? 1 : -1) * between(HALF + 3, 24), -0.3, 6 - i * 1.15, i, between(0.7, 1.4)]));
    parts.dots = Array.from({ length: 9 }, () => { const m = g.add(tube(0.13, 0.13, 0.03, 10), 0, 0.03, 0, dotPaint); m.castShadow = false; return m; });
    stage();
  },

  update(dt, playing) {
    const bird = s.ready;
    if (bird && playing) {
      const h = g.held();
      if (h.x) s.aim = clamp(s.aim + h.x * dt * 0.28, -0.3, 0.3);
      if (s.held) { // the power bar goes up and down until you let go
        s.charge += dt;
        s.power = 0.5 - 0.5 * Math.cos(s.charge * 2.5);
        g.bar(s.power);
        if (Math.floor(s.charge * 12) !== Math.floor((s.charge - dt) * 12)) g.tone(200 + s.power * 420, 0.05, "square", 0.025);
      }
      bird.body.rotation.y = -s.aim;
      bird.body.position.set(0, 0, 4 + s.power * 0.9);
    }
    parts.dots.forEach((d, i) => {
      const far = 1.6 + i * 1.25 + ((g.clock * 1.5) % 1.25);
      d.visible = Boolean(bird) && playing;
      d.position.set(Math.sin(s.aim) * far, 0.03, 4 - Math.cos(s.aim) * far);
    });

    for (let i = 0; i < 4; i++) slide(dt / 4);
    const moving = s.birds.some((b) => b.vx || b.vz);
    for (const b of s.birds) {
      const v = Math.hypot(b.vx, b.vz);
      b.turn += b.spin * dt * Math.min(v, 6);
      b.body.position.set(b.x, 0, b.z);
      b.body.rotation.y = b.turn;
      if (v > 5 && Math.random() < dt * 30) g.burst(b.x, 0.15, b.z + 0.6, ["#ffffff", "#e3f6ff"], { count: 1, force: 2, lift: 3, life: 0.5 });
    }
    for (const f of s.fish) f.body.rotation.y += dt * 2;
    if (playing && s.moving && !moving) { s.moving = false; s.wait = 0.45; count(); }
    if (playing && s.wait > 0 && (s.wait -= dt) <= 0) (s.left > 0 ? load : total)();
    if (playing && s.over > 0 && (s.over -= dt) <= 0) g.between(s.pass ? () => { s.stage++; stage(); } : stage);

    // Follow the sliding penguin, then come back.
    const lead = s.moving ? Math.min(...s.birds.filter((b) => b.vx || b.vz).map((b) => b.z), 4) : s.over > 0 ? s.target.z + 5 : 4;
    s.eye += (lead - s.eye) * ease(s.moving ? 4 : 2.6, dt);
    const z = clamp(s.eye, s.target.z + 5, 4);
    if (g.playing) g.look(0, 7.8, z + 10.8, s.target.x * 0.25, 0, z - 6.5);
    else g.look(Math.sin(g.clock * 0.2) * 5, 5.5, s.target.z + 12, 0, 0, s.target.z);
    g.focus.set(0, 0, z - 7);
  },

  press(p) { if (!s.ready || s.held) return; s.held = 1; s.charge = 0; s.power = 0; if (p.x !== undefined && !p.touch) aimAt(p); },
  move(p) { if (!s.ready) return; if (p.touch) s.aim = clamp(s.aim + p.dx * 0.0016, -0.3, 0.3); else aimAt(p); },
  release(p) {
    if (!s.held) return;
    s.held = 0;
    if (p.key || p.x !== undefined) launch();
    else { s.power = 0; g.bar(0); } // the window lost focus, so nothing is thrown
  },
});

function aimAt(p) { const at = g.pick(p); if (at.z < 2) s.aim = clamp(Math.atan2(at.x, 4 - at.z), -0.3, 0.3); }

/* ---------- a stage ---------- */
function stage() {
  for (const o of [...s.birds, ...s.posts, ...s.fish, ...(s.ready ? [s.ready] : [])]) g.world.remove(o.body);
  if (parts.target) g.world.remove(parts.target);
  const n = s.stage;
  Object.assign(s, { left: THROWS, got: 0, birds: [], posts: [], fish: [], moving: false, wait: 0, over: 0, ready: null, need: Math.min(3 + n, 14), eye: 4 });
  s.target = { x: n < 2 ? 0 : between(-1.7, 1.7), z: -between(n < 3 ? 14 : 11, n < 3 ? 17 : 21) };
  parts.target = new THREE.Group();
  [["#3d7bea", 2], ["#ffffff", 1], ["#ff4f6d", 0]].forEach(([color, i], k) => {
    const ring = mesh(tube(RINGS[i][0], RINGS[i][0], 0.02, 40), plain(color));
    ring.position.set(0, 0.005 + k * 0.012, 0);
    ring.castShadow = false;
    parts.target.add(ring);
  });
  parts.target.position.set(s.target.x, 0, s.target.z);
  g.world.add(parts.target);
  const free = (x, z, room) => Math.hypot(x - s.target.x, z - s.target.z) > room && s.posts.every((o) => Math.hypot(o.x - x, o.z - z) > 2.6);
  for (let i = 0, k = 0; i < Math.min(Math.floor(n / 2), 4) && k < 60; k++) {
    const x = between(-HALF + 1, HALF - 1), z = between(s.target.z + 1, -3);
    if (!free(x, z, 4.2)) continue;
    s.posts.push({ x, z, body: g.add(snowman, x, 0, z) });
    i++;
  }
  for (let i = 0, k = 0; i < 2 && k < 60; k++) {
    const x = between(-3, 3), z = between(s.target.z + 3, -4);
    if (!free(x, z, 3.6)) continue;
    s.fish.push({ x, z, body: g.add(fishShape, x, 0, z) });
    i++;
  }
  g.sub(`Stage ${n}`);
  load();
}
function status() { g.task(`${s.got} of ${s.need} points`, s.left ? `${s.left} ${s.left === 1 ? "penguin" : "penguins"} left` : ""); }
function load() {
  const body = g.add(penguin, 0, 0, 4), hat = mesh(HATS[THROWS - s.left]);
  body.add(hat);
  s.ready = { x: 0, z: 4, vx: 0, vz: 0, turn: 0, spin: 0, body };
  s.power = 0; s.held = 0;
  g.bar(0);
  status();
}
function launch() {
  const b = s.ready, v = mix(SLOW, FAST, s.power);
  Object.assign(b, { z: b.body.position.z, vx: Math.sin(s.aim) * v, vz: -Math.cos(s.aim) * v, turn: -s.aim, spin: 0 });
  s.birds.push(b);
  s.ready = null;
  s.left--;
  s.moving = true;
  g.tone(260, 0.4, "sine", 0.12, 620);
}

/* ---------- sliding ---------- */
function slide(dt) {
  for (const b of s.birds) {
    const v = Math.hypot(b.vx, b.vz);
    if (!v) continue;
    const k = Math.max(0, v - DRAG * dt) / v;
    b.vx *= k; b.vz *= k;
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (Math.abs(b.x) > HALF - R) { b.x = Math.sign(b.x) * (HALF - R); b.vx *= -0.7; b.spin = between(-0.5, 0.5); knock(v); }
    if (b.z < -35.5 + R) { b.z = -35.5 + R; b.vz *= -0.4; knock(v); }
    for (const o of s.posts) bounce(b, o, null);
    for (const o of s.birds) if (o !== b) bounce(b, o, o);
    for (const f of s.fish) if (!f.gone && Math.hypot(f.x - b.x, f.z - b.z) < 1) {
      f.gone = true; f.body.visible = false;
      g.points(1);
      g.pop("Fish +1");
      g.tone(880, 0.1, "triangle", 0.1); g.tone(1320, 0.2, "triangle", 0.1, 1320, 0.08);
      g.burst(f.x, 0.6, f.z, ["#ffb52e", "#fff3c4"], { count: 9, force: 3 });
    }
  }
}
// Equal penguins share the push. A snowman (no other) stands still.
function bounce(b, o, other) {
  const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 0.001, room = R * 2 + (other ? 0 : 0.08);
  if (d >= room) return;
  const nx = dx / d, nz = dz / d, into = (b.vx - (other?.vx ?? 0)) * nx + (b.vz - (other?.vz ?? 0)) * nz;
  b.x = o.x + nx * room; b.z = o.z + nz * room;
  if (into >= 0) return;
  const push = into * (other ? 0.94 : 1.6);
  b.vx -= nx * push; b.vz -= nz * push;
  b.spin = between(-0.7, 0.7);
  if (other) { other.vx += nx * push; other.vz += nz * push; other.spin = between(-0.7, 0.7); }
  knock(-into);
  if (-into > 2) g.burst((b.x + o.x) / 2, 0.6, (b.z + o.z) / 2, ["#ffffff", "#cfeeff"], { count: 8, force: 4, lift: 5 });
}
const knock = (v) => { if (v > 1) g.tone(240 + Math.min(v, 14) * 14, 0.09, "triangle", clamp(v * 0.014, 0.03, 0.14), 150); };

const worth = (b) => RINGS.find(([r]) => Math.hypot(b.x - s.target.x, b.z - s.target.z) < r + R * 0.5)?.[1] ?? 0;
function count() {
  const was = s.got;
  s.got = s.birds.reduce((sum, b) => sum + worth(b), 0);
  if (s.got > was) { g.pop(`+${s.got - was}`); g.chime(523, 659, ...(s.got - was >= 5 ? [784, 1046] : [])); g.burst(s.target.x, 0.5, s.target.z, ["#ff4f6d", "#ffffff", "#ffd23f"], { count: 14, force: 5, lift: 7 }); }
  status();
}
function total() {
  s.pass = s.got >= s.need;
  g.points(s.got);
  if (s.pass) {
    g.pop(`Stage ${s.stage} done`);
    g.chime(523, 659, 784, 1046, 1318);
    g.burst(s.target.x, 1, s.target.z, ["#ff4f6d", "#ffd23f", "#4fd1a5", "#ffffff"], { count: 40, force: 8, lift: 12 });
  } else {
    s.lives--;
    g.lives(s.lives, 3);
    g.tone(300, 0.5, "triangle", 0.12, 120);
    if (s.lives <= 0) return g.end(`You reached stage ${s.stage}.`, 1);
    g.pop(`${s.need - s.got} short. Try again`);
  }
  s.over = 1.6;
}
g.run();
