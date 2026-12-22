// Fox Dash — run, jump and duck through an endless autumn forest. By Dev Neon.
import { createGame, box, tube, cone, ball, shape, mesh, scatter, solid, glowing, clamp, mix, ease, between, pick, shuffle, TAU, TOUCH } from "../shared/kit3d.js";

const LANE = 3.2, GRAVITY = 34, JUMP = 12.4;
const s = { lane: 0, x: 0, y: 0, vy: 0, duck: 0, far: 0, speed: 16, lives: 3, safe: 0, next: 0, things: [], woods: [], counted: 0 };

const RED = "#e0662b", CREAM = "#fff0dc", DARK = "#3a2320";
const fox = {
  body: shape([box(1, 0.9, 1.9), RED, [0, 1.05, 0]], [box(0.8, 0.3, 1.5), CREAM, [0, 0.62, 0]], [box(0.95, 0.85, 0.85), RED, [0, 1.75, -1.1]], [box(0.45, 0.35, 0.6), CREAM, [0, 1.55, -1.7]], [box(0.2, 0.16, 0.12), DARK, [0, 1.68, -2.02]],
    [cone(0.25, 0.55, 4), RED, [-0.3, 2.4, -1]], [cone(0.25, 0.55, 4), RED, [0.3, 2.4, -1]], [cone(0.13, 0.3, 4), DARK, [-0.3, 2.58, -1]], [cone(0.13, 0.3, 4), DARK, [0.3, 2.58, -1]], [box(0.55, 0.3, 0.1), CREAM, [0, 2.0, -1.53]]),
  tail: shape([box(0.5, 0.5, 1.1), RED, [0, 0, 0.6]], [box(0.62, 0.62, 0.7), RED, [0, 0, 1.2]], [box(0.45, 0.45, 0.5), CREAM, [0, 0, 1.75]]),
  leg: shape([box(0.26, 0.75, 0.3), RED, [0, -0.3, 0]], [box(0.28, 0.25, 0.34), DARK, [0, -0.62, 0]]),
};
const shapes = {
  log: shape([tube(0.55, 0.55, 3, 8), "#8a5a37", [0, 0.55, 0], [0, 0, Math.PI / 2]], [tube(0.45, 0.45, 3.06, 8), "#e2b57c", [0, 0.55, 0], [0, 0, Math.PI / 2]], [ball(0.4, 0), "#7d9a3c", [0.5, 1.05, 0]]),
  branch: shape([box(3.2, 0.7, 0.7), "#6d4630", [0, 2.35, 0]], [tube(0.22, 0.3, 3.4, 6), "#6d4630", [-1.5, 1.7, 0]], [tube(0.22, 0.3, 3.4, 6), "#6d4630", [1.5, 1.7, 0]], [ball(0.75, 0), "#e8a02c", [-0.8, 2.95, 0]], [ball(0.85, 0), "#d9792a", [0.3, 3.05, 0]], [ball(0.65, 0), "#c9502b", [1.1, 2.9, 0]]),
  rock: shape([ball(1.35, 1), "#8c8794", [0, 0.9, 0], [0.4, 0.3, 0], [1, 1.15, 0.9]], [ball(0.8, 0), "#a39eab", [0.7, 0.5, 0.5]], [ball(0.6, 0), "#6f9a45", [-0.2, 2.2, 0], [0, 0, 0], [1.4, 0.5, 1.2]]),
  berry: shape([ball(0.42, 1), "#ff3d5a", [0, 0, 0]], [cone(0.22, 0.3, 5), "#5da34a", [0, 0.45, 0]]),
};
const trees = [["#e8a02c", "#f0b84a"], ["#d9672a", "#e8843c"], ["#c23f2c", "#d95a3a"]].map(([a, b]) => shape([tube(0.4, 0.65, 4, 6), "#5f3d2c", [0, 2, 0]], [ball(2.4), a, [0, 5.6, 0]], [ball(1.7), b, [1.4, 4.7, 0.6]], [ball(1.5), a, [-1.3, 4.9, -0.4]]));
const pine = shape([tube(0.3, 0.45, 2, 6), "#5f3d2c", [0, 1, 0]], [cone(2.1, 3.2), "#2f6b4c", [0, 3, 0]], [cone(1.6, 2.8), "#3a7d58", [0, 5, 0]], [cone(1, 2.2), "#46906a", [0, 6.8, 0]]);

const parts = {};
const g = createGame({
  id: "fox-dash", title: "Fox Dash", state: s,
  text: "Race through the autumn forest. Jump over logs, duck under branches, run around rocks and pick up berries on the way.",
  controls: ["Left and right: change path. Up or Space: jump. Down: duck.", "Swipe left or right to change path, up to jump, down to duck."],
  accent: "#ffb52e", ink: "#3b1c1a", sky: ["#5aa7c9", "#ffd9a0"], fog: [45, 125], fov: 58, wide: 40, shadow: 26, sun: [-16, 26, 6], tap: true,

  start() {
    Object.assign(s, { lane: 0, x: 0, y: 0, vy: 0, duck: 0, far: 0, speed: 16, lives: 3, safe: 0, next: 34, things: [], woods: [], counted: 0 });
    g.add(shape([box(260, 1, 260), "#a89a45", [0, -0.52, -60]], [box(LANE * 3 + 1.4, 1, 260), "#c98d52", [0, -0.48, -60]]));
    // Leaves on the path slide past to show the speed.
    s.leaves = scatter(shape([box(0.35, 0.05, 0.25), "#e8b04a"], [box(0.3, 0.05, 0.3), "#b5482c", [0.8, 0, 0.7]]), 90, (i) => leafAt(i));
    g.world.add(s.leaves);
    for (let i = 0; i < 64; i++) {
      const side = i % 2 ? 1 : -1, t = g.add(i % 5 === 0 ? pine : trees[i % 3], side * between(8, 9 + (i % 4) * 7), -0.3, -i * 2.2 + 8);
      t.rotation.y = Math.random() * TAU;
      t.scale.setScalar(between(0.8, 1.35));
      s.woods.push(t);
    }
    parts.fox = g.add(fox.body);
    parts.tail = mesh(fox.tail); parts.tail.position.set(0, 1.2, 0.9);
    parts.legs = [[-0.32, -0.65], [0.32, -0.65], [-0.32, 0.65], [0.32, 0.65]].map(([x, z]) => { const l = mesh(fox.leg); l.position.set(x, 0.75, z); parts.fox.add(l); return l; });
    parts.fox.add(parts.tail);
    g.lives(3, 3);
    grow();
  },

  update(dt, playing) {
    s.speed = playing ? 16 + 19 * (1 - Math.exp(-s.far / 1100)) : mix(s.speed, s.lives > 0 ? 12 : 0, ease(3, dt));
    const step = s.speed * dt;
    s.far += step;
    s.safe -= dt;
    s.duck -= dt;
    s.x += (s.lane * LANE - s.x) * ease(14, dt);
    s.vy -= GRAVITY * (s.duck > 0 && s.y > 0 ? 2.6 : 1) * dt; // ducking in the air lands faster
    s.y = Math.max(0, s.y + s.vy * dt);
    if (!s.y) s.vy = Math.max(0, s.vy);

    if (playing && Math.floor(s.far / 20) > s.counted) { s.counted++; g.points(1); }
    for (const t of s.things) {
      t.z += step;
      t.body.position.z = t.z;
      if (t.kind === "berry") {
        t.body.rotation.y += dt * 3;
        if (!t.gone && Math.abs(t.z) < 1.2 && Math.abs(t.x - s.x) < 1.4 && Math.abs(t.y - s.y - 1.1) < 1.5) {
          t.gone = true; t.body.visible = false;
          if (playing) { g.points(1); g.tone(660 + (s.berry = ((s.berry ?? 0) + 1) % 5) * 90, 0.14, "triangle", 0.1); g.burst(t.x, t.y, t.z, ["#ff3d5a", "#ffd0c0"], { count: 6, lift: 5 }); }
        }
      } else if (playing && s.safe <= 0 && Math.abs(t.z + 0.3) < (t.kind === "rock" ? 1.5 : 1) && Math.abs(t.x - s.x) < 1.7) {
        if (t.kind === "rock" || (t.kind === "log" && s.y < 0.85) || (t.kind === "branch" && s.duck <= 0)) hit(t);
      }
    }
    s.things = s.things.filter((t) => { if (t.z < 14) return true; g.world.remove(t.body); return false; });
    s.next -= step;
    if (s.next < 0 || s.things.length === 0) grow();
    for (const t of s.woods) { t.position.z += step; if (t.position.z > 14) t.position.z -= 140.8; }
    for (let i = 0; i < 90; i++) s.leaves.put(i, leafAt(i));

    const f = parts.fox, run = s.far * 0.75, low = s.duck > 0 && !s.y;
    f.position.set(s.x, s.y + (s.y ? 0 : Math.abs(Math.sin(run)) * 0.16), 0);
    f.scale.y += ((low ? 0.5 : 1) - f.scale.y) * ease(18, dt);
    f.rotation.set(clamp(s.vy * 0.02, -0.4, 0.4), (s.x - s.lane * LANE) * 0.16, (s.x - s.lane * LANE) * -0.05);
    f.visible = !(s.safe > 0 && playing && Math.floor(g.clock * 12) % 2);
    parts.legs.forEach((l, i) => { l.rotation.x = s.y ? (i < 2 ? -1 : 1) : Math.sin(run + (i % 3 ? 1.6 : 0)) * 0.9; });
    parts.tail.rotation.set(0.35 + Math.sin(run) * 0.15, Math.sin(run * 0.6) * 0.3, 0);
    if (g.playing) g.look(s.x * 0.6, 6.3, 9.6, s.x * 0.75, 1.6, -8);
    else g.look(Math.sin(g.clock * 0.25) * 3 + 4.5, 3.2, -7.5 + Math.sin(g.clock * 0.2), s.x, 1.3, 1);
    g.focus.set(0, 0, -14);
  },

  press: jump,
  swipe(way) {
    if (way === "up") jump();
    else if (way === "down") { s.duck = 0.62; g.tone(260, 0.15, "sine", 0.07, 150); }
    else { s.lane = clamp(s.lane + (way === "left" ? -1 : 1), -1, 1); g.tone(300, 0.08, "sine", 0.05, 380); }
  },
});

const leafAt = (i) => [((i * 37) % 100) / 10 - 5, 0.05, 12 - (((i * 1.6 - s.far) % 140) + 140) % 140, i];
function jump() {
  if (s.y > 0.05) return;
  s.vy = JUMP; s.y = 0.01; s.duck = 0;
  g.tone(330, 0.2, "sine", 0.09, 620);
}
function put(kind, lane, z, y = 0) {
  s.things.push({ kind, x: lane * LANE, z, y, body: g.add(shapes[kind], lane * LANE, y, z, kind === "berry" ? glowing : solid) });
}
// Adds the next row. One path is always free, or can be passed with a jump or a duck.
function grow() {
  const z = -120, rows = shuffle([-1, 0, 1]), hard = Math.min(s.far / 1500, 1), easy = pick(["free", "log", "branch"]);
  const blocks = Math.random() < 0.3 + hard * 0.5 ? 2 : 1;
  for (let i = 0; i < blocks; i++) put(pick(["rock", "rock", "log", "branch"]), rows[i], z);
  if (blocks === 1 && Math.random() < 0.4) put("log", rows[1], z);
  if (easy !== "free" && s.far > 120) put(easy, rows[2], z);
  if (Math.random() < 0.75) for (let i = 0; i < 4; i++) { // berries lead over a log or along the open path
    const over = easy === "log" && s.far > 120, d = (i - 1.5) * 1.7;
    put("berry", rows[2], z + (over ? d * 1.3 : 4 + i * 2), over ? 2.6 - d * d * 0.12 : 1.1);
  }
  s.next = Math.max(s.speed * mix(1.15, 0.86, hard), 16);
}
function hit(t) {
  s.lives--;
  s.safe = 1.6;
  g.lives(s.lives, 3);
  g.shake();
  g.tone(150, 0.35, "sawtooth", 0.12, 50);
  g.burst(s.x, 1.5, -1, ["#e8a02c", "#c23f2c", "#fff0dc"], { count: 20 });
  if (s.lives > 0) g.pop(s.lives === 1 ? "Last life" : "Ouch");
  else g.end(`The fox ran ${Math.round(s.far)} metres.`, 1.2);
}
g.run();
