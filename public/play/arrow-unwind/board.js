// Fills any shape with arrows for Arrow Unwind. No drawing in here.
// Arrows are placed in the order they can leave: each new one points out through cells that
// are empty or belong to arrows placed before it. So every board can be cleared, and since
// removing an arrow only ever makes room, no tap can spoil a board.
(() => {
  "use strict";
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function random(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // mask: rows of 0 and 1. Returns arrows with their cells from tail to head.
  function fill(mask, seed, longest) {
    const rnd = random(seed), H = mask.length, W = mask[0].length;
    const free = mask.map((row) => row.map(Boolean)), arrows = [];
    const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && free[y][x];
    const near = (x, y) => SIDES.filter(([dx, dy]) => open(x + dx, y + dy));
    const ray = (x, y, [dx, dy]) => { const out = []; for (x += dx, y += dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) out.push([x, y]); return out; };

    for (;;) {
      const heads = [];
      let sum = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free[y][x]) for (const d of SIDES) {
        if (!open(x - d[0], y - d[1])) continue;
        const way = ray(x, y, d);
        if (way.some(([a, b]) => free[b][a])) continue;
        // Arrows with others in their way make a better puzzle. Corners go first, so few cells are left over.
        const behind = Math.min(6, way.filter(([a, b]) => mask[b][a]).length);
        const w = (1 + behind * 1.5) * (near(x, y).length < 2 ? 5 : 1);
        sum += w;
        heads.push({ x, y, d, way, w });
      }
      if (!heads.length) break;
      let at = rnd() * sum;
      const h = heads.find((q) => (at -= q.w) <= 0) ?? heads[heads.length - 1];
      const long = 2 + Math.floor((rnd() * 0.65 + rnd() * 0.35) * (longest - 1));
      const cells = [[h.x, h.y], [h.x - h.d[0], h.y - h.d[1]]];
      for (const [x, y] of cells) free[y][x] = false;
      let dir = [-h.d[0], -h.d[1]];
      while (cells.length < long) {
        const [x, y] = cells[cells.length - 1];
        const ways = near(x, y).map((d) => ({ d, v: near(x + d[0], y + d[1]).length + rnd() * 2 - (d[0] === dir[0] && d[1] === dir[1] ? 0.9 : 0) }));
        if (!ways.length) break;
        dir = ways.sort((a, b) => a.v - b.v)[0].d;
        cells.push([x + dir[0], y + dir[1]]);
        free[y + dir[1]][x + dir[0]] = false;
      }
      arrows.push({ cells, d: h.d, way: new Set(h.way.map(String)) });
    }

    // Join single cells that are left to the tail of an arrow, when that blocks nobody who leaves earlier.
    for (let again = true; again;) {
      again = false;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free[y][x]) {
        const i = arrows.findIndex((a, k) => {
          const [tx, ty] = a.cells[a.cells.length - 1];
          return Math.abs(tx - x) + Math.abs(ty - y) === 1 && !arrows.some((b, j) => j < k && b.way.has(`${x},${y}`));
        });
        if (i >= 0) { arrows[i].cells.push([x, y]); free[y][x] = false; again = true; }
      }
    }
    return arrows.map((a) => ({ cells: a.cells.reverse(), d: a.d }));
  }

  // A shape as short text for links and saving: its size, then its cells as bits.
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function pack(mask) {
    const bits = mask.flat();
    let out = ABC[mask.length];
    for (let i = 0; i < bits.length; i += 6) out += ABC[bits.slice(i, i + 6).reduce((n, b, k) => n | (b ? 1 << k : 0), 0)];
    return out;
  }
  function unpack(text) {
    const n = ABC.indexOf(text?.[0]);
    if (n < 6 || n > 24 || text.length !== 1 + Math.ceil((n * n) / 6)) return null;
    const bits = [];
    for (const c of text.slice(1)) { const v = ABC.indexOf(c); if (v < 0) return null; for (let k = 0; k < 6; k++) bits.push((v >> k) & 1); }
    return Array.from({ length: n }, (_, y) => bits.slice(y * n, y * n + n));
  }
  const count = (mask) => mask.flat().filter(Boolean).length;
  const hash = (text) => { let h = 7; for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };

  globalThis.Board = { fill, pack, unpack, count, hash, random };
})();
