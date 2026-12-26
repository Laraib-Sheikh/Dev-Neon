// Numbers and noise shared by the realistic 3D strategy games. No drawing here, so it can run in a worker.
export const clamp = (v, a, b) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function hash(...n) { // the same inputs always give the same number from 0 to 1
  let h = 2166136261; for (const v of n) { h = Math.imul(h ^ Math.round(v * 64), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
}
export function field(x, z) { const a = Math.floor(x), b = Math.floor(z); let u = x - a, v = z - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(a, b, 91), hash(a + 1, b, 91), u), mix(hash(a, b + 1, 91), hash(a + 1, b + 1, 91), u), v); }
export const fbm = (x, z, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * field(x, z); x = x * 2.03 + 17; z = z * 2.03 - 9; a *= 0.5; } return s; };
export const ridge = (x, z) => { let s = 0, a = 0.55, w = 1; for (let i = 0; i < 6; i++) { let r = 1 - Math.abs(field(x, z) * 2 - 1); r *= r * w; w = clamp(r * 1.6, 0, 1); s += r * a; x = x * 2.07 + 31; z = z * 2.07 + 7; a *= 0.5; } return s; };

// The ground is a grid with finer squares near the middle. NEAR is how even the squares are (1 = all the same).
export const axis = (n, seg, { SIZE, NEAR }) => { const t = (n / seg) * 2 - 1; return (t * NEAR + t * t * t * (1 - NEAR)) * (SIZE / 2); };
export function shapeLand(seg, L) {
  const out = new Float32Array((seg + 1) ** 2 * 3), at = Array.from({ length: seg + 1 }, (_, n) => axis(n, seg, L));
  let i = 0; for (const z of at) for (const x of at) { out[i++] = x; out[i++] = L.heightAt(x, z); out[i++] = z; }
  return out;
}
export const DEPTH = 384;
export function shapeDepth(L) {
  const d = new Uint8Array(DEPTH * DEPTH * 4), at = (n) => ((n + 0.5) / DEPTH - 0.5) * L.DEPTH_WIDTH;
  for (let y = 0; y < DEPTH; y++) for (let x = 0; x < DEPTH; x++) d.set([clamp((L.heightAt(at(x), at(y)) + 24) * 8, 0, 255), 0, 0, 255], (y * DEPTH + x) * 4);
  return d;
}
