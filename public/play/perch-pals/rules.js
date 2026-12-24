// The rules of Perch Pals, without any drawing. Levels are made from the level number,
// and each one is solved here first, so it can always be won.
(() => {
  "use strict";
  const ROOM = 4;

  // How many birds would move from branch a to branch b (0 when not allowed)
  function count(branches, a, b) {
    const from = branches[a], to = branches[b];
    if (a === b || !from.length || to.length === ROOM) return 0;
    const bird = from[from.length - 1];
    if (to.length && to[to.length - 1] !== bird) return 0;
    let n = 1;
    while (n < from.length && from[from.length - 1 - n] === bird) n++;
    return Math.min(n, ROOM - to.length);
  }
  const full = (b) => b.length === ROOM && b.every((x) => x === b[0]);

  // Returns the moves that win, or null. Gives up after a set amount of work.
  function solve(start, limit = 20000) {
    const seen = new Set(), path = [];
    let work = 0;
    const go = (s) => {
      if (s.every((b) => !b.length)) return true;
      const id = s.map((b) => b.join("")).sort().join("|");
      if (seen.has(id) || ++work > limit) return false;
      seen.add(id);
      const moves = [];
      for (let a = 0; a < s.length; a++) {
        let empty = false;
        for (let b = 0; b < s.length; b++) {
          const n = count(s, a, b);
          if (!n) continue;
          const whole = s[a].every((x) => x === s[a][0]);
          if (!s[b].length) { if (empty || whole) continue; empty = true; } // one empty branch is like another
          moves.push([a, b, n, s[b].length ? s[b].length + n + (whole ? 5 : 0) : 0]);
        }
      }
      moves.sort((x, y) => y[3] - x[3]);
      for (const [a, b, n] of moves) {
        const t = s.map((x) => x.slice());
        t[b].push(...t[a].splice(-n));
        if (full(t[b])) t[b] = [];
        path.push([a, b]);
        if (go(t)) return true;
        path.pop();
      }
      return false;
    };
    return go(start.map((b) => b.slice())) ? path : null;
  }

  function make(level) {
    const kinds = level === 1 ? 2 : Math.min(9, 3 + Math.floor(level / 3)), spare = level === 1 ? 1 : 2;
    let seed = level * 7919;
    const random = () => { // the same level number always gives the same birds
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (;;) {
      const birds = Array.from({ length: kinds * ROOM }, (_, i) => i % kinds);
      for (let i = birds.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [birds[i], birds[j]] = [birds[j], birds[i]]; }
      const branches = Array.from({ length: kinds + spare }, (_, i) => birds.slice(i * ROOM, i * ROOM + ROOM));
      if (!branches.some(full) && solve(branches)) return branches;
    }
  }

  globalThis.Perch = { ROOM, count, full, solve, make };
})();
