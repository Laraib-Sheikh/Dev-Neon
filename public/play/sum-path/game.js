// Sum Path — a number game by Dev Neon.
// Link neighbouring numbers that add up to the target before time runs out.
(() => {
  "use strict";

  const N = 5;
  const PINK = "#ff9ac2";
  const START_TIME = 40, MAX_TIME = 60;

  let state = "ready", grid, chain = [], target, score, solved, time, board, dragged = false, cursor = null, shake = 0;

  const kit = Arcade({
    id: "sum-path",
    label: "Sum Path number game. Drag across neighbouring numbers that add up to the target. With a keyboard, move with the arrow keys and pick with Space.",
    update, draw, press, move, release, key, resize: layout,
  });

  function layout() {
    const top = 150 * kit.px, free = kit.H - top - 30 * kit.px;
    const cell = Math.min((kit.W - 20) / N, free / N, 96);
    board = { cell, x: (kit.W - cell * N) / 2, y: top + (free - cell * N) / 2 };
  }

  const fresh = (drop = 0) => ({ n: 1 + Math.floor(Math.random() * 9), drop });
  const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
  const same = (a, b) => a.x === b.x && a.y === b.y;
  const total = () => chain.reduce((sum, c) => sum + grid[c.y][c.x].n, 0);
  const status = () => kit.hud(score, `${Math.max(0, Math.ceil(time))}s left · best ${kit.best}`);

  // Walks a random path and uses its sum, so the target can always be made.
  function newTarget() {
    const [min, max] = solved < 4 ? [2, 2] : solved < 10 ? [2, 3] : solved < 20 ? [3, 4] : [3, 5];
    const length = min + Math.floor(Math.random() * (max - min + 1));
    const before = target;
    for (let tries = 0; tries < 60; tries++) {
      const path = [{ x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }];
      // A path can get stuck in a corner, so the number of attempts is limited.
      for (let k = 0; k < 60 && path.length < length; k++) {
        const last = path[path.length - 1], next = { x: last.x + Math.floor(Math.random() * 3) - 1, y: last.y + Math.floor(Math.random() * 3) - 1 };
        if (next.x >= 0 && next.y >= 0 && next.x < N && next.y < N && !path.some((c) => same(c, next))) path.push(next);
      }
      if (path.length < length) continue;
      target = path.reduce((sum, c) => sum + grid[c.y][c.x].n, 0);
      if (target !== before) return;
    }
  }

  function reset() {
    grid = Array.from({ length: N }, () => Array.from({ length: N }, () => fresh()));
    score = solved = 0;
    time = START_TIME;
    chain = [];
    newTarget();
    status();
  }

  function cellAt(x, y, reach = 0.5) {
    const cx = (x - board.x) / board.cell, cy = (y - board.y) / board.cell;
    const c = { x: Math.floor(cx), y: Math.floor(cy) };
    if (c.x < 0 || c.y < 0 || c.x >= N || c.y >= N) return null;
    // While dragging, corners do not count, so diagonal moves are easy.
    return Math.hypot(cx - c.x - 0.5, cy - c.y - 0.5) <= reach ? c : null;
  }

  function press(x, y) {
    if (state !== "play") {
      if (state === "over") reset();
      state = "play";
      kit.hide();
      return kit.tone(440, 0.15, "triangle", 0.1, 660);
    }
    dragged = false;
    if (x === undefined) {
      cursor = cursor || { x: 2, y: 2 };
      return pick(cursor);
    }
    cursor = null;
    const c = cellAt(x, y, 1);
    if (c) pick(c);
    else chain = [];
  }

  // A tap or key press: extend the chain, take back the last number, or start again.
  function pick(c) {
    const last = chain[chain.length - 1];
    if (last && same(last, c)) { chain.pop(); return; }
    if (last && (!near(last, c) || chain.some((o) => same(o, c)))) chain = [];
    add(c);
  }

  function move(x, y, down) {
    if (state !== "play" || !down || !chain.length) return;
    const c = cellAt(x, y, 0.42);
    if (!c || same(c, chain[chain.length - 1])) return;
    if (chain.length > 1 && same(c, chain[chain.length - 2])) { chain.pop(); dragged = true; return; }
    if (near(c, chain[chain.length - 1]) && !chain.some((o) => same(o, c))) { dragged = true; add(c); }
  }

  function release() { if (dragged) chain = []; dragged = false; }

  function key(code, down) {
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    if (!down || !d || state !== "play") return;
    if (!cursor) { cursor = { x: 2, y: 2 }; return; }
    cursor = { x: (cursor.x + d[0] + N) % N, y: (cursor.y + d[1] + N) % N };
  }

  const centre = (c) => [board.x + (c.x + 0.5) * board.cell, board.y + (c.y + 0.5) * board.cell];

  function add(c) {
    chain.push({ ...c });
    const sum = total();
    if (sum < target) return kit.tone(300 + chain.length * 60, 0.08, "triangle", 0.09);
    if (sum > target) {
      shake = 1;
      chain = [];
      dragged = false;
      return kit.tone(180, 0.2, "sawtooth", 0.06, 110);
    }
    const points = chain.length;
    score += points;
    solved++;
    time = Math.min(MAX_TIME, time + Math.max(0.8, 4.5 - solved * 0.09) + points * 0.3);
    for (const o of chain) { kit.burst(...centre(o), PINK, 8); grid[o.y][o.x] = null; }
    kit.label(kit.W / 2, board.y - 8, `+${points}`);
    kit.tone(560, 0.22, "sine", 0.12, 920);
    chain = [];
    dragged = false;
    // Numbers above fall down and new ones come in at the top.
    for (let x = 0; x < N; x++) {
      const column = [];
      for (let y = N - 1; y >= 0; y--) if (grid[y][x]) { grid[y][x].drop += N - 1 - column.length - y; column.push(grid[y][x]); }
      const missing = N - column.length;
      while (column.length < N) column.push(fresh(missing));
      for (let y = 0; y < N; y++) grid[y][x] = column[N - 1 - y];
    }
    newTarget();
    status();
  }

  function update(dt) {
    shake = Math.max(0, shake - dt * 3);
    for (const row of grid) for (const t of row) t.drop = Math.max(0, t.drop - dt * 9);
    if (state !== "play") return;
    const before = Math.ceil(time);
    time -= dt;
    if (Math.ceil(time) !== before) status();
    if (time <= 0) {
      state = "over";
      chain = [];
      kit.end(score, `Time is up. You made ${solved} ${solved === 1 ? "sum" : "sums"}.`);
    }
  }

  function draw(ctx) {
    const { cell } = board, mid = kit.W / 2, font = "ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Target and running sum
    const y = Math.max(board.y - 52 * Math.max(kit.px, 1), 74 * kit.px), wobble = Math.sin(shake * 28) * shake * 9;
    ctx.fillStyle = shake > 0 ? kit.rust : PINK;
    ctx.font = `700 46px ${font}`;
    ctx.fillText(target, mid + wobble, y);
    ctx.font = `600 14px ${font}`;
    ctx.fillStyle = "rgba(250,250,247,0.75)";
    ctx.fillText(chain.length ? `${chain.map((c) => grid[c.y][c.x].n).join(" + ")} = ${total()}` : "Make this number", mid, y + 34);

    ctx.save();
    ctx.beginPath();
    ctx.rect(board.x, board.y, cell * N, cell * N);
    ctx.clip();
    grid.forEach((row, gy) => row.forEach((t, gx) => {
      const on = chain.some((c) => c.x === gx && c.y === gy), px = board.x + gx * cell, py = board.y + (gy - t.drop) * cell;
      ctx.beginPath();
      ctx.roundRect(px + 4, py + 4, cell - 8, cell - 8, 12);
      ctx.fillStyle = on ? PINK : "#3d1e30";
      ctx.fill();
      ctx.fillStyle = on ? "#2c0d1d" : kit.paper;
      ctx.font = `600 ${Math.round(cell * 0.42)}px ${font}`;
      ctx.fillText(t.n, px + cell / 2, py + cell / 2 + 1);
      if (cursor && cursor.x === gx && cursor.y === gy) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = kit.neon;
        ctx.stroke();
      }
    }));
    ctx.restore();

    if (chain.length > 1) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = kit.paper;
      ctx.lineWidth = cell * 0.1;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      chain.forEach((c, i) => (i ? ctx.lineTo(...centre(c)) : ctx.moveTo(...centre(c))));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = time < 10 ? kit.rust : PINK;
    ctx.fillRect(0, 0, kit.W * Math.max(0, Math.min(time / MAX_TIME, 1)), 5);
  }

  layout();
  reset();
  kit.show("Sum Path", "Drag across neighbouring numbers that add up to the target. Diagonals count.", "Tap or press Space to start");
  kit.start();
})();
