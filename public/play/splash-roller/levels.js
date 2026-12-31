// Makes the Splash Roller levels. Every level comes from its number, so it is the same for everybody.
// The floor is carved by a rolling ball, so that path always solves the level. A check then makes sure
// that no other path can ever get stuck.
(() => {
  "use strict";
  const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const randomFrom = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // Rolls until something is in the way. Returns the squares on the path, without the first.
  function roll(level, x, y, [dx, dy]) {
    const path = [];
    while (level.floor[y + dy] && level.floor[y + dy][x + dx]) { x += dx; y += dy; path.push([x, y]); }
    return path;
  }
  // Every square can be painted from every place where the ball can stop.
  function fair(level) {
    const id = (x, y) => y * level.w + x, stops = new Map(), todo = [[level.x, level.y]];
    while (todo.length) {
      const [x, y] = todo.pop(); if (stops.has(id(x, y))) continue;
      const next = [], paint = [id(x, y)];
      for (const d of WAYS) { const p = roll(level, x, y, d); if (!p.length) continue; const e = p[p.length - 1]; next.push(id(e[0], e[1])); for (const q of p) paint.push(id(q[0], q[1])); todo.push(e); }
      stops.set(id(x, y), { next, paint });
    }
    const total = level.floor.reduce((n, r) => n + r.filter(Boolean).length, 0);
    for (const from of stops.keys()) {
      const seen = new Set([from]), list = [from], paint = new Set();
      while (list.length) { const s = stops.get(list.pop()); s.paint.forEach((p) => paint.add(p)); for (const n of s.next) if (!seen.has(n)) { seen.add(n); list.push(n); } }
      if (paint.size < total) return false;
    }
    return true;
  }

  function attempt(number, seed) {
    const random = randomFrom(seed), w = Math.min(9, 4 + Math.floor((number + 1) / 3)), h = Math.min(11, 5 + Math.floor(number / 3));
    const floor = Array.from({ length: h }, () => Array(w).fill(false)), wall = Array.from({ length: h }, () => Array(w).fill(false));
    let x = Math.floor(random() * w), y = random() < 0.5 ? 0 : h - 1, made = 1;
    const level = { w, h, x, y, floor }; floor[y][x] = true;
    for (let i = 0; i < 16 + number * 3 && made < w * h * 0.72; i++) {
      const options = [];
      for (const [dx, dy] of WAYS) for (let n = 1; ; n++) {
        const cx = x + dx * n, cy = y + dy * n;
        if (cx < 0 || cy < 0 || cx >= w || cy >= h || wall[cy][cx]) break;
        const bx = cx + dx, by = cy + dy, edge = bx < 0 || by < 0 || bx >= w || by >= h;
        if (edge || !floor[by][bx]) options.push([dx, dy, n, bx, by, edge]);
      }
      if (!options.length) break;
      const [dx, dy, n, bx, by, edge] = options[Math.floor(random() * options.length)];
      for (let k = 1; k <= n; k++) { const cx = x + dx * k, cy = y + dy * k; if (!floor[cy][cx]) { floor[cy][cx] = true; made++; } }
      if (!edge) wall[by][bx] = true;
      x += dx * n; y += dy * n;
    }
    return made >= w * h * 0.45 && fair(level) ? level : null;
  }
  function make(number) {
    for (let i = 0; i < 4000; i++) { const level = attempt(number, number * 7919 + i * 104729); if (level) return level; }
    return make(number - 1); // never seen in the first 500 levels
  }
  globalThis.Splash = { make, roll, fair };
})();
