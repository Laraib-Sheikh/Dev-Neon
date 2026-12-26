// Buildings of the FIRST RAIN colony, measured in metres. Each stands on a square of 18 m.
import { Model } from "../shared/realm/model.js";
const DARK = "#3a3d40", WHITE = "#e9e6df", ORANGE = "#d9743a", TAN = "#c9b79c";
const pad = (g, r = 6.6) => g.lathe("concrete", 0, -0.6, 0, [[r + 0.4, 0], [r, 0.75], [0.01, 0.76]], { n: 32, c: "#c8a58c" });
const ring = (g, m, y, r, t = 0.16, x = 0, z = 0, c = "#fff") => g.lathe(m, x, y, z, [[r - t, 0], [r + t, 0], [r + t, t * 1.6], [r - t, t * 1.6]], { n: 32, c });
const tank = (g, x, z, r, h, c = WHITE) => { g.lathe("paint", x, 0.1, z, [[r, 0], [r, h], [r * 0.85, h + r * 0.32], [r * 0.45, h + r * 0.5], [0.01, h + r * 0.55]], { c }); ring(g, "rail", h * 0.35, r + 0.04, 0.07, x, z); ring(g, "rail", h * 0.8, r + 0.04, 0.07, x, z); };
const legs = (g, n, r, y, R, c = DARK) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.39, C = Math.cos(a), S = Math.sin(a); g.beam("steel", [C * r, y, S * r], [C * R, 0.3, S * R], 0.22).beam("steel", [C * r, y * 0.45, S * r], [C * R, 0.3, S * R], 0.13).lathe("rail", C * R, 0, S * R, [[0.75, 0], [0.75, 0.16], [0.2, 0.36]], { n: 12, c }); } };
const portholes = (g, y, r, n, m = "lit") => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, C = Math.cos(a), S = Math.sin(a); g.box(m, C * r, y, S * r, 0.12, 0.62, 0.9, { ry: -a }); } };

const MAKE = {
  hub(g) {
    pad(g, 7); legs(g, 6, 2.7, 3.2, 5);
    g.lathe("paint", 0, 1.7, 0, [[1.6, 0], [2.9, 0.7], [3.1, 1.6], [3.05, 5.4], [2.4, 7.4], [1.3, 8.9], [0.5, 9.6], [0.01, 9.7]], { c: WHITE, n: 36 }).lathe("rail", 0, 0.7, 0, [[1.7, 0], [1.1, 0.5], [1, 1.2]], { n: 24 });
    ring(g, "paint", 5.1, 3.12, 0.1, 0, 0, ORANGE); ring(g, "paint", 5.5, 3.12, 0.06, 0, 0, ORANGE); portholes(g, 4.1, 3.1, 10); portholes(g, 6.3, 3.02, 6);
    g.box("rail", 3.3, 0.3, 0, 2.6, 0.14, 1.5).beam("steel", [3, 3, 0.6], [5.2, 0.3, 0.6], 0.1).beam("steel", [3, 3, -0.6], [5.2, 0.3, -0.6], 0.1);
    g.tube("steel", 0, 11.3, 0, 0.06, 0.03, 3.6, { n: 6 }).box("beacon", 0, 14.9, 0, 0.22, 0.22, 0.22);
  },
  solar(g, l) {
    pad(g, 1.4); const rows = l === 1 ? [-3.6, 0, 3.6] : [-5, -1.7, 1.7, 5], w = l === 3 ? 2.9 : 2.3;
    for (const z of rows) for (const x of [-4.4, 0, 4.4]) { const y = 1.7, t = 0.62; g.tube("rail", x, -0.4, z, 0.12, 0.1, y + 0.3, { n: 8 }); const a = [x - 1.95, y - t * 0.7, z + w / 2], b = [x + 1.95, y - t * 0.7, z + w / 2], c = [x + 1.95, y + t, z - w / 2], d = [x - 1.95, y + t, z - w / 2]; g.quad("solar", a, b, c, d, [[0, 0], [2, 0], [2, 1], [0, 1]]); g.quad("rail", b, a, d, c, [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const u of [-0.98, 0, 0.98]) g.beam("steel", [x + u, y - t * 0.7 + 0.03, z + w / 2], [x + u, y + t + 0.03, z - w / 2], 0.05, 0.03); g.beam("steel", a, b, 0.07).beam("steel", c, d, 0.07); }
    if (l > 1) g.box("paint", 0, 0, 3.4, 1.6, 1.5, 1.1, { c: WHITE }).box("glow", 0, 0.9, 3.98, 0.9, 0.14, 0.05);
  },
  battery(g, l) {
    pad(g, 6); const n = l + 1; for (let i = 0; i < n; i++) for (const z of [-2.3, 2.3]) { const x = (i - (n - 1) / 2) * 2.7; g.box("paint", x, 0.1, z, 2.1, 2.3, 3.4, { c: WHITE }).box("rail", x, 2.4, z, 1.7, 0.2, 3); for (let k = 0; k < 4; k++) g.box("glow", x, 0.55 + k * 0.45, z + Math.sign(z) * 1.72, 1.3, 0.12, 0.06); for (const s of [1, -1]) for (let k = -3; k < 4; k++) g.box("rail", x + s * 1.06, 0.4, z + k * 0.42, 0.06, 1.7, 0.12); }
    g.pipe("rail", [-3.6, 0.45, 0], [3.6, 0.45, 0], 0.2).pipe("rail", [-3.6, 0.9, 0], [3.6, 0.9, 0], 0.12);
  },
  drill(g, l) {
    pad(g, 6.2); const H = 7 + l * 2; for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) g.beam("paint", [x * 2.1 - 1.4, 0, z * 2.1], [x * 0.5 - 1.4, H, z * 0.5], 0.24, 0.24, ORANGE);
    for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, r = (t) => 2.1 - 1.6 * t; for (const [p, q] of [[[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]], [[1, -1], [1, 1]]]) { const at = (c, t) => [c[0] * r(t) - 1.4, H * t, c[1] * r(t)]; g.beam("rail", at(p, a), at(q, b), 0.09).beam("rail", at(p, b), at(q, b), 0.09); } }
    g.lathe("steel", -1.4, 0, 0, [[0.28, 0], [0.28, H - 0.4]], { n: 12 }).box("rail", -1.4, H - 0.2, 0, 1.6, 0.7, 1.6).box("beacon", -1.4, H + 0.5, 0, 0.2, 0.2, 0.2);
    for (let k = 0; k < l; k++) tank(g, 3.3, (k - (l - 1) / 2) * 3.1, 1.35, 2.6, "#cfe3ea"); g.pipe("steel", [-1.4, 0.7, 0], [3.2, 0.7, 0], 0.16);
  },
  air(g, l) {
    pad(g, 6.4); for (let k = 0; k < l + 1; k++) { const x = (k - l / 2) * 3.3; g.ball("paint", x, 3, -2.1, 1.55, { c: WHITE }); ring(g, "paint", 2.9, 1.57, 0.06, x, -2.1, "#5f93a6"); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; g.beam("steel", [x + Math.cos(a) * 1.2, 2.6, -2.1 + Math.sin(a) * 1.2], [x + Math.cos(a) * 1.4, 0, -2.1 + Math.sin(a) * 1.4], 0.13); } }
    g.box("metal", -1.2, 0.1, 2.6, 5.4, 2.6, 3.2, { c: "#e6e3db" }).box("lit", -1.2, 1.4, 4.22, 3.6, 0.6, 0.06).pipe("steel", [-4, 1, 0], [4.4, 1, 0], 0.2).pipe("steel", [-4, 1.5, 0.3], [4.4, 1.5, 0.3], 0.13);
    g.lathe("paint", 3.6, 0.1, 2.6, [[0.75, 0], [0.55, 5.4 + l], [0.7, 5.8 + l], [0.6, 5.8 + l], [0.45, 5.3 + l]], { c: WHITE }); ring(g, "paint", 4.6, 0.62, 0.05, 3.6, 2.6, ORANGE); g.smoke.push([3.6, 6.2 + l, 2.6]);
  },
  green(g, l) {
    g.box("concrete", 0, -0.5, 0, 13.4, 0.8, 11.4, { c: "#c8a58c" }); const n = l === 1 ? 2 : 3, w = l === 1 ? 4.6 : 3.5, r = w / 2;
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * (w + 0.4), arc = (z, R = r) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 3.14159; return [x + Math.cos(a) * R, 0.3 + Math.sin(a) * R * 1.15, z]; });
      g.loft("clear", [arc(-5.2), arc(5.2)]); for (let z = -5.2; z <= 5.21; z += 1.3) { const p = arc(z); for (let i = 0; i < 10; i++) g.beam("paint", p[i], p[i + 1], 0.09, 0.09, WHITE); } g.beam("paint", [x, 0.3 + r * 1.15, -5.2], [x, 0.3 + r * 1.15, 5.2], 0.1, 0.1, WHITE);
      for (const z of [-5.2, 5.2]) g.loft("clear", [arc(z), arc(z).map((p) => [p[0], 0.3, z])]);
      for (let z = -4.7; z < 5; z += 0.7) for (const u of [-0.55, 0, 0.55]) { const h = 0.55 + ((z * 7 + u * 9 + k * 3) % 1) * 0.3, q = x + u * r; for (const t of [0.4, 1.9]) { const C = Math.cos(t) * 0.42, S = Math.sin(t) * 0.42; for (const f of [1, -1]) g.quad("crop", [q - C * f, 0.35, z - S * f], [q + C * f, 0.35, z + S * f], [q + C * f * 1.2, 0.35 + h, z + S * f * 1.2], [q - C * f * 1.2, 0.35 + h, z - S * f * 1.2], [[0, 0], [1, 0], [1, 1], [0, 1]], ["#6fae4a", "#8fbf4e", "#c9a23f"][(k + (u > 0 ? 1 : 0)) % 3]); } }
      g.box("lamp", x, 0.3 + r * 0.98, 0, 0.12, 0.08, 9);
    }
  },
  hab(g, l) {
    pad(g, 7); const D = [[[0, 0, 4.6]], [[-2.4, -1.4, 4], [3.2, 2.4, 2.9]], [[-2.6, -1.6, 4], [3.4, 2.8, 2.9], [3.2, -3.4, 2.5]]][l - 1];
    for (const [x, z, r] of D) { g.lathe("paint", x, 0.1, z, [[r + 0.25, 0], [r + 0.25, 0.9], [r, 1.2]], { c: "#d7cfc2", n: 32 }).dome("paint", x, 1.2, z, r, { flat: 0.78, c: WHITE, n: 32 }); for (let i = 0; i < 8; i++) { const a = i * 0.7854; let last = null; for (let k = 0; k <= 8; k++) { const t = (k / 8) * 1.5, p = [x + Math.cos(a) * Math.cos(t) * r * 1.01, 1.2 + Math.sin(t) * r * 0.79, z + Math.sin(a) * Math.cos(t) * r * 1.01]; if (last) g.beam("paint", last, p, 0.12, 0.06, "#c5bcae"); last = p; } } for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39, q = 0.42; g.box("lit", x + Math.cos(a) * r * Math.cos(q), 1.2 + Math.sin(q) * r * 0.78 - 0.4, z + Math.sin(a) * r * Math.cos(q), 0.3, 0.8, r * 0.3, { ry: -a }); } g.lathe("paint", x, 1.1 + r * 0.78, z, [[r * 0.2, 0], [r * 0.2, 0.35], [0.01, 0.45]], { c: ORANGE, n: 16 }); }
    g.box("paint", D[0][0], 0.1, D[0][1] + D[0][2] + 0.6, 2, 2.3, 1.8, { c: ORANGE }).box("rail", D[0][0], 0.2, D[0][1] + D[0][2] + 1.52, 1.3, 1.9, 0.08);
  },
  mine(g, l) {
    g.lathe("rock", -2.6, -0.5, -1.6, [[4.6, 0], [3.9, 1.3], [3, 1.5], [2.2, 0.6], [0.01, 0.4]], { c: "#8a4a30", n: 18 }); const H = 6 + l * 1.4;
    for (const [x, z] of [[-4.6, 0.4], [-0.6, 0.4], [-4.6, -3.6], [-0.6, -3.6]]) g.beam("paint", [x, 0, z], [-2.6 + (x + 2.6) * 0.35, H, -1.6 + (z + 1.6) * 0.35], 0.26, 0.26, "#d9b23a"); g.box("rail", -2.6, H, -1.6, 2.2, 0.4, 2.2); ring(g, "steel", H + 0.4, 0.9, 0.1, -2.6, -1.6); g.lathe("steel", -2.6, 0.4, -1.6, [[0.12, 0], [0.12, H]], { n: 8 });
    g.beam("rail", [-1.2, 1.4, -0.6], [4.4, 4.6, 2.2], 1, 0.22).beam("rail", [1.6, 0, 0.7], [1.6, 2.9, 0.8], 0.2).beam("rail", [3.6, 0, 1.8], [3.6, 4.1, 1.8], 0.2); g.lathe("rock", 5, 0, 2.6, [[3, 0], [1.4, 1.5], [0.01, 2.4]], { c: "#5b3426", n: 14 });
    g.box("metal", 3, 0, -3.6, 4.8, 2.6 + l * 0.4, 3.4, { c: "#d8c7a6" }).box("lit", 3, 1.4, -1.86, 3.2, 0.6, 0.06); for (let k = 0; k < l; k++) g.box("paint", -5 + k * 2.2, 0, 4.6, 1.8, 1.2, 1.4, { c: ["#b5502e", "#d9b23a", "#7c8a8e"][k] });
  },
  tower(g, l) {
    pad(g, 7.4); const H = 17 + l * 6; g.lathe("paint", 0, 0, 0, [[5, 0], [4.4, H * 0.1], [3.3, H * 0.35], [2.6, H * 0.62], [2.7, H * 0.82], [3.3, H], [3, H], [2.4, H * 0.82]], { c: WHITE, n: 40 });
    for (let k = 0; k < 3 + l; k++) { const t = 0.12 + k * 0.15, q = 4.35 - t * 3; if (t < 0.8) ring(g, "glow", H * t, Math.max(2.7, q + 0.25), 0.12); } for (let i = 0; i < 8; i++) { const a = i * 0.7854, C = Math.cos(a), S = Math.sin(a); g.beam("steel", [C * 6.6, 0, S * 6.6], [C * 3.1, H * 0.42, S * 3.1], 0.3); } ring(g, "paint", H - 0.4, 3.35, 0.14, 0, 0, ORANGE);
    g.box("lit", 0, 0.4, 4.9, 2.2, 2.2, 0.3).box("beacon", 3.3, H + 0.3, 0, 0.25, 0.25, 0.25); g.smoke.push([0, H + 1, 0, 1]);
  },
  reactor(g, l) {
    pad(g, 7.2); g.lathe("concrete", 0, 0, -0.8, [[4.4, 0], [4.4, 3.4]], { n: 36, c: "#efe9df" }).dome("paint", 0, 3.4, -0.8, 4.4, { flat: 0.62, c: WHITE, n: 36 }); ring(g, "glow", 3.1, 4.46, 0.1, 0, -0.8); for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.box("concrete", Math.cos(a) * 4.5, 0, -0.8 + Math.sin(a) * 4.5, 0.5, 3.4, 0.5, { ry: -a, c: "#d8d0c4" }); }
    for (let k = 0; k <= l; k++) { const x = (k - l / 2) * 3; g.lathe("paint", x, 0, 5.2, [[1.2, 0], [0.8, 2.2], [0.95, 3.6], [0.8, 3.6]], { c: TAN }); g.smoke.push([x, 4, 5.2]); }
  },
};
const cache = new Map();
export function make(kind, level) { const k = kind + level; if (!cache.has(k)) { const g = new Model(); MAKE[kind](g, level); cache.set(k, g); } return cache.get(k); }
export function tunnel(g, x0, z0, x1, z1, y) { // a covered walkway between two buildings
  const dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0), L = 18, a = 5.4, b = L - 5.4, r = 1.15; g.pipe("paint", [x0 + dx * a, y + 0.75, z0 + dz * a], [x0 + dx * b, y + 0.75, z0 + dz * b], r, { c: WHITE, n: 16 });
  for (const t of [a, (a + b) / 2, b]) g.pipe("paint", [x0 + dx * (t - 0.2), y + 0.75, z0 + dz * (t - 0.2)], [x0 + dx * (t + 0.2), y + 0.75, z0 + dz * (t + 0.2)], r + 0.12, { c: "#cfc6b8", n: 16 });
  for (const t of [a, b]) g.box("rail", x0 + dx * t, y, z0 + dz * t, dx ? 0.5 : 2.1, 1.75, dx ? 2.1 : 0.5);
  for (const s of [1, -1]) for (const t of [a + 1.8, b - 1.8]) g.box("lit", x0 + dx * t + dz * s * r * 0.97, y + 0.8, z0 + dz * t + dx * s * r * 0.97, dx ? 1.5 : 0.14, 0.5, dx ? 0.14 : 1.5);
}
export function rover() {
  const g = new Model(); g.box("paint", 0, 0.75, -0.2, 1.7, 0.9, 3.2, { c: WHITE }).box("pane", 0, 1.1, 1.42, 1.5, 0.5, 0.1).box("paint", 0, 1.65, -0.5, 1.5, 0.3, 2.2, { c: ORANGE }).box("solar", 0, 1.96, -0.5, 1.4, 0.05, 2);
  for (const s of [1, -1]) { for (const z of [-1.4, 0, 1.4]) g.pipe("rail", [s * 0.85, 0.5, z], [s * 1.25, 0.5, z], 0.5, { c: "#6d6660", n: 14 }).pipe("dull", [s * 1.2, 0.5, z], [s * 1.26, 0.5, z], 0.28, { c: "#a29a90" }); g.box("lamp", s * 0.5, 0.95, 1.43, 0.3, 0.16, 0.08); } g.tube("steel", -0.6, 1.9, -1.5, 0.03, 0.02, 1.8, { n: 5 }); return g;
}
export function person() { const g = new Model(); g.tube("dull", 0, 0, 0, 0.2, 0.26, 0.85, { n: 8, c: "#d8d4cb" }).tube("paint", 0, 0.8, 0, 0.27, 0.27, 0.65, { n: 8 }).ball("paint", 0, 1.65, 0, 0.25, { c: WHITE, n: 10 }).box("pane", 0, 1.55, 0.18, 0.3, 0.22, 0.12).box("dull", 0, 0.85, -0.28, 0.42, 0.62, 0.24, { c: "#c7c2b8" }); return g; }
export function lander() { const g = new Model(); legs(g, 4, 1.4, 1.8, 2.9); g.lathe("paint", 0, 1, 0, [[1.1, 0], [1.7, 0.6], [1.7, 3], [1.2, 4.4], [0.5, 5.2], [0.01, 5.3]], { c: WHITE }).lathe("rail", 0, 0.3, 0, [[0.9, 0], [0.5, 0.8]], { n: 16 }); ring(g, "paint", 3, 1.72, 0.08, 0, 0, ORANGE); portholes(g, 3.4, 1.7, 5); return g; }
