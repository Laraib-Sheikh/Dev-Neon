// Drift Balloon — you control the flame, the wind does the steering. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, star, shape, mesh, scatter, plain, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

// Four layers of air, from low to high. Each always blows the same way.
const WINDS = [-4.5, 4, -6.5, 6], BAND = 5.5, FLOOR = 1.6, TOP = 21.5, SIDE = 17, REACH = 3.1;
const s = { x: 0, y: 8, z: 0, vx: 0, vy: 0, hold: false, gas: 1, lives: 3, safe: 0, things: [], guide: null, count: 0, row: 0, shift: 0 };

const layer = (y) => clamp(Math.floor(y / BAND), 0, 3);
function drift(o, hold, dt) { // the same for the player and for the guide that lays out the stars
  o.vy += ((hold ? 6.4 : -4.8) - o.vy) * ease(2.6, dt);
  o.y = clamp(o.y + o.vy * dt, FLOOR, TOP);
  o.vx += (WINDS[layer(o.y)] - o.vx) * ease(1.7, dt);
  o.x = clamp(o.x + o.vx * dt, -SIDE, SIDE);
}

const skin = [], g0 = new THREE.SphereGeometry(2.1, 16, 12).toNonIndexed(), pts = g0.attributes.position.array;
for (let i = 0; i < pts.length; i += 9) {
  const a = Math.atan2(pts[i + 2] + pts[i + 5] + pts[i + 8], pts[i] + pts[i + 3] + pts[i + 6]), piece = new THREE.BufferGeometry();
  piece.setAttribute("position", new THREE.Float32BufferAttribute(pts.slice(i, i + 9), 3));
  skin.push([piece, ["#ff5d6c", "#fff3dc", "#ffb52e", "#fff3dc"][Math.floor(((a + Math.PI) / TAU) * 16 + 0.001) % 4], [0, 2.4, 0]]);
}
const balloon = shape(...skin, [tube(1.15, 0.6, 0.9, 10), "#ff5d6c", [0, 0.25, 0]], [box(1.1, 0.8, 1.1), "#a5673f", [0, -1.5, 0]], [box(1.22, 0.16, 1.22), "#6e4329", [0, -1.1, 0]],
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [box(0.05, 1.2, 0.05), "#4a3328", [x * 0.5, -0.6, z * 0.5]]), [ball(0.24), "#f2c79c", [0, -0.78, 0]], [ball(0.26), "#3f6fc9", [0, -0.68, -0.04]]);
const fire = shape([cone(0.28, 1.1, 7), "#ffb020", [0, -0.1, 0]], [cone(0.15, 0.7, 6), "#fff6b8", [0, -0.15, 0.02]]);
const storm = shape([ball(1.7), "#4f5574"], [ball(1.3), "#5d6485", [1.7, -0.2, 0.2]], [ball(1.25), "#454b69", [-1.6, -0.3, 0]], [ball(1), "#6a7194", [0.5, 0.9, 0.3]], [box(0.35, 1.3, 0.12), "#ffe14a", [0.15, -2, 0], [0, 0, 0.35]], [box(0.35, 1.2, 0.12), "#ffe14a", [-0.05, -2.9, 0], [0, 0, 0.35]]);
const starShape = star(0.95, 0.35), gold = plain("#ffd23f", { emissive: "#d08a00", side: 2 });
const blowRight = shape([box(2.4, 0.09, 0.09), "#ffffff", [-0.6, 0, 0]], [cone(0.26, 0.6, 4), "#ffffff", [0.8, 0, 0], [0, 0, -Math.PI / 2]]), blowLeft = shape([box(2.4, 0.09, 0.09), "#ffffff", [0.6, 0, 0]], [cone(0.26, 0.6, 4), "#ffffff", [-0.8, 0, 0], [0, 0, Math.PI / 2]]);
const air = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false });
const tree = shape([tube(0.25, 0.35, 1.2, 6), "#7b4f33", [0, 0.6, 0]], [ball(1.3), "#4f9a52", [0, 2, 0]], [ball(0.9), "#68b062", [0.8, 1.6, 0.3]]);
const farm = shape([box(2.8, 2, 2.2), "#fff3dc", [0, 1, 0]], [cone(2.3, 1.5, 4), "#d9563f", [0, 2.7, 0], [0, Math.PI / 4, 0]], [box(0.6, 1.1, 0.1), "#7b4f33", [0, 0.55, 1.12]]);
const FIELDS = ["#a8cf6a", "#c9d46b", "#8abf62", "#e0c86a", "#9ac77a"].map((c) => plain(c)), PER = 5, ROWS = 9, DEEP = 26, WIDE = 30;
const parts = {};

const g = createGame({
  id: "drift-balloon", title: "Drift Balloon", state: s,
  text: "You can only go up or down. The wind blows left or right at different heights, so change height to steer. Collect stars to refill your gas.",
  controls: ["Hold Space or the mouse button to rise. Let go to sink.", "Hold the screen to rise. Let go to sink."],
  accent: "#ffb52e", ink: "#20405a", sky: ["#4fa6e8", "#fff0dc"], fog: [70, 190], fov: 50, wide: 40, shadow: 34, sun: [-14, 40, 12],

  start() {
    Object.assign(s, { x: 0, y: 8, z: 0, vx: 0, vy: 0, hold: false, gas: 1, lives: 3, safe: 0, things: [], count: 0, row: 0, shift: 0 });
    s.guide = { x: 0, y: 8, z: -16, vx: 0, vy: 0, goal: 8, turn: 0, star: 0 };
    parts.fields = Array.from({ length: PER * ROWS }, (_, i) => { const m = g.add(box(WIDE - 0.6, 0.4, DEEP - 0.6), 0, -0.6, 0, FIELDS[(i * 7 + (i % 3)) % 5]); m.castShadow = false; return m; });
    g.add(box(400, 0.2, 500), 0, -0.75, 0, plain("#7fae5c")).castShadow = false;
    parts.base = g.world.children[g.world.children.length - 1];
    parts.trees = scatter(tree, 90, (i) => treeAt(i));
    parts.farms = scatter(farm, 9, (i) => farmAt(i));
    parts.left = scatter(blowLeft, 34, () => [0, -50, 0], air); parts.right = scatter(blowRight, 34, () => [0, -50, 0], air);
    parts.left.castShadow = parts.right.castShadow = parts.left.receiveShadow = parts.right.receiveShadow = false;
    g.world.add(parts.trees, parts.farms, parts.left, parts.right);
    parts.balloon = g.add(balloon);
    parts.fire = mesh(fire, new THREE.MeshBasicMaterial({ vertexColors: true }));
    parts.fire.castShadow = false;
    parts.balloon.add(parts.fire);
    parts.shade = g.add(tube(1.3, 1.3, 0.02, 16), 0, 0, 0, plain("#20405a", { transparent: true, opacity: 0.3, depthWrite: false }));
    parts.shade.castShadow = false;
    plan();
    g.lives(3, 3);
    g.bar(1);
    if (g.playing) g.toast("Watch the white arrows to see where the wind blows", 4);
  },

  update(dt, playing) {
    const pace = playing ? 9 + 5 * (1 - Math.exp(s.z / 900)) : 7, auto = !playing && s.lives > 0 && s.gas > 0;
    let hold = s.hold && playing;
    if (auto) { const next = s.things.find((t) => t.star && t.z < s.z - 1); hold = next ? s.y < next.y + 0.3 : s.y < 9; }
    if (!playing && !auto) { s.y = Math.max(FLOOR, s.y - 5 * dt); } else drift(s, hold, dt);
    s.z -= pace * dt;
    s.safe -= dt;
    if (playing) {
      s.gas -= dt * (hold ? 1 / 17 : 1 / 34);
      g.bar(s.gas);
      if (s.gas <= 0) { g.tone(300, 0.8, "sine", 0.1, 80); g.end(`You ran out of gas after ${Math.round(-s.z)} metres.`, 1.4); }
      if (hold && Math.random() < dt * 14) g.tone(between(70, 95), 0.12, "sawtooth", 0.025);
    }
    for (const t of s.things) {
      if (t.star) t.body.rotation.y += dt * 2.4; else t.body.position.y = t.y + Math.sin(g.clock * 1.3 + t.z) * 0.35;
      if (t.gone) continue;
      const d = Math.hypot(t.x - s.x, t.z - s.z, t.star ? (t.y - s.y - 0.8) * 0.75 : t.y - s.y - 0.9);
      if (t.star && d < REACH) {
        t.gone = true; t.body.visible = false;
        if (!playing) continue;
        s.gas = Math.min(1, s.gas + 0.16); s.row++;
        g.points(1 + (s.row % 10 === 0 ? 5 : 0));
        if (s.row % 10 === 0) g.pop(`${s.row} stars in a row +5`);
        g.tone(523 * 2 ** ([0, 2, 4, 7, 9][s.row % 5] / 12), 0.3, "triangle", 0.12);
        g.burst(t.x, t.y, t.z, ["#ffd23f", "#fff6c9"], { count: 9 });
      } else if (!t.star && d < 3.4 && playing && s.safe <= 0) {
        s.lives--; s.safe = 2; s.row = 0; s.vy = -3;
        g.lives(s.lives, 3); g.shake();
        g.tone(90, 0.6, "sawtooth", 0.14, 40); g.tone(1200, 0.1, "square", 0.04, 200);
        g.burst(s.x, s.y + 1, s.z, ["#ffe14a", "#5d6485", "#ffffff"], { count: 24, force: 8 });
        if (s.lives <= 0) g.end(`A storm stopped you after ${Math.round(-s.z)} metres.`, 1.4); else g.pop(s.lives === 1 ? "Last life" : "Storm cloud");
      }
      if (t.star && !t.gone && t.z > s.z + 3) { t.gone = true; s.row = 0; s.shift = s.x - t.x; } // off course
    }
    // After a miss, the stars ahead drift towards the player's course, so it is always possible to catch up.
    const move = s.shift * ease(1.1, dt);
    s.shift -= move;
    for (const t of s.things) if (t.z < s.z - 12) { t.x += move; t.body.position.x = t.x; }
    s.guide.x = clamp(s.guide.x + move, -SIDE, SIDE);
    s.things = s.things.filter((t) => { if (t.z < s.z + 9) return true; g.world.remove(t.body); return false; });
    plan();

    parts.balloon.position.set(s.x, s.y, s.z);
    parts.balloon.rotation.set(0, Math.sin(g.clock * 0.3) * 0.4, -s.vx * 0.022);
    parts.balloon.visible = !(s.safe > 0 && playing && Math.floor(g.clock * 12) % 2);
    parts.fire.scale.setScalar(hold ? between(0.85, 1.15) : 0.01);
    parts.shade.position.set(s.x, -0.36, s.z);
    parts.shade.scale.setScalar(1.25 - s.y * 0.02);
    parts.base.position.z = s.z - 120;
    parts.fields.forEach((m, i) => { const row = Math.floor(i / PER), z = wrap(row * DEEP, ROWS * DEEP); m.position.set(((i % PER) - 2) * WIDE, -0.6, z); });
    for (let i = 0; i < 90; i++) parts.trees.put(i, treeAt(i));
    for (let i = 0; i < 9; i++) parts.farms.put(i, farmAt(i));
    for (let i = 0; i < 68; i++) { // arrows that move with the wind of their layer
      const l = i % 4, w = WINDS[l], n = Math.floor(i / 2), x = ((((i * 7.7 + g.clock * w) + 24) % 48) + 48) % 48 - 24;
      (w < 0 ? parts.left : parts.right).put(n, [x, (l + 0.25 + ((i * 0.37) % 0.6)) * BAND, wrap(i * 1.5, 102) - 4]);
    }
    if (g.playing) g.look(s.x * 0.62, mix(s.y, 11, 0.45) + 4.6, s.z + 19, s.x * 0.66, mix(s.y, 11, 0.45) + 0.3, s.z - 9);
    else g.look(s.x + 9 + Math.sin(g.clock * 0.2) * 3, s.y + 1, s.z + 10, s.x - 0.8, s.y - 0.8, s.z - 4);
    g.focus.set(s.x, 0, s.z - 14);
  },

  press() { s.hold = true; },
  release() { s.hold = false; },
});

// Repeats something along the way, so the ground never ends.
const wrap = (z, length) => s.z + 22 - (((z + s.z + 22) % length) + length) % length;
const treeAt = (i) => [Math.sin(i * 12.9) * 58, -0.4, wrap(i * 2.4, 216), i, 0.8 + (i % 5) * 0.16];
const farmAt = (i) => [Math.sin(i * 5.1) * 40, -0.4, wrap(i * 24 + 7, 216), i, 1.1];

// A second, invisible balloon flies ahead. Stars go where it has been, so every star can be reached.
function plan() {
  const o = s.guide, step = 0.05;
  while (o.z > s.z - 110) {
    const pace = 9 + 5 * (1 - Math.exp(o.z / 900));
    if ((o.turn -= step) <= 0) {
      const l = o.x > 9 ? pick([0, 2]) : o.x < -9 ? pick([1, 3]) : Math.floor(Math.random() * 4);
      o.goal = (l + 0.5) * BAND; o.turn = between(1.7, 3.4);
    }
    drift(o, o.y < o.goal, step);
    o.z -= pace * step;
    if ((o.star -= step) > 0) continue;
    o.star = between(1.1, 1.7);
    s.count++;
    s.things.push({ star: true, x: o.x, y: o.y + 0.8, z: o.z, body: g.add(starShape, o.x, o.y + 0.8, o.z, gold) });
    if (s.count > 5 && Math.random() < Math.min(0.35 + s.count * 0.006, 0.8)) {
      const a = Math.random() * TAU, away = between(7, 10), x = o.x + Math.cos(a) * away, y = o.y + Math.sin(a) * away;
      if (y > 3 && y < 23 && Math.abs(x) < SIDE + 3) s.things.push({ x, y, z: o.z, body: g.add(storm, x, y, o.z) });
    }
  }
}
g.run();
