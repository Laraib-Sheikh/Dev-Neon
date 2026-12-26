// The islands in SALTWIND: their shape, a flat shelf for each village, and the place where ships tie up.
import { clamp, fbm, hash, mix, ridge, smooth } from "../shared/realm/shape.js";
export const SIZE = 2900, NEAR = 0.7, DEPTH_WIDTH = 1700, HALF = 640, SHELF = 32;
export const ISLES = [
  { id: "rest", name: "Harbour Rest", x: 0, z: 0, r: 104, peak: 44, port: 1.25 }, { id: "palm", name: "Palm Cay", x: 245, z: 120, r: 74, peak: 12, port: 2.6 }, { id: "timber", name: "Timberness", x: -260, z: 95, r: 112, peak: 66, port: 0.35 },
  { id: "cinder", name: "Cinder", x: 125, z: -300, r: 128, peak: 150, port: 1.9 }, { id: "weaver", name: "Weaver's Bay", x: -210, z: -265, r: 92, peak: 36, port: 0.7 }, { id: "silver", name: "Silverhook", x: 455, z: -165, r: 90, peak: 84, port: 2.9 },
  { id: "lantern", name: "Old Lantern", x: -520, z: -130, r: 80, peak: 40, port: 0.2 }, { id: "sanct", name: "Sanctuary", x: 420, z: 420, r: 108, peak: 54, port: 3.9 }, { id: "mist", name: "Mist Isle", x: -390, z: 430, r: 98, peak: 78, port: 5.3 },
];
function wild(x, z) {
  let h = -27;
  ISLES.forEach((s, i) => {
    const dx = x - s.x, dz = z - s.z, D = Math.hypot(dx, dz); if (D > s.r * 2.6) return; const t = D / (s.r * (0.66 + 0.72 * fbm(x / 88 + i * 9, z / 88 + i * 5, 4)));
    if (t >= 1) return (h = Math.max(h, -(t - 1) * s.r * 0.4)); const e = 1 - t; let v = Math.min(4.5, e * 30) + s.peak * e ** 1.45 * (0.5 + ridge(x / 105 + i, z / 105) * 0.95) + (fbm(x / 34, z / 34, 3) - 0.45) * 9 * smooth(0.12, 0.4, e);
    if (s.id === "cinder") { const c = smooth(30, 8, D); v = mix(Math.max(v, 118 * smooth(100, 16, D)), 92, c); } h = Math.max(h, v);
  });
  return h;
}
for (const s of ISLES) { const C = Math.cos(s.port), Z = Math.sin(s.port); s.out = [C, Z]; let d = s.r * 0.4; while (wild(s.x + C * d, s.z + Z * d) > 1.5) d += 1.5; s.shelf = [s.x + C * (d - 36), s.z + Z * (d - 36)]; s.y = 4.2; }
export function heightAt(x, z) { let h = wild(x, z); for (const s of ISLES) { const d = Math.hypot(x - s.shelf[0], z - s.shelf[1]); if (d < 74 && h > -4) h = mix(s.y, h, smooth(SHELF, h > s.y ? 74 : 44, d)); } return h; }
for (const s of ISLES) { const at = (d) => heightAt(s.shelf[0] + s.out[0] * d, s.shelf[1] + s.out[1] * d); let d = 20; while (at(d) > 2.2) d += 1; s.pier = d - 3; while (at(d) > -6) d += 1.5; s.berth = [s.shelf[0] + s.out[0] * (d + 4), s.shelf[1] + s.out[1] * (d + 4)]; s.long = d - s.pier - 6; }
export const isle = Object.fromEntries(ISLES.map((s) => [s.id, s]));
export function wildTrees(want) {
  const out = [], sum = ISLES.reduce((n, s) => n + s.r * s.r, 0);
  ISLES.forEach((s, i) => { const share = Math.round((want * s.r * s.r) / sum); let got = 0; for (let n = 0; got < share && n < share * 7; n++) {
    const a = hash(n, i, 1) * 6.283, d = Math.sqrt(hash(n, i, 2)) * s.r * 1.25, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = heightAt(x, z); if (y < 2.4 || y > 82 || Math.hypot(x - s.shelf[0], z - s.shelf[1]) < SHELF + 2 || fbm(x / 40 + 20, z / 40, 3) < 0.38) continue;
    if (Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y) > 4.2) continue; const palm = hash(n, i, 5) < smooth(16, 5, y) * 0.95; out.push([x, y - 0.1, z, 0.62 + hash(n, i, 4) * 0.55, palm ? 2 : hash(n, i, 6) < smooth(24, 60, y) ? 1 : 0]); got++;
  } });
  return out;
}
export const reefs = () => { const out = []; ISLES.forEach((s, i) => { for (let n = 0; n < 34; n++) { const a = hash(n, i, 21) * 6.283, d = s.r * (0.85 + hash(n, i, 22) * 0.55), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = heightAt(x, z); if (y > 3 || y < -5 || Math.hypot(x - s.berth[0], z - s.berth[1]) < 58 || Math.hypot(x - s.shelf[0], z - s.shelf[1]) < 48) continue; out.push([x, y - 0.3, z, clamp(1.2 + hash(n, i, 23) ** 3 * 7, 1, 7)]); } }); return out; };
