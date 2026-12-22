// Slab Tower — stack sliding slabs as high as you can. By Dev Neon.
import { THREE, createGame, box, ball, cone, tube, shape, solid, plain, scatter, mesh, clamp, mix, ease, between, TAU } from "../shared/kit3d.js";

const HIGH = 1, START = 7, REACH = 9.2;
const unit = box(1, 1, 1);
const cloud = shape([ball(2), "#fff1ea"], [ball(1.5), "#ffe6df", [2.2, -0.3, 0]], [ball(1.4), "#fff1ea", [-2.1, -0.4, 0.2]]);
const s = { slabs: [], moving: null, scraps: [], perfect: 0, view: 0 };

const g = createGame({
  id: "slab-tower", title: "Slab Tower", state: s,
  text: "Slabs slide in from the sides. Stop each one right on top of the last. Whatever hangs over the edge is cut off.",
  controls: ["Stop the slab: Space or click.", "Tap to stop the slab."],
  accent: "#ffd23f", ink: "#2a1a4a", sky: ["#6a4fc0", "#ffb3a0"], fog: [45, 130], fov: 42, wide: 34, shadow: 16,

  start() {
    s.slabs = []; s.scraps = []; s.perfect = 0; s.view = 0;
    const base = g.add(shape([box(START, 12, START), "#4b2f86", [0, -6, 0]], [box(START + 1, 0.8, START + 1), "#5d3ca3", [0, -1.6, 0]], [box(START + 2.4, 1, START + 2.4), "#3b2470", [0, -10, 0]]));
    base.position.y = 0;
    g.world.add(scatter(shape([tube(1, 1.2, 9, 6), "#e98aa0", [0, 0, 0]], [cone(1.5, 2.4, 6), "#c9607f", [0, 5.6, 0]]), 26, (i) => {
      const a = (i / 26) * TAU, r = between(24, 46);
      return [Math.cos(a) * r, between(-16, -8), Math.sin(a) * r, 0, between(0.8, 1.8)];
    }));
    s.clouds = scatter(cloud, 26, cloudAt);
    s.clouds.castShadow = false;
    g.world.add(s.clouds);
    s.slabs.push({ x: 0, z: 0, w: START, d: START, y: -HIGH / 2 });
    next();
  },

  update(dt, playing) {
    const m = s.moving;
    if (m && playing) {
      m.t += dt * m.speed;
      m.body.position[m.axis] = Math.sin(m.t) * REACH * m.from;
    }
    for (const c of s.scraps) {
      c.v -= 22 * dt;
      c.body.position.y += c.v * dt;
      c.body.position.x += c.x * dt; c.body.position.z += c.z * dt;
      c.body.rotation.x += c.z * dt * 0.5; c.body.rotation.z -= c.x * dt * 0.5;
    }
    s.scraps = s.scraps.filter((c) => { if (c.body.position.y > top() - 30) return true; g.world.remove(c.body); return false; });
    const y = top();
    s.view += (y - s.view) * ease(3, dt);
    for (let i = 0; i < 26; i++) s.clouds.put(i, cloudAt(i));
    const spin = g.playing ? 0.78 : 0.78 + Math.sin(g.clock * 0.2) * 0.3, far = g.playing ? 21 : 17 + Math.min(y, 40) * 0.7;
    const middle = g.playing ? s.view : s.view * 0.6;
    g.look(Math.sin(spin) * far, middle + (g.playing ? 13 : 9), Math.cos(spin) * far, 0, middle - (g.playing ? 1.5 : 2), 0);
    g.focus.set(0, s.view, 0);
  },

  press: drop,
});

// Clouds ring the tower and come back below as you climb past them.
const cloudAt = (i) => { const a = i * 2.4, r = 19 + (i % 5) * 5, y = i * 2.3 - s.view * 0.8; return [Math.cos(a) * r, s.view - 34 + ((y % 60) + 60) % 60, Math.sin(a) * r, a, 0.8 + (i % 3) * 0.5]; };
const top = () => (s.slabs.length - 1) * HIGH;
const tint = (n) => new THREE.Color().setHSL((0.1 + n * 0.032) % 1, 0.75, 0.6);

function next() {
  const n = s.slabs.length, last = s.slabs[n - 1], axis = n % 2 ? "x" : "z";
  const body = mesh(unit, plain(tint(n)));
  body.scale.set(last.w, HIGH, last.d);
  body.position.set(last.x, top() + HIGH / 2, last.z);
  const from = Math.random() < 0.5 ? -1 : 1;
  body.position[axis] = REACH * from;
  g.world.add(body);
  s.moving = { body, axis, from, t: Math.PI / 2, speed: Math.min(1.25 + n * 0.022, 2.7) };
}

function drop() {
  const m = s.moving, last = s.slabs[s.slabs.length - 1], n = s.slabs.length;
  if (!m) return;
  const side = m.axis === "x" ? "w" : "d", off = m.body.position[m.axis] - last[m.axis], left = last[side] - Math.abs(off);
  s.moving = null;
  if (left <= 0) {
    s.scraps.push({ body: m.body, v: 0, x: m.axis === "x" ? Math.sign(off) * 3 : 0, z: m.axis === "z" ? Math.sign(off) * 3 : 0 });
    g.tone(200, 0.7, "sawtooth", 0.09, 50);
    return g.end(`Your tower is ${g.score} ${g.score === 1 ? "slab" : "slabs"} high.`, 1.6);
  }
  const slab = { x: last.x, z: last.z, w: last.w, d: last.d, body: m.body };
  if (Math.abs(off) < 0.22) { // close enough counts as perfect
    s.perfect++;
    if (s.perfect >= 3) slab[side] = Math.min(START, slab[side] + 0.5); // a reward for a good streak
    g.pop(s.perfect > 1 ? `Perfect x${s.perfect}` : "Perfect");
    g.tone(440 * 2 ** (Math.min(s.perfect, 14) / 12), 0.35, "triangle", 0.13);
    g.burst(last.x, top() + HIGH, last.z, ["#ffffff", "#ffd23f"], { force: 7, lift: 5 });
  } else {
    s.perfect = 0;
    slab[side] = left;
    slab[m.axis] = last[m.axis] + off / 2;
    const cut = mesh(unit, m.body.material);
    cut.scale.copy(m.body.scale);
    cut.scale[m.axis] = Math.abs(off);
    cut.position.copy(m.body.position);
    cut.position[m.axis] = slab[m.axis] + Math.sign(off) * (left / 2 + Math.abs(off) / 2);
    g.world.add(cut);
    s.scraps.push({ body: cut, v: 0, x: m.axis === "x" ? Math.sign(off) * 2.5 : 0, z: m.axis === "z" ? Math.sign(off) * 2.5 : 0 });
    g.tone(210 + (n % 8) * 18, 0.16, "triangle", 0.14, 140);
  }
  m.body.scale.set(slab.w, HIGH, slab.d);
  m.body.position.set(slab.x, top() + HIGH / 2, slab.z);
  s.slabs.push(slab);
  g.points(1);
  next();
}
g.run();
