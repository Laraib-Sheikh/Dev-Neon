// The valley in HIGHLINE: a winding lake, hills to go around or through, high mountains, and flat ground for ten stations.
import { clamp, fbm, hash, ridge, smooth, mix } from "../shared/realm/shape.js";
export const SIZE = 3200, NEAR = 0.62, DEPTH_WIDTH = 1600, HALF = 520, PAD = 60;
export const STOPS = [
  { id: "millbrook", name: "Millbrook", kind: "town", x: -60, z: -110, pop: 520 }, { id: "lakeside", name: "Lakeside", kind: "town", x: 130, z: 165, pop: 460 }, { id: "fernhill", name: "Fernhill", kind: "town", x: 205, z: -150, pop: 380 },
  { id: "stonegate", name: "Stonegate", kind: "town", x: -335, z: -130, pop: 420 }, { id: "easton", name: "Easton", kind: "town", x: 430, z: -40, pop: 340 }, { id: "farms", name: "Green Farms", kind: "farm", x: -390, z: 165 },
  { id: "pinewood", name: "Pinewood", kind: "timber", x: -170, z: 210 }, { id: "sawmill", name: "Old Sawmill", kind: "sawmill", x: 330, z: 270 }, { id: "ironpit", name: "Iron Pit", kind: "ore", x: 330, z: -400 }, { id: "steelworks", name: "Steelworks", kind: "steel", x: -90, z: -390 },
];
const river = (x) => 30 + 44 * Math.sin(x / 150) + 16 * Math.sin(x / 61);
function wild(x, z) {
  const d = Math.abs(z - river(x)), r = Math.hypot(x, z), wide = 34 + 22 * Math.sin(x / 97);
  const hills = 11 + (fbm(x / 210, z / 210) - 0.4) * 52 + ridge(x / 330 + 4, z / 330 + 2) * 74 * smooth(90, 210, d);
  return mix(-9, Math.max(5, hills), smooth(wide, wide + 75, d)) + ridge(x / 470, z / 470) * 400 * smooth(520, 1080, r) + 26 * smooth(480, 800, r);
}
for (const s of STOPS) s.y = clamp(wild(s.x, s.z), 7, 34);
export function heightAt(x, z) { let h = wild(x, z); for (const s of STOPS) { const d = Math.hypot(x - s.x, z - s.z); if (d < 135) h = mix(s.y, h, smooth(PAD, 135, d)); } return h; }
export function wildTrees(want) {
  const out = [];
  for (let n = 0; out.length < want && n < want * 8; n++) {
    const a = hash(n, 1) * 6.283, d = Math.sqrt(hash(n, 2)) * 900, x = Math.cos(a) * d, z = Math.sin(a) * d; if (fbm(x / 80 + 40, z / 80, 3) < 0.41 || STOPS.some((s) => Math.hypot(s.x - x, s.z - z) < PAD + 4)) continue;
    const y = heightAt(x, z); if (y < 3 || y > 125 || Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y) > 3.4) continue; out.push([x, y - 0.1, z, 0.75 + hash(n, 4) * 0.8, hash(n, 5) < 0.2 + 0.75 * smooth(8, 55, y) ? 1 : 0]);
  }
  return out;
}
