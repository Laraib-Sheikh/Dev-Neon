// Mole Patch — tap the moles, spare the rabbits. By Dev Neon.
import { createGame, box, tube, cone, ball, shape, scatter, clamp, mix, ease, between, pick, shuffle, smooth, TAU } from "../shared/kit3d.js";

const GAP = 4.4, KEYS = ["KeyQ", "KeyW", "KeyE", "KeyA", "KeyS", "KeyD", "KeyZ", "KeyX", "KeyC"], PAD = ["Numpad7", "Numpad8", "Numpad9", "Numpad4", "Numpad5", "Numpad6", "Numpad1", "Numpad2", "Numpad3"];
const s = { holes: [], lives: 5, wait: 0, time: 0, row: 0, hammer: null, swing: 0 };

const face = (skin, nose, extra) => shape(
  [tube(0.95, 1.1, 1.9, 10), skin, [0, 0.95, 0]], [ball(0.98, 2), skin, [0, 1.95, 0]],
  [ball(0.5), "#f7d9b5", [0, 1.65, 0.68], [0, 0, 0], [1.1, 0.8, 0.7]], [ball(0.2), nose, [0, 1.86, 1.1]],
  [ball(0.14), "#1c1416", [-0.36, 2.25, 0.84]], [ball(0.14), "#1c1416", [0.36, 2.25, 0.84]],
  [box(0.13, 0.22, 0.08), "#ffffff", [-0.08, 1.44, 1.02]], [box(0.13, 0.22, 0.08), "#ffffff", [0.08, 1.44, 1.02]], ...extra);
const shapes = {
  mole: face("#7a5240", "#ff7d8b", [[ball(0.3), "#ffb9a8", [-0.98, 0.95, 0.55]], [ball(0.3), "#ffb9a8", [0.98, 0.95, 0.55]]]),
  gold: face("#e8a820", "#ff7d8b", [[tube(0.62, 0.72, 0.5, 8), "#d63a3a", [0, 3, 0]], [tube(1.02, 1.02, 0.12, 10), "#d63a3a", [0, 2.78, 0.1]]]),
  rabbit: face("#f4f0f2", "#ff9db5", [[ball(0.3), "#ffffff", [-0.42, 3.2, 0], [0, 0, 0.12], [0.8, 3, 0.6]], [ball(0.3), "#ffffff", [0.42, 3.2, 0], [0, 0, -0.12], [0.8, 3, 0.6]],
    [ball(0.2), "#ffb3c6", [-0.42, 3.15, 0.14], [0, 0, 0.12], [0.7, 3, 0.5]], [ball(0.2), "#ffb3c6", [0.42, 3.15, 0.14], [0, 0, -0.12], [0.7, 3, 0.5]]]),
};
const mound = shape([tube(1.55, 2.05, 0.55, 14), "#6b4528", [0, 0.2, 0]], [tube(1.3, 1.3, 0.1, 14), "#22130c", [0, 0.48, 0]]);
const hammer = shape([tube(0.17, 0.2, 4, 8), "#d9a35f", [0, 2, 0]], [tube(0.85, 0.85, 2, 12), "#d63a3a", [0, 4, 0], [Math.PI / 2, 0, 0]], [tube(0.95, 0.95, 0.3, 12), "#ffe9c9", [0, 4, 0.95], [Math.PI / 2, 0, 0]], [tube(0.95, 0.95, 0.3, 12), "#ffe9c9", [0, 4, -0.95], [Math.PI / 2, 0, 0]]);
const flower = (c) => shape([tube(0.05, 0.05, 0.8, 4), "#3f8f3c", [0, 0.4, 0]], [ball(0.24, 0), c, [0, 0.9, 0]], [ball(0.13, 0), "#ffe27a", [0, 1.02, 0.1]]);
const tree = shape([tube(0.3, 0.45, 2, 6), "#7b4f33", [0, 1, 0]], [ball(1.7), "#4e9a45", [0, 3.2, 0]], [ball(1.2), "#62b355", [0.9, 2.7, 0.5]]);

const g = createGame({
  id: "mole-patch", title: "Mole Patch", state: s,
  text: "Moles are digging up the garden. Bonk each one before it hides again, but leave the white rabbits alone.",
  controls: ["Click a mole, or use Q W E, A S D and Z X C for the nine holes.", "Tap the moles."],
  accent: "#ff8f3f", ink: "#1d3a1f", sky: ["#4fb0e8", "#d8f3dc"], fog: [40, 110], fov: 42, wide: 42, shadow: 15,

  start() {
    Object.assign(s, { holes: [], lives: 5, wait: 1, time: 0, row: 0, swing: 0 });
    g.add(shape([box(160, 1, 160), "#7cc25a", [0, -0.5, 0]], [box(16.5, 0.3, 16.5), "#8fce66", [0, 0, 0]], [box(14.6, 0.36, 14.6), "#83c65f", [0, 0, 0]]));
    const fence = shape([box(0.3, 1.8, 0.16), "#fff7e6", [0, 0.9, 0]], [box(1.2, 0.18, 0.1), "#fff7e6", [0, 1.3, 0]], [box(1.2, 0.18, 0.1), "#fff7e6", [0, 0.6, 0]]);
    g.world.add(scatter(fence, 16, (i) => [(i - 7.5) * 1.2, 0, -9]));
    g.world.add(scatter(tree, 18, (i) => { const x = (i - 8.5) * 4 + between(-1, 1); return [x, 0, -13 - Math.random() * 16, Math.random() * TAU, between(0.8, 1.6)]; }));
    for (const c of ["#ff6b81", "#ffffff", "#a56be0"]) g.world.add(scatter(flower(c), 22, () => { const a = Math.random() * TAU, r = between(10.5, 17); return [Math.cos(a) * r, 0, Math.sin(a) * r * 0.9]; }));
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * GAP, z = (Math.floor(i / 3) - 1) * GAP;
      g.add(mound, x, 0.1, z);
      const bodies = {};
      for (const k in shapes) { bodies[k] = g.add(shapes[k], x, -4, z); bodies[k].visible = false; }
      s.holes.push({ x, z, bodies, kind: null, t: 0, stay: 1, y: 0, hit: 0 });
    }
    s.hammer = g.add(hammer, 0, 0, 0);
    s.hammer.visible = false;
    g.lives(s.lives, 5);
  },

  update(dt, playing) {
    s.time += dt;
    const hard = playing ? Math.min(s.time / 75, 1) : 0.2;
    if ((s.wait -= dt) <= 0 && (playing || !g.score)) {
      s.wait = mix(1.05, 0.42, hard) * between(0.8, 1.2);
      const free = s.holes.filter((h) => !h.kind);
      if (free.length > 3) {
        const h = pick(free), r = Math.random();
        h.kind = r < 0.2 && s.time > 5 ? "rabbit" : r < 0.29 ? "gold" : "mole";
        h.t = 0; h.hit = 0;
        h.stay = mix(1.75, 0.85, hard) * (h.kind === "gold" ? 0.75 : 1);
        if (playing) g.tone(300, 0.08, "sine", 0.05, 520);
      }
    }
    for (const h of s.holes) {
      if (!h.kind) continue;
      h.t += dt;
      let up = smooth(0, 0.16, h.t) * (1 - smooth(h.stay, h.stay + 0.18, h.t));
      if (h.hit) { h.hit += dt; up = 1 - smooth(0.05, 0.3, h.hit); }
      const b = h.bodies[h.kind];
      b.visible = up > 0.02;
      b.position.y = mix(-3.6, 0.35, up);
      b.scale.set(1, h.hit ? 0.6 : 1, 1);
      b.rotation.set(-0.25, Math.sin(h.t * 7) * 0.12, 0);
      if (up <= 0.02 && h.t > 0.2) {
        b.visible = false;
        if (!h.hit && h.kind !== "rabbit" && playing) hurt("One got away");
        h.kind = null;
      }
    }
    s.swing = Math.max(0, s.swing - dt * 4.5);
    s.hammer.visible = s.swing > 0;
    s.hammer.rotation.set(-0.3, 0, Math.sin(s.swing * Math.PI) * 0.2 - mix(1.35, 0.2, Math.abs(s.swing - 0.7) * 1.4) * -1);
    const sway = g.playing ? 0 : Math.sin(g.clock * 0.3) * 4;
    g.look(sway, g.playing ? 16 : 11, g.playing ? 15.5 : 15, 0, 0, g.playing ? 0.3 : 1.5);
  },

  press(p) {
    if (p.key || p.button) return;
    let near = null, d = 1e9;
    for (const h of s.holes) {
      const a = g.onScreen(h.x, 1.4, h.z), edge = g.onScreen(h.x + GAP / 2, 1.4, h.z), away = Math.hypot(a.x - p.x, a.y - p.y) / Math.abs(edge.x - a.x);
      if (away < d) { d = away; near = h; }
    }
    if (d < 1.25) bonk(near);
  },
  key(code) {
    const i = Math.max(KEYS.indexOf(code), PAD.indexOf(code));
    if (i >= 0) bonk(s.holes[i]);
  },
});

function hurt(text) {
  s.lives--;
  s.row = 0;
  g.lives(s.lives, 5);
  g.pop(text);
  g.tone(180, 0.3, "sawtooth", 0.08, 70);
  if (s.lives <= 0) g.end("The moles won this time. They get faster the longer you last.");
}
function bonk(h) {
  s.swing = 1;
  s.hammer.position.set(h.x + 3.6, 0.4, h.z + 0.4);
  if (!h.kind || h.hit) return g.tone(120, 0.1, "triangle", 0.1, 70);
  h.hit = 0.001;
  if (h.kind === "rabbit") {
    g.shake();
    g.burst(h.x, 2.5, h.z, ["#ffffff"], { count: 10 });
    return hurt("Not the rabbit!");
  }
  s.row++;
  const n = (h.kind === "gold" ? 3 : 1) + (s.row % 10 === 0 ? 5 : 0);
  g.points(n);
  if (n > 1) g.pop(s.row % 10 === 0 ? `${s.row} in a row +${n}` : `Golden mole +${n}`);
  g.burst(h.x, 2.5, h.z, h.kind === "gold" ? ["#ffd23f", "#fff3b0"] : ["#ffd23f", "#ffffff", "#ff8f3f"]);
  g.tone(320 + Math.min(s.row, 12) * 28, 0.14, "square", 0.07, 620);
}
g.run();
