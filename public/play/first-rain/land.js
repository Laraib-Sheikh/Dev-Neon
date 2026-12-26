// The crater in FIRST RAIN: a flat floor for the colony, a low basin that will hold a lake, and a high rim.
import { clamp, fbm, hash, ridge, smooth } from "../shared/realm/shape.js";
export const PITCH = 18, REACH = 5, GROUND = 4, EDGE = (REACH + 0.5) * PITCH, SIZE = 3000, NEAR = 0.4, DEPTH_WIDTH = 1500;
const BOWLS = [[-190, 150, 46], [235, -70, 60], [-250, -150, 74], [60, -235, 38], [180, 170, 26], [-130, -300, 30], [340, 120, 48], [-330, 60, 34]];
export function heightAt(x, z) {
  const off = smooth(EDGE + 6, EDGE + 100, Math.max(Math.abs(x), Math.abs(z))), r = Math.hypot(x, z - 60);
  let h = GROUND + ((fbm(x / 150, z / 150) - 0.42) * 34 + (fbm(x / 22 + 9, z / 22, 3) - 0.45) * 1.6) * off;
  h -= smooth(190, 30, Math.hypot((x - 40) * 0.8, z - 270)) * 21 * off;
  for (const [a, b, R] of BOWLS) { const t = Math.hypot(x - a, z - b) / R; if (t < 1.9) h += (t < 1 ? (t * t - 1) * R * 0.2 + R * 0.1 : R * 0.1 * (1 - smooth(1, 1.9, t))) * off; }
  const rim = smooth(400, 640, r) * (1 - 0.72 * smooth(700, 1150, r));
  const mesa = smooth(0.55, 0.62, fbm(x / 210 + 3, z / 210 + 8, 4)) * smooth(230, 330, r) * 34;
  return h + mesa + rim * (70 + ridge(x / 360, z / 360) * 260);
}
export function boulders(want) { // each is [x, y, z, size]
  const out = [];
  for (let n = 0; out.length < want && n < want * 6; n++) { const a = hash(n, 1) * 6.283, d = EDGE * 0.5 + hash(n, 2) ** 1.4 * 520, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < EDGE + 5 || fbm(x / 60 + 20, z / 60, 3) < 0.42) continue; out.push([x, heightAt(x, z) - 0.15, z, clamp(hash(n, 3) ** 5 * 5 + 0.35, 0.3, 5)]); }
  return out;
}
// Trees that appear late in the game, when the air is good enough
export function wildTrees(want) {
  const out = [];
  for (let n = 0; out.length < want && n < want * 9; n++) { const a = hash(n, 11) * 6.283, d = 60 + Math.sqrt(hash(n, 12)) * 480, x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z); if (Math.max(Math.abs(x), Math.abs(z)) < EDGE + 3 || y < 1.5 || y > 42 || fbm(x / 70 + 40, z / 70, 3) < 0.44) continue; if (Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y) > 2.4) continue; out.push([x, y - 0.1, z, 0.55 + hash(n, 14) * 0.7, hash(n, 15) < 0.6 ? 1 : 0]); }
  return out;
}
