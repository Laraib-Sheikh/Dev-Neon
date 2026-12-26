// More shapes for the models: turned solids, beams, pipes and ship hulls. Builds on Afterworld's Model.
import { Model, TILE } from "../../afterworld/buildings.js";
import * as THREE from "three";
export { Model, geometry, makeBuilding } from "../../afterworld/buildings.js";

const U = [[0, 0], [1, 0], [1, 1], [0, 1]], tones = new Map(), tone = (c) => { if (!tones.has(c)) tones.set(c, new THREE.Color(c)); return tones.get(c); };
// A shape turned on a lathe. profile is a list of [radius, height] from the bottom up. from/to cut it like a cake.
Model.prototype.lathe = function (m, x, y, z, profile, { c = "#fff", n = 24, from = 0, to = 6.28319 } = {}) {
  const o = this.part(m), k = tone(c), s = 1 / (TILE[m] ?? 4), N = profile.map((p, i) => {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l];
  });
  let run = 0;
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1], step = Math.hypot(r1 - r0, y1 - y0);
    for (let q = 0; q < n; q++) {
      const a = mixA(from, to, q / n), b = mixA(from, to, (q + 1) / n);
      for (const [t, r, h, e, v] of [[a, r0, y0, i, run], [b, r1, y1, i + 1, run + step], [b, r0, y0, i, run], [a, r0, y0, i, run], [a, r1, y1, i + 1, run + step], [b, r1, y1, i + 1, run + step]]) {
        const C = Math.cos(t), S = Math.sin(t); o.p.push(x + C * r, y + h, z + S * r); o.n.push(C * N[e][0], N[e][1], S * N[e][0]); o.u.push(t * Math.max(r0, r1, 1) * s, v * s); o.c.push(k.r, k.g, k.b);
      }
    }
    run += step;
  }
  return this;
};
const mixA = (a, b, t) => a + (b - a) * t;
Model.prototype.dome = function (m, x, y, z, r, { flat = 1, ...o } = {}) { return this.lathe(m, x, y, z, Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * 1.5708; return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r * flat]; }), o); };
Model.prototype.ball = function (m, x, y, z, r, o) { return this.lathe(m, x, y, z, Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 3.14159; return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r]; }), { n: 18, ...o }); };
// A straight bar from a to b
Model.prototype.beam = function (m, a, b, w = 0.2, h = w, c = "#fff") {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f = d.map((v) => v / l);
  let s = [f[2], 0, -f[0]]; const q = Math.hypot(...s); s = q < 0.01 ? [1, 0, 0] : s.map((v) => v / q);
  const u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]], at = (p, i, j) => p.map((v, k) => v + (s[k] * i * w) / 2 + (u[k] * j * h) / 2);
  const uv = [[0, 0], [l / 4, 0], [l / 4, 0.2], [0, 0.2]];
  for (const [[i, j], [e, g]] of [[[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]]]) this.quad(m, at(a, i, j), at(a, e, g), at(b, e, g), at(b, i, j), [uv[0], uv[3], uv[2], uv[1]], c);
  this.quad(m, at(a, -1, -1), at(a, -1, 1), at(a, 1, 1), at(a, 1, -1), U, c); this.quad(m, at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), at(b, -1, -1), U, c);
  return this;
};
Model.prototype.pipe = function (m, a, b, r, { c = "#fff", n = 12 } = {}) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new Model().lathe(m, 0, 0, 0, [[r, 0], [r, l]], { c, n }), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), v = new THREE.Vector3();
  const o = g.parts[m], t = this.part(m);
  for (let i = 0; i < o.p.length; i += 3) { v.set(o.p[i], o.p[i + 1], o.p[i + 2]).applyQuaternion(q); t.p.push(v.x + a[0], v.y + a[1], v.z + a[2]); v.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyQuaternion(q); t.n.push(v.x, v.y, v.z); }
  for (const v2 of o.u) t.u.push(v2); for (const v2 of o.c) t.c.push(v2);
  return this;
};
// Skin over a row of cross-sections, each a list of [x, y, z]
Model.prototype.loft = function (m, rows, c = "#fff", flip = false) {
  const o = this.part(m), k = tone(c), R = rows.length, C = rows[0].length, at = (i, j) => rows[Math.min(R - 1, Math.max(0, i))][Math.min(C - 1, Math.max(0, j))], e = new THREE.Vector3(), f = new THREE.Vector3(), g = flip ? -1 : 1;
  const normal = (i, j) => { const a = at(i + 1, j), b = at(i - 1, j), p = at(i, j + 1), q = at(i, j - 1); e.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); f.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return e.cross(f).normalize().multiplyScalar(g).toArray(); };
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const v = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]; if (flip) { [v[1], v[2]] = [v[2], v[1]]; [v[4], v[5]] = [v[5], v[4]]; } for (const [a, b] of v) { o.p.push(...at(a, b)); o.n.push(...normal(a, b)); o.u.push(a / 2, b / 2); o.c.push(k.r, k.g, k.b); } }
  return this;
};
// Copies a model into this one, turned by any angle
Model.prototype.put = function (o, x, y, z, ry = 0, s = 1) {
  const C = Math.cos(ry), S = Math.sin(ry), turn = (a, b) => [a * C + b * S, b * C - a * S];
  for (const [m, a] of Object.entries(o.parts)) {
    const t = this.part(m);
    for (let i = 0; i < a.p.length; i += 3) { const [p, q] = turn(a.p[i] * s, a.p[i + 2] * s), [e, f] = turn(a.n[i], a.n[i + 2]); t.p.push(p + x, a.p[i + 1] * s + y, q + z); t.n.push(e, a.n[i + 1], f); }
    for (const v of a.u) t.u.push(v); for (const v of a.c) t.c.push(v);
  }
  for (const q of o.trees) if (q[3]) { const [a, b] = turn(q[0] * s, q[2] * s); this.trees.push([a + x, q[1] * s + y, b + z, q[3] * s, q[4]]); }
  for (const q of o.smoke) { const [a, b] = turn(q[0] * s, q[2] * s); this.smoke.push([a + x, q[1] * s + y, b + z]); }
  return this;
};
