// Finds a way for a railway through the land, then builds the track, bridges and tunnels.
import { HALF, STOPS, heightAt } from "./land.js";
import { route, soften } from "../shared/realm/path.js";

const CELL = 13, N = Math.ceil((HALF * 2) / CELL) + 1; let heights = null;
const heightCell = (x, z) => heights[Math.round((x + HALF) / CELL) + Math.round((z + HALF) / CELL) * N];
const plans = new Map(), key = (a, b) => [a.id, b.id].sort().join();
export function plan(a, b) { // points are [x, z, height of the rails]
  if (a.id > b.id) [a, b] = [b, a]; const k = key(a, b); if (plans.has(k)) return plans.get(k);
  heights ??= Float32Array.from({ length: N * N }, (_, i) => heightAt((i % N) * CELL - HALF, Math.floor(i / N) * CELL - HALF));
  const others = STOPS.filter((s) => s !== a && s !== b);
  const path = route([a.x, a.z], [b.x, b.z], { half: HALF, cell: CELL, cost(x0, z0, x1, z1) { const h0 = heightCell(x0, z0), h1 = heightCell(x1, z1), l = Math.hypot(x1 - x0, z1 - z0); let k = 1 + Math.min(3, (Math.abs(h1 - h0) / l) * 7) + Math.max(0, h1 - 30) * 0.035; if (h1 < 2) k += 1.8; for (const s of others) if (Math.hypot(s.x - x1, s.z - z1) < 78) k += 4; return l * k; } });
  const way = soften(path, 4, 5), P = way.points.filter(([x, z]) => Math.hypot(x - a.x, z - a.z) > 13 && Math.hypot(x - b.x, z - b.z) > 13), n = P.length, g = P.map(([x, z]) => heightAt(x, z)), ya = a.y + 0.8, yb = b.y + 0.8;
  let y = g.map((h) => Math.max(h, 4) + 0.8); const reach = 11;
  for (let k = 0; k < 5; k++) { const sum = [0]; for (const v of y) sum.push(sum.at(-1) + v); y = y.map((_, i) => { const r = Math.min(reach, i, n - 1 - i); return (sum[i + r + 1] - sum[i - r]) / (2 * r + 1); }); y[0] = ya; y[n - 1] = yb; }
  const kind = y.map((v, i) => (g[i] - v > 8.5 ? 2 : v - g[i] > 5.5 || g[i] < 1.2 ? 1 : 0)); // 0 on the ground, 1 bridge, 2 tunnel
  for (const want of [1, 2]) for (let i = 1; i < n - 1; i++) if (kind[i] !== want) { let j = i; while (j < n && kind[j] !== want) j++; if (kind[i - 1] === want && j < n && j - i < 4) for (let q = i; q < j; q++) kind[q] = want; } // no short gaps
  const points = P.map(([x, z], i) => [x, z, y[i]]), out = { a, b, points, kind, gap: way.gap, long: (n - 1) * way.gap, bridge: kind.filter((k) => k === 1).length * way.gap, tunnel: kind.filter((k) => k === 2).length * way.gap };
  plans.set(k, out); return out;
}
export const cuts = (p) => p.points.filter((_, i) => p.kind[i] === 0).map(([x, z, y]) => [x, z, y - 0.8]);

const U = [[0, 0], [1, 0], [1, 1], [0, 1]], STONE = "#cbbda4";
export function lay(g, p, ground) {
  const P = p.points, n = P.length, dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const at = (i, side, up) => [P[i][0] + dir[i][1] * side, P[i][2] + up, P[i][1] - dir[i][0] * side]; // side is metres to the side of the track
  for (let i = 0; i < n - 1; i++) {
    const deep = p.kind[i] === 2 && p.kind[i + 1] === 2; if (deep) continue;
    const e = (m, a, b, c, d, col, w = 2, h = 2) => g.quad(m, a, b, c, d, [[0, 0], [w / 4, 0], [w / 4, h / 4], [0, h / 4]], col);
    e("asphalt", at(i, 1.9, -0.24), at(i, -1.9, -0.24), at(i + 1, -1.9, -0.24), at(i + 1, 1.9, -0.24), "#d8cfc2", 4, 4); if (p.kind[i] !== 1) for (const s of [1, -1]) { const q = [at(i, s * 3.9, -1.7), at(i, s * 1.9, -0.24), at(i + 1, s * 1.9, -0.24), at(i + 1, s * 3.9, -1.7)]; e("asphalt", ...(s > 0 ? q : q.reverse()), "#c4b9aa", 2, 4); }
    for (const s of [0.72, -0.72]) g.beam("steel", at(i, s, -0.02), at(i + 1, s, -0.02), 0.09, 0.16, "#b8a99c");
    const steps = 3; for (let k = 0; k < steps; k++) { const t = k / steps, a = at(i, 0, 0), b = at(i + 1, 0, 0); g.box("wood", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.25, a[2] + (b[2] - a[2]) * t, 2.5, 0.13, 0.28, { c: "#5d4a3a", ry: Math.atan2(dir[i][0], dir[i][1]) }); }
  }
  for (let i = 0; i < n; ) { // stone bridges with arches
    if (p.kind[i] !== 1) { i++; continue; } let j = i; while (j < n - 1 && p.kind[j + 1] === 1) j++; const from = Math.max(0, i - 2), to = Math.min(n - 1, j + 2), spans = Math.max(1, Math.round((to - from) / 5));
    const pos = (t, side, up) => { const f = Math.min(from + t * (to - from), n - 1.001), k = Math.floor(f), u = f - k, a = at(k, side, up), b = at(k + 1, side, up); return a.map((v, q) => v + (b[q] - v) * u); };
    for (let s = 0; s < spans; s++) {
      const t0 = s / spans, t1 = (s + 1) / spans, STEP = 10, foot = pos(t0, 0, 0), low = Math.min(ground(foot[0], foot[2]), 40) - 2.5, tall = Math.min(8, Math.max(1, foot[1] - low - 5)), arch = (u) => -1.9 - tall * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(u * 2 - 1) * 1.12) ** 2)));
      for (let k = 0; k < STEP; k++) { const u = k / STEP, v = (k + 1) / STEP, A = t0 + (t1 - t0) * u, B = t0 + (t1 - t0) * v; for (const f of [1, -1]) { const w = f * 2.5, q = [pos(A, w, arch(u)), pos(B, w, arch(v)), pos(B, w, 0.45), pos(A, w, 0.45)]; if (f > 0) q.reverse(); g.quad("concrete", ...q, U, STONE); const r = [pos(A, f * 2.1, 0.45), pos(B, f * 2.1, 0.45), pos(B, f * 2.1, -0.3), pos(A, f * 2.1, -0.3)]; if (f > 0) r.reverse(); g.quad("concrete", ...r, U, STONE); const c = [pos(A, w, 0.45), pos(B, w, 0.45), pos(B, f * 2.1, 0.45), pos(A, f * 2.1, 0.45)]; if (f > 0) c.reverse(); g.quad("concrete", ...c, U, "#e0d5c0"); } g.quad("concrete", pos(A, 2.5, arch(u)), pos(A, -2.5, arch(u)), pos(B, -2.5, arch(v)), pos(B, 2.5, arch(v)), U, "#a89c88"); }
      if (s) { const d = dir[Math.min(n - 1, Math.round(from + t0 * (to - from)))]; const top = foot[1] - 1.9 - tall * 0.35; if (top > low) g.box("concrete", foot[0], low, foot[2], 5, top - low, 2.3, { c: STONE, ry: Math.atan2(d[0], d[1]) }).box("concrete", foot[0], low, foot[2], 6, Math.max(0.5, 3.4), 3.2, { c: "#b5a88f", ry: Math.atan2(d[0], d[1]) }); }
    }
    i = j + 1;
  }
  for (let i = 1; i < n; i++) if ((p.kind[i] === 2) !== (p.kind[i - 1] === 2)) { // tunnel mouths
    const into = p.kind[i] === 2, k = into ? i : i - 1, f = into ? 1 : -1, [x, y, z] = at(k, 0, 0), ry = Math.atan2(dir[k][0] * -f, dir[k][1] * -f), X = Math.sin(ry), Z = Math.cos(ry);
    g.box("concrete", x, y - 1.5, z, 13, 9.6, 1.6, { c: STONE, ry }).box("concrete", x + X * 0.2, y + 7.8, z + Z * 0.2, 14, 0.8, 2.2, { c: "#e0d5c0", ry }).box("dull", x + X * 0.82, y - 0.3, z + Z * 0.82, 4.6, 4, 0.1, { c: "#050505", ry });
    for (let q = 0; q < 9; q++) { const a = (q / 9) * 3.1416, b = ((q + 1) / 9) * 3.1416, w = (t, r) => [x + Math.cos(t) * r * Z + X * 0.88, y + 3.7 + Math.sin(t) * r, z - Math.cos(t) * r * X + Z * 0.88]; g.quad("dull", w(a, 2.3), w(b, 2.3), w(b, 0.01), w(a, 0.01), U, "#050505"); g.beam("concrete", w((a + b) / 2 - 0.16, 2.6), w((a + b) / 2 + 0.16, 2.6), 0.5, 0.55, "#e6dcc8"); }
  }
  for (const [i, f] of [[0, 1], [n - 1, -1]]) for (const s of [1, -1]) { // platforms
    const m = i + f * 5, q = at(Math.min(n - 1, Math.max(0, m)), s * 3.7, 0), ry = Math.atan2(dir[i][0], dir[i][1]); g.box("concrete", q[0], q[1] - 1.4, q[2], 3, 2, 38, { c: "#d9d2c4", ry }).box("paint", q[0], q[1] + 0.6, q[2], 2.9, 0.03, 38, { c: "#cfc7b8", ry });
    if (s > 0) { for (const k of [-12, -4, 4, 12]) g.tube("rail", q[0] + Math.sin(ry) * k, q[1] + 0.6, q[2] + Math.cos(ry) * k, 0.1, 0.08, 3.4, { n: 7, c: "#2f5d50" }); g.box("tiles", q[0], q[1] + 4, q[2], 3.8, 0.2, 29, { c: "#8d5a44", ry }).box("lamp", q[0], q[1] + 3.9, q[2], 0.2, 0.1, 24, { ry }); }
  }
}
