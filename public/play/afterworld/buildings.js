// Building models for AFTERWORLD. Each one is made from simple solids, measured in metres,
// and collected by material so the whole city can be drawn in a few calls.
import * as THREE from "three";
import { hash } from "./sim.js";

// How many metres one copy of each texture covers. Window walls have 8 bays of 3.2 m.
export const TILE = { brick: 25.6, render: 25.6, office: 25.6, glass: 25.6, plaster: 5, concrete: 6, metal: 5, tiles: 3.4, asphalt: 9, paving: 5, grass: 7, soil: 5, rock: 6 };
const colours = new Map();
const rgb = (c) => { if (!colours.has(c)) colours.set(c, new THREE.Color(c)); return colours.get(c); };

export class Model {
  constructor() { this.parts = {}; this.trees = []; this.rotors = []; this.smoke = []; }
  part(m) { return (this.parts[m] ??= { p: [], n: [], u: [], c: [] }); }
  // Corners go anticlockwise seen from outside.
  quad(m, a, b, c, d, uv, colour = "#fff") {
    const o = this.part(m), k = rgb(colour);
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const [v, t] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { o.p.push(...v); o.n.push(nx, ny, nz); o.u.push(...uv[t]); o.c.push(k.r, k.g, k.b); }
  }
  box(m, x, y, z, w, h, d, { c = "#fff", ry = 0, shift = 0, top = m, up = 0 } = {}) {
    const s = 1 / (TILE[m] ?? 4), t = 1 / (TILE[top] ?? 4), cs = Math.cos(ry), sn = Math.sin(ry), W = w / 2, D = d / 2;
    const at = (a, b, e) => [x + a * cs + e * sn, y + b, z - a * sn + e * cs];
    const side = (p, q, len, u) => this.quad(m, at(p[0], 0, p[1]), at(q[0], 0, q[1]), at(q[0], h, q[1]), at(p[0], h, p[1]), [[u * s, up * s], [(u + len) * s, up * s], [(u + len) * s, (up + h) * s], [u * s, (up + h) * s]], c);
    side([-W, D], [W, D], w, shift); side([W, D], [W, -D], d, shift + 3.2); side([W, -D], [-W, -D], w, shift + 9.6); side([-W, -D], [-W, D], d, shift + 16);
    this.quad(top, at(-W, h, D), at(W, h, D), at(W, h, -D), at(-W, h, -D), [[0, 0], [w * t, 0], [w * t, d * t], [0, d * t]], c);
    return this;
  }
  tube(m, x, y, z, r0, r1, h, { c = "#fff", n = 14, cap = true } = {}) {
    const s = 1 / (TILE[m] ?? 4);
    const o = this.part(m), k = rgb(c), lean = (r0 - r1) / h, l = Math.hypot(1, lean);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, C = Math.cos, S = Math.sin;
      const v = [[a, r0, 0], [b, r1, h], [b, r0, 0], [a, r0, 0], [a, r1, h], [b, r1, h]];
      for (const [q, r, e] of v) { o.p.push(x + C(q) * r, y + e, z + S(q) * r); o.n.push(C(q) / l, lean / l, S(q) / l); o.u.push(q * r0 * s, e * s); o.c.push(k.r, k.g, k.b); }
      if (cap && r1 > 0.02) for (const [q, r] of [[0, 0], [b, r1], [a, r1]]) { o.p.push(x + C(q) * r, y + h, z + S(q) * r); o.n.push(0, 1, 0); o.u.push(C(q) * r * s, S(q) * r * s); o.c.push(k.r, k.g, k.b); }
    }
    return this;
  }
  gable(m, wall, x, y, z, w, h, d, { c = "#fff", w2 = "#fff", over = 0.45 } = {}) { // ridge runs along x
    const W = w / 2 + over, D = d / 2, e = (h / D) * over, O = D + over, L = Math.hypot(O, h + e), s = 1 / TILE[m], q = 1 / (TILE[wall] ?? 4), t = 0.18;
    const uv = [[0, 0], [2 * W * s, 0], [2 * W * s, L * s], [0, L * s]];
    this.quad(m, [x - W, y - e + t, z + O], [x + W, y - e + t, z + O], [x + W, y + h + t, z], [x - W, y + h + t, z], uv, c);
    this.quad(m, [x + W, y - e + t, z - O], [x - W, y - e + t, z - O], [x - W, y + h + t, z], [x + W, y + h + t, z], uv, c);
    for (const f of [1, -1]) { // boards along the edges, then the triangle of wall below
      for (const b of [1, -1]) {
        const p = [[x + f * W, y - e, z + b * O], [x + f * W, y - e + t, z + b * O], [x + f * W, y + h + t, z], [x + f * W, y + h, z]];
        this.quad("plaster", ...(f * b > 0 ? p.reverse() : p), [[0, 0], [0, 0.1], [1, 0.1], [1, 0]], "#efece4");
      }
      const X = x + (f * w) / 2, a = [X, y, z + f * D], b = [X, y, z - f * D], k = [X, y + h, z];
      this.quad(wall, a, b, k, k, [[0, 0], [d * q, 0], [(d / 2) * q, h * q], [(d / 2) * q, h * q]], w2);
    }
    for (const b of [1, -1]) this.box("plaster", x, y - e - 0.02, z + b * O, 2 * W, 0.2, 0.08, { c: "#efece4" });
    return this;
  }
  window(x, y, z, w, h, face, lit) { // face: 0 front, 1 right, 2 back, 3 left
    const ry = (face * Math.PI) / 2, n = [Math.sin(ry), Math.cos(ry)];
    this.box("plaster", x, y, z, w + 0.24, h + 0.24, 0.12, { c: "#f4f1ea", ry });
    this.box(lit ? "lit" : "pane", x + n[0] * 0.04, y + 0.12, z + n[1] * 0.04, w, h, 0.12, { ry });
    this.box("plaster", x + n[0] * 0.07, y + 0.12, z + n[1] * 0.07, 0.07, h, 0.12, { c: "#f4f1ea", ry });
    return this;
  }
  tree(x, z, s = 1, kind = 0) { this.trees.push([x, 0, z, s, kind]); return this; }
  hedge(x, z, w, d, h = 0.8) { return this.box("hedge", x, 0, z, w, h, d); }
}

const LOT = 11.6;
const WALLS = ["#f3ead9", "#e9d3b4", "#dfe3df", "#e8c9b2", "#f5f1e8", "#cfd8dc", "#e6d9a8"], ROOFS = ["#b0573a", "#8a4a38", "#5b5f66", "#a56a44", "#6d4a3e"];

function house(g, r, floors) {
  const wall = WALLS[(r(1) * WALLS.length) | 0], roof = ROOFS[(r(2) * ROOFS.length) | 0], h = floors * 2.9, w = 7.2, d = 5.6, z = -1.2;
  g.box("grass", 0, 0, 0, LOT, 0.1, LOT, { c: "#eef5da" });
  g.box("concrete", 0, 0, z, w + 0.3, 0.5, d + 0.3).box("plaster", 0, 0.3, z, w, h, d, { c: wall });
  g.gable("tiles", "plaster", 0, h + 0.3, z, w, 2.5, d, { c: roof, w2: wall });
  g.box("brick", w * 0.27, h + 0.8, z - 1, 0.8, 2.7, 0.8, { c: "#d8b7a4", up: 0.1 });
  const F = z + d / 2, lit = (n) => r(20 + n) < 0.6;
  for (let f = 0; f < floors; f++) {
    const y = 1.05 + f * 2.9;
    for (const x of f ? [-2.3, 0, 2.3] : [-2.3, 2.3]) g.window(x, y, F, 1.15, 1.35, 0, lit(f * 9 + x));
    for (const x of [-2, 2]) g.window(x, y, z - d / 2, 1.1, 1.3, 2, lit(f * 7 + x + 40));
    for (const s of [1, -1]) g.window((s * w) / 2, y, z, 1.3, 1.3, s > 0 ? 1 : 3, lit(f * 5 + s + 60));
  }
  g.box("plaster", 0, 0.3, F, 1.5, 2.45, 0.14, { c: "#f4f1ea" }).box("wood", 0, 0.35, F + 0.05, 1.1, 2.15, 0.14, { c: ["#5b2f22", "#2f4a45", "#34465c"][(r(5) * 3) | 0] });
  g.box("concrete", 0, 0, F + 0.7, 2, 0.32, 1.3);
  for (const x of [-1, 1]) g.box("wood", x * 0.95, 0.3, F + 1.25, 0.14, 2.35, 0.14, { c: "#efece4" });
  g.box("tiles", 0, 2.65, F + 0.75, 2.5, 0.16, 1.7, { c: roof });
  g.box("paving", 0, 0.03, 3.7, 1.3, 0.12, 4.2);
  g.hedge(-3.4, 5.4, 4.4, 0.6).hedge(3.4, 5.4, 4.4, 0.6);
  for (const x of [-5.55, 5.55]) for (let n = -5.4; n < 5.4; n += 1.8) { g.box("wood", x, 0, n, 0.12, 1.05, 0.12, { c: "#cbb89a" }); g.box("wood", x, 0.7, n + 0.9, 0.06, 0.12, 1.8, { c: "#cbb89a" }); g.box("wood", x, 0.35, n + 0.9, 0.06, 0.12, 1.8, { c: "#cbb89a" }); }
  g.tree(r(6) < 0.5 ? -4.2 : 4.2, 3.4, 0.42 + r(7) * 0.2, 0);
  if (r(8) < 0.6) g.tree(-4.3, -4.6, 0.5, r(9) < 0.4 ? 1 : 0);
}
function roofKit(g, y, w, d, r) { // things found on a flat roof
  g.box("concrete", 0, y, 0, w + 0.3, 0.25, d + 0.3);
  for (const s of [1, -1]) { g.box("concrete", 0, y + 0.2, (s * d) / 2, w + 0.3, 0.8, 0.3); g.box("concrete", (s * w) / 2, y + 0.2, 0, 0.3, 0.8, d); }
  g.box("concrete", w * 0.2, y + 0.2, -d * 0.18, 2.6, 2.2, 2.4);
  for (let n = 0; n < 4; n++) g.box("metal", -w * 0.28 + (n % 2) * 1.9, y + 0.25, -d * 0.2 + (n > 1 ? 2.4 : 0), 1.3, 1 + r(30 + n) * 0.5, 1.3, { c: "#dfe3e4" });
  g.tube("metal", w * 0.2, y + 2.4, -d * 0.18, 0.05, 0.03, 3.4, { n: 6 });
}
function flats(g, r) {
  const m = r(1) < 0.55 ? "brick" : "render", c = m === "brick" ? ["#fff", "#f0d8c8", "#e8c4a8"][(r(2) * 3) | 0] : WALLS[(r(2) * WALLS.length) | 0], f = 4 + ((r(3) * 3) | 0), w = 9.6, d = 6.4, z = -1.3;
  g.box("paving", 0, 0, 0, LOT, 0.12, LOT).box("concrete", 0, 0, z, w + 0.2, 0.6, d + 0.2);
  g.box(m, 0, 0.4, z, w, f * 3.2, d, { c, shift: ((r(4) * 8) | 0) * 3.2, up: ((r(5) * 2) | 0) * 3.2 });
  const o = new Model(); roofKit(o, f * 3.2 + 0.4, w, d, r); g.add(o, 0, 0, z);
  for (let n = 1; n < f; n++) for (const x of [-3.2, 3.2]) { // balconies
    const y = 0.4 + n * 3.2, Z = z + d / 2 + 0.6;
    g.box("concrete", x, y, Z, 2.6, 0.16, 1.2);
    for (let k = 0; k <= 8; k++) g.box("rail", x - 1.25 + k * 0.3125, y + 0.15, Z + 0.55, 0.04, 0.9, 0.04);
    g.box("rail", x, y + 1.02, Z + 0.55, 2.6, 0.07, 0.07); for (const s of [1, -1]) g.box("rail", x + s * 1.27, y + 1.02, Z, 0.06, 0.07, 1.15);
  }
  g.box("concrete", 0, 3, z + d / 2 + 0.7, 3, 0.2, 1.5).box("lit", 0, 0.5, z + d / 2 + 0.03, 2, 2.4, 0.1);
  g.hedge(-3.6, 4.2, 3.4, 1).hedge(3.6, 4.2, 3.4, 1).tree(-4.6, 4.8, 0.5).tree(4.6, 4.8, 0.55);
}
function tower(g, r) {
  const m = r(1) < 0.5 ? "render" : "office", c = ["#fff", "#e9e2d6", "#d5dde0", "#ead9c8"][(r(2) * 4) | 0], f = 13 + ((r(3) * 6) | 0);
  g.box("paving", 0, 0, 0, LOT, 0.12, LOT).box("glass", 0, 0.1, -0.6, 10.2, 3.6, 9.4).box("concrete", 0, 3.7, -0.6, 10.8, 0.5, 10);
  g.box(m, 0, 4.2, -0.6, 9.6, f * 3.2, 6.4, { c, shift: ((r(4) * 8) | 0) * 3.2 }); g.box("glass", 0, 4.2, -0.6, 3.2, f * 3.2 + 2, 7.6, { shift: 3.2 });
  const o = new Model(); roofKit(o, 4.2 + f * 3.2, 9.6, 6.4, r); g.add(o, 0, 0, -0.6);
  g.box("beacon", 1.9, 4.2 + f * 3.2 + 5.7, -1.8, 0.25, 0.25, 0.25).tree(-4.6, 5, 0.42).tree(4.6, 5, 0.42);
}
function farm(g, r, level) {
  g.box("soil", 0, 0, 0, LOT, 0.16, LOT);
  if (level < 3) {
    const gold = r(1) < 0.45;
    for (let x = -5; x <= 5; x += 1.25) for (let z = level > 1 ? -0.4 : -3.2; z <= 5.3; z += 0.62) {
      const h = 0.55 + hash(x * 9, z * 9, 3) * 0.45, a = hash(x * 7, z * 5) * 3;
      for (const q of [a, a + 1.57]) { const s = Math.sin(q) * 0.5, k = Math.cos(q) * 0.5; for (const f of [1, -1]) g.quad("crop", [x - s * f, 0.1, z - k * f], [x + s * f, 0.1, z + k * f], [x + s * f * 1.2, h, z + k * f * 1.2], [x - s * f * 1.2, h, z - k * f * 1.2], [[0, 0], [1, 0], [1, 1], [0, 1]], gold ? "#e8bf62" : "#9fc257"); }
    }
    const big = level > 1, w = big ? 6.6 : 3.4, d = big ? 4 : 2.2, h = big ? 3.3 : 2, x = big ? -1.8 : -3.4, z = big ? -3.4 : -4.5;
    g.box("wood", x, 0.1, z, w, h, d, { c: "#a03e30" }); g.gable("metal", "wood", x, h + 0.1, z, w, big ? 1.9 : 0.9, d, { c: "#aeb6b8", w2: "#a03e30", over: 0.35 });
    g.box("wood", x, 0.1, z + d / 2, w * 0.36, h * 0.8, 0.1, { c: "#efe9dc" }).box("wood", x, 0.2, z + d / 2 + 0.04, w * 0.31, h * 0.72, 0.1, { c: "#7a2d23" });
    if (big) g.tube("metal", 3.6, 0.1, -3.6, 1.35, 1.35, 5.6, { n: 20 }).tube("metal", 3.6, 5.7, -3.6, 1.42, 0.2, 1, { n: 20, c: "#d5dadb" });
  } else for (const z of [-3.6, 0, 3.6]) { // glasshouses
    for (let x = -4.6; x <= 4.6; x += 0.8) g.box("hedge", x, 0.1, z, 0.45, 0.9, 2.3);
    g.box("clear", 0, 0.1, z, 10.4, 2.2, 3.1); const O = [[-5.2, 2.3, z + 1.55], [5.2, 2.3, z + 1.55], [5.2, 3.3, z], [-5.2, 3.3, z]], u = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad("clear", ...O, u); g.quad("clear", [5.2, 2.3, z - 1.55], [-5.2, 2.3, z - 1.55], O[3], O[2], u);
    for (let x = -5.2; x <= 5.2; x += 1.3) for (const s of [1, -1]) g.box("rail", x, 0.1, z + s * 1.56, 0.07, 2.2, 0.07, { c: "#fff" });
    g.box("rail", 0, 3.28, z, 10.5, 0.08, 0.08, { c: "#fff" }); for (const s of [1, -1]) g.box("rail", 0, 2.28, z + s * 1.56, 10.5, 0.08, 0.08, { c: "#fff" });
    g.box("lit", 0, 2.1, z, 9.4, 0.06, 0.1);
  }
}
function wind(g, r, level) {
  g.box("grass", 0, 0, 0, LOT, 0.1, LOT, { c: "#eef5da" });
  const put = (x, z, h, R) => { g.tube("concrete", x, 0, z, 1.1, 1, 0.5).tube("white", x, 0.4, z, 0.5, 0.26, h, { n: 18 }).box("white", x, h + 0.2, z - 0.1, 0.75, 0.8, 2.3); g.rotors.push([x, h + 0.6, z + 1.15, R]); };
  if (level === 1) put(0, -1, 15, 6); else if (level === 2) put(0, -1, 25, 10);
  else {
    put(-3, -3.6, 29, 11); put(3.6, -3.6, 20, 7);
    for (const z of [0.4, 3.4]) for (const x of [-3.5, 0, 3.5]) {
      g.box("rail", x, 0, z - 0.5, 0.12, 1.3, 0.12); const a = [x - 1.6, 0.5, z + 1], b = [x + 1.6, 0.5, z + 1], c = [x + 1.6, 1.8, z - 0.9], d = [x - 1.6, 1.8, z - 0.9];
      g.quad("solar", a, b, c, d, [[0, 0], [2, 0], [2, 1], [0, 1]]); g.quad("rail", b, a, d, c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  if (level < 3) g.box("metal", 3.6, 0, 2.6, 2.4, 1.9, 1.7, { c: "#93a39c" }).tree(-4.2, 3.8, 0.5, 1).tree(-3, 4.6, 0.36, 1);
}
const SIGNS = ["#c44536", "#2a6f77", "#d99a2b", "#3f5f3a", "#36486b"];
function shop(g, r, level) {
  g.box("paving", 0, 0, 0, LOT, 0.12, LOT);
  if (level === 1) for (const x of [-2.6, 2.6]) {
    const c = SIGNS[(r(x + 9) * 5) | 0], h = x < 0 ? 6.4 : 3.2;
    g.box("brick", x, 3.4, -1.6, 5.1, h, 6.4, { c: ["#fff", "#ecd2bb", "#cfd4d6"][(r(x + 5) * 3) | 0], shift: x < 0 ? 0 : 6.4 }).box("concrete", x, 0, -1.6, 5.1, 3.5, 6.4, { c: "#e4ddcf" });
    g.box("concrete", x, 3.4 + h, -1.6, 5.3, 0.4, 6.6).box("lit", x, 0.6, 1.62, 4, 2, 0.1).box("wood", x, 2.75, 1.68, 4.6, 0.6, 0.16, { c });
    for (let n = 0; n < 8; n++) { const a = x - 2.2 + n * 0.55, k = n % 2 ? "#f4efe3" : c; g.quad("cloth", [a, 2.2, 3.1], [a + 0.55, 2.2, 3.1], [a + 0.55, 2.75, 1.75], [a, 2.75, 1.75], [[0, 0], [1, 0], [1, 1], [0, 1]], k); g.quad("cloth", [a, 2, 3.1], [a + 0.55, 2, 3.1], [a + 0.55, 2.2, 3.1], [a, 2.2, 3.1], [[0, 0], [1, 0], [1, 1], [0, 1]], k); }
    g.tube("wood", x + 1.2, 0.8, 4.2, 0.5, 0.5, 0.06).tube("rail", x + 1.2, 0, 4.2, 0.05, 0.05, 0.8, { n: 6 }).tube("cloth", x + 1.2, 2.1, 4.2, 1.15, 0.05, 0.4, { c, n: 8 }).tube("rail", x + 1.2, 0.8, 4.2, 0.03, 0.03, 1.5, { n: 6 });
  } else if (level === 2) {
    const f = 6 + ((r(1) * 4) | 0);
    g.box("glass", 0, 0.1, -0.6, 9.8, 3.8, 9.8).box("office", 0, 3.9, -0.6, 9.6, f * 3.2, 9.6, { c: ["#fff", "#e6d8c6", "#d9e0e2"][(r(2) * 3) | 0], shift: ((r(3) * 8) | 0) * 3.2 });
    const o = new Model(); roofKit(o, 3.9 + f * 3.2, 9.6, 9.6, r); g.add(o, 0, 0, -0.6); g.box("lit", 0, 3.2, 4.45, 5, 0.6, 0.1);
  } else {
    const f = 17 + ((r(1) * 8) | 0), a = (f * 0.62) | 0;
    g.box("concrete", 0, 0.1, -0.2, 10.9, 0.5, 10.6).box("glass", 0, 0.5, -0.2, 9.6, a * 3.2, 9.6, { shift: 3.2 }).box("glass", 0, 0.5 + a * 3.2, -0.2, 6.4, (f - a) * 3.2, 6.4, { shift: 12.8 });
    g.box("concrete", 0, 0.5 + a * 3.2, -0.2, 9.8, 0.3, 9.8).tree(-4, 3.9, 0).box("concrete", 0, 0.5 + f * 3.2, -0.2, 6.6, 0.4, 6.6).box("metal", 0, 0.9 + f * 3.2, -0.2, 3.2, 2, 3.2);
    g.tube("metal", 0, 2.9 + f * 3.2, -0.2, 0.16, 0.05, 9, { n: 8 }).box("beacon", 0, 11.9 + f * 3.2, -0.2, 0.3, 0.3, 0.3);
  }
}
function works(g, r, level) {
  g.box("concrete", 0, 0, 0, LOT, 0.14, LOT, { c: "#c9c5bc" });
  const h = [3.6, 5, 6.5][level - 1], w = level > 1 ? 10 : 7, d = level > 1 ? 6 : 5, z = -2, wall = level > 1 ? "metal" : "brick", c = ["#fff", "#a9bcc0", "#c8cdc6"][level - 1];
  g.box(wall, 0, 0.1, z, w, h, d, { c, top: "concrete" });
  for (let x = -w / 2, s = w / 4; x < w / 2 - 0.1; x += s) { // saw-tooth roof with north light
    const y = h + 0.1, A = z + d / 2, B = z - d / 2, u = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad("metal", [x + s, y, A], [x + s, y, B], [x, y + 1.6, B], [x, y + 1.6, A], u, "#c2c8c9"); g.quad("lit", [x, y, B], [x, y, A], [x, y + 1.6, A], [x, y + 1.6, B], u);
    g.quad("metal", [x, y, A], [x + s, y, A], [x, y + 1.6, A], [x, y + 1.6, A], u, c); g.quad("metal", [x + s, y, B], [x, y, B], [x, y + 1.6, B], [x, y + 1.6, B], u, c);
  }
  for (const x of level > 1 ? [-3, 0.6] : [-1.6]) g.box("metal", x, 0.1, z + d / 2 + 0.03, 2.5, 2.9, 0.12, { c: "#e3b23c" });
  const stack = (x, Z, H, R) => { g.tube("brick", x, 0, Z, R, R * 0.68, H, { n: 18, c: "#e6c3ae" }).tube("concrete", x, H, Z, R * 0.8, R * 0.8, 0.5, { n: 18 }); g.smoke.push([x, H + 0.8, Z]); };
  stack(4.4, -4.8, 9 + level * 4, 0.7); if (level > 2) { stack(2.4, -4.8, 19, 0.7); for (const x of [-3.9, -0.9]) g.tube("white", x, 0.1, 3.4, 1.35, 1.35, 4.2, { n: 22 }).tube("white", x, 4.3, 3.4, 1.35, 0.3, 0.6, { n: 22 }); }
  for (let n = 0; n < 5; n++) g.box("wood", 2.6 + (n % 2) * 1.3, 0.1 + (n > 3 ? 1 : 0), 2.4 + (n >> 1) * 1.3, 1.1, 0.95, 1.1, { c: "#c79a63" });
}
function park(g, r, level) {
  g.box("grass", 0, 0, 0, LOT, 0.14, LOT, { c: "#f3f9dd" });
  g.box("paving", 0, 0.04, 0, 1.5, 0.13, LOT).box("paving", 0, 0.045, 0, LOT, 0.13, 1.5);
  if (level === 1) g.tube("paving", 0, 0.05, 0, 2, 2, 0.14, { n: 26 });
  if (level === 2) g.tube("concrete", 0, 0.05, 0, 2.3, 2.3, 0.6, { n: 30 }).tube("pool", 0, 0.1, 0, 2.05, 2.05, 0.58, { n: 30 }).tube("concrete", 0, 0.1, 0, 0.3, 0.2, 1.6).tube("concrete", 0, 1.7, 0, 0.3, 0.95, 0.28, { n: 22 });
  if (level === 3) { g.tube("rock", 0, 0.03, 0, 4.4, 4.2, 0.2, { n: 34, c: "#cfc8b6" }).tube("pool", 0, 0.08, 0, 4, 4, 0.18, { n: 34 }).tube("concrete", 0, 0.1, 0, 1.6, 1.5, 0.4, { n: 24 }); for (let a = 0; a < 6; a++) g.tube("white", Math.cos(a * 1.047) * 1.2, 0.5, Math.sin(a * 1.047) * 1.2, 0.11, 0.1, 2.2, { n: 10 }); g.tube("white", 0, 2.7, 0, 1.5, 1.5, 0.18, { n: 24 }).tube("tiles", 0, 2.88, 0, 1.6, 0.05, 1.1, { n: 24, c: "#7f9c94" }); }
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) g.tree(x + r(x + z * 2) - 0.5, z, 0.62 + r(x * 3 + z) * 0.3, level > 1 && x === z ? 1 : 0);
  if (level < 3) for (const [x, z] of [[-1.9, 4.2], [1.9, -4.2]]) { for (let k = 0; k < 3; k++) g.box("wood", x + k * 0.17 * Math.sign(x), 0.55, z, 0.14, 0.06, 1.7, { c: "#a9743f" }); g.box("wood", x + 0.42 * Math.sign(x), 0.75, z, 0.06, 0.4, 1.7, { c: "#a9743f" }); for (const s of [1, -1]) g.box("rail", x + 0.18 * Math.sign(x), 0.1, z + s * 0.65, 0.45, 0.45, 0.07); }
  for (let n = 0; n < 26; n++) { const x = (r(n + 40) - 0.5) * 10, z = (r(n + 80) - 0.5) * 10; if (Math.abs(x) > 1.2 && Math.abs(z) > 1.2 && Math.hypot(x, z) > 4.6 * (level === 3)) g.box("cloth", x, 0.1, z, 0.22, 0.28, 0.22, { c: ["#e8b23a", "#d5553f", "#efe8f2", "#a764a8"][n % 4], ry: n }); }
}
function hall(g, r, level) {
  const w = 10.2, h = [5.2, 6.8, 8][level - 1], z = -1.4, d = 6.8;
  g.box("paving", 0, 0, 0, LOT, 0.12, LOT); for (let n = 0; n < 4; n++) g.box("concrete", 0, 0, z + 0.5, w - n * 0.1 + 0.6, 0.25 * (n + 1), d + 3.4 - n * 0.7, { c: "#efe9dc" });
  g.box("plaster", 0, 1, z, w, h, d, { c: "#efe6d3" }); for (const s of [1, -1]) for (const y of level > 1 ? [2, 5] : [2.2]) for (const q of [-1.8, 1.8]) g.window((s * w) / 2, y, z + q, 1.2, 1.9, s > 0 ? 1 : 3, r(y + q) < 0.7);
  for (const x of [-3.4, -1.7, 1.7, 3.4]) g.window(x, 2, z + d / 2, 1, 2.3, 0, true); g.box("wood", 0, 1, z + d / 2, 1.7, 3.2, 0.16, { c: "#5b3a25" });
  for (let n = 0; n < 6; n++) { const x = -4.25 + n * 1.7; g.tube("plaster", x, 1, z + d / 2 + 1.2, 0.36, 0.3, h - 0.5, { n: 16, c: "#f7f1e3" }).box("plaster", x, h + 0.4, z + d / 2 + 1.2, 0.85, 0.25, 0.85, { c: "#f7f1e3" }); }
  g.box("plaster", 0, h + 0.65, z + 0.5, w + 0.5, 0.9, d + 1.9, { c: "#f3ebd8" });
  const y = h + 1.5, Z = z + d / 2 + 1.45, u = [[0, 0], [1, 0], [0.5, 1], [0.5, 1]]; g.quad("plaster", [-5.3, y, Z], [5.3, y, Z], [0, y + 1.9, Z], [0, y + 1.9, Z], u, "#f3ebd8");
  for (const s of [1, -1]) { const q = [[s * 5.5, y - 0.02, Z + 0.15], [s * 5.5, y - 0.02, z - d / 2], [0, y + 2, z - d / 2], [0, y + 2, Z + 0.15]]; g.quad("tiles", ...(s > 0 ? q : q.reverse()), s > 0 ? [[0, 0], [3, 0], [3, 2], [0, 2]] : [[0, 2], [3, 2], [3, 0], [0, 0]], "#76685e"); }
  if (level > 1) {
    const R = level === 2 ? 1.9 : 2.7; g.tube("plaster", 0, y + 0.8, z, R + 0.2, R + 0.2, 3, { n: 28, c: "#f3ebd8" }); for (let a = 0; a < 10; a++) g.tube("plaster", Math.cos(a * 0.628) * (R + 0.45), y + 1, z + Math.sin(a * 0.628) * (R + 0.45), 0.16, 0.14, 2.6, { n: 8, c: "#fffaf0" });
    for (let n = 0; n < 9; n++) { const a = (n / 9) * 1.5708, b = ((n + 1) / 9) * 1.5708; g.tube("copper", 0, y + 3.8 + Math.sin(a) * R * 1.15, z, Math.cos(a) * (R + 0.4), Math.max(0.03, Math.cos(b) * (R + 0.4)), (Math.sin(b) - Math.sin(a)) * R * 1.15, { n: 28, cap: false }); }
    g.tube("gold", 0, y + 3.7 + R * 1.15, z, 0.2, 0.03, 2.4, { n: 8 });
  } else g.tube("rail", 0, y + 1.8, Z - 0.4, 0.06, 0.04, 4, { n: 6 }).box("cloth", 0.95, y + 4.5, Z - 0.4, 1.8, 1.1, 0.05, { c: "#1f6f63" });
  g.tree(-4.8, 5, 0.4, 1).tree(4.8, 5, 0.4, 1);
}
function spire(g) {
  g.box("paving", 0, 0, 0, LOT, 0.12, LOT); for (let n = 0; n < 4; n++) g.tube("concrete", 0, n * 0.4, 0, 5.6 - n * 0.4, 5.6 - n * 0.4, 0.42, { n: 40, c: "#ece6da" });
  let y = 1.7; for (let n = 0; n < 20; n++) { const t = n / 20, R = 0.7 + 3.4 * (1 - t) ** 1.7 + 0.35 * Math.sin(t * 9), h = 4.7; g.tube("glass", 0, y, 0, R, 0.7 + 3.4 * (1 - (n + 1) / 20) ** 1.7 + 0.35 * Math.sin(((n + 1) / 20) * 9), h, { n: 28, cap: false }).tube(n % 4 === 3 ? "glow" : "white", 0, y + h - 0.2, 0, R + 0.25, R + 0.25, 0.3, { n: 28 }); y += h; }
  for (let a = 0; a < 6; a++) { const x = Math.cos(a * 1.0472), z = Math.sin(a * 1.0472); for (let n = 0; n < 12; n++) { const q = 4.9 * (1 - n / 12) ** 1.5 + 1.6 * (1 - n / 40); g.box("white", x * q, 1.6 + n * 4, z * q, 0.42, 4.3, 0.42, { ry: -a * 1.0472 }); } }
  g.tube("glow", 0, y, 0, 1.4, 1.4, 0.6, { n: 28 }).tube("white", 0, y + 0.6, 0, 0.5, 0.04, 14, { n: 12 }).box("beacon", 0, y + 14.6, 0, 0.5, 0.5, 0.5);
}
const MAKE = { home: (g, r, l) => (l === 1 ? house(g, r, r(12) < 0.45 ? 1 : 2) : l === 2 ? flats(g, r) : tower(g, r)), farm, wind, shop, works, park, hall, spire };

// Copies another model into this one, turned half round if asked
Model.prototype.add = function (o, x, y, z, turn = false) {
  const s = turn ? -1 : 1;
  for (const [m, a] of Object.entries(o.parts)) {
    const t = this.part(m);
    for (let i = 0; i < a.p.length; i += 3) { t.p.push(a.p[i] * s + x, a.p[i + 1] + y, a.p[i + 2] * s + z); t.n.push(a.n[i] * s, a.n[i + 1], a.n[i + 2] * s); }
    for (const v of a.u) t.u.push(v); for (const v of a.c) t.c.push(v);
  }
  for (const q of o.trees) if (q[3]) this.trees.push([q[0] * s + x, q[1] + y, q[2] * s + z, q[3], q[4]]);
  for (const q of o.rotors) this.rotors.push([q[0] * s + x, q[1] + y, q[2] * s + z, q[3], turn]);
  for (const q of o.smoke) this.smoke.push([q[0] * s + x, q[1] + y, q[2] * s + z]);
  return this;
};
export function makeBuilding(kind, level, seed) {
  const g = new Model();
  MAKE[kind](g, (n) => hash(seed, Math.round(n * 10), 77), level);
  return g;
}
export function geometry(part) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(part.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(part.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(part.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(part.c, 3));
  return g;
}
