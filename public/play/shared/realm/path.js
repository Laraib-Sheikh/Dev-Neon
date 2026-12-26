// Finding a way over the land or the sea, and moving along it.
// cost(x0, z0, x1, z1) gives the price of one step, or Infinity where nothing can pass.
export function route(from, to, { half, cell, cost }) {
  const N = Math.ceil((half * 2) / cell) + 1, id = (p) => Math.round((p[0] + half) / cell) + Math.round((p[1] + half) / cell) * N, at = (i) => [(i % N) * cell - half, Math.floor(i / N) * cell - half];
  const start = id(from), end = id(to), goal = at(end), best = new Float64Array(N * N).fill(Infinity), came = new Int32Array(N * N).fill(-1), heap = [[0, start]]; best[start] = 0;
  const push = (v) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= v[0]) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
  const pop = () => { const top = heap[0], v = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= v[0]) break; heap[i] = heap[c]; i = c; } heap[i] = v; } return top; };
  const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]], done = new Uint8Array(N * N);
  while (heap.length) {
    const [, i] = pop(); if (i === end) break; if (done[i]) continue; done[i] = 1; const x = i % N, y = (i - x) / N, a = at(i);
    for (const [dx, dy] of STEPS) { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= N || v >= N) continue; const j = u + v * N; if (done[j]) continue; const b = at(j), g = best[i] + cost(a[0], a[1], b[0], b[1]); if (g < best[j]) { best[j] = g; came[j] = i; push([g + Math.hypot(goal[0] - b[0], goal[1] - b[1]), j]); } }
  }
  if (best[end] === Infinity) return null;
  const out = []; for (let i = end; i !== -1; i = came[i]) out.unshift(at(i));
  out[0] = [...from]; out[out.length - 1] = [...to]; return out;
}
// Rounds the corners, then places points at even distances
export function soften(points, step, times = 3) {
  let p = points;
  for (let n = 0; n < times; n++) p = p.map((v, i) => { if (!i || i === p.length - 1) return v; const a = p[i - 1], b = p[i + 1]; return [(a[0] + v[0] * 2 + b[0]) / 4, (a[1] + v[1] * 2 + b[1]) / 4]; });
  for (let n = 0; n < 2; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q.push(p.at(-1)); p = q; }
  let long = 0; for (let i = 1; i < p.length; i++) long += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const n = Math.max(2, Math.round(long / step)), gap = long / n, out = [p[0]]; let need = gap;
  for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (l >= need && out.length < n) { const t = need / l; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); l -= need; need = gap; } need -= l; }
  out.push(p.at(-1)); return { points: out, gap, long };
}
// Position and direction d metres along a softened path. Points may carry a height as a third number.
export function along({ points, gap }, d) {
  const f = Math.min(Math.max(d / gap, 0), points.length - 1.0001), i = Math.floor(f), t = f - i, a = points[i], b = points[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, i };
}
