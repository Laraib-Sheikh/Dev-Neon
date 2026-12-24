// Curve Kick — bend free kicks around the wall. By Dev Neon.
import { THREE, createGame, box, tube, ball, shape, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const GOAL = { w: 3.7, h: 2.45 }, FLIGHT = 0.95, MISSES = 3; // half width and height of the goal
const s = { ball: { x: 0, z: 18 }, shot: null, trail: [], keeper: { x: 0, lean: 0, y: 0 }, wall: [], star: null, lives: 3, goals: 0, streak: 0, rest: 0, aim: { x: 0, y: 1.3 }, bend: 0, keys: false, net: 0 };
const parts = {};

const football = shape([ball(0.24, 2), "#ffffff"], ...[[0, 0.21, 0], [0.18, -0.05, 0.12], [-0.17, 0.02, 0.13], [0.02, -0.08, -0.2], [0.13, 0.1, -0.14], [-0.14, -0.13, -0.08]].map((p) => [ball(0.075, 0), "#2b2d42", p]));
const player = (shirt, shorts, skin, hair) => shape([box(0.17, 0.72, 0.2), skin, [-0.13, 0.36, 0]], [box(0.17, 0.72, 0.2), skin, [0.13, 0.36, 0]], [box(0.19, 0.32, 0.22), shirt, [-0.13, 0.16, 0]], [box(0.19, 0.32, 0.22), shirt, [0.13, 0.16, 0]], [box(0.48, 0.3, 0.27), shorts, [0, 0.83, 0]],
  [box(0.54, 0.62, 0.3), shirt, [0, 1.26, 0]], [box(0.13, 0.5, 0.17), shirt, [-0.33, 1.27, 0.03], [0.15, 0, -0.1]], [box(0.13, 0.5, 0.17), shirt, [0.33, 1.27, 0.03], [0.15, 0, 0.1]], [ball(0.21, 1), skin, [0, 1.77, 0]], [ball(0.215, 1), hair, [0, 1.84, -0.04], [0, 0, 0], [1.02, 0.75, 1]], [ball(0.028, 0), "#2b2028", [-0.08, 1.77, 0.19]], [ball(0.028, 0), "#2b2028", [0.08, 1.77, 0.19]]);
const WALL = [["#e9e3ff", "#d8a47f", "#3b2a22"], ["#e9e3ff", "#8a5a3c", "#1f1a1a"], ["#e9e3ff", "#f0c8a0", "#c47a2c"]].map(([shirt, skin, hair]) => player("#7a3ff0", shirt, skin, hair));
const keeper = player("#ffb703", "#23263a", "#c98d63", "#2a1c18");

const g = createGame({
  id: "curve-kick", title: "Curve Kick", state: s,
  text: "Swipe from the ball to a spot in the goal. Draw a curved line to bend the ball around the wall. Three misses and the match is over.",
  controls: ["Draw with the mouse. Or aim with the arrows and shoot with Space.", "Swipe from the ball to the goal."],
  accent: "#ffd60a", ink: "#143d2b", sky: ["#2d9cdb", "#d8f3ff"], fog: [60, 150], fov: 40, wide: 25, shadow: 20, sun: [-14, 22, 16],

  start() {
    Object.assign(s, { shot: null, trail: [], lives: MISSES, goals: 0, streak: 0, rest: 0, keys: false, draw: null, net: 0 });
    stadium();
    parts.ball = g.add(football);
    parts.keeper = g.add(keeper);
    parts.dots = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true })); m.visible = false; g.world.add(m); return m; });
    parts.spot = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 24), new THREE.MeshBasicMaterial({ color: "#ffd60a" })); parts.spot.visible = false; g.world.add(parts.spot);
    parts.star = g.add(shape([tube(0.42, 0.42, 0.06, 20), "#ff3d5a", [0, 0, 0], [Math.PI / 2, 0, 0]], [tube(0.29, 0.29, 0.08, 20), "#ffffff", [0, 0, 0], [Math.PI / 2, 0, 0]], [tube(0.16, 0.16, 0.1, 16), "#ff3d5a", [0, 0, 0], [Math.PI / 2, 0, 0]]));
    s.wall = [];
    setUp();
    g.lives(s.lives, MISSES);
    g.sub(`Best ${g.best}`);
  },

  update(dt, playing) {
    const k = s.keeper, hard = clamp(s.goals / 22, 0, 1);
    if (playing && s.keys && !s.shot && s.rest <= 0) {
      const h = g.held();
      s.aim.x = clamp(s.aim.x + h.x * 4 * dt, -4.4, 4.4); s.aim.y = clamp(s.aim.y + h.y * 3 * dt, 0.3, 3.2);
    }
    if (s.shot) fly(dt, hard);
    else if (s.rest <= 0) { // the keeper steps from side to side while waiting
      k.x += (Math.sin(g.clock * mix(1.1, 1.9, hard)) * mix(0.7, 1.4, hard) - k.x) * ease(4, dt);
      k.y = Math.abs(Math.sin(g.clock * 5)) * 0.05; k.lean *= 1 - ease(8, dt);
    }
    if (s.rest > 0 && (s.rest -= dt) <= 0 && playing) setUp();
    parts.keeper.position.set(k.x, k.y, 0.35);
    parts.keeper.rotation.z = -k.lean;
    s.wall.forEach((w, i) => { w.body.position.y = s.shot && s.shot.t < 0.7 ? Math.sin(clamp(s.shot.t / 0.7, 0, 1) * Math.PI) * mix(0.12, 0.35, hard) : Math.abs(Math.sin(g.clock * 2.4 + i)) * 0.02; });
    s.net *= 1 - ease(4, dt);
    parts.net.position.z = -s.net * 0.7;
    parts.star.rotation.y = Math.sin(g.clock * 2) * 0.4;
    parts.star.scale.setScalar(1 + Math.sin(g.clock * 4) * 0.05);
    preview();

    const b = s.ball, side = g.tall ? 7.2 : 6.6, far = Math.hypot(b.x, b.z), nx = b.x / far, nz = b.z / far;
    const want = playing || s.shot ? [b.x + nx * side, g.tall ? 3.4 : 3, b.z + nz * side] : [Math.sin(g.clock * 0.2) * 9, 4.6, 19];
    const cam = g.camera.position, t = ease(4, dt);
    if (!parts.seen) { cam.set(...want); parts.seen = true; }
    g.look(mix(cam.x, want[0], t), mix(cam.y, want[1], t), mix(cam.z, want[2], t), b.x * 0.18, g.tall ? 1 : -0.6, 0);
    g.focus.set(b.x * 0.5, 0, b.z * 0.5);
  },

  press(p) {
    if (s.shot || s.rest > 0) return;
    if (p.key) { if (!s.keys) { s.keys = true; return; } return kick(s.aim.x, s.aim.y, clamp(-s.aim.x * 0.25, -1, 1)); }
    s.keys = false;
    s.draw = [[p.x, p.y]];
  },
  move(p) { if (s.draw && (p.dx || p.dy)) s.draw.push([p.x, p.y]); },
  release() {
    const line = s.draw;
    s.draw = null;
    if (!line || !g.playing || s.shot || s.rest > 0) return;
    const to = read(line);
    if (to) kick(to.x, to.y, to.bend);
  },
  swipe() { s.keys = true; },
});

// Turns a drawn line into a spot in the goal and a bend.
function read(line) {
  const [ax, ay] = line[0], [bx, by] = line[line.length - 1], long = Math.hypot(bx - ax, by - ay);
  if (ay - by < 30) return null; // too short, or not towards the goal
  const from = g.onScreen(s.ball.x, 0.2, s.ball.z), at = g.pick({ x: bx + (from.x - ax) * 0.6, y: by + (from.y - ay) * 0.6 }, "z", 0);
  let far = 0;
  for (const [x, y] of line) { const d = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long; if (Math.abs(d) > Math.abs(far)) far = d; }
  return { x: clamp(at.x, -7, 7), y: clamp(at.y, 0.25, 4.6), bend: clamp((far / long) * 5, -1.6, 1.6) };
}
// Where the ball is at time t (0 to 1)
function route(q, t) {
  const curl = q.bend * 2.1 * Math.sin(Math.PI * t) * (1 - t * 0.25);
  return [mix(q.fx, q.x, t) + curl * q.nz, 0.24 + (q.y - 0.24) * t ** 1.15 + 4 * t * (1 - t) * q.arc, mix(q.fz, 0, t) - curl * q.nx];
}
function make(x, y, bend) {
  const d = Math.hypot(x - s.ball.x, s.ball.z);
  return { fx: s.ball.x, fz: s.ball.z, x, y, bend, nx: (x - s.ball.x) / d, nz: s.ball.z / d, arc: 0.45 + y * 0.42, t: 0 };
}
function kick(x, y, bend) {
  s.shot = make(x, y, bend);
  s.shot.long = FLIGHT * (0.72 + s.ball.z / 60);
  // The keeper is never quite right, and a bent ball fools them: they first follow where it seems to go.
  s.shot.read = between(-1, 1) * mix(1.1, 0.45, clamp(s.goals / 22, 0, 1)) + bend * 0.9;
  s.trail = [];
  g.tone(150, 0.12, "triangle", 0.2, 70); g.tone(700, 0.05, "square", 0.04, 300);
}

function fly(dt, hard) {
  const q = s.shot, k = s.keeper, was = q.t;
  if (q.done) { // after a save, a wall or a goal the ball just drops
    q.v[1] -= 12 * dt;
    const p = parts.ball.position;
    p.x += q.v[0] * dt; p.y += q.v[1] * dt; p.z += q.v[2] * dt;
    if (p.y < 0.24) { p.y = 0.24; q.v[1] *= -0.45; q.v[0] *= 0.8; q.v[2] *= 0.8; }
    if (q.in) { p.z = clamp(p.z, -1.35, -0.3); p.x = clamp(p.x, -GOAL.w + 0.3, GOAL.w - 0.3); }
    parts.ball.rotation.x -= q.v[2] * dt * 2;
    return;
  }
  q.t = Math.min(1, q.t + dt / q.long);
  const [x, y, z] = route(q, q.t);
  parts.ball.position.set(x, y, z);
  parts.ball.rotation.y += q.bend * 14 * dt; parts.ball.rotation.x -= 16 * dt;
  // The keeper reacts a moment later and dives to where the ball is going.
  const react = mix(0.5, 0.27, hard);
  if (q.t > react) {
    const to = clamp(q.x + q.read, -GOAL.w + 0.3, GOAL.w - 0.3), pace = mix(2.5, 4.9, hard), d = to - k.x;
    k.x += clamp(d, -pace * dt, pace * dt);
    k.lean += (clamp(d * 0.9, -1.25, 1.25) - k.lean) * ease(9, dt);
    k.y += (clamp(q.y - 1.2, 0, mix(0.35, 0.8, hard)) - k.y) * ease(7, dt);
  }
  const wz = s.wallZ;
  if (s.wall.length && wz) {
    const [ox, , oz] = route(q, was), before = s.side(ox, oz), after = s.side(x, z);
    if (before > 0 && after <= 0) for (const w of s.wall) {
      if (Math.hypot(w.x - x, w.z - z) < 0.52 && y < 2.02 + w.body.position.y) return stop("Hit the wall", [between(-2, 2), 2.5, 5]);
    }
  }
  if (q.t < 1) return;
  if (Math.abs(x) > GOAL.w - 0.1 || y > GOAL.h - 0.1) {
    const post = Math.abs(Math.abs(x) - GOAL.w) < 0.2 && y < GOAL.h + 0.15 || Math.abs(y - GOAL.h) < 0.18 && Math.abs(x) < GOAL.w;
    if (post) g.tone(900, 0.4, "triangle", 0.14, 860);
    return stop(post ? "Off the post" : y > GOAL.h ? "Over the bar" : "Wide", post ? [-Math.sign(x) * 2, 2, 6] : [0, 0, -9]);
  }
  // The gloves reach further when the keeper is stretched out.
  const reach = 0.55 + Math.abs(k.lean) * 0.42, gx = Math.abs(x - k.x), gy = y - k.y;
  if (gx < reach && gy < 2.05 - Math.abs(k.lean) * 0.35) return stop("Saved", [Math.sign(x - k.x) * 4, 3, 4]);
  score(x, y);
}

function stop(text, v) {
  Object.assign(s.shot, { done: true, v });
  s.lives--; s.streak = 0; s.rest = 1.35;
  g.lives(s.lives, MISSES);
  g.pop(text);
  g.tone(300, 0.4, "sawtooth", 0.07, 120);
  if (s.lives <= 0) g.end(`You scored ${s.goals} ${s.goals === 1 ? "goal" : "goals"}.`, 1.3);
}
function score(x, y) {
  Object.assign(s.shot, { done: true, in: true, v: [0, 0.5, -3] });
  const star = Math.hypot(x - s.star.x, y - s.star.y) < 0.62, corner = Math.abs(x) > 2.5 && y > 1.5;
  s.goals++; s.streak++;
  let gain = 1 + (star ? 3 : 0) + (corner ? 1 : 0) + Math.min(s.streak - 1, 3);
  g.points(gain);
  g.pop(star ? `Bullseye! +${gain}` : corner ? `Top corner! +${gain}` : `Goal! +${gain}`);
  g.chime(523, 659, 784, ...(star ? [1046, 1318] : []));
  for (let i = 0; i < 5; i++) g.tone(between(300, 520), 0.9, "sawtooth", 0.012, between(260, 420), i * 0.05); // the crowd
  g.burst(x, y, 0.2, ["#ffd60a", "#ffffff", "#ff3d5a", "#2ec4b6"], { count: star ? 50 : 26, force: 6, lift: 7 });
  s.net = 1; s.rest = 1.35;
  if (s.goals % 8 === 0 && s.lives < MISSES) { s.lives++; g.lives(s.lives, MISSES); g.toast("Eight more goals: one miss back", 2); }
}

function setUp() {
  const hard = clamp(s.goals / 22, 0, 1), z = between(13, 17 + hard * 6), x = between(-1, 1) * mix(3, 8, hard);
  s.shot = null; s.ball = { x, z }; s.aim = { x: 0, y: 1.5 };
  parts.ball.position.set(x, 0.24, z);
  for (const w of s.wall) g.world.remove(w.body);
  s.wall = [];
  // The wall stands between the ball and the middle of the goal, a little to one side.
  const count = s.goals < 1 ? 0 : clamp(2 + Math.floor(s.goals / 5), 2, 5), far = Math.hypot(x, z), nx = -x / far, nz = -z / far, off = between(-0.7, 0.7);
  s.wallZ = count;
  const mx = x + nx * 6.4, mz = z + nz * 6.4;
  s.side = (px, pz) => (px - mx) * -nx + (pz - mz) * -nz; // above 0 on the ball's side of the wall
  for (let i = 0; i < count; i++) {
    const d = (i - (count - 1) / 2) * 0.66 + off, wx = mx - nz * d, wz = mz + nx * d, body = g.add(pick(WALL), wx, 0, wz);
    body.rotation.y = Math.atan2(x - wx, z - wz);
    s.wall.push({ x: wx, z: wz, body });
  }
  s.star = { x: pick([-1, 1]) * between(1.2, GOAL.w - 0.65), y: between(0.7, GOAL.h - 0.55) };
  parts.star.position.set(s.star.x, s.star.y, 0.02);
}

function preview() {
  const to = s.draw?.length > 2 ? read(s.draw) : s.keys && !s.shot && s.rest <= 0 && g.playing ? { x: s.aim.x, y: s.aim.y, bend: clamp(-s.aim.x * 0.25, -1, 1) } : null;
  const q = to && make(to.x, to.y, to.bend);
  parts.dots.forEach((d, i) => {
    d.visible = !!q || !!(s.shot && !s.shot.done && i < 7);
    if (q) { d.position.set(...route(q, (i + 1) / 24)); d.material.opacity = 1 - i / 17; d.scale.setScalar(1); }
    else if (d.visible) { const t = s.shot.t - i * 0.022; if (t <= 0) d.visible = false; else { d.position.set(...route(s.shot, t)); d.material.opacity = 0.6 - i * 0.08; d.scale.setScalar(2.4 - i * 0.25); } }
  });
  parts.spot.visible = !!(q && s.keys);
  if (parts.spot.visible) parts.spot.position.set(q.x, q.y, 0.3);
}

function stadium() {
  const grass = [];
  for (let i = 0; i < 14; i++) grass.push([box(60, 0.1, 3), i % 2 ? "#4fb35c" : "#5cc069", [0, -0.05, 34 - i * 3]]);
  const line = (w, d, x, z) => [box(w, 0.02, d), "#f4fff4", [x, 0.011, z]];
  g.add(shape(...grass, line(40, 0.12, 0, 0.1), line(0.12, 11, -9, 5.5), line(0.12, 11, 9, 5.5), line(18, 0.12, 0, 11), line(0.12, 4, -5, 2), line(0.12, 4, 5, 2), line(10, 0.12, 0, 4))).castShadow = false;
  const w = GOAL.w, h = GOAL.h, post = (x) => [tube(0.08, 0.08, h, 8), "#ffffff", [x, h / 2, 0.1]];
  g.add(shape(post(-w), post(w), [tube(0.08, 0.08, w * 2 + 0.16, 8), "#ffffff", [0, h, 0.1], [0, 0, Math.PI / 2]], [tube(0.04, 0.04, h, 6), "#cfd8dc", [-w, h / 2, -1.6]], [tube(0.04, 0.04, h, 6), "#cfd8dc", [w, h / 2, -1.6]]));
  const net = [];
  for (let i = 0; i <= 18; i++) net.push([box(0.02, h, 0.02), "#ffffff", [-w + (i * w) / 9, h / 2, -1.55]]);
  for (let i = 0; i <= 6; i++) net.push([box(w * 2, 0.02, 0.02), "#ffffff", [0, (i * h) / 6, -1.55]]);
  for (const x of [-w, w]) for (let i = 0; i <= 6; i++) net.push([box(0.02, 0.02, 1.6), "#ffffff", [x, (i * h) / 6, -0.75]]);
  parts.net = g.add(shape(...net)); parts.net.castShadow = false;
  const stand = [], coats = ["#ffd60a", "#ff3d5a", "#ffffff", "#2ec4b6", "#3a86ff", "#ff8fab", "#ffb703"];
  for (let r = 0; r < 6; r++) {
    stand.push([box(64, 0.9, 1.5), r % 2 ? "#59657a" : "#667389", [0, 0.6 + r * 0.85, -6 - r * 1.4]]);
    for (let i = 0; i < 44; i++) { const x = -31 + i * 1.42 + between(-0.2, 0.2); stand.push([box(0.6, 0.75, 0.4), pick(coats), [x, 1.4 + r * 0.85, -6 - r * 1.4]], [ball(0.22, 0), pick(["#f0c8a0", "#c98d63", "#8a5a3c"]), [x, 1.98 + r * 0.85, -6 - r * 1.4]]); }
  }
  g.add(shape(...stand, [box(40, 0.9, 0.2), "#7a3ff0", [0, 0.45, -4.4]], ...[-14, -7, 0, 7, 14].map((x) => [box(3, 0.4, 0.24), "#ffd60a", [x, 0.45, -4.38]]))).castShadow = false;
}
g.run();
