// The island of Baagh Boss: its shape, its roads and everything you can bump into.
import * as THREE from "../shared/three-hd/three.module.min.js";

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // smooth follow, the same at any frame rate
export const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // shortest way from angle a to b

// Same numbers every time, so everyone gets the same (tested) island.
let seed = 71226;
export function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (a, b) => a + rand() * (b - a);
export const choose = (list) => list[Math.floor(rand() * list.length)];

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(0, 1, x - ix), fz = smooth(0, 1, z - iz);
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), fx), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
}

/* ---------- places ---------- */
export const HILL = { x: 0, z: -240, h: 16, flat: 64, foot: 110 };
export const LOOKOUT = { x: 200, z: -225, h: 26, flat: 15, foot: 76 };
export const ISLET = { x: 95, z: 404, r: 30 };
export const PLACES = {
  mansion: { name: "Baagh Haveli", x: 0, z: -240, r: 66 },
  statue: { name: "Golden Tiger", x: LOOKOUT.x, z: LOOKOUT.z, r: 16 },
  stadium: { name: "Stripes Stadium", x: -200, z: -190, r: 44 },
  airport: { name: "Airport", x: 226, z: 70, r: 26 },
  showroom: { name: "Car showroom", x: 45, z: -76, r: 18 },
  police: { name: "Police station", x: 126, z: 82, r: 17 },
  cinema: { name: "Stripe Talkies", x: -126, z: 86, r: 17 },
  chai: { name: "Chai stall", x: 17, z: 228, r: 8 },
  village: { name: "Village", x: -255, z: 84, r: 36 },
  pier: { name: "Beach pier", x: 0, z: 318, r: 12 },
};

/* ---------- roads ---------- */
const plans = [
  { id: "ring", w: 11, closed: true, at: [[-170, -100], [-85, -110], [0, -110], [85, -110], [160, -98], [186, 20], [165, 165], [85, 194], [0, 200], [-85, 194], [-160, 168], [-186, 30]] },
  { id: "square", w: 9, closed: true, at: [[-80, -30], [-70, -40], [0, -40], [70, -40], [80, -30], [80, 38], [80, 110], [70, 120], [0, 120], [-70, 120], [-80, 110], [-80, 38]] },
  { id: "avenue", w: 11, at: [[0, -110], [0, -40], [0, 40], [0, 120], [0, 200], [0, 262]] },
  { id: "cross", w: 11, at: [[-186, 30], [-130, 38], [-80, 38], [0, 38], [80, 38], [130, 34], [186, 20], [242, 20]] },
  { id: "hill", w: 8, at: [[0, -110], [46, -124], [56, -152], [28, -174], [0, -184], [0, -211]] },
  { id: "village", w: 7, at: [[-186, 30], [-226, 40], [-250, 62], [-254, 108]] },
  { id: "stadium", w: 8, at: [[-170, -100], [-184, -122], [-190, -146]] },
  { id: "lookout", w: 7, dirt: true, at: [[160, -98], [168, -140], [142, -176], [160, -214], [196, -212]] },
  { id: "runway", w: 24, runway: true, at: [[268, -130], [268, 0], [268, 152]] },
];

const SIZE = 900, CELLS = 280, STEP = SIZE / CELLS, ROW = CELLS + 1;
const grid = new Float32Array(ROW * ROW), roadGap = new Float32Array(ROW * ROW).fill(99), roadLevel = new Float32Array(ROW * ROW);

function natural(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(z, x);
  const edge = 350 + 10 * Math.sin(3 * a + 1) + 6 * Math.sin(5 * a) - d;
  const beach = mix(38, 78, smooth(0.6, 0.95, z / (d || 1)));
  let h = edge < 0 ? Math.max(-9, edge * 0.13) : 3 * smooth(-2, beach, edge);
  const islet = ISLET.r - Math.hypot(x - ISLET.x, z - ISLET.z);
  h = Math.max(h, islet < 0 ? Math.max(-9, islet * 0.3) : 2.4 * smooth(0, 14, islet));
  // Rolling ground, but only away from the city and the places that need a level floor.
  let wild = smooth(195, 235, d) * smooth(14, 60, edge);
  for (const p of Object.values(PLACES)) wild *= smooth(p.r, p.r + 26, Math.hypot(x - p.x, z - p.z));
  wild *= 1 - smooth(190, 214, x) * smooth(-165, -140, z) * (1 - smooth(165, 190, z));
  wild *= 1 - smooth(196, 214, z) * (1 - smooth(165, 200, Math.abs(x))); // the south beach stays low
  h += wild * (noise(x * 0.028 + 7, z * 0.028) * 9 + noise(x * 0.09, z * 0.09) * 1.4);
  for (const p of [HILL, LOOKOUT]) h += p.h * (1 - smooth(p.flat, p.foot, Math.hypot(x - p.x, z - p.z)));
  return h;
}

export const roads = {};
for (const plan of plans) {
  const curve = new THREE.CatmullRomCurve3(plan.at.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!plan.closed, "centripetal");
  curve.arcLengthDivisions = 600;
  const length = curve.getLength(), n = Math.round(length / 1.5), pts = [];
  for (let i = 0; i < (plan.closed ? n : n + 1); i++) { const p = curve.getPointAt(i / n); pts.push({ x: p.x, z: p.z, y: natural(p.x, p.z) }); }
  // Even out the slope along the road.
  const at = (i) => pts[plan.closed ? (i + pts.length) % pts.length : clamp(i, 0, pts.length - 1)];
  for (let pass = 0; pass < 5; pass++) {
    const ys = pts.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) s += at(i + k).y; return s / 13; });
    ys.forEach((y, i) => { pts[i].y = y; });
  }
  pts.forEach((p, i) => { const a = at(i - 1), b = at(i + 1); p.turn = Math.atan2(b.x - a.x, b.z - a.z); });
  roads[plan.id] = { ...plan, pts, length, step: length / n, at };
}

// Cut the roads into the land.
const LEVEL = 30;
for (const road of Object.values(roads)) for (const p of road.pts) {
  const reach = LEVEL + road.w / 2, i0 = Math.ceil((p.x - reach + SIZE / 2) / STEP), i1 = Math.floor((p.x + reach + SIZE / 2) / STEP);
  const j0 = Math.ceil((p.z - reach + SIZE / 2) / STEP), j1 = Math.floor((p.z + reach + SIZE / 2) / STEP);
  for (let j = Math.max(j0, 0); j <= Math.min(j1, CELLS); j++) for (let i = Math.max(i0, 0); i <= Math.min(i1, CELLS); i++) {
    const gap = Math.hypot(i * STEP - SIZE / 2 - p.x, j * STEP - SIZE / 2 - p.z) - road.w / 2, k = j * ROW + i;
    if (gap < roadGap[k]) { roadGap[k] = gap; roadLevel[k] = p.y; }
  }
}
for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) {
  const k = j * ROW + i, h = natural(i * STEP - SIZE / 2, j * STEP - SIZE / 2);
  grid[k] = roadGap[k] < 20 ? mix(roadLevel[k], h, smooth(4, 18, roadGap[k])) : h;
}
const read = (from, x, z, outside) => {
  const u = (x + SIZE / 2) / STEP, v = (z + SIZE / 2) / STEP, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= CELLS || j >= CELLS) return outside;
  const fx = u - i, fz = v - j, k = j * ROW + i, a = from[k], b = from[k + ROW], c = from[k + ROW + 1], d = from[k + 1];
  return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
};
export const heightAt = (x, z) => read(grid, x, z, -9);
export const roadDistance = (x, z) => read(roadGap, x, z, 99);

/* The land as one mesh, coloured by what grows there. */
export function landGeometry() {
  const pos = new Float32Array(ROW * ROW * 3), col = new Float32Array(ROW * ROW * 3), uv = new Float32Array(ROW * ROW * 2), index = [];
  const c = new THREE.Color(), grass = new THREE.Color("#6f9a41"), dry = new THREE.Color("#a3a552"), sand = new THREE.Color("#ecd6a4"), rock = new THREE.Color("#8d8371"), pave = new THREE.Color("#b9b3a6"), dirt = new THREE.Color("#a98d62"), wet = new THREE.Color("#b99f70");
  for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) {
    const k = j * ROW + i, x = i * STEP - SIZE / 2, z = j * STEP - SIZE / 2, h = grid[k];
    pos.set([x, h, z], k * 3);
    uv.set([x / 9, z / 9], k * 2);
    const slope = Math.hypot(heightAt(x + 2, z) - heightAt(x - 2, z), heightAt(x, z + 2) - heightAt(x, z - 2)) / 4;
    c.copy(grass).lerp(dry, noise(x * 0.035, z * 0.035) * 0.75).lerp(rock, smooth(0.45, 0.8, slope));
    const city = 1 - smooth(8, 16, Math.max(Math.abs(x) - 142, Math.abs(z - 45) - 118));
    c.lerp(pave, city * 0.35);
    c.lerp(sand, 1 - smooth(1.9, 2.75, h)).lerp(wet, 1 - smooth(-0.6, 0.5, h));
    c.lerp(dirt, 1 - smooth(1, 3.4, roadGap[k]));
    c.multiplyScalar(0.9 + noise(x * 0.3, z * 0.3) * 0.2);
    col.set([c.r, c.g, c.b], k * 3);
    if (i < CELLS && j < CELLS && Math.max(h, grid[k + 1], grid[k + ROW], grid[k + ROW + 1]) > -8.5) index.push(k, k + ROW, k + 1, k + ROW, k + ROW + 1, k + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// A strip that follows a road. side moves it off the middle, lift keeps it above the ground.
export function ribbon(road, width, side, lift, tile) {
  const { pts, closed } = road, n = pts.length, pos = [], uv = [], index = [], across = Math.max(2, Math.round(width / 2.2));
  const rows = closed ? n + 1 : n;
  for (let i = 0; i < rows; i++) {
    const p = pts[i % n], sx = Math.cos(p.turn), sz = -Math.sin(p.turn);
    for (let k = 0; k <= across; k++) {
      const o = side + (k / across - 0.5) * width, x = p.x + sx * o, z = p.z + sz * o;
      pos.push(x, heightAt(x, z) + lift, z);
      uv.push(k / across, (i * road.step) / tile);
    }
    if (i) for (let k = 0; k < across; k++) { const b = i * (across + 1) + k, a = b - across - 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Whichever way the strip was wound, it must face up.
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
  return g;
}

// The closest spot on a road that cars can use.
export function nearestRoad(x, z, min = 0) {
  let best = null, gap = Infinity;
  for (const road of Object.values(roads)) {
    if (road.runway) continue;
    for (let i = 0; i < road.pts.length; i += 3) {
      const p = road.pts[i], d = Math.hypot(p.x - x, p.z - z);
      if (d >= min && d < gap) { gap = d; best = { ...p, road, i, d }; }
    }
  }
  return best;
}

/* ---------- things to bump into ---------- */
const CELL = 20, cells = new Map();
export const solids = [];
// A box standing at x, z. y0 and y1 are its bottom and top.
export function solid(x, z, w, d, y0, y1, turn = 0) {
  const s = { x, z, hx: w / 2, hz: d / 2, y0, y1, c: Math.cos(turn), s: Math.sin(turn) };
  const r = Math.hypot(w, d) / 2 + 3;
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
    const key = i * 1000 + j;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(s);
  }
  solids.push(s);
  return s;
}
const none = [];
const near = (x, z) => cells.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) ?? none;
const inBox = (s, x, z, pad = 0) => {
  const dx = x - s.x, dz = z - s.z;
  return Math.abs(dx * s.c - dz * s.s) <= s.hx + pad && Math.abs(dx * s.s + dz * s.c) <= s.hz + pad;
};
// The floor under a point: land, or the top of a box you could step onto.
export function floorAt(x, z, y, step = 0.6) {
  let top = heightAt(x, z) + 0.11 * (1 - smooth(0, 1, roadDistance(x, z))); // roads lie a little above the land
  for (const s of near(x, z)) if (s.y1 > top && s.y1 <= y + step && inBox(s, x, z)) top = s.y1;
  return top;
}
// Pushes a circle out of every box it touches. Returns the direction of the push, or null.
export function pushOut(p, r, y, tall = 1.8, step = 0.6) {
  let hit = null;
  for (const s of near(p.x, p.z)) {
    if (y + step >= s.y1 || y + tall <= s.y0) continue;
    const dx = p.x - s.x, dz = p.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
    const cx = clamp(lx, -s.hx, s.hx), cz = clamp(lz, -s.hz, s.hz);
    let nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz), push;
    if (d >= r) continue;
    if (d > 1e-5) { nx /= d; nz /= d; push = r - d; }
    else if (s.hx - Math.abs(lx) < s.hz - Math.abs(lz)) { nx = Math.sign(lx) || 1; nz = 0; push = s.hx - Math.abs(lx) + r; }
    else { nx = 0; nz = Math.sign(lz) || 1; push = s.hz - Math.abs(lz) + r; }
    const wx = nx * s.c + nz * s.s, wz = -nx * s.s + nz * s.c;
    p.x += wx * push; p.z += wz * push;
    hit = { x: wx, z: wz };
  }
  return hit;
}
export function blocked(x, y, z, pad = 0.25) {
  if (y < heightAt(x, z) + pad) return true;
  for (const s of near(x, z)) if (y > s.y0 - pad && y < s.y1 + pad && inBox(s, x, z, pad)) return true;
  return false;
}
