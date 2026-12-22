// Windy Arrow — archery with wind and distance to think about. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, mesh, scatter, plain, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const FAST = 46, GRAVITY = 9.8, LIVES = 4, BOW = [0, 1.75, 0];
const s = { yaw: 0, pitch: 0.06, wind: 0, target: null, arrow: null, stuck: [], lives: LIVES, shots: 0, hits: 0, wait: 0, row: 0, pull: 0, used: false };

const arrowShape = shape([tube(0.035, 0.035, 1.9, 5), "#e8c890", [0, 0, 0], [Math.PI / 2, 0, 0]], [cone(0.09, 0.3, 5), "#4a4f5c", [0, 0, -1.05], [-Math.PI / 2, 0, 0]], [box(0.3, 0.02, 0.35), "#e8453c", [0, 0, 0.85]], [box(0.02, 0.3, 0.35), "#e8453c", [0, 0, 0.85]]);
const limbs = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.1; return [box(0.09, 0.3, 0.12), i > 4 && i < 8 ? "#5b3626" : "#a5673f", [0, Math.sin(a) * 1.35, -Math.cos(a) * 1.35 + 0.75], [-a, 0, 0]]; });
const bowShape = shape(...limbs, [box(0.025, 2.35, 0.025), "#ffffff", [0, 0, 0.08]]);
const rings = [["#ffffff", 1], ["#3f8fe0", 0.78], ["#e8453c", 0.52], ["#ffd23f", 0.24]];
const face = shape(...rings.map(([c, r], i) => [tube(r, r, 0.16 + i * 0.03, 22), c, [0, 0, 0], [Math.PI / 2, 0, 0]]), [tube(1.07, 1.07, 0.14, 22), "#8a5a37", [0, 0, -0.03], [Math.PI / 2, 0, 0]]);
const legs = shape([box(0.12, 1, 0.12), "#8a5a37", [-0.55, -0.5, -0.25], [0.12, 0, -0.12]], [box(0.12, 1, 0.12), "#8a5a37", [0.55, -0.5, -0.25], [0.12, 0, 0.12]]);
const balloon = shape([ball(1.1, 2), "#ff7a9c", [0, 0, 0], [0, 0, 0], [1, 1.15, 1]], [cone(0.2, 0.3, 6), "#e35d80", [0, -1.35, 0]], [box(0.03, 1.4, 0.03), "#ffffff", [0, -2.1, 0]]);
const tree = shape([tube(0.35, 0.5, 2.4, 6), "#7b4f33", [0, 1.2, 0]], [ball(2), "#5a9e4b", [0, 3.8, 0]], [ball(1.4), "#76b85e", [1.2, 3.1, 0.5]]);
const hill = shape([ball(1, 2), "#8cc474", [0, 0, 0], [0, 0, 0], [1, 0.42, 1]]);
const sock = shape([cone(0.42, 2.3, 8), "#ff8a3c", [1.2, 0, 0], [0, 0, -Math.PI / 2]], [tube(0.33, 0.37, 0.4, 8), "#ffffff", [0.75, 0, 0], [0, 0, -Math.PI / 2]]);
const cloud = shape([ball(3), "#ffffff"], [ball(2.2), "#ffffff", [3.2, -0.5, 0]], [ball(2), "#ffffff", [-3, -0.6, 0]]);
const dot = new THREE.MeshBasicMaterial({ color: "#1f3b46", transparent: true, opacity: 0.8 });
const parts = {}, away = new THREE.Vector3(0, 0, -1);

const g = createGame({
  id: "windy-arrow", title: "Windy Arrow", state: s,
  text: "Hit the target with your bow. Arrows drop on the way and the wind pushes them, so aim a little higher and into the wind.",
  controls: ["Aim with the mouse and click to shoot. Or arrow keys and Space.", "Drag to aim, then let go to shoot."],
  accent: "#ffd23f", ink: "#1f3b46", sky: ["#4a9fe0", "#fdf0d0"], fog: [70, 210], fov: 40, wide: 30, shadow: 34, sun: [-18, 30, 16],

  start() {
    Object.assign(s, { yaw: 0, pitch: 0.06, wind: 0, target: null, arrow: null, stuck: [], lives: LIVES, shots: 0, hits: 0, wait: 0, row: 0, pull: 0 });
    g.add(shape([box(400, 1, 400), "#9ccc6e", [0, -0.5, -120]], [box(9, 0.04, 110), "#aed884", [0, 0.01, -50]], ...[20, 30, 40, 50].map((z) => [box(9, 0.05, 0.25), "#ffffff", [0, 0.02, -z]])));
    g.world.add(scatter(hill, 9, (i) => [(i - 4) * 38 + between(-6, 6), -1, -125 - (i % 3) * 18, 0, between(22, 42)]));
    g.world.add(scatter(tree, 46, (i) => { const side = i % 2 ? 1 : -1; return [side * between(13, 48), 0, -between(6, 95), i, between(0.8, 1.7)]; }));
    for (const c of ["#ffffff", "#ff86a8", "#ffd23f"]) g.world.add(scatter(shape([ball(0.16, 0), c, [0, 0.3, 0]], [box(0.04, 0.3, 0.04), "#5a9e4b", [0, 0.14, 0]]), 50, () => [pick([-1, 1]) * between(4.8, 15), 0, -between(2, 60)]));
    parts.clouds = [0, 1, 2, 3, 4].map((i) => g.add(cloud, (i - 2) * 34, 34 + (i % 2) * 9, -130));
    g.add(shape([tube(0.07, 0.09, 5.4, 6), "#ffffff", [0, 2.7, 0]]), -5.6, 0, -13);
    parts.sock = g.add(sock, -5.6, 5.2, -13);
    parts.bow = g.add(bowShape);
    parts.nock = mesh(arrowShape);
    parts.bow.add(parts.nock);
    parts.dots = Array.from({ length: 7 }, (_, i) => { const m = g.add(ball(0.085 - i * 0.006), 0, 0, 0, dot); m.castShadow = false; return m; });
    g.lives(LIVES, LIVES);
    setTarget();
  },

  update(dt, playing) {
    if (playing) { const h = g.held(); s.yaw -= h.x * dt * 0.35; s.pitch += h.y * dt * 0.3; }
    else { s.yaw = Math.sin(g.clock * 0.4) * 0.12; s.pitch = 0.1; }
    s.yaw = clamp(s.yaw, -0.55, 0.55); s.pitch = clamp(s.pitch, -0.12, 0.6);
    s.pull += ((s.arrow || s.wait > 0 ? 0 : 1) - s.pull) * ease(7, dt);
    const t = s.target;
    if (t) {
      t.age += dt;
      t.x = t.home + Math.sin(t.age * t.pace) * t.reach;
      t.y = t.high + (t.hung ? Math.sin(t.age * 1.6) * 0.7 : 0);
      t.body.position.set(t.x, t.y, t.z);
      t.body.scale.setScalar(t.r * Math.min(1, t.age * 4));
    }
    if (s.wait > 0 && (s.wait -= dt) <= 0) { if (s.renew) setTarget(); s.renew = false; }

    const a = s.arrow;
    if (a) for (let k = 0; k < 4 && s.arrow; k++) fly(a, dt / 4);
    const dir = aimed();
    parts.bow.position.set(...BOW);
    parts.bow.quaternion.setFromUnitVectors(away, dir);
    parts.nock.visible = s.pull > 0.3;
    parts.nock.position.z = -0.75 + s.pull * 0.65;
    parts.dots.forEach((m, i) => {
      const time = 0.09 + i * 0.045;
      m.visible = playing && !s.arrow && s.pull > 0.6;
      m.position.set(BOW[0] + dir.x * FAST * time + 0.5 * s.wind * time * time, BOW[1] + dir.y * FAST * time - 0.5 * GRAVITY * time * time, BOW[2] + dir.z * FAST * time);
    });
    parts.sock.rotation.set(0, s.wind < 0 ? Math.PI : 0, -(0.9 - Math.min(Math.abs(s.wind) / 6, 1) * 0.85) + Math.sin(g.clock * 6) * 0.07);
    parts.clouds.forEach((c, i) => { c.position.x += (s.wind * 0.5 + 0.3) * dt; if (Math.abs(c.position.x) > 95) c.position.x *= -0.98; });
    if (g.playing) g.look(-s.yaw * -1.2 + 0.85, 2.75, 4.9, -s.yaw * 9 + 0.35, 2.7 + s.pitch * 5, -24);
    else g.look(4.4 + Math.sin(g.clock * 0.25), 2.6, 4.2, -1.2, 1.7, -7);
    g.focus.set(0, 0, -22);
  },

  press(p) { if (p.key || !p.touch) shoot(); else s.used = false; },
  move(p) {
    if (p.touch) { s.yaw -= p.dx * 0.0016; s.pitch -= p.dy * 0.0016; if (Math.abs(p.dx) + Math.abs(p.dy) > 0) s.used = true; return; }
    const at = g.pick(p, "z", -30), dx = at.x - BOW[0], dy = at.y - BOW[1];
    s.yaw = -Math.atan2(dx, 30); s.pitch = Math.atan2(dy, Math.hypot(30, dx));
  },
  release(p) { if (p.touch && s.used) { s.used = false; shoot(); } },
});

const aimed = () => new THREE.Vector3(-Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(s.yaw) * Math.cos(s.pitch));
function setTarget() {
  if (s.target) g.world.remove(s.target.body);
  const n = s.hits, hard = Math.min(n / 25, 1), hung = n > 2 && Math.random() < 0.4, moves = n > 5 && Math.random() < 0.35 + hard * 0.3;
  const body = g.add(face);
  if (hung) { const b = mesh(balloon); b.position.y = 3.7; body.add(b); } else body.add(mesh(legs));
  const r = mix(1.75, 1.15, hard), z = -(n < 2 ? 18 + n * 4 : between(20, mix(34, 52, hard))), reach = moves ? between(1.5, 3.5) : 0;
  s.target = { body, r, z, hung, high: hung ? between(3.5, 7.5) : r * 1.55, home: between(-1, 1) * (3 + hard * 5), pace: between(0.7, 1.1) + hard * 0.3, reach, age: 0, x: 0, y: 0 };
  s.target.x = s.target.home;
  s.wind = n < 2 ? 0 : Math.round(between(-1, 1) * mix(4, 8, hard) * 2) / 2;
  const name = s.wind ? `Wind ${s.wind < 0 ? "←" : "→"} ${Math.abs(s.wind)}` : "No wind";
  g.task(`${Math.round(-z)} m`, name);
}
function shoot() {
  if (s.arrow || s.wait > 0) return;
  const v = aimed().multiplyScalar(FAST), body = g.add(arrowShape, ...BOW);
  s.arrow = { body, v, p: new THREE.Vector3(...BOW) };
  s.shots++;
  g.tone(420, 0.16, "triangle", 0.12, 120);
  g.tone(1400, 0.25, "sine", 0.02, 500);
}
function fly(a, dt) {
  const before = a.p.z;
  a.v.y -= GRAVITY * dt; a.v.x += s.wind * dt;
  a.p.addScaledVector(a.v, dt);
  a.body.position.copy(a.p);
  a.body.quaternion.setFromUnitVectors(away, a.v.clone().normalize());
  const t = s.target;
  if (before > t.z && a.p.z <= t.z) {
    const d = Math.hypot(a.p.x - t.x, a.p.y - t.y) / t.r;
    if (d <= 1.05) return hit(a, d);
  }
  if (a.p.y < 0.05 || a.p.z < t.z - 16) miss(a);
}
function hit(a, d) {
  const n = d < 0.27 ? 5 : d < 0.55 ? 3 : d < 0.8 ? 2 : 1, t = s.target;
  s.arrow = null; s.hits++; s.renew = true; s.wait = 0.8;
  t.body.attach(a.body);
  t.reach *= 0; t.home = t.x;
  g.points(n);
  s.row = n === 5 ? s.row + 1 : 0;
  if (n === 5 && s.lives < LIVES) { s.lives++; g.lives(s.lives, LIVES); g.pop("Bullseye +5, a life back"); }
  else g.pop(n === 5 ? "Bullseye +5" : `Hit +${n}`);
  g.tone(170, 0.14, "triangle", 0.2, 90);
  g.chime(...(n === 5 ? [659, 784, 1046] : [523, 659]));
  g.burst(t.x, t.y, t.z + 0.4, ["#ffd23f", "#ffffff", "#e8453c"], { count: n * 5, size: 1.4 });
}
function miss(a) {
  s.arrow = null; s.wait = 0.35;
  if (a.p.y < 0.3) { a.body.position.y = 0.35; s.stuck.push(a.body); if (s.stuck.length > 8) g.world.remove(s.stuck.shift()); } else g.world.remove(a.body);
  s.lives--; s.row = 0;
  g.lives(s.lives, LIVES);
  g.tone(150, 0.2, "triangle", 0.12, 80);
  if (s.lives <= 0) return g.end(`You hit ${s.hits} ${s.hits === 1 ? "target" : "targets"} with ${s.shots} ${s.shots === 1 ? "arrow" : "arrows"}.`);
  const t = s.target, x = a.p.x - t.x;
  g.pop(a.p.z > t.z + 0.5 ? "Too short" : Math.abs(x) > t.r ? (x < 0 ? "Too far left" : "Too far right") : a.p.y > t.y ? "Too high" : "Too low");
}
g.run();
