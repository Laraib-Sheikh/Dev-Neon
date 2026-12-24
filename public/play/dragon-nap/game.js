// Dragon Nap — tiptoe past a sleeping dragon and carry the gems home. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, solid, glowing, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const WIDE = 7.4, HOME = 8.6, TOP = -6.2, HIDE = 1.45; // half width, the row of the burrow, how far north you can go, size of a hiding place
const s = { x: 0, z: HOME, face: Math.PI, carry: [], gems: [], rocks: [], mood: "sleep", left: 5, night: 1, need: 6, home: 0, lives: 3, safe: 0, spin: 0, grace: 0, eye: 0, breath: 0, goal: null, step: 0, caught: 0 };
const parts = {};
const COLORS = [["#4dd6ff", 1], ["#ff5fa8", 2], ["#ffd23f", 3]]; // the best gems lie nearest to the dragon

const gem = COLORS.map(([c]) => shape([cone(0.3, 0.42, 6), c, [0, 0.21, 0], [Math.PI, 0, 0]], [tube(0.17, 0.3, 0.16, 6), c, [0, 0.5, 0]]));
const mouse = shape([ball(0.36, 1), "#a99bb0", [0, 0.4, 0], [0, 0, 0], [0.95, 1, 1.15]], [ball(0.28, 1), "#b8abc0", [0, 0.76, 0.2]], [ball(0.17, 1), "#c9bccf", [-0.22, 1.02, 0.1], [0, 0, 0], [1, 1, 0.45]], [ball(0.17, 1), "#c9bccf", [0.22, 1.02, 0.1], [0, 0, 0], [1, 1, 0.45]], [ball(0.1, 1), "#ff9fb5", [-0.22, 1.02, 0.17], [0, 0, 0], [1, 1, 0.4]], [ball(0.1, 1), "#ff9fb5", [0.22, 1.02, 0.17], [0, 0, 0], [1, 1, 0.4]],
  [ball(0.055, 0), "#ff7f9c", [0, 0.72, 0.5]], [ball(0.045, 0), "#221a28", [-0.11, 0.83, 0.42]], [ball(0.045, 0), "#221a28", [0.11, 0.83, 0.42]], [tube(0.035, 0.05, 0.7, 5), "#ff9fb5", [0, 0.24, -0.6], [1.2, 0, 0]], [tube(0.31, 0.34, 0.16, 9), "#3aa76d", [0, 0.57, 0.08], [0.3, 0, 0]]);
const rock = [shape([ball(0.95, 1), "#7b7192", [0, 0.6, 0], [0.4, 0.8, 0], [1, 1.05, 0.9]], [ball(0.5, 0), "#8d84a3", [0.7, 0.3, 0.3]], [ball(0.3, 0), "#6c9a5b", [-0.3, 1.45, 0.1], [0, 0, 0], [1.5, 0.5, 1.2]]),
  shape([tube(0.42, 0.6, 1.5, 7), "#6f5a4c", [0, 0.75, 0]], [ball(0.42, 1), "#6c9a5b", [0, 1.5, 0], [0, 0, 0], [1.1, 0.35, 1.1]], [ball(0.25, 0), "#8b7362", [0.55, 0.2, 0.25]], [tube(0.12, 0.1, 0.4, 6), "#f7e7d0", [-0.55, 0.2, 0.3]], [cone(0.3, 0.24, 8), "#ff6b6b", [-0.55, 0.5, 0.3]])];

const G = "#3f9b6e", D = "#2f7d58", B = "#f3e2a6";
const dragonBody = shape([ball(2.3, 2), G, [0, 1.35, 0], [0, 0, 0], [1.25, 0.82, 0.95]], [ball(1.7, 2), B, [0, 1, 0.75], [0, 0, 0], [1.2, 0.72, 0.9]], [ball(0.75, 1), G, [2.2, 0.55, 1.1], [0, 0, 0], [1.2, 0.8, 1.3]], [ball(0.75, 1), G, [-2.2, 0.55, 1.1], [0, 0, 0], [1.2, 0.8, 1.3]],
  ...[-2.45, -2.15, -1.85, 1.85, 2.15, 2.45].map((x) => [cone(0.12, 0.35, 5), "#fff6df", [x, 0.25, 2.1], [Math.PI / 2, 0, 0]]), ...[-1.4, -0.7, 0, 0.7, 1.4].map((x, i) => [cone(0.32, 0.85, 4), "#f08a4b", [x, 3.05 - Math.abs(x) * 0.28, -0.5]]),
  ...[0, 1, 2, 3, 4, 5].map((i) => [ball(0.72 - i * 0.1, 1), i % 2 ? D : G, [2.6 + i * 0.62, 0.6 - i * 0.05, -0.6 + Math.sin(i * 0.8) * 0.9]]), [cone(0.42, 0.7, 4), "#f08a4b", [6.2, 0.45, -1], [0, 0, -1.4]]);
const dragonHead = shape([ball(1, 2), G, [0, 0.85, 0], [0, 0, 0], [1.1, 0.85, 1]], [ball(0.72, 2), G, [0, 0.6, 0.9], [0, 0, 0], [1.1, 0.7, 1]], [ball(0.5, 1), B, [0, 0.3, 0.85], [0, 0, 0], [1.3, 0.6, 1.2]], [ball(0.11, 0), D, [-0.28, 0.85, 1.55]], [ball(0.11, 0), D, [0.28, 0.85, 1.55]],
  [cone(0.2, 0.95, 6), "#fff0cf", [-0.6, 1.75, -0.35], [-0.5, 0, 0.35]], [cone(0.2, 0.95, 6), "#fff0cf", [0.6, 1.75, -0.35], [-0.5, 0, -0.35]], [cone(0.1, 0.24, 5), "#ffffff", [-0.42, 0.28, 1.45], [Math.PI, 0, 0]], [cone(0.1, 0.24, 5), "#ffffff", [0.42, 0.28, 1.45], [Math.PI, 0, 0]]);
const wing = shape([box(0.16, 0.16, 2.6), D, [0, 0, 0]], ...[-0.9, 0, 0.9].map((z) => [cone(0.7, 1.9, 3), "#5cb98a", [0.7, -0.1, z], [0, 0, -1.7], [1, 1, 0.18]]));
const lid = shape([ball(0.27, 1), D]), eyeball = shape([ball(0.25, 1), "#fff7c2"], [box(0.09, 0.34, 0.1), "#1f1420", [0, 0, 0.22]]);

const g = createGame({
  id: "dragon-nap", title: "Dragon Nap", state: s,
  text: "Creep up, grab the gems and carry them home to your burrow. When the dragon opens its eyes, stand still or hide behind a rock.",
  controls: ["Walk: arrows, W A S D, or hold the mouse where to go.", "Drag anywhere to walk. Let go to freeze."],
  accent: "#ffd23f", ink: "#231a3a", sky: ["#2a2358", "#8a5f9c"], fog: [30, 70], fov: 38, wide: 33, shadow: 15, sun: [-9, 20, 10], stick: true,

  start() {
    Object.assign(s, { x: 0, z: HOME, face: Math.PI, carry: [], gems: [], rocks: [], mood: "sleep", left: 5, night: 1, need: 6, home: 0, lives: 3, safe: 1.5, eye: 0, goal: null, step: 0, caught: 0 });
    g.hemi.intensity = 1.15; g.sun.color.set("#ffe0c2");
    cave();
    parts.mouse = g.add(mouse);
    setNight();
    g.lives(3, 3);
    g.sub(`Best ${g.best}`);
  },

  update(dt, playing) {
    if (playing) dragon(dt);
    if (playing && s.caught <= 0) walk(dt);
    if (s.caught > 0 && (s.caught -= dt) <= 0 && playing) goHome();
    // The sleeping dragon breathes slowly; its head lifts when it wakes.
    s.breath += dt * (s.mood === "sleep" ? 1.5 : 3);
    const awake = s.mood === "awake" ? 1 : s.mood === "stir" ? 0.35 : 0;
    s.eye += (awake - s.eye) * ease(s.mood === "awake" ? 14 : 7, dt);
    const puff = 1 + Math.sin(s.breath) * 0.03;
    parts.body.scale.set(puff, 1 + Math.sin(s.breath) * 0.05, puff);
    parts.head.position.set(0, 0.1 + s.eye * 2.2 + (s.mood === "stir" ? Math.sin(g.clock * 22) * 0.07 : 0), -7.1 + s.eye * 0.4);
    const see = clamp(Math.atan2(s.x, s.z + 7) , -0.8, 0.8) * s.eye;
    parts.head.rotation.set(0.12 * (1 - s.eye) + s.eye * 0.22, see + (s.mood === "awake" ? Math.sin(g.clock * 2.4) * 0.12 : 0), 0);
    parts.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.25 + s.eye * 0.75 + Math.sin(s.breath) * 0.04); });
    parts.lids.forEach((l) => { l.scale.set(1.05, mix(1.05, 0.25, s.eye), 1.05); l.position.y = 1.12 + s.eye * 0.2; });
    parts.light.material.opacity = s.mood === "awake" ? s.eye * 0.42 : 0;
    parts.shade.opacity = 0.35 + s.eye * 0.5;
    parts.zzz.forEach((z, i) => { const t = (g.clock * 0.35 + i / 3) % 1; z.visible = s.mood === "sleep"; z.position.set(1.5 + t * 1.6, 2 + t * 2.6, -5.6); z.scale.setScalar(0.35 + t * 0.6); z.quaternion.copy(g.camera.quaternion); });
    for (const q of s.gems) { q.body.rotation.y += dt * 1.6; q.body.position.y = 0.1 + Math.sin(g.clock * 2.5 + q.x) * 0.08; }
    s.carry.forEach((c, i) => { const k = ease(18, dt), b = c.body.position; b.x = mix(b.x, s.x - Math.sin(s.face) * 0.15, k); b.z = mix(b.z, s.z - Math.cos(s.face) * 0.15, k); b.y = mix(b.y, 1.15 + i * 0.42, k); });
    const look = clamp(s.z * 0.55, -2, g.tall ? 3.4 : 4.7), high = g.tall ? 19 : 13;
    if (g.playing) g.look(s.x * 0.2, high, look + high * (g.tall ? 0.8 : 1.02), s.x * 0.2, 0, look - (g.tall ? 1.6 : 3.4));
    else g.look(Math.sin(g.clock * 0.25) * 4, 5.5, 8.5, 0, 1.4, -4);
    g.focus.set(0, 0, 0);
  },

  press(p) { if (!p.key && !p.touch) aim(p); },
  move(p) { if (!p.touch && (p.dx || p.dy) && s.goal) aim(p); },
  release() { s.goal = null; },
});
const aim = (p) => { const at = g.pick(p); s.goal = { x: at.x, z: at.z }; };
const bare = (geometry, material = solid) => new THREE.Mesh(geometry, material);
const status = () => g.task(`${s.home} of ${s.need} gems`, `night ${s.night}`);

function cave() {
  const tiles = [];
  for (let x = -9; x <= 9; x += 2) for (let z = -11; z <= 11; z += 2) tiles.push([box(1.96, 0.2, 1.96), (x * 3 + z * 5) % 4 ? "#5d4f7a" : "#665786", [x, -0.1 + (Math.abs(x * z) % 3) * 0.015, z]]);
  g.add(shape([box(80, 0.2, 80), "#3b3158", [0, -0.24, 0]], ...tiles)).castShadow = false;
  const wall = [];
  for (let i = 0; i < 15; i++) for (const side of [-1, 1]) wall.push([cone(between(1, 1.7), between(2.6, 5.5), 6), pick(["#4a3f69", "#54487a", "#3f355c"]), [side * between(9.6, 11.4), 1.3, -12 + i * 1.8]]);
  for (let i = 0; i < 13; i++) wall.push([cone(between(1.3, 2.2), between(5, 9), 6), pick(["#4a3f69", "#54487a", "#3f355c"]), [-12 + i * 2, 2.4, -12.4 + between(-0.8, 0.6)]]);
  g.add(shape(...wall));
  for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1; g.add(shape([cone(0.3, 1.3, 5), pick(["#7ee8fa", "#c792ff", "#ff9ad5"]), [0, 0.6, 0], [0, 0, 0.15]], [cone(0.2, 0.8, 5), "#b8f2ff", [0.35, 0.35, 0.1], [0, 0, -0.35]]), side * between(8.3, 9.1), 0, -9 + i * 2.1, glowing); }
  // The hoard under the dragon, and the burrow at the other end
  g.add(shape(...Array.from({ length: 60 }, () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 4.6; return [tube(0.24, 0.24, 0.09, 8), pick(["#ffd23f", "#ffc02e", "#ffe27a"]), [Math.cos(a) * r, 0.06 + Math.max(0, 0.5 - r * 0.12), -8.6 + Math.sin(a) * r * 0.55], [between(-0.4, 0.4), 0, between(-0.4, 0.4)]]; })));
  g.add(shape([ball(1.7, 1), "#7a5a3c", [0, 0.1, 0.9], [0, 0, 0], [1.35, 1, 0.9]], [ball(0.85, 1), "#1c1420", [0, 0.5, -0.1], [0, 0, 0], [1, 1, 0.8]], [ball(0.5, 1), "#6c9a5b", [-1.2, 1.1, 0.7]], [ball(0.4, 1), "#6c9a5b", [1.3, 0.9, 0.6]]), 0, 0, HOME + 1.7);
  g.add(shape([tube(1.9, 1.9, 0.05, 28), "#ffd23f", [0, 0.02, 0]], [tube(1.7, 1.7, 0.06, 28), "#6f5f91", [0, 0.025, 0]]), 0, 0, HOME - 0.2).castShadow = false;
  parts.body = g.add(dragonBody, 0, 0, -9);
  parts.head = g.add(dragonHead, 0, 0, -7.1);
  parts.lids = []; parts.wings = [];
  for (const side of [-1, 1]) {
    const e = bare(eyeball); e.position.set(side * 0.55, 1.08, 0.72); e.rotation.y = side * 0.25; parts.head.add(e);
    const l = bare(lid); l.position.set(side * 0.55, 1.12, 0.74); parts.head.add(l); parts.lids.push(l);
    const w = bare(wing); w.castShadow = true; w.position.set(side * 1.7, 2.4, -0.4); w.scale.x = side; parts.body.add(w); parts.wings.push(w);
  }
  // While the dragon looks, the floor lights up. The dark patches behind rocks are safe.
  parts.light = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 16.5), new THREE.MeshBasicMaterial({ color: "#ffd24a", transparent: true, opacity: 0, depthWrite: false })); parts.light.rotation.x = -Math.PI / 2; parts.light.position.set(0, 0.07, -0.6); g.world.add(parts.light);
  parts.shade = new THREE.MeshBasicMaterial({ color: "#2c2350", transparent: true, opacity: 0, depthWrite: false });
  const z = shape([box(0.8, 0.16, 0.12), "#e9dcff", [0, 0.36, 0]], [box(0.95, 0.16, 0.12), "#e9dcff", [0, 0, 0], [0, 0, 0.75]], [box(0.8, 0.16, 0.12), "#e9dcff", [0, -0.36, 0]]);
  parts.zzz = [0, 1, 2].map(() => { const m = g.add(z); m.castShadow = false; return m; });
}

function setNight() {
  for (const q of [...s.gems, ...s.rocks, ...s.carry]) g.world.remove(q.body);
  s.gems = []; s.rocks = []; s.carry = []; s.home = 0;
  s.need = Math.min(4 + s.night * 2, 14);
  const apart = (x, z, list, d) => list.every((q) => Math.hypot(q.x - x, q.z - z) > d);
  for (let i = 0; i < 300 && s.rocks.length < 5; i++) { const x = between(-6.4, 6.4), z = between(-3.4, 5); if (apart(x, z, s.rocks, 3.4)) {
      const body = g.add(pick(rock), x, 0, z), shade = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.7), parts.shade);
      shade.rotation.x = -Math.PI / 2; shade.position.set(0, 0.1, 1.05); shade.renderOrder = 1; body.add(shade);
      s.rocks.push({ x, z, body });
    } }
  for (let i = 0; i < 900 && s.gems.length < s.need + 2; i++) {
    const kind = [0, 0, 1, 1, 2][s.gems.length % 5], x = between(-6.8, 6.8), z = [between(0.5, 5), between(-3, 1), between(-5.6, -3.2)][kind];
    if (!apart(x, z, s.rocks, 1.5) || !apart(x, z, s.gems, 1.3)) continue;
    s.gems.push({ x, z, kind, body: g.add(gem[kind], x, 0.1, z) });
  }
  s.mood = "sleep"; s.left = 5;
  status();
}

function dragon(dt) {
  s.left -= dt; s.safe -= dt;
  if (s.mood === "sleep" && Math.floor(s.breath / TAU) !== Math.floor((s.breath - dt * 1.5) / TAU)) g.tone(62, 1.1, "sawtooth", 0.035, 48); // a snore
  if (s.left > 0) return;
  const hard = clamp((s.night - 1) / 7, 0, 1);
  if (s.mood === "sleep") { s.mood = "stir"; s.left = mix(1.05, 0.62, hard); g.pop("Freeze!"); g.tone(130, 0.5, "sawtooth", 0.09, 190); }
  else if (s.mood === "stir") { s.mood = "awake"; s.left = between(1.5, 2.3 + hard); s.grace = 0.22; g.tone(190, 0.4, "sawtooth", 0.1, 110); }
  else { s.mood = "sleep"; s.left = between(mix(3.4, 2, hard), mix(5.6, 3.8, hard)); g.tone(420, 0.3, "sine", 0.06, 260); }
}

function walk(dt) {
  let { x, y } = g.held();
  if (!x && !y && s.goal) { const dx = s.goal.x - s.x, dz = s.goal.z - s.z, d = Math.hypot(dx, dz); if (d > 0.25) { x = dx / d; y = -dz / d; } }
  const power = Math.min(1, Math.hypot(x, y)), pace = 4.9 * (1 - Math.min(s.carry.length, 5) * 0.09), moving = power > 0.12;
  if (moving) {
    s.x = clamp(s.x + x * pace * dt, -WIDE, WIDE); s.z = clamp(s.z - y * pace * dt, TOP, HOME + 0.3);
    for (const r of s.rocks) { const dx = s.x - r.x, dz = s.z - r.z, d = Math.hypot(dx, dz) || 1; if (d < 1.15) { s.x = r.x + (dx / d) * 1.15; s.z = r.z + (dz / d) * 1.15; } }
    const to = Math.atan2(x, -y); s.face += (((to - s.face + Math.PI) % TAU + TAU) % TAU - Math.PI) * ease(14, dt);
    s.step += dt * pace * 2.6;
  }
  parts.mouse.position.set(s.x, moving ? Math.abs(Math.sin(s.step)) * 0.12 : 0, s.z);
  parts.mouse.rotation.set(0, s.face, moving ? Math.sin(s.step) * 0.08 : 0);
  // Behind a rock means the rock is between the mouse and the dragon.
  s.hidden = s.z > HOME - 1.9 && Math.abs(s.x) < 2 || s.rocks.some((r) => Math.abs(r.x - s.x) < HIDE && s.z > r.z + 0.2 && s.z < r.z + 2.1);
  parts.mouse.visible = !(s.safe > 0 && Math.floor(g.clock * 11) % 2);

  if (s.mood === "awake") { s.grace -= dt; if (moving && !s.hidden && s.grace <= 0 && s.safe <= 0) return spotted(); }
  for (const q of s.gems) if (s.carry.length < 5 && Math.hypot(q.x - s.x, q.z - s.z) < 0.85) {
    q.got = true; s.carry.push(q);
    g.tone(700 + s.carry.length * 80, 0.12, "sine", 0.1, 1000 + s.carry.length * 80);
  }
  s.gems = s.gems.filter((q) => !q.got);
  if (s.carry.length && s.z > HOME - 1.7 && Math.abs(s.x) < 1.9) bring();
}

function bring() {
  const n = s.carry.length, gain = s.carry.reduce((t, c) => t + COLORS[c.kind][1], 0) + (n > 2 ? n - 2 : 0);
  for (const c of s.carry) g.world.remove(c.body);
  s.carry = []; s.home += n;
  g.points(gain);
  g.pop(`+${gain}`);
  g.chime(523, 659, 784);
  g.burst(s.x, 1, s.z, COLORS.map((c) => c[0]), { count: 10 + n * 6, force: 4 });
  status();
  if (s.home < s.need) return;
  s.night++;
  g.points(5);
  g.toast(`All gems home, +5. Night ${s.night}: the dragon sleeps more lightly.`, 3);
  g.chime(523, 659, 784, 1046, 1318);
  s.safe = 1.5;
  setNight();
}

function spotted() {
  s.lives--; s.caught = 0.9; s.goal = null;
  g.lives(s.lives, 3);
  g.shake(1.4);
  g.pop(s.lives ? "Spotted!" : "Caught!");
  g.tone(150, 0.8, "sawtooth", 0.16, 60);
  g.burst(s.x, 0.8, s.z, ["#ff8a3c", "#ffd23f", "#ff5a3c"], { count: 34, force: 6, lift: 7 });
  for (const c of s.carry) { // dropped gems stay where they fell
    const x = clamp(s.x + between(-1.2, 1.2), -WIDE, WIDE), z = clamp(s.z + between(-1.2, 1.2), TOP, 5);
    c.got = false; c.x = x; c.z = z; c.body.position.set(x, 0.1, z); s.gems.push(c);
  }
  s.carry = [];
  if (s.lives <= 0) g.end(`The dragon caught you on night ${s.night}.`, 1.2);
}
function goHome() { Object.assign(s, { x: 0, z: HOME, face: Math.PI, safe: 2, mood: "sleep", left: 4 }); }
g.run();
