// Circuit Weave — a wiring puzzle by Dev Neon.
// Every board starts as a complete circuit, then each tile is turned at random.
// Turn tiles until power from the source reaches all of them.
(() => {
  "use strict";

  // Bit per side, clockwise from the top. Turning a tile clockwise rotates the bits.
  const SIDES = [
    { bit: 1, dx: 0, dy: -1, back: 4 },
    { bit: 2, dx: 1, dy: 0, back: 8 },
    { bit: 4, dx: 0, dy: 1, back: 1 },
    { bit: 8, dx: -1, dy: 0, back: 2 },
  ];
  const turn = (mask) => ((mask << 1) | (mask >> 3)) & 15;
  const LEVEL_KEY = "circuit-weave:level";
  const TILE_GAP = 4;

  let level, cols, rows, cells, source, moves, state, cursor, showCursor = false, board;

  const kit = Arcade({
    id: "circuit-weave",
    label: "Circuit Weave game. Turn tiles to connect the whole circuit. Use arrow keys and Space, or tap a tile.",
    update, draw, press, key, resize: layout,
  });

  const at = (x, y) => (x >= 0 && y >= 0 && x < cols && y < rows ? cells[y * cols + x] : undefined);

  function newLevel(n) {
    level = n;
    cols = Math.min(3 + Math.floor(n / 2), 7);
    rows = Math.min(4 + Math.floor((n - 1) / 2), 8);
    cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y, mask: 0, spin: 0, lit: false });
    source = at(cols >> 1, rows >> 1);

    // Grow a random tree from the source, so a full solution always exists.
    const open = [source], seen = new Set(open);
    while (open.length) {
      // Mostly extend the newest branch, sometimes fork an older one.
      const i = Math.random() < 0.7 ? open.length - 1 : Math.floor(Math.random() * open.length);
      const cell = open[i];
      const free = SIDES.filter((s) => { const c = at(cell.x + s.dx, cell.y + s.dy); return c && !seen.has(c); });
      if (!free.length) { open.splice(i, 1); continue; }
      const side = free[Math.floor(Math.random() * free.length)];
      const next = at(cell.x + side.dx, cell.y + side.dy);
      cell.mask |= side.bit;
      next.mask |= side.back;
      seen.add(next);
      open.push(next);
    }

    do {
      for (const c of cells) for (let k = Math.floor(Math.random() * 4); k > 0; k--) c.mask = turn(c.mask);
      flow();
    } while (cells.every((c) => c.lit));

    moves = 0;
    cursor = source;
    state = "play";
    layout();
    status();
    // Short messages only: the board needs the space on phones.
    kit.show("", "Get power to every tile", "Tap a tile to turn it");
  }

  function status() {
    const lit = cells.filter((c) => c.lit).length;
    kit.hud(`${lit}/${cells.length}`, `Level ${level} · ${moves} ${moves === 1 ? "move" : "moves"}`);
  }

  function flow() {
    for (const c of cells) c.lit = false;
    source.lit = true;
    const queue = [source];
    while (queue.length) {
      const c = queue.pop();
      for (const s of SIDES) {
        const n = c.mask & s.bit && at(c.x + s.dx, c.y + s.dy);
        if (n && !n.lit && n.mask & s.back) { n.lit = true; queue.push(n); }
      }
    }
  }

  function layout() {
    if (!cells) return;
    // Leave room for the HUD above and the message below, both sized in CSS pixels.
    const top = 80 * kit.px, free = kit.H - top - 78 * kit.px;
    const size = Math.min((kit.W - 28) / cols, free / rows, 96);
    board = { size, x: (kit.W - size * cols) / 2, y: top + (free - size * rows) / 2 };
  }

  const centre = (c) => [board.x + (c.x + 0.5) * board.size, board.y + (c.y + 0.5) * board.size];

  function press(px, py) {
    if (state === "won") {
      if (performance.now() - wonAt > 450) newLevel(level + 1);
      return;
    }
    let cell = cursor;
    if (px === undefined) showCursor = true;
    else {
      showCursor = false;
      cell = at(Math.floor((px - board.x) / board.size), Math.floor((py - board.y) / board.size));
      if (!cell) return;
      cursor = cell;
    }
    kit.hide();
    const before = cells.filter((c) => c.lit).length;
    cell.mask = turn(cell.mask);
    cell.spin -= Math.PI / 2;
    moves++;
    flow();
    const after = cells.filter((c) => c.lit).length;
    kit.tone(after > before ? 520 : 300, 0.09, "triangle", 0.09);
    if (after === cells.length) win();
    status();
  }

  let wonAt = 0;
  function win() {
    state = "won";
    wonAt = performance.now();
    kit.save(LEVEL_KEY, level + 1);
    [523, 659, 784].forEach((f, i) => setTimeout(() => kit.tone(f, 0.3, "sine", 0.12), i * 110));
    for (const c of cells) kit.burst(...centre(c), kit.neon, 3);
    kit.show("", `Level ${level} solved in ${moves} moves`, "Tap or press Space for the next level");
  }

  function key(code, down) {
    if (!down || state !== "play") return;
    const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code] || [0, 0];
    cursor = at(cursor.x + dx, cursor.y + dy) || cursor;
    showCursor = true;
  }

  function update(dt) {
    for (const c of cells) c.spin *= Math.exp(-dt * 18);
  }

  function draw(ctx) {
    const { size } = board, half = size / 2, wire = Math.max(5, size * 0.13);
    for (const c of cells) {
      const [x, y] = centre(c);
      ctx.fillStyle = c.lit ? "rgba(59,227,180,0.12)" : "rgba(250,250,247,0.05)";
      ctx.beginPath();
      ctx.roundRect(x - half + TILE_GAP / 2, y - half + TILE_GAP / 2, size - TILE_GAP, size - TILE_GAP, 7);
      ctx.fill();
      if (showCursor && c === cursor) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = kit.paper;
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.spin);
      ctx.strokeStyle = ctx.fillStyle = c.lit ? kit.neon : "#5f746b";
      ctx.lineWidth = wire;
      ctx.lineCap = "butt";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const ends = SIDES.filter((s) => c.mask & s.bit);
      for (const s of ends) { ctx.moveTo(0, 0); ctx.lineTo(s.dx * (half - TILE_GAP / 2), s.dy * (half - TILE_GAP / 2)); }
      ctx.stroke();
      kit.circle(0, 0, ends.length === 1 ? size * 0.2 : wire / 2);
      ctx.fill();
      if (ends.length === 1 && c !== source) { // a lamp: hollow until lit
        kit.circle(0, 0, size * 0.11);
        ctx.fillStyle = c.lit ? kit.paper : kit.night;
        ctx.fill();
      }
      ctx.restore();

      if (c === source) {
        kit.glow(x, y, size * 0.5, "255,138,76", 0.5);
        ctx.fillStyle = kit.rust;
        ctx.beginPath();
        ctx.roundRect(x - size * 0.2, y - size * 0.2, size * 0.4, size * 0.4, 5);
        ctx.fill();
      }
    }
  }

  newLevel(Math.max(1, Math.floor(Number(kit.load(LEVEL_KEY))) || 1));
  kit.start();
})();
