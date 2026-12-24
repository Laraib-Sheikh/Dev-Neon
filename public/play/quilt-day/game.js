// Quilt Day — a block puzzle by Dev Neon.
// Sew patches onto the quilt. A full row or column is finished and makes room for more.
(() => {
  "use strict";

  const N = 8;
  const PATTERNS = [ // rows of each patch
    "1", "11", "1/1", "111", "1/1/1", "1111", "1/1/1/1", "11/11", "11/11", "10/11", "01/11", "11/10", "11/01",
    "111/010", "10/11/10", "010/111", "01/11/01", "110/011", "011/110", "111/100", "111/001", "100/111", "001/111",
    "11111", "1/1/1/1/1", "111/111", "11/11/11", "111/111/111", "111/100/100", "111/001/001", "100/100/111", "001/001/111",
  ].map((p) => p.split("/").flatMap((row, y) => [...row].flatMap((c, x) => (c === "1" ? [[x, y]] : []))));
  const CLOTH = [["#ef6f6c", "#ffb3a7"], ["#f4a340", "#ffdc9c"], ["#58b28a", "#b5e6c9"], ["#4c9fd6", "#b4dcf5"], ["#9a6fd0", "#d8c3f3"], ["#e56aa6", "#ffc2dd"]];
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let state = "ready", board, tray, score = 0, streak = 0, held = null, cursor = null, fading = [], area = {}, clock = 0;

  const kit = Arcade({
    id: "quilt-day",
    label: "Quilt Day block puzzle. Drag patches onto the quilt. Or move with the arrow keys and place with Space.",
    update, draw, press, move, release, key, resize: layout,
  });

  const wide = (p) => 1 + Math.max(...p.cells.map((c) => c[0])), high = (p) => 1 + Math.max(...p.cells.map((c) => c[1]));

  function layout() {
    const side = kit.W > kit.H * 1.15;
    if (side) {
      const c = Math.min((kit.H - 36 * kit.px) / N, (kit.W - 270 * kit.px) / 11.8), x = (kit.W - 11.8 * c) / 2, y = (kit.H - N * c) / 2;
      area = { c, x, y, slots: [0, 1, 2].map((i) => [x + 10.3 * c, y + (1.35 + i * 2.65) * c]) };
    } else {
      const top = 104 * kit.px, c = Math.min((kit.W - 28) / N, (kit.H - top - 24 * kit.px) / 11.4), x = (kit.W - N * c) / 2, y = top + (kit.H - top - 11.4 * c) / 2.6;
      area = { c, x, y, slots: [0, 1, 2].map((i) => [x + (1.35 + i * 2.65) * c, y + 9.9 * c]) };
    }
  }

  const fits = (p, x, y) => p.cells.every(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < N && y + dy < N && board[y + dy][x + dx] < 0);
  const roomFor = (p) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(p, x, y)) return [x, y]; return null; };
  const patch = () => ({ cells: PATTERNS[Math.floor(Math.random() * PATTERNS.length)], cloth: Math.floor(Math.random() * CLOTH.length), t: 0 });

  function deal() {
    tray = [patch(), patch(), patch()];
    // Never deal three patches that all have no room, unless nothing would fit at all.
    for (let i = 0; i < 60 && !tray.some(roomFor); i++) tray[i % 3] = patch();
  }

  function start() {
    board = Array.from({ length: N }, () => Array(N).fill(-1));
    score = streak = 0; held = cursor = null; fading = [];
    deal();
    state = "play";
    kit.hide();
    kit.hud(0);
  }

  function press(x, y) {
    if (state !== "play") return start();
    if (x === undefined) return cursor ? place(cursor.i, cursor.x, cursor.y) || nextPatch() : pickCursor(tray.findIndex(Boolean));
    cursor = null;
    const i = area.slots.findIndex(([sx, sy]) => Math.abs(x - sx) < 1.35 * area.c && Math.abs(y - sy) < 1.35 * area.c);
    if (i < 0 || !tray[i]) return;
    held = { i, x, y };
    kit.tone(420, 0.07, "sine", 0.07, 560);
  }
  function move(x, y) { if (held) { held.x = x; held.y = y; } }
  function release() {
    if (!held) return;
    const h = held, at = target(h);
    held = null;
    if (!at || !place(h.i, ...at)) kit.tone(230, 0.1, "triangle", 0.06, 180);
  }

  // The square under the middle of a dragged patch
  function target(h) {
    const p = tray[h.i], x = Math.round((h.x - area.x) / area.c - wide(p) / 2), y = Math.round((h.y - area.y) / area.c - lift(p) - high(p) / 2);
    return fits(p, x, y) ? [x, y] : null;
  }
  const lift = (p) => (coarse ? 1.4 + high(p) / 2 : 0); // on phones the patch floats above the finger

  function pickCursor(i) {
    if (i < 0) return;
    const [x, y] = roomFor(tray[i]) ?? [0, 0];
    cursor = { i, x, y };
  }
  function nextPatch() {
    for (let k = 1; k <= 3; k++) { const i = (cursor.i + k) % 3; if (tray[i]) return pickCursor(i); }
  }
  function key(code, down) {
    if (!down || state !== "play") return;
    if (!cursor) return pickCursor(tray.findIndex(Boolean));
    const p = tray[cursor.i], [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code];
    cursor.x = Math.max(0, Math.min(N - wide(p), cursor.x + dx));
    cursor.y = Math.max(0, Math.min(N - high(p), cursor.y + dy));
  }

  function place(i, x, y) {
    const p = tray[i];
    if (!p || !fits(p, x, y)) return false;
    for (const [dx, dy] of p.cells) board[y + dy][x + dx] = p.cloth;
    tray[i] = null;
    score += p.cells.length;
    kit.tone(300, 0.1, "triangle", 0.1, 220);

    const rows = [], cols = [];
    for (let k = 0; k < N; k++) {
      if (board[k].every((c) => c >= 0)) rows.push(k);
      if (board.every((row) => row[k] >= 0)) cols.push(k);
    }
    const lines = rows.length + cols.length;
    if (lines) {
      streak++;
      const gain = lines * lines * 10 * streak;
      score += gain;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (rows.includes(r) || cols.includes(c)) {
        fading.push({ x: c, y: r, cloth: board[r][c], t: -(rows.includes(r) ? c : r) * 0.03 });
        board[r][c] = -1;
      }
      kit.label(kit.W / 2, area.y + (y + 0.5) * area.c, `+${gain}${streak > 1 ? `  streak ${streak}` : ""}`);
      for (let k = 0; k < Math.min(lines + streak, 6); k++) setTimeout(() => kit.tone(523 * 2 ** ([0, 4, 7, 12, 16, 19][k] / 12), 0.25, "triangle", 0.11), k * 70);
    } else streak = 0;

    if (tray.every((t) => !t)) deal();
    if (cursor) pickCursor(tray.findIndex(Boolean));
    kit.hud(score);
    if (!tray.some((t) => t && roomFor(t))) {
      state = "over"; cursor = null;
      kit.end(score, "None of your patches fit on the quilt any more.");
    }
    return true;
  }

  function update(dt) {
    clock += dt;
    for (const f of fading) f.t += dt * 3;
    fading = fading.filter((f) => f.t < 1);
    for (const p of tray) if (p) p.t = Math.min(1, p.t + dt * 4);
  }

  function square(ctx, x, y, c, cloth, alpha = 1) {
    const [dark, light] = CLOTH[cloth], g = c * 0.04;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.roundRect(x + g, y + g, c - g * 2, c - g * 2, c * 0.16); ctx.fill();
    // Every cloth has its own print, so colour is not the only difference.
    ctx.fillStyle = ctx.strokeStyle = light;
    ctx.lineWidth = c * 0.07;
    const m = x + c / 2, n = y + c / 2;
    ctx.beginPath();
    if (cloth === 0) for (const [a, b] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) { ctx.moveTo(m + a * c * 0.21 + c * 0.06, n + b * c * 0.21); ctx.arc(m + a * c * 0.21, n + b * c * 0.21, c * 0.06, 0, kit.TAU); }
    if (cloth === 3) for (let i = 0; i < 6; i++) { const a = (i / 6) * kit.TAU; ctx.moveTo(m + Math.cos(a) * c * 0.17 + c * 0.08, n + Math.sin(a) * c * 0.17); ctx.arc(m + Math.cos(a) * c * 0.17, n + Math.sin(a) * c * 0.17, c * 0.08, 0, kit.TAU); }
    if (cloth === 5) { ctx.moveTo(m, n + c * 0.22); ctx.bezierCurveTo(m - c * 0.42, n - c * 0.08, m - c * 0.16, n - c * 0.34, m, n - c * 0.1); ctx.bezierCurveTo(m + c * 0.16, n - c * 0.34, m + c * 0.42, n - c * 0.08, m, n + c * 0.22); }
    ctx.fill();
    ctx.beginPath();
    if (cloth === 1) for (const k of [-0.18, 0, 0.18]) { ctx.moveTo(x + c * 0.24, n + k * c); ctx.lineTo(x + c * 0.76, n + k * c); }
    if (cloth === 2) { for (const k of [-0.13, 0.13]) { ctx.moveTo(m + k * c, y + c * 0.22); ctx.lineTo(m + k * c, y + c * 0.78); ctx.moveTo(x + c * 0.22, n + k * c); ctx.lineTo(x + c * 0.78, n + k * c); } }
    if (cloth === 4) for (const k of [-0.12, 0.1]) { ctx.moveTo(x + c * 0.22, n + (k + 0.1) * c); ctx.lineTo(m, n + (k - 0.12) * c); ctx.lineTo(x + c * 0.78, n + (k + 0.1) * c); }
    ctx.stroke();
    ctx.setLineDash([c * 0.09, c * 0.07]); ctx.lineWidth = Math.max(1, c * 0.03); ctx.strokeStyle = "#fffb";
    ctx.beginPath(); ctx.roundRect(x + c * 0.11, y + c * 0.11, c * 0.78, c * 0.78, c * 0.11); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function draw(ctx) {
    ctx.fillStyle = "#f7dfc8"; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#f2d3b6";
    for (let x = 0; x < kit.W; x += 48) ctx.fillRect(x, 0, 24, kit.H);
    ctx.fillStyle = "#eec7a544";
    for (let y = 0; y < kit.H; y += 48) ctx.fillRect(0, y, kit.W, 24);

    const { c, x, y } = area;
    ctx.fillStyle = "#b9552f33"; ctx.beginPath(); ctx.roundRect(x - 12, y - 7, N * c + 24, N * c + 24, 18); ctx.fill();
    ctx.fillStyle = "#c26a4a"; ctx.beginPath(); ctx.roundRect(x - 10, y - 10, N * c + 20, N * c + 20, 16); ctx.fill();
    ctx.setLineDash([7, 6]); ctx.strokeStyle = "#ffe6cf"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 5.5, y - 5.5, N * c + 11, N * c + 11, 12); ctx.stroke(); ctx.setLineDash([]);
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
      ctx.fillStyle = (r + k) % 2 ? "#fff6ea" : "#fdeeda"; ctx.fillRect(x + k * c, y + r * c, c + 0.5, c + 0.5);
    }
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) if (board[r][k] >= 0) square(ctx, x + k * c, y + r * c, c, board[r][k]);
    for (const f of fading) {
      const t = Math.max(0, f.t), s = c * (1 + t * 0.3) * (1 - t * t);
      square(ctx, x + (f.x + 0.5) * c - s / 2, y + (f.y + 0.5) * c - s / 2, s, f.cloth, 1 - t);
    }

    tray.forEach((p, i) => {
      if (!p) return;
      const [sx, sy] = area.slots[i];
      if (held?.i === i || cursor?.i === i) return;
      const stuck = state === "play" && !roomFor(p), k = c * 0.52 * (0.6 + 0.4 * p.t);
      for (const [dx, dy] of p.cells) square(ctx, sx + (dx - wide(p) / 2) * k, sy + (dy - high(p) / 2) * k, k, p.cloth, stuck ? 0.35 : 1);
    });
    if (cursor) {
      const p = tray[cursor.i], ok = fits(p, cursor.x, cursor.y);
      for (const [dx, dy] of p.cells) square(ctx, x + (cursor.x + dx) * c, y + (cursor.y + dy) * c, c, p.cloth, ok ? 0.8 : 0.35);
      ctx.strokeStyle = ok ? "#2e8b57" : "#c0392b"; ctx.lineWidth = 3;
      for (const [dx, dy] of p.cells) ctx.strokeRect(x + (cursor.x + dx) * c, y + (cursor.y + dy) * c, c, c);
    }
    if (held) {
      const p = tray[held.i], at = target(held);
      if (at) { ctx.fillStyle = "#5b2a4a40"; for (const [dx, dy] of p.cells) { ctx.beginPath(); ctx.roundRect(x + (at[0] + dx) * c + 1, y + (at[1] + dy) * c + 1, c - 2, c - 2, 6); ctx.fill(); } }
      for (const [dx, dy] of p.cells) square(ctx, held.x + (dx - wide(p) / 2) * c, held.y + (dy - lift(p) - high(p) / 2) * c, c, p.cloth, 0.94);
    }
  }

  start();
  state = "ready";
  kit.show("Quilt Day", "Drag patches onto the quilt. Fill a whole row or column to finish it and make room for more.", "Tap to start");
  kit.start();
})();
