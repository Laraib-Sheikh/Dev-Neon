// The rules of Planet Parade, without any drawing. The game and the level tester both use this file.
// Planets line up in threes. Bigger groups make a power: comet (4 in a line), nova (L or T), black hole (5)
// and ship (a square of 4). Rocks and frozen planets stay where they are, and the others drift past them.
(() => {
  "use strict";
  const N = 8, SIZE = N * N, PROBE = -2, NONE = -1;
  const DIRS = { down: [0, 1], left: [-1, 0], up: [0, -1], right: [1, 0] };
  const at = (x, y) => y * N + x, xOf = (i) => i % N, yOf = (i) => Math.floor(i / N);
  const near = (a, b) => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b)) === 1;
  const far = (a, b) => Math.hypot(xOf(a) - xOf(b), yOf(a) - yOf(b));
  const AROUND = Array.from({ length: SIZE }, (_, i) => Array.from({ length: SIZE }, (_, j) => j).filter((j) => near(i, j)));
  // For each direction: every line of cells, starting at the side where things land.
  const LINES = Object.fromEntries(Object.keys(DIRS).map((d) => [d, Array.from({ length: N }, (_, a) => Array.from({ length: N }, (_, b) =>
    d === "down" ? at(a, N - 1 - b) : d === "up" ? at(a, b) : d === "left" ? at(b, a) : at(N - 1 - b, a)))]));

  function random(seed) { // small seeded generator (mulberry32)
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function create(level, rnd) {
    const cells = Array.from({ length: SIZE }, (_, i) => ({ hole: !level.mask[i], rock: level.rock[i], dust: level.dust[i], ice: 0, piece: null }));
    const got = { planet: Array(6).fill(0), dust: 0, rock: 0, ice: 0, probe: 0 };
    const wantedProbes = level.goals.find((g) => g.type === "probe")?.n ?? 0;
    const landing = LINES.down.map((line) => line.find((i) => !cells[i].hole)); // where probes leave
    let sentProbes = 0;
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const planet = (kind = pick(level.kinds), power = null) => ({ kind, power, x: 0, y: 0 });
    const kindAt = (i) => cells[i].piece?.kind ?? NONE;

    const board = { cells, got, landing, gravity: "down", score: 0, chain: 0, left, done, swap, wave, fall, land, moves, shuffle, pull, smash, trade, party, value };

    function left(g) { return Math.max(0, g.n - (g.type === "planet" ? got.planet[g.kind] : got[g.type])); }
    function done() { return level.goals.every((g) => left(g) === 0); }

    /* ---------- finding groups ---------- */
    // Cells that line up through i: a row, a column or a square.
    function group(i) {
      const kind = kindAt(i), x = xOf(i), y = yOf(i), found = new Set();
      if (kind < 0) return found;
      const same = (u, v) => u >= 0 && v >= 0 && u < N && v < N && kindAt(at(u, v)) === kind;
      let a = x, b = x, c = y, d = y;
      while (same(a - 1, y)) a--; while (same(b + 1, y)) b++; while (same(x, c - 1)) c--; while (same(x, d + 1)) d++;
      if (b - a >= 2) for (let u = a; u <= b; u++) found.add(at(u, y));
      if (d - c >= 2) for (let v = c; v <= d; v++) found.add(at(x, v));
      for (const u of [x - 1, x]) for (const v of [y - 1, y]) if (same(u, v) && same(u + 1, v) && same(u, v + 1) && same(u + 1, v + 1)) for (const q of [[u, v], [u + 1, v], [u, v + 1], [u + 1, v + 1]]) found.add(at(...q));
      return found;
    }
    function groups() {
      const seen = new Set(), all = [];
      for (let i = 0; i < SIZE; i++) {
        if (seen.has(i) || !group(i).size) continue;
        const list = new Set(), open = [i];
        while (open.length) { const j = open.pop(); if (list.has(j)) continue; list.add(j); seen.add(j); open.push(...group(j)); }
        all.push([...list]);
      }
      return all;
    }
    function powerFor(list, moved) {
      const run = (key, other) => Math.max(...list.map((i) => { let n = 1; for (const s of [-1, 1]) for (let k = 1; ; k++) { const u = key(i) + s * k; if (u < 0 || u >= N || !list.includes(other(i, u))) break; n++; } return n; }));
      const h = run(xOf, (i, u) => at(u, yOf(i))), v = run(yOf, (i, u) => at(xOf(i), u));
      if (h >= 5 || v >= 5) return "hole";
      if (h >= 3 && v >= 3) return "nova";
      if (h === 4 || v === 4) return moved.length === 2 ? (yOf(moved[0]) === yOf(moved[1]) ? "row" : "column") : h === 4 ? "column" : "row";
      return h < 3 && v < 3 ? "ship" : null;
    }

    /* ---------- moving ---------- */
    const free = (i) => cells[i].piece && !cells[i].ice;
    const loose = (p) => p.power === "hole" || p.power === "ship"; // works with any neighbour
    const exchange = (a, b) => { [cells[a].piece, cells[b].piece] = [cells[b].piece, cells[a].piece]; };
    // Swaps if the move is allowed. Gives back what to fire, or null.
    function swap(a, b) {
      if (!free(a) || !free(b) || !near(a, b)) return null;
      const p = cells[a].piece, q = cells[b].piece, start = { moved: [b, a], fires: [], hits: [] };
      if (p.kind !== PROBE && q.kind !== PROBE && ((p.power && q.power) || loose(p) || loose(q))) { exchange(a, b); board.chain = 0; combine(p, q, b, a, start); return start; }
      exchange(a, b);
      if (group(a).size || group(b).size) { board.chain = 0; return start; }
      exchange(a, b);
      return null;
    }
    // p is now at `spot` and q at `other`
    function combine(p, q, spot, other, start) {
      const has = (k) => p.power === k || q.power === k, line = (k) => k.power === "row" || k.power === "column";
      const fire = (type, more) => start.fires.push({ type, i: spot, t: 0, kind: NONE, ...more });
      const twin = p.power === q.power, mate = p.power === "hole" ? q : p, rest = p.power === "ship" ? q : p;
      if (has("hole")) {
        if (twin) fire("all");
        else if (mate.power) {
          const kind = mate.kind >= 0 ? mate.kind : common(), power = mate.power;
          fire("swirl", { kind });
          cells.forEach((c, i) => { if (c.piece?.kind === kind && !c.piece.power && !c.ice) { c.piece = { ...c.piece, power: power === "row" || power === "column" ? pick(["row", "column"]) : power }; start.hits.push({ i, t: 0.35 + start.hits.length * 0.07 }); } });
        } else fire("hole", { kind: mate.kind });
      } else if (has("ship")) {
        if (twin) for (let k = 0; k < 3; k++) fire("ship", { t: k * 0.08 });
        else fire("ship", { load: rest.power });
      } else if (has("nova")) twin ? fire("nova", { wide: 2 }) : [-1, 0, 1].forEach((d) => { fire("row", { shift: d }); fire("column", { shift: d }); });
      else if (line(p) && line(q)) { fire("row"); fire("column"); }
      // Used up here, so they do not fire a second time. The game still draws them as they were.
      for (const used of [p, q]) if (used.power) { used.look = used.power; used.power = null; }
      start.hits.push({ i: spot, t: 0 }, { i: other, t: 0 });
      return start;
    }
    function common() {
      const n = Array(6).fill(0);
      for (const c of cells) if (c.piece?.kind >= 0) n[c.piece.kind]++;
      return n.indexOf(Math.max(...n));
    }

    // One round of clearing. Gives back everything that happened, with times for the animation, or null.
    function wave({ moved = [], fires = [], hits = [] } = {}) {
      const found = groups();
      if (!found.length && !fires.length && !hits.length) return null;
      const out = { hits: [], fires: [], made: [], gain: 0, groups: found.length }, seen = new Set(), aimed = new Set(), queue = [], fresh = [];
      board.chain++;
      const points = (n) => { out.gain += n * board.chain; };

      function fire({ type, i, t, kind = NONE, wide = 1, shift = 0, load = null }) {
        const x = xOf(i), y = yOf(i), f = { type, i, t, kind, wide, shift, load };
        out.fires.push(f);
        if (type === "row" || type === "column") {
          const line = (type === "row" ? y : x) + shift;
          if (line < 0 || line >= N) { out.fires.pop(); return; }
          for (let k = 0; k < N; k++) queue.push({ i: type === "row" ? at(k, line) : at(line, k), t: t + Math.abs(k - (type === "row" ? x : y)) * 0.035 });
        } else if (type === "nova") {
          for (let v = y - wide; v <= y + wide; v++) for (let u = x - wide; u <= x + wide; u++) if (u >= 0 && v >= 0 && u < N && v < N) queue.push({ i: at(u, v), t: t + Math.hypot(u - x, v - y) * 0.05 });
        } else if (type === "hole") {
          f.kind = kind >= 0 ? kind : common();
          cells.forEach((c, j) => { if (c.piece?.kind === f.kind) queue.push({ i: j, t: t + 0.25 + far(i, j) * 0.04, into: i }); });
        } else if (type === "all") {
          for (let j = 0; j < SIZE; j++) queue.push({ i: j, t: t + 0.2 + far(i, j) * 0.07, into: i });
        } else if (type === "ship") {
          f.to = target(aimed, seen);
          if (f.to < 0) return;
          aimed.add(f.to);
          queue.push({ i: f.to, t: t + 0.5 });
          if (load) fire({ type: load, i: f.to, t: t + 0.5 });
        }
      }
      function hit({ i, t, into }) {
        const c = cells[i];
        if (c.hole || seen.has(i)) return;
        seen.add(i);
        const old = { i, t, into, rock: c.rock, ice: c.ice, dust: c.dust, piece: null };
        if (c.rock) { if (!--c.rock) got.rock++; points(40); }
        else if (c.ice) { if (!--c.ice) got.ice++; points(40); }
        else {
          if (c.piece?.kind === PROBE) return;
          const p = c.piece;
          if (c.dust) { c.dust--; got.dust++; points(30); }
          if (p) {
            old.piece = p; c.piece = null; points(20);
            if (p.kind >= 0) got.planet[p.kind]++;
            if (p.power) fire({ type: p.power, i, t, kind: NONE });
          }
        }
        out.hits.push(old);
      }

      for (const list of found) {
        const power = powerFor(list, moved), open = list.filter((i) => !cells[i].ice);
        if (power && open.length) {
          const spot = moved.find((i) => open.includes(i)) ?? open[Math.floor(open.length / 2)];
          fresh.push({ i: spot, power, kind: power === "hole" || power === "ship" ? NONE : kindAt(spot), from: list });
          points(60);
        }
        for (const i of list) { queue.push({ i, t: 0 }); for (const j of AROUND[i]) if (cells[j].rock) queue.push({ i: j, t: 0.05 }); }
      }
      queue.push(...hits);
      fires.forEach(fire);
      while (queue.length) {
        let first = 0;
        for (let k = 1; k < queue.length; k++) if (queue[k].t < queue[first].t) first = k;
        hit(queue.splice(first, 1)[0]);
      }
      for (const m of fresh) {
        const p = planet(m.kind, m.power);
        p.x = xOf(m.i); p.y = yOf(m.i);
        cells[m.i].piece = p;
        out.made.push({ ...m, piece: p });
      }
      out.length = Math.max(0, ...out.hits.map((h) => h.t), ...out.fires.map((f) => f.t + (f.type === "ship" ? 0.5 : 0.1)));
      board.score += out.gain;
      return out;
    }

    // Where a ship can help most
    function target(aimed, seen) {
      let best = -1, most = -1;
      cells.forEach((c, i) => {
        if (c.hole || aimed.has(i) || seen.has(i) || (!c.rock && !c.piece) || c.piece?.kind === PROBE) return;
        const v = worth(i) + rnd();
        if (v > most) { most = v; best = i; }
      });
      return best;
    }
    // How much clearing this cell helps the goals
    function worth(i) {
      const c = cells[i];
      let v = 1;
      for (const g of level.goals) {
        if (!left(g)) continue;
        if (g.type === "planet" && c.piece?.kind === g.kind && !c.ice) v += 2;
        else if (g.type === "dust" && c.dust) v += c.ice ? 2 : 4;
        else if (g.type === "rock" && c.rock) v += 4;
        else if (g.type === "ice" && c.ice) v += 4;
        else if (g.type === "probe") for (let y = yOf(i) - 1; y >= 0; y--) if (kindAt(at(xOf(i), y)) === PROBE) { v += 5; break; }
      }
      return v;
    }

    /* ---------- falling ---------- */
    // Moves everything towards the gravity side and fills up from the other one. The x and y of a piece
    // stay where it was, so the game can animate the way down.
    function fall() {
      const [dx, dy] = DIRS[board.gravity];
      let moved = false;
      for (const line of LINES[board.gravity]) {
        const open = line.filter((i) => !cells[i].hole && !cells[i].rock && !cells[i].ice), stay = open.map((i) => cells[i].piece).filter(Boolean);
        if (stay.length === open.length || !open.length) continue;
        moved = true;
        const top = line[N - 1];
        open.forEach((i, k) => {
          let p = stay[k];
          if (!p) {
            const n = k - stay.length + 1;
            p = probeDue() ? planet(PROBE) : planet();
            p.x = xOf(top) - dx * n; p.y = yOf(top) - dy * n;
          }
          cells[i].piece = p;
        });
      }
      return moved;
    }
    const probesHere = () => cells.reduce((n, c) => n + (c.piece?.kind === PROBE), 0);
    function probeDue() {
      if (board.gravity !== "down" || sentProbes >= wantedProbes || probesHere() >= 2 || rnd() > 0.12) return false;
      sentProbes++;
      return true;
    }
    // Probes that reached the bottom leave the board.
    function land() {
      const out = landing.filter((i) => i !== undefined && kindAt(i) === PROBE).map((i) => ({ i, piece: cells[i].piece }));
      for (const { i } of out) { cells[i].piece = null; got.probe++; board.score += 300; }
      return out;
    }

    /* ---------- helpers for the player ---------- */
    // Pulls everything one step: the last planet of each line goes, and new ones arrive on the other side.
    function pull(direction) {
      board.gravity = direction;
      board.chain = 0;
      const hits = [];
      LINES[direction].forEach((line, k) => { const i = line.find((j) => free(j) && kindAt(j) !== PROBE); if (i !== undefined) hits.push({ i, t: Math.abs(k - 3.5) * 0.03 }); });
      return { hits };
    }
    function smash(i) { return cells[i].hole || cells[i].piece?.kind === PROBE ? null : ((board.chain = 0), { hits: [{ i, t: 0 }] }); }
    // Swaps two neighbours even when nothing lines up
    function trade(a, b) {
      if (!free(a) || !free(b) || !near(a, b)) return null;
      const start = swap(a, b);
      if (start) return start;
      exchange(a, b); board.chain = 0;
      return { moved: [b, a] };
    }
    // Moves that are left at the end of a won level become comets.
    function party(count) {
      const plain = cells.map((_, i) => i).filter((i) => kindAt(i) >= 0 && !cells[i].piece.power && !cells[i].ice), hits = [];
      board.chain = 0;
      while (count-- > 0 && plain.length) {
        const i = plain.splice(Math.floor(rnd() * plain.length), 1)[0];
        cells[i].piece.power = pick(["row", "column"]);
        hits.push({ i, t: 0.5 + hits.length * 0.1 });
      }
      cells.forEach((c, i) => { if (c.piece?.power && !hits.some((h) => h.i === i)) hits.push({ i, t: 0.5 + hits.length * 0.1 }); });
      return { hits };
    }

    // What a swap is worth, or 0 when it is not allowed
    function value(a, b) {
      if (!free(a) || !free(b)) return 0;
      const p = cells[a].piece, q = cells[b].piece;
      if (p.kind === PROBE && q.kind === PROBE) return 0;
      if (p.kind !== PROBE && q.kind !== PROBE && ((p.power && q.power) || loose(p) || loose(q))) return p.power && q.power ? 40 : p.power === "hole" || q.power === "hole" ? 24 : 9;
      if (p.kind === q.kind) return 0;
      exchange(a, b);
      let v = 0;
      for (const i of [a, b]) {
        const list = group(i);
        for (const j of list) {
          v += worth(j) + (cells[j].piece.power ? 8 : 0);
          for (const r of AROUND[j]) if (cells[r].rock) v += worth(r);
        }
        if (list.size > 3) v += list.size * 2;
      }
      exchange(a, b);
      return v;
    }
    function moves() {
      const list = [];
      for (let i = 0; i < SIZE; i++) for (const j of AROUND[i]) if (j > i) { const v = value(i, j); if (v) list.push({ a: i, b: j, v }); }
      return list.sort((m, n) => n.v - m.v);
    }
    // New places for the loose planets, with a move to make and nothing lined up yet
    function shuffle() {
      const spots = cells.map((_, i) => i).filter((i) => free(i) && kindAt(i) !== PROBE), had = spots.map((i) => cells[i].piece);
      for (let tries = 0; tries < 200; tries++) {
        if (tries > 60) for (const p of had) if (!p.power) p.kind = pick(level.kinds);
        for (let k = had.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [had[k], had[j]] = [had[j], had[k]]; }
        spots.forEach((i, k) => { cells[i].piece = had[k]; });
        if (!groups().length && moves().length) return true;
      }
      return false;
    }

    /* ---------- first planets ---------- */
    cells.forEach((c, i) => {
      if (c.hole || c.rock) return;
      for (let tries = 0; tries < 30; tries++) { c.piece = planet(); if (!group(i).size) break; }
      c.ice = level.ice[i];
    });
    const tops = LINES.up.map((line) => line.find((i) => cells[i].piece && !cells[i].ice)).filter((i) => i !== undefined && yOf(i) < 3);
    while (sentProbes < Math.min(2, wantedProbes) && tops.length) { cells[tops.splice(Math.floor(rnd() * tops.length), 1)[0]].piece = planet(PROBE); sentProbes++; }
    if (groups().length || !moves().length) shuffle();
    cells.forEach((c, i) => { if (c.piece) { c.piece.x = xOf(i); c.piece.y = yOf(i); } });
    return board;
  }

  // Plays a start to its end without animation
  function settle(board, start) {
    let next = board.wave(start);
    for (let turns = 0; turns < 60; turns++) {
      do board.fall(); while (board.land().length);
      if (!(next = board.wave())) break;
    }
  }

  globalThis.Sky = { N, SIZE, PROBE, NONE, DIRS, at, xOf, yOf, near, random, create, settle };
})();
