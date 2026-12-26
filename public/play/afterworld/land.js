// The shape of the land around the city, and where wild trees stand. No drawing here, so it can run in a worker.
import { hash, REACH } from "./sim.js";

const clamp = (v, a, b) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const PITCH = 36, GROUND = 6; // a district is 24 m of lots and 12 m of street
export const EDGE = (REACH + 0.5) * PITCH, SIZE = 2600, DEPTH_SIZE = 256, DEPTH_WIDTH = 1800;

const lattice = (x, z) => hash(x, z, 91);
function field(x, z) { const a = Math.floor(x), b = Math.floor(z); let u = x - a, v = z - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(lattice(a, b), lattice(a + 1, b), u), mix(lattice(a, b + 1), lattice(a + 1, b + 1), u), v); }
const fbm = (x, z, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * field(x, z); x = x * 2.03 + 17; z = z * 2.03 - 9; a *= 0.5; } return s; };
const ridge = (x, z) => { let s = 0, a = 0.55, w = 1; for (let i = 0; i < 6; i++) { let r = 1 - Math.abs(field(x, z) * 2 - 1); r *= r * w; w = clamp(r * 1.6, 0, 1); s += r * a; x = x * 2.07 + 31; z = z * 2.07 + 7; a *= 0.5; } return s; };
export function heightAt(x, z) {
  const d = Math.max(Math.abs(x), Math.abs(z)), off = smooth(EDGE + 8, EDGE + 130, d);
  const coast = 212 + (fbm(x / 130, 3.3, 4) - 0.5) * 150 + Math.abs(x) * 0.05, sea = smooth(coast - 50, coast + 75, z);
  const hills = GROUND + (fbm(x / 170, z / 170) - 0.36) * 74 * off;
  const far = smooth(250, 850, Math.hypot(x, Math.min(0, z)) * (z < 0 ? 1 : 0.86)) * (1 - smooth(-150, 260, z));
  const h = Math.max(hills, GROUND - 3 * off) + ridge(x / 420, z / 420) * 330 * far;
  return mix(h, -20 - 20 * smooth(coast, coast + 500, z), sea);
}

// Heights in rows, as three.js lays out a flat grid. Squares are finer near the city.
export function shapeLand(seg) {
  const out = new Float32Array((seg + 1) ** 2 * 3);
  const far = (n) => { const t = (n / seg) * 2 - 1; return (t * 0.45 + t * t * t * 0.55) * (SIZE / 2) * 1.35; };
  for (let j = 0, i = 0; j <= seg; j++) for (let k = 0; k <= seg; k++) {
    const x = far(k), z = far(j);
    out[i++] = x; out[i++] = heightAt(x, z) - (Math.max(Math.abs(x), Math.abs(z)) < EDGE + 4 ? 0.05 : 0); out[i++] = z;
  }
  return out;
}
export function shapeDepth() {
  const N = DEPTH_SIZE, d = new Uint8Array(N * N * 4), at = (n) => ((n + 0.5) / N - 0.5) * DEPTH_WIDTH;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([clamp((heightAt(at(x), at(y)) + 24) * 8, 0, 255), 0, 0, 255], (y * N + x) * 4);
  return d;
}
export function wildTrees(want) {
  const wild = [];
  for (let n = 0; wild.length < want && n < want * 9; n++) {
    const a = hash(n, 1) * 6.283, d = Math.sqrt(hash(n, 2)) * 760, x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z), inCity = Math.max(Math.abs(x), Math.abs(z)) < EDGE + 2;
    if (y < 3.4 || y > 105 || fbm(x / 75 + 40, z / 75, 3) < (inCity ? 0.47 : 0.4)) continue;
    if (Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y) > 2.6) continue;
    wild.push([x, y - 0.1, z, 0.75 + hash(n, 4) * 0.75, hash(n, 5) < smooth(10, 60, y) * 0.85 + 0.12 ? 1 : 0]);
  }
  return wild;
}
