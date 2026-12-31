// Four Frogs — drop frogs into the pond and get four in a row. For one or two players. By Dev Neon.
(() => {
  "use strict";
  const COLS = 7, ROWS = 6, MODES = ["Easy", "Medium", "Hard", "2 players"], DEPTH = [1, 3, 6];
  const FROGS = [["#7ed957", "#4da52f", "Green"], ["#ff9a4d", "#d86a1c", "Orange"]];

  let state = "ready", grid, turn = 0, first = 0, mode = 0, aim = 3, drop = null, line = null, think = 0, clock = 0, wins = 0, moves = 0;

  const kit = Arcade({
    id: "four-frogs",
    label: "Four Frogs. Tap a column to drop a frog, or choose it with the left and right arrow keys and press Space. Get four in a row.",
    update, draw, press, key, move: (x) => { const c = column(x); if (c >= 0) aim = c; },
  });
  mode = Math.min(3, Math.max(0, Number(kit.load("four-frogs:mode")) || 0));
  wins = Number(kit.load("four-frogs:wins")) || 0;

  const area = () => { const top = 134 * kit.px, c = Math.min((kit.W - 30) / COLS, (kit.H - top - 48) / (ROWS + 1), 84); return { c, x: (kit.W - COLS * c) / 2, y: top + c + Math.max(0, (kit.H - top - (ROWS + 1) * c - 48) * 0.3) }; };
  const column = (x) => { const a = area(), c = Math.floor((x - a.x) / a.c); return c >= 0 && c < COLS ? c : -1; };
  const pills = () => { const w = Math.min(92 * kit.px, (kit.W - 24) / 4), x = kit.W / 2 - w * 2; return MODES.map((name, i) => ({ name, i, x: x + i * w + 2, y: 86 * kit.px, w: w - 4, h: 34 * kit.px })); };
  const show = () => kit.hud(mode === 3 ? `${FROGS[turn][2]}` : wins, mode === 3 ? "to play" : "Games you won");

  const open = (g, x) => { for (let y = ROWS - 1; y >= 0; y--) if (g[y][x] < 0) return y; return -1; };
  function four(g, x, y) {
    const who = g[y][x];
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const cells = [[x, y]];
      for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const cx = x + dx * i * s, cy = y + dy * i * s; if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || g[cy][cx] !== who) break; cells.push([cx, cy]); }
      if (cells.length >= 4) return cells;
    }
    return null;
  }

  function start() {
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)); drop = line = null; moves = 0; turn = mode === 3 ? first : first % 2;
    first = 1 - first; think = 0.7; state = "play"; kit.hide(); show();
  }
  function choose(i) { mode = i; kit.save("four-frogs:mode", i); first = 0; kit.tone(500, 0.08, "sine", 0.08, 650); if (state === "play") start(); show(); }
  function press(x, y) {
    if (x !== undefined && state !== "over") { const p = pills().find((p) => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h); if (p) return choose(p.i); }
    if (state !== "play") return start();
    if (drop || mode < 3 && turn === 1) return;
    if (x !== undefined) { const c = column(x); if (c < 0) return; aim = c; }
    play(aim);
  }
  function key(code, down) { if (!down) return; if (code === "ArrowLeft") aim = Math.max(0, aim - 1); if (code === "ArrowRight") aim = Math.min(COLS - 1, aim + 1); if (code === "ArrowDown" && state === "play") press(); }
  function play(x) {
    const y = open(grid, x);
    if (y < 0) { kit.tone(180, 0.1, "sine", 0.07, 140); return; }
    drop = { x, y, who: turn, at: -1, v: 0 }; kit.tone(360, 0.1, "sine", 0.08, 240);
  }

  function landed() {
    const { x, y, who } = drop, a = area(); drop = null; grid[y][x] = who; moves++;
    kit.tone(170, 0.12, "triangle", 0.14, 110); kit.burst(a.x + (x + 0.5) * a.c, a.y + (y + 0.5) * a.c, "#bdeaff", 8);
    line = four(grid, x, y);
    if (line || moves === COLS * ROWS) return over(who);
    turn = 1 - turn; think = 0.55; show();
  }
  function over(who) {
    state = "over"; kit.levelDone();
    let title = "It is a draw", text = "The pond is full.";
    if (line) {
      const good = mode === 3 || who === 0, a = area();
      if (good) { Cozy.chime(kit, [523, 659, 784, 1046]); for (const [x, y] of line) kit.burst(a.x + (x + 0.5) * a.c, a.y + (y + 0.5) * a.c, "#ffe36e", 16); } else kit.tone(300, 0.5, "triangle", 0.1, 140);
      if (mode === 3) { title = `${FROGS[who][2]} wins!`; text = "Four in a row."; }
      else if (who === 0) { wins++; kit.save("four-frogs:wins", wins); show(); title = "You win!"; text = mode < 2 ? `Four in a row. Try ${MODES[mode + 1]} next.` : "Four in a row, on Hard. Well done!"; }
      else { title = "The orange frogs win"; text = "Watch for three in a row and block it."; }
    }
    kit.show(title, text, "Tap or press Space to play again");
  }

  /* ---------- the computer player ---------- */
  const LINES = []; // every possible four in a row
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const ex = x + dx * 3, ey = y + dy * 3; if (ex >= 0 && ey >= 0 && ex < COLS && ey < ROWS) LINES.push([0, 1, 2, 3].map((i) => [x + dx * i, y + dy * i]));
  }
  const WORTH = [0, 1, 5, 30];
  function rate(g) { // good for orange when above zero
    let sum = 0;
    for (const l of LINES) { let us = 0, them = 0; for (const [x, y] of l) { if (g[y][x] === 1) us++; else if (g[y][x] === 0) them++; } if (us && !them) sum += WORTH[us] || 0; else if (them && !us) sum -= WORTH[them] || 0; }
    return sum;
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  function search(g, who, depth, low, high) {
    if (!depth) return rate(g) * (who ? 1 : -1);
    let best = -Infinity;
    for (const x of ORDER) {
      const y = open(g, x); if (y < 0) continue;
      g[y][x] = who; const v = four(g, x, y) ? 10000 + depth : -search(g, 1 - who, depth - 1, -high, -low); g[y][x] = -1;
      best = Math.max(best, v); low = Math.max(low, v); if (low >= high) break;
    }
    return best === -Infinity ? 0 : best;
  }
  function pick() {
    const g = grid.map((r) => [...r]), found = [];
    // Easy sometimes just plays anywhere.
    const loose = mode === 0 ? Math.random() < 0.35 : false;
    for (const x of ORDER) {
      const y = open(g, x); if (y < 0) continue;
      g[y][x] = 1; let v = four(g, x, y) ? 20000 : loose ? 0 : -search(g, 0, DEPTH[mode], -Infinity, Infinity); g[y][x] = -1;
      if (Math.abs(v) < 5000) v += (3 - Math.abs(3 - x)) * 0.4 + Math.random() * [12, 3, 0.5][mode];
      found.push([v, x]);
    }
    return found.sort((a, b) => b[0] - a[0])[0][1];
  }

  function update(dt) {
    clock += dt;
    if (drop) { drop.v += 38 * dt; drop.at += drop.v * dt; if (drop.at >= drop.y) landed(); return; }
    if (state === "play" && mode < 3 && turn === 1 && (think -= dt) <= 0) { aim = pick(); play(aim); }
  }

  function frog(ctx, x, y, r, who, mood) {
    const [light, dark] = FROGS[who];
    ctx.fillStyle = dark; Toon.dot(ctx, x, y + r * 0.08, r * 0.88); for (const s of [-1, 1]) Toon.dot(ctx, x + s * r * 0.42, y - r * 0.62, r * 0.34);
    ctx.fillStyle = light; Toon.dot(ctx, x, y + r * 0.03, r * 0.81); for (const s of [-1, 1]) Toon.dot(ctx, x + s * r * 0.42, y - r * 0.62, r * 0.27);
    for (const s of [-1, 1]) { ctx.fillStyle = "#fff"; Toon.dot(ctx, x + s * r * 0.42, y - r * 0.62, r * 0.19); ctx.fillStyle = "#26301f"; Toon.dot(ctx, x + s * r * 0.42, y - r * 0.6, r * 0.11); }
    ctx.fillStyle = "#ffffff60"; ctx.beginPath(); ctx.ellipse(x, y + r * 0.5, r * 0.45, r * 0.26, 0, 0, kit.TAU); ctx.fill();
    ctx.strokeStyle = "#26301f"; ctx.lineWidth = r * 0.08; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x, y - r * (mood ? 0.12 : 0.05), r * (mood ? 0.42 : 0.3), 0.35, Math.PI - 0.35); ctx.stroke();
    ctx.fillStyle = "#ff6f8466"; Toon.dot(ctx, x - r * 0.56, y + r * 0.08, r * 0.12); Toon.dot(ctx, x + r * 0.56, y + r * 0.08, r * 0.12);
  }

  function draw(ctx) {
    const a = area(), c = a.c, w = kit.W, h = kit.H;
    Toon.sky(ctx, w, h, "#2fa39a", "#1d6f7e");
    for (let i = 0; i < 16; i++) { const x = (i * 211) % w, y = (i * 137 + 60) % h, r = 20 + (i % 4) * 9; ctx.fillStyle = i % 2 ? "#3fb58a88" : "#57c48a77"; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, i, i + 5.7); ctx.fill(); }
    for (const p of pills()) { const on = p.i === mode; ctx.fillStyle = on ? "#ffe36e" : "#0c3f45aa"; Toon.box(ctx, p.x, p.y, p.w, p.h, p.h / 2); ctx.fill(); Toon.text(ctx, p.name, p.x + p.w / 2, p.y + p.h / 2 + 1, Math.min(13 * kit.px, p.w * 0.19), on ? "#14514f" : "#fff"); }
    const mine = state === "play" && !drop && (mode === 3 || turn === 0);
    if (mine) { ctx.fillStyle = "#ffffff1f"; Toon.box(ctx, a.x + aim * c, a.y - c, c, (ROWS + 1) * c, 14); ctx.fill(); frog(ctx, a.x + (aim + 0.5) * c, a.y - c * 0.46 + Math.sin(clock * 4) * 3, c * 0.42, turn); }
    if (drop) frog(ctx, a.x + (drop.x + 0.5) * c, a.y + (Math.min(drop.at, drop.y) + 0.5) * c, c * 0.42, drop.who);

    // The board is drawn over the falling frog, with round holes cut out of it.
    ctx.fillStyle = "#0b3d4a"; Toon.box(ctx, a.x - 8, a.y + ROWS * c, COLS * c + 16, 14, 7); ctx.fill();
    ctx.beginPath(); const x0 = a.x - 8, y0 = a.y - 4, x1 = a.x + COLS * c + 8, y1 = a.y + ROWS * c + 8, r = 20;
    ctx.moveTo(x0 + r, y0); ctx.arcTo(x1, y0, x1, y1, r); ctx.arcTo(x1, y1, x0, y1, r); ctx.arcTo(x0, y1, x0, y0, r); ctx.arcTo(x0, y0, x1, y0, r); ctx.closePath();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const cx = a.x + (x + 0.5) * c, cy = a.y + (y + 0.5) * c; ctx.moveTo(cx + c * 0.43, cy); ctx.arc(cx, cy, c * 0.43, 0, kit.TAU, true); }
    ctx.fillStyle = "#1c87b0"; ctx.fill("evenodd");
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const cx = a.x + (x + 0.5) * c, cy = a.y + (y + 0.5) * c, who = grid[y][x], win = line && line.some((q) => q[0] === x && q[1] === y);
      if (who >= 0) { if (win) { ctx.fillStyle = "#ffe36e"; Toon.dot(ctx, cx, cy, c * 0.43); } frog(ctx, cx, cy + c * 0.04 - (win ? Math.abs(Math.sin(clock * 6 + x)) * c * 0.06 : 0), c * 0.4, who, win); }
      ctx.lineWidth = 2.5; ctx.strokeStyle = "#5fc3e4"; kit.circle(cx, cy, c * 0.43); ctx.stroke();
    }
    if (state === "play" && mode < 3) Toon.text(ctx, turn === 0 ? "Your turn" : "Orange is thinking", w / 2, a.y + ROWS * c + 32, 15, "#fff");
  }

  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  for (const [x, y, who] of [[1, 5, 0], [2, 5, 1], [3, 5, 0], [4, 5, 1], [2, 4, 0], [3, 4, 1], [3, 3, 0]]) grid[y][x] = who;
  show();
  kit.show("Four Frogs", "Tap a column to drop a frog. Get four in a row before the other side does.", "Tap to start");
  kit.start();
})();
