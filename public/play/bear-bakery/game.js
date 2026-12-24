// Bear Bakery — run a busy little bakery for one day. By Dev Neon.
import { createGame, box, tube, cone, ball, shape, solid, label, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const DAY = 150, NEAR = 1.75, WIDE = 7.2, DEEP = 5.2; // seconds in a day, reach, half size of the shop
const GOODS = [
  { name: "bread", price: 4, bake: 1.9, color: "#e2a457", body: shape([ball(0.27, 1), "#d8913f", [0, 0.16, 0], [0, 0, 0], [1.35, 0.72, 0.85]], [box(0.05, 0.03, 0.3), "#f7d9a0", [-0.12, 0.35, 0], [0, 0.4, 0]], [box(0.05, 0.03, 0.3), "#f7d9a0", [0.08, 0.36, 0], [0, 0.4, 0]]) },
  { name: "cupcakes", price: 7, bake: 2.7, color: "#ff8fb8", body: shape([tube(0.24, 0.17, 0.24, 9), "#8a5fc4", [0, 0.12, 0]], [ball(0.25, 1), "#ff9cc4", [0, 0.3, 0], [0, 0, 0], [1, 0.75, 1]], [ball(0.15, 1), "#ffc3dc", [0, 0.45, 0]], [ball(0.07, 0), "#e5313f", [0, 0.6, 0]]) },
  { name: "cakes", price: 12, bake: 3.8, color: "#8a5638", body: shape([tube(0.33, 0.33, 0.2, 12), "#7a4527", [0, 0.1, 0]], [tube(0.34, 0.34, 0.08, 12), "#fff3df", [0, 0.23, 0]], [tube(0.33, 0.33, 0.16, 12), "#7a4527", [0, 0.34, 0]], [tube(0.35, 0.34, 0.07, 12), "#fff3df", [0, 0.45, 0]], [ball(0.08, 0), "#e5313f", [0, 0.53, 0]]) },
];
const coin = shape([tube(0.17, 0.17, 0.06, 10), "#ffcf3f", [0, 0, 0], [Math.PI / 2, 0, 0]], [tube(0.1, 0.1, 0.075, 10), "#ffe68a", [0, 0, 0], [Math.PI / 2, 0, 0]]);
// An animal that stands on the ground and looks along +z
const animal = (fur, face, shirt, ears) => shape(
  [ball(0.42, 1), shirt, [0, 0.62, 0], [0, 0, 0], [1, 1.12, 0.9]], [ball(0.4, 1), fur, [0, 1.32, 0]], [ball(0.19, 1), face, [0, 1.22, 0.3], [0, 0, 0], [1.1, 0.8, 0.9]], [ball(0.06, 0), "#33222a", [0, 1.29, 0.48]],
  [ball(0.05, 0), "#33222a", [-0.15, 1.42, 0.35]], [ball(0.05, 0), "#33222a", [0.15, 1.42, 0.35]], [ball(0.15, 0), fur, [-0.17, 0.13, 0.06], [0, 0, 0], [1, 0.9, 1.3]], [ball(0.15, 0), fur, [0.17, 0.13, 0.06], [0, 0, 0], [1, 0.9, 1.3]],
  ...ears.map(([geometry, x, y, tilt = 0]) => [geometry, fur, [x, y, 0], [0, 0, tilt]]),
);
const round = (r, x, y) => [[ball(r, 1), -x, y], [ball(r, 1), x, y]];
const baker = animal("#8f5b36", "#e8c59a", "#fff8ee", round(0.15, 0.3, 1.64));
const hat = shape([tube(0.27, 0.25, 0.22, 10), "#ffffff", [0, 1.75, 0]], [ball(0.33, 1), "#ffffff", [0, 1.98, 0], [0, 0, 0], [1, 0.62, 1]], [box(0.5, 0.42, 0.06), "#e5675f", [0, 0.62, 0.38]]);
const GUESTS = [
  animal("#f4a94c", "#fff0d8", "#5aa9e6", [[cone(0.15, 0.3, 4), -0.24, 1.72, 0.2], [cone(0.15, 0.3, 4), 0.24, 1.72, -0.2]]),
  animal("#f2ece4", "#ffffff", "#ff8fa3", [[ball(0.13, 1), -0.15, 1.85], [ball(0.13, 1), -0.17, 2.02], [ball(0.13, 1), 0.15, 1.85], [ball(0.13, 1), 0.17, 2.02]]),
  animal("#f3a6b8", "#ffcbd6", "#6fc38b", [[cone(0.13, 0.2, 4), -0.24, 1.68, 0.5], [cone(0.13, 0.2, 4), 0.24, 1.68, -0.5]]),
  animal("#8fa6b8", "#d9e4ec", "#ffc857", round(0.2, 0.36, 1.55)),
  animal("#e2683c", "#fff0e0", "#7d6bd0", [[cone(0.15, 0.34, 4), -0.23, 1.74, 0.15], [cone(0.15, 0.34, 4), 0.23, 1.74, -0.15]]),
];
const face = { good: shape([ball(0.13, 1), "#ff5a76", [-0.09, 0.08, 0]], [ball(0.13, 1), "#ff5a76", [0.09, 0.08, 0]], [cone(0.2, 0.28, 4), "#ff5a76", [0, -0.12, 0], [Math.PI, 0, 0]]), bad: shape([box(0.12, 0.42, 0.12), "#e5313f", [0, 0.12, 0]], [box(0.13, 0.13, 0.13), "#e5313f", [0, -0.24, 0]]) };

const OVENS = [[-4.7, -4.1], [0, -4.1], [4.7, -4.1]], SEATS = [-4.2, 0, 4.2], COUNTER = 2.9;
const PADS = [
  { id: "cupcakes", x: 0, z: -2.5, cost: 30, text: "Cupcake oven" }, { id: "tray", x: -5.3, z: 0.3, cost: 25, text: "Bigger tray" }, { id: "shoes", x: 5.3, z: 0.3, cost: 35, text: "Faster shoes" },
  { id: "cakes", x: 4.7, z: -2.5, cost: 80, text: "Cake oven" }, { id: "heat", x: -4.7, z: -1.9, cost: 60, text: "Hotter ovens" },
];
const s = { x: 0, z: 0.4, face: 0, carry: [], ovens: [], guests: [], pads: [], coins: [], purse: 0, time: DAY, has: {}, goal: null, next: 0, take: 0, give: 0, served: 0, lost: 0, step: 0 };
const parts = {};

const g = createGame({
  id: "bear-bakery", title: "Bear Bakery", state: s,
  text: "Take warm bread from the oven and bring it to the hungry animals. Stand on a yellow mat to buy something new. The shop is open for one day.",
  controls: ["Walk: arrows, W A S D, or click where to go.", "Drag anywhere to walk."],
  accent: "#ffc857", ink: "#4a2a24", sky: ["#8fd0f2", "#fff0da"], fog: [40, 90], fov: 36, wide: 36, shadow: 14, sun: [-8, 20, 9], stick: true,

  start() {
    Object.assign(s, { x: 0, z: 0.4, face: 0, carry: [], ovens: [], guests: [], pads: [], coins: [], purse: 0, time: DAY, has: {}, goal: null, next: 0.5, take: 0, give: 0, served: 0, lost: 0, step: 0 });
    room();
    parts.bear = g.add(baker);
    parts.bear.add(meshOf(hat));
    parts.tray = g.add(shape([box(0.95, 0.06, 0.7), "#b9c3cc", [0, 0, 0]], [box(1, 0.1, 0.05), "#98a5b0", [0, 0.04, 0.35]], [box(1, 0.1, 0.05), "#98a5b0", [0, 0.04, -0.35]]));
    addOven(0);
    offer();
    purse();
    g.sub(`Best ${g.best}`);
  },

  update(dt, playing) {
    if (playing) walk(dt);
    ovens(dt, playing);
    guests(dt, playing);
    if (playing) { pads(dt); clockTick(dt); }
    carryView(dt);
    for (const c of s.coins) {
      c.t += dt * 2.2;
      const t = clamp(c.t, 0, 1);
      c.body.visible = c.t > 0;
      c.body.position.set(mix(c.x, s.x, t), 1 + Math.sin(t * Math.PI) * 1.8, mix(c.z, s.z, t));
      c.body.rotation.y += dt * 9;
      if (c.t >= 1) { g.world.remove(c.body); g.tone(880 + Math.random() * 90, 0.1, "square", 0.035, 1320); }
    }
    s.coins = s.coins.filter((c) => c.t < 1);
    const high = g.tall ? 19 : 14.5;
    if (g.playing) g.look(s.x * 0.22, high, high * 0.78 + 0.5, s.x * 0.22, 0, 1.1);
    else g.look(Math.sin(g.clock * 0.25) * 5, 8.5, 12.5, 0, 0.6, -0.8);
    g.focus.set(0, 0, 0);
  },

  press(p) { if (!p.key && !p.touch) aim(p); },
  move(p) { if (!p.touch && (p.dx || p.dy)) aim(p); },
});

const meshOf = (geometry) => { const m = new g.THREE.Mesh(geometry, solid); m.castShadow = true; return m; };
const aim = (p) => { const at = g.pick(p); s.goal = { x: at.x, z: at.z }; };
const room4 = () => (s.has.tray ? 6 : 3);
const purse = () => g.task(`${s.purse} coins`, `carry ${s.carry.length} of ${room4()}`);

/* ---------- the shop ---------- */
function room() {
  const tiles = [];
  for (let x = -7; x <= 7; x += 2) for (let z = -5; z <= 7; z += 2) tiles.push([box(1.98, 0.1, 1.98), (x + z) % 4 ? "#f6dcb8" : "#eec99a", [x, -0.05, z]]);
  g.add(shape(...tiles)).castShadow = false;
  g.add(shape([box(60, 0.1, 60), "#a8d67c", [0, -0.16, 0]])).castShadow = false;
  g.add(shape([box(16.6, 3.2, 0.4), "#f08f7c", [0, 1.6, -6.2]], [box(16.6, 0.5, 0.5), "#fff3df", [0, 0.25, -6.15]], [box(16.8, 0.24, 0.6), "#fff3df", [0, 3.25, -6.2]],
    ...[-2.35, 2.35].flatMap((x) => [[box(1.7, 1.3, 0.12), "#fff3df", [x, 2, -5.98]], [box(1.45, 1.05, 0.14), "#bfe9ff", [x, 2, -5.96]], [box(0.08, 1.05, 0.16), "#fff3df", [x, 2, -5.95]]])));
  for (const x of [-8.1, 8.1]) g.add(shape([box(0.4, 1.2, 9.2), "#f08f7c", [x, 0.6, -1.7]], [box(0.55, 0.16, 9.3), "#fff3df", [x, 1.25, -1.7]]));
  g.add(shape([box(13.4, 0.95, 0.9), "#b9724a", [0, 0.47, COUNTER]], [box(13.7, 0.14, 1.15), "#ffe9c9", [0, 1.02, COUNTER]], ...[-6, -4, -2, 0, 2, 4, 6].map((x) => [box(0.12, 0.7, 0.06), "#9c5a37", [x, 0.47, COUNTER + 0.46]])));
  for (const [x, z] of [[-7.1, 6.8], [7.1, 6.8], [-7.3, -5.3], [7.3, -5.3]]) g.add(shape([tube(0.34, 0.26, 0.5, 9), "#e5675f", [0, 0.25, 0]], [ball(0.5, 1), "#5cab58", [0, 0.85, 0]], [ball(0.12, 0), "#fff3df", [0.25, 1.15, 0.25]], [ball(0.12, 0), "#ffd23f", [-0.25, 1.05, 0.3]]), x, 0, z);
}

function addOven(kind) {
  const [x, z] = OVENS[[0, 1, 2][kind]], good = GOODS[kind];
  const body = g.add(shape([box(2.1, 1.5, 1.3), "#d8dfe6", [0, 0.75, -0.45]], [box(2.2, 0.14, 1.4), "#8b98a5", [0, 1.55, -0.45]], [box(1.4, 0.7, 0.08), "#3a2b35", [0, 0.75, 0.22]], [box(1.2, 0.5, 0.1), "#ff9a3c", [0, 0.75, 0.22]], [tube(0.2, 0.24, 1.7, 8), "#8b98a5", [0.6, 2.3, -0.6]], [box(2.1, 0.12, 0.8), good.color, [0, 0.14, 0.62]]), x, 0, z);
  const sign = meshOf(good.body); sign.position.set(-0.35, 1.68, -0.3); sign.scale.setScalar(1.7); body.add(sign);
  const oven = { kind, x, z: z + 1.15, t: 0, ready: [], body };
  s.ovens.push(oven);
  for (let i = 0; i < 2; i++) baked(oven);
}
function baked(o) {
  const i = o.ready.length, m = g.add(GOODS[o.kind].body, o.x - 0.62 + (i % 3) * 0.62, 0.2 + Math.floor(i / 3) * 0.42, o.z - 0.5);
  o.ready.push(m);
}

/* ---------- mats to buy things ---------- */
function offer() {
  // Two or three mats at a time keep the choice simple.
  const open = PADS.filter((p) => !s.has[p.id] && !s.pads.some((q) => q.id === p.id) && (p.id !== "cakes" || s.has.cupcakes) && (p.id !== "heat" || s.has.cupcakes));
  for (const p of open.slice(0, 3 - s.pads.length)) {
    const body = g.add(shape([box(1.6, 0.05, 1.3), "#ffc857", [0, 0.03, 0]], [box(1.4, 0.06, 1.1), "#fff0c4", [0, 0.035, 0]]), p.x, 0, p.z);
    const tag = new g.THREE.Mesh(new g.THREE.PlaneGeometry(0.95, 0.95), label(String(p.cost), "#fff0c4", "#7a4a12"));
    tag.rotation.x = -Math.PI / 2; tag.position.y = 0.08; body.add(tag);
    s.pads.push({ ...p, paid: 0, t: 0, body, tag });
  }
}
function pads(dt) {
  for (const p of s.pads) {
    if (Math.abs(s.x - p.x) > 0.95 || Math.abs(s.z - p.z) > 0.85) { p.told = false; continue; }
    if (!p.told) { p.told = true; g.toast(s.purse ? `${p.text}: ${p.cost - p.paid} coins` : `${p.text} costs ${p.cost - p.paid} coins`, 2); }
    p.t += dt * Math.max(24, p.cost * 0.9);
    while (p.t >= 1 && s.purse > 0 && p.paid < p.cost) { p.t--; s.purse--; p.paid++; if (p.paid % 4 === 0) g.tone(500 + p.paid * 6, 0.05, "square", 0.03); p.dirty = true; }
    p.t = Math.min(p.t, 1);
    if (p.dirty) { p.dirty = false; p.tag.material = label(String(p.cost - p.paid), "#fff0c4", "#7a4a12"); purse(); }
    if (p.paid >= p.cost) { bought(p); break; }
  }
}
function bought(p) {
  s.has[p.id] = true;
  g.world.remove(p.body);
  s.pads.splice(s.pads.indexOf(p), 1);
  if (p.id === "cupcakes") addOven(1);
  if (p.id === "cakes") addOven(2);
  g.pop(`${p.text}!`);
  g.chime(523, 659, 784, 1046);
  g.burst(p.x, 0.5, p.z, ["#ffc857", "#ffffff", "#ff8fa3"], { count: 26, force: 6, lift: 9 });
  offer();
  purse();
}

/* ---------- moving about ---------- */
function walk(dt) {
  let { x, y } = g.held();
  if (x || y) s.goal = null;
  else if (s.goal) {
    const dx = s.goal.x - s.x, dz = s.goal.z - s.z, d = Math.hypot(dx, dz);
    if (d < 0.12) s.goal = null; else { x = dx / d; y = -dz / d; }
  }
  const pace = s.has.shoes ? 7 : 5.2, was = [s.x, s.z];
  s.x = clamp(s.x + x * pace * dt, -WIDE, WIDE);
  s.z = clamp(s.z - y * pace * dt, -DEEP, COUNTER - 1);
  for (const o of s.ovens) { // walk around the ovens
    const dx = s.x - o.x, front = o.z - 0.1;
    if (Math.abs(dx) < 1.35 && s.z < front) { if (was[1] >= front - 0.05) s.z = front; else s.x = o.x + Math.sign(dx || 1) * 1.35; }
  }
  const moving = Math.hypot(x, y) > 0.1;
  if (moving) { const to = Math.atan2(x, -y); s.face += (((to - s.face + Math.PI) % TAU + TAU) % TAU - Math.PI) * ease(14, dt); s.step += dt * pace * 2.1; }
  if (s.goal && Math.hypot(s.x - was[0], s.z - was[1]) < 0.002) s.goal = null; // reached a wall
  parts.bear.position.set(s.x, moving ? Math.abs(Math.sin(s.step)) * 0.13 : 0, s.z);
  parts.bear.rotation.set(0, s.face, moving ? Math.sin(s.step) * 0.07 : 0);

  s.take -= dt;
  for (const o of s.ovens) if (s.take <= 0 && o.ready.length && s.carry.length < room4() && Math.hypot(s.x - o.x, s.z - o.z) < NEAR) {
    s.take = 0.16;
    s.carry.push({ kind: o.kind, body: o.ready.pop() });
    g.tone(420 + s.carry.length * 45, 0.08, "sine", 0.1, 560 + s.carry.length * 45);
    purse();
  }
}
function carryView(dt) {
  const fx = Math.sin(s.face), fz = Math.cos(s.face), base = parts.bear.position.y + 0.82;
  parts.tray.visible = s.carry.length > 0;
  parts.tray.position.set(s.x + fx * 0.75, base, s.z + fz * 0.75);
  parts.tray.rotation.y = s.face;
  s.carry.forEach((c, i) => {
    const side = ((i % 2) - 0.5) * 0.46, up = Math.floor(i / 2) * 0.5;
    const to = [s.x + fx * 0.75 + fz * side, base + 0.05 + up, s.z + fz * 0.75 - fx * side], k = ease(22, dt);
    c.body.position.set(mix(c.body.position.x, to[0], k), mix(c.body.position.y, to[1], k), mix(c.body.position.z, to[2], k));
    c.body.rotation.y = s.face;
  });
}
function ovens(dt, playing) {
  for (const o of s.ovens) {
    if (playing && o.ready.length < 6 && (o.t += dt * (s.has.heat ? 1.6 : 1)) > GOODS[o.kind].bake) { o.t = 0; baked(o); }
    o.body.scale.y = 1 + (o.ready.length < 6 ? Math.sin(g.clock * 11 + o.x) * 0.012 : 0);
  }
}

/* ---------- guests ---------- */
function invite() {
  const free = SEATS.map((x, i) => i).filter((i) => !s.guests.some((q) => q.seat === i && !q.done));
  if (!free.length) return;
  const seat = pick(free), late = 1 - s.time / DAY, kinds = s.ovens.map((o) => o.kind);
  const kind = Math.random() < 0.45 ? kinds[kinds.length - 1] : pick(kinds), want = Math.min(4, 1 + Math.floor(Math.random() * (2 + late * 2)));
  const body = g.add(pick(GUESTS), SEATS[seat], 0, 11);
  const order = new g.THREE.Group();
  const card = meshOf(shape([box(0.62 * want + 0.3, 0.85, 0.08), "#ffffff", [0, 0, -0.16]], [cone(0.14, 0.24, 4), "#ffffff", [0, -0.5, -0.16], [Math.PI, 0, 0]]));
  card.castShadow = false; order.add(card);
  const items = Array.from({ length: want }, (_, i) => { const m = meshOf(GOODS[kind].body); m.position.set((i - (want - 1) / 2) * 0.62, -0.26, 0.05); m.scale.setScalar(1.05); order.add(m); return m; });
  order.visible = false;
  g.world.add(order);
  const calm = mix(24, 17, late) + want * 1.5;
  s.guests.push({ seat, kind, want, got: 0, body, order, items, x: SEATS[seat], z: 11, calm, left: calm, done: false, mood: null });
}
function guests(dt, playing) {
  if (playing && (s.next -= dt) <= 0) { invite(); s.next = mix(3.6, 1.7, 1 - s.time / DAY) * between(0.8, 1.2); }
  s.give -= dt;
  for (const q of s.guests) {
    const goal = q.done ? 13 : COUNTER + 1.5;
    if (Math.abs(q.z - goal) > 0.05) {
      q.z += Math.sign(goal - q.z) * Math.min(Math.abs(goal - q.z), dt * 5);
      q.body.position.y = Math.abs(Math.sin(g.clock * 11 + q.seat)) * 0.13;
      q.body.rotation.y = q.done ? 0 : Math.PI;
    } else {
      q.body.position.y = 0;
      q.here = true;
    }
    q.body.position.z = q.z;
    q.order.visible = !!q.here || q.done;
    q.order.position.set(q.x, 2.75 + Math.sin(g.clock * 3 + q.seat) * 0.05, q.z + (q.done ? 0 : 0.1));
    q.order.quaternion.copy(g.camera.quaternion);
    if (!playing || !q.here || q.done) continue;
    q.left -= dt;
    const worry = q.left / q.calm;
    if (worry < 0.35) q.order.position.x += Math.sin(g.clock * 34) * 0.05;
    if (q.left <= 0) { leave(q, false); s.lost++; g.tone(300, 0.3, "triangle", 0.09, 150); continue; }
    if (s.give > 0 || Math.abs(s.x - q.x) > 1.6 || s.z < COUNTER - 2.2) continue;
    const at = s.carry.findIndex((c) => c.kind === q.kind);
    if (at < 0) continue;
    const [item] = s.carry.splice(at, 1);
    g.world.remove(item.body);
    q.items[q.got].visible = false;
    q.got++; s.give = 0.14;
    g.tone(560 + q.got * 70, 0.09, "triangle", 0.1, 760 + q.got * 70);
    if (q.got === q.want) {
      const quick = worry > 0.6, pay = q.want * GOODS[q.kind].price + (quick ? 3 : 0);
      s.purse += pay; s.served++;
      g.points(pay);
      g.pop(quick ? `+${pay}, quick!` : `+${pay}`);
      for (let i = 0; i < Math.min(pay, 9); i++) { const body = g.add(coin, q.x, 1, q.z - 1); body.visible = false; s.coins.push({ body, x: q.x + between(-0.4, 0.4), z: COUNTER, t: -i * 0.09 }); }
      leave(q, true);
    }
    purse();
  }
  s.guests = s.guests.filter((q) => { if (q.z < 12.8) return true; g.world.remove(q.body, q.order); return false; });
}
function leave(q, happy) {
  q.done = true;
  q.order.clear();
  const m = meshOf(happy ? face.good : face.bad); m.scale.setScalar(1.5); m.castShadow = false;
  q.order.add(m);
}

function clockTick(dt) {
  const was = s.time;
  s.time -= dt;
  g.bar(s.time / DAY);
  if (was > 30 && s.time <= 30) { g.toast("Half a minute until closing time", 2.5); g.chime(660, 520); }
  if (s.time <= 0) { g.chime(523, 659, 784, 1046, 1318); g.end(`You served ${s.served} ${s.served === 1 ? "guest" : "guests"} today${s.lost ? `, and ${s.lost} went home hungry` : ""}.`, 1.4); }
}
g.run();
