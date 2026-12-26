// Arrow Unwind — send every arrow off the board. By Dev Neon.
// Levels never run out: the level number picks a picture, a size and a layout. Players can also draw their own shape.
(() => {
  "use strict";

  const LEVEL_KEY = "arrow-unwind:level", MINE_KEY = "arrow-unwind:shapes", HEARTS = 3, HINTS = 3, SMALLEST = 12;
  // page, cells, arrows
  const LOOKS = [
    ["#dcd5ff", "#f3f0ff", ["#5b3fd6", "#d6336c", "#1f6fb8", "#2a2454"]],
    ["#c9ecdc", "#eefaf4", ["#0f7a54", "#c2410c", "#1d4f91", "#1c3b33"]],
    ["#ffd9cc", "#fff3ee", ["#c92a2a", "#7a2f8f", "#a34a00", "#3f1d2b"]],
    ["#cbe6fb", "#eff8ff", ["#1864ab", "#b02a6b", "#0b7285", "#1b2a4a"]],
    ["#ffe6a3", "#fff9e6", ["#9c4a00", "#2b6a3a", "#a61e4d", "#40300f"]],
    ["#f9cfe3", "#fff1f8", ["#a61e6d", "#4636b8", "#a63c06", "#401a35"]],
  ];

  let state = "ready", level = 1, own = null, take = 0, mask, arrows = [], owner = [], look, name = "", tag = "", hearts = HEARTS, hints = HINTS;
  let area = { s: 20, x: 0, y: 0 }, clock = 0, picked = -1, tip = null, won = 0, busy = 0;

  const kit = Arcade({
    id: "arrow-unwind",
    label: "Arrow Unwind puzzle. Tap an arrow that has a clear way out. Or choose one with the arrow keys and press Space.",
    update, draw, press, key, resize: layout,
  });
  const $ = (id) => document.getElementById(id);

  document.body.insertAdjacentHTML("beforeend", `
    <div id="bar">
      <button id="hint" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0 0 12 3Z"/></svg><span></span></button>
      <button id="again" type="button" aria-label="Start this board again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2-5M18 3v4.500h-4.500"/></svg></button>
      <button id="levels" type="button" hidden>Levels</button>
      <button id="make" type="button">Make a shape</button>
    </div>
    <section class="maker" id="maker" aria-label="Make a shape" hidden>
      <canvas id="grid" tabindex="0" role="img" aria-label="Drawing grid. Draw with a finger or mouse. Or move with the arrow keys and fill a square with Space."></canvas>
      <header><h1>Make a shape</h1><button id="shut" class="quiet" type="button">Close</button></header>
      <div class="row" role="group" aria-label="Tools">
        <button id="pen" class="quiet" type="button">Draw</button><button id="rub" class="quiet" type="button">Erase</button>
        <button id="twin" class="quiet" type="button">Mirror</button><button id="wipe" class="quiet" type="button">Clear</button>
      </div>
      <div class="row" role="group" aria-label="Size" id="sizes">
        <button data-n="10" class="quiet" type="button">Small</button><button data-n="14" class="quiet" type="button">Medium</button><button data-n="18" class="quiet" type="button">Large</button>
        <button id="idea" class="quiet" type="button">Surprise</button>
      </div>
      <form class="row" id="words"><input id="text" maxlength="24" autocomplete="off" aria-label="Up to 4 letters, or an emoji" placeholder="Letters or emoji"><button type="submit">Turn into shape</button></form>
      <div class="mine" id="mine" aria-label="Your shapes"></div>
      <p class="note" id="note" role="status"></p>
      <div class="row"><button id="play" class="go" type="button">Play my shape</button><button id="share" type="button">Copy link</button></div>
    </section>`);

  /* ---------- levels ---------- */
  function plan(n) {
    const rnd = Board.random(n * 9973), hard = n % 5 === 0;
    let size = Math.min(hard ? 19 : 17, 6 + Math.floor(Math.sqrt(n) * 1.5) + (hard ? 2 : 0) - (n > 10 && n % 5 === 1 ? 3 : 0));
    // Go through the pictures in a mixed order. One that needs more cells makes the board a little larger.
    const all = Shapes.list, round = Math.floor((n - 1) / all.length);
    const order = round ? all.map((s) => [Board.random(Board.hash(s[0]) + round * 71)(), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) : all.slice().sort((a, b) => a[1] - b[1]);
    const shape = n === 1 ? all[0] : n === 2 ? all[1] : round ? order[(n - 1) % all.length] : order.filter((s) => s !== all[0] && s !== all[1])[n - 3];
    size = Math.max(size, shape[1]);
    return { size: n === 2 ? 8 : size, shape, seed: n * 7919 + 13, long: Math.min(13, 4 + Math.floor(n / 4) + Math.floor(rnd() * 3)), tag: hard ? "Hard" : size < 10 ? "Easy" : "Normal" };
  }

  function load() {
    if (own) {
      mask = own; name = "Your shape"; tag = "";
      arrows = Board.fill(mask, Board.hash(Board.pack(own)) + take * 101, 9);
      look = LOOKS[(Board.count(mask) + take) % LOOKS.length];
    } else {
      const p = plan(level);
      mask = Shapes.cut(p.shape, p.size); name = p.shape[0]; tag = p.tag;
      arrows = Board.fill(mask, p.seed, p.long);
      look = LOOKS[level % LOOKS.length];
    }
    owner = mask.map((row) => row.map(() => -1));
    arrows.forEach((a, i) => { for (const [x, y] of a.cells) owner[y][x] = i; });
    // Give each arrow the colour its neighbours use least
    arrows.forEach((a, i) => {
      const used = look[2].map((_, c) => ((i * 7 + c * 3) % 4) * 0.1);
      for (const [x, y] of a.cells) for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const b = arrows[owner[v]?.[u]]; if (b?.color !== undefined && b !== a) used[b.color]++; }
      a.color = used.indexOf(Math.min(...used));
      a.mode = "rest"; a.t = 0;
    });
    hearts = HEARTS; hints = HINTS; picked = -1; tip = null; won = 0; busy = 0;
    document.body.style.setProperty("--text", "#2a2454");
    layout();
    status();
  }
  const left = () => arrows.filter((a) => a.mode !== "out" && a.mode !== "gone").length;
  function status() {
    kit.hud(own ? left() : level, own ? "arrows left" : `${tag} level`);
    $("hint").lastElementChild.textContent = hints;
    $("hint").setAttribute("aria-label", `Hint, ${hints} left`);
    $("hint").disabled = !hints || state !== "play";
    $("levels").hidden = !own;
  }

  function layout() {
    if (!mask) return;
    const n = mask.length, wide = kit.W > kit.H * 1.3, top = (wide ? 18 : 112) * kit.px, low = (wide ? 18 : 84) * kit.px;
    const s = Math.min((kit.W - (wide ? (window.innerHeight <= 520 ? 270 : 360) * kit.px : 20)) / n, (kit.H - top - low) / n, 52);
    area = { s, x: (kit.W - n * s) / 2, y: top + (kit.H - top - low - n * s) / 2 };
  }

  /* ---------- playing ---------- */
  // Free cells in front of an arrow, and who is in the way
  function ahead(i) {
    const a = arrows[i], n = mask.length;
    let [x, y] = a.cells[a.cells.length - 1], gap = 0;
    for (x += a.d[0], y += a.d[1]; x >= 0 && y >= 0 && x < n && y < n; x += a.d[0], y += a.d[1], gap++) if (owner[y][x] >= 0) return { gap, by: owner[y][x] };
    return { gap, by: -1 };
  }
  function send(i) {
    const a = arrows[i];
    if (state !== "play" || !a || a.mode !== "rest") return;
    const { gap, by } = ahead(i);
    tip = null;
    if (by < 0) {
      a.mode = "out"; a.t = 0; a.go = 0;
      for (const [x, y] of a.cells) owner[y][x] = -1;
      if (picked === i) picked = -1;
      const done = arrows.length - left();
      kit.tone(330 * 2 ** (([0, 2, 4, 7, 9][done % 5] + 12 * (Math.floor(done / 5) % 2)) / 12), 0.22, "triangle", 0.11, 660 * 2 ** ([0, 2, 4, 7, 9][done % 5] / 12));
      if (!left()) { state = "clear"; won = 0; }
    } else {
      a.mode = "bump"; a.t = 0; a.gap = gap;
      arrows[by].shake = 1;
      hearts--;
      kit.tone(190, 0.2, "square", 0.06, 110);
      if (!hearts) { state = "out"; busy = 0.7; }
    }
    status();
  }
  function at(x, y) {
    const u = (x - area.x) / area.s, v = (y - area.y) / area.s;
    let best = -1, near = 0.95;
    arrows.forEach((a, i) => {
      if (a.mode !== "rest") return;
      for (const [cx, cy] of a.cells) { const d = Math.hypot(cx + 0.5 - u, cy + 0.5 - v); if (d < near) { near = d; best = i; } }
    });
    return best;
  }

  function begin() { state = "play"; kit.hide(); status(); }
  function press(x, y) {
    if (state === "ready") { begin(); kit.tone(520, 0.12, "triangle", 0.09, 780); return; }
    if (state === "won") { if (own) take++; else level++; load(); return begin(); }
    if (state === "lost") { load(); return begin(); }
    if (state !== "play") return;
    if (x === undefined) return send(picked);
    picked = -1;
    send(at(x, y));
  }
  function key(code, down) {
    if (!down || state !== "play") return;
    const rest = arrows.map((a, i) => ({ a, i })).filter((q) => q.a.mode === "rest");
    if (!rest.length) return;
    if (picked < 0 || arrows[picked].mode !== "rest") { picked = rest[0].i; return; }
    const tipOf = (a) => a.cells[a.cells.length - 1], [px, py] = tipOf(arrows[picked]);
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code];
    let best = null;
    for (const { a, i } of rest) {
      const [x, y] = tipOf(a), along = (x - px) * dx + (y - py) * dy, off = Math.abs((x - px) * dy) + Math.abs((y - py) * dx);
      if (along > 0 && (!best || along + off * 2 < best.v)) best = { i, v: along + off * 2 };
    }
    if (best) picked = best.i;
  }

  function hint() {
    if (state !== "play" || !hints) return;
    const free = arrows.map((_, i) => i).filter((i) => arrows[i].mode === "rest" && ahead(i).by < 0);
    if (!free.length || (tip !== null && arrows[tip]?.mode === "rest")) return;
    tip = free[Math.floor(free.length / 2)];
    hints--;
    kit.tone(880, 0.25, "sine", 0.08, 1180);
    status();
  }

  function update(dt) {
    clock += dt;
    for (const a of arrows) {
      if (a.shake) a.shake = Math.max(0, a.shake - dt * 2.5);
      if (a.mode === "out") { a.t += dt; a.go += dt * (9 + a.t * 60); if (a.go > a.cells.length + mask.length * 2 + 6) a.mode = "gone"; }
      if (a.mode === "bump" && (a.t += dt * 2.6) >= 1) { a.mode = "rest"; a.t = 0; }
    }
    if (state === "clear") {
      if (won < 0.45 && won + dt >= 0.45) {
        Cozy.chime(kit, [523, 659, 784, 1046]);
        for (let i = 0; i < 4; i++) kit.burst(area.x + area.s * mask.length * (0.2 + i * 0.2), area.y + area.s * mask.length * (i % 2 ? 0.35 : 0.6), look[2][i], 22);
      }
      if ((won += dt) > 1.35) finish();
    }
    if (state === "out" && (busy -= dt) <= 0) {
      state = "lost";
      kit.levelDone();
      kit.show("Out of hearts", "Look along the way an arrow points. Anything on that line will stop it.", "Tap to try again");
      status();
    }
  }
  function finish() {
    state = "won";
    kit.levelDone();
    if (own) kit.show("Shape cleared", "You sent every arrow off the board.", "Tap to play it with new arrows");
    else {
      kit.save(LEVEL_KEY, level + 1);
      kit.show(`${name} cleared`, `Level ${level} complete${hearts === HEARTS ? " without a mistake" : ""}.`, `Tap for level ${level + 1}`);
    }
    status();
  }

  /* ---------- drawing ---------- */
  function body(ctx, a, color, wide) {
    const { s, x: ox, y: oy } = area, n = a.cells.length;
    const push = a.mode === "out" ? a.go : a.mode === "bump" ? Math.sin(Math.min(1, a.t) * Math.PI) * (a.gap + 0.3) : 0;
    const point = (k) => { // a place along the arrow's own path, then straight on
      if (k >= n - 1) { const [x, y] = a.cells[n - 1]; return [x + a.d[0] * (k - n + 1), y + a.d[1] * (k - n + 1)]; }
      const i = Math.floor(k), f = k - i, [x, y] = a.cells[i], [u, v] = a.cells[i + 1];
      return [x + (u - x) * f, y + (v - y) * f];
    };
    const wob = a.shake ? Math.sin(a.shake * 26) * a.shake * s * 0.1 : 0;
    const px = ([x, y]) => [ox + (x + 0.5) * s + wob, oy + (y + 0.5) * s];
    const from = push, to = push + n - 1, line = [px(point(from))];
    for (let k = Math.floor(from) + 1; k < to; k++) line.push(px(point(k)));
    const e = point(to), b = point(to - 0.02), l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, dx = (e[0] - b[0]) / l, dy = (e[1] - b[1]) / l, [hx, hy] = px(e);
    line.push([hx, hy]);
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = s * 0.26 + wide; ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    const r = s * 0.36;
    ctx.lineWidth = s * 0.12 + wide;
    ctx.beginPath();
    ctx.moveTo(hx + dx * s * 0.36, hy + dy * s * 0.36);
    ctx.lineTo(hx - dx * s * 0.16 - dy * r, hy - dy * s * 0.16 + dx * r);
    ctx.lineTo(hx - dx * s * 0.16 + dy * r, hy - dy * s * 0.16 - dx * r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  function heart(ctx, x, y, r, on) {
    ctx.fillStyle = on ? "#e8364f" : "#2a245433";
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.95);
    ctx.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.9, y - r * 1.4, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.9, y - r * 0.3, x, y + r * 0.95);
    ctx.fill();
  }

  function draw(ctx) {
    ctx.fillStyle = look[0]; ctx.fillRect(0, 0, kit.W, kit.H);
    const { s, x: ox, y: oy } = area, n = mask.length, pulse = state === "clear" || state === "won" ? Math.max(0, Math.sin(Math.min(1, Math.max(0, won - 0.35) * 1.6) * Math.PI)) : 0;
    ctx.save();
    if (pulse) { ctx.translate(ox + (n * s) / 2, oy + (n * s) / 2); ctx.scale(1 + pulse * 0.05, 1 + pulse * 0.05); ctx.translate(-ox - (n * s) / 2, -oy - (n * s) / 2); }
    ctx.fillStyle = look[1];
    // One rounded silhouette: every cell is drawn a little too large
    ctx.beginPath();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (mask[y][x]) ctx.roundRect(ox + (x - 0.13) * s, oy + (y - 0.13) * s, s * 1.26, s * 1.26, s * 0.36);
    ctx.fill();
    ctx.fillStyle = look[0];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (mask[y][x] && owner[y][x] < 0) { kit.circle(ox + (x + 0.5) * s, oy + (y + 0.5) * s, s * 0.09); ctx.fill(); }
    ctx.restore();

    if (tip !== null && arrows[tip]?.mode === "rest") body(ctx, arrows[tip], "#ffc400", s * (0.34 + Math.sin(clock * 7) * 0.08));
    if (picked >= 0 && arrows[picked]?.mode === "rest") body(ctx, arrows[picked], "#2a245455", s * 0.34);
    for (const a of arrows) if (a.mode === "rest") body(ctx, a, look[2][a.color], 0);
    for (const a of arrows) if (a.mode === "bump") body(ctx, a, "#e8364f", s * 0.04);
    for (const a of arrows) if (a.mode === "out") body(ctx, a, look[2][a.color], 0);

    const px = kit.px, mid = kit.W > kit.H * 1.3 ? 104 * px : kit.W / 2, hy = (kit.W > kit.H * 1.3 ? 104 : 88) * px;
    for (let i = 0; i < HEARTS; i++) heart(ctx, (kit.W > kit.H * 1.3 ? 30 * px + i * 30 * px : mid + (i - 1) * 30 * px), hy, 11 * px, i < hearts);
  }

  /* ---------- the shape maker ---------- */
  const maker = $("maker"), grid = $("grid"), pen = grid.getContext("2d");
  let art = blank(14), tool = 1, mirror = false, stroke = null, spot = null, ideas = 0;
  function blank(n) { return Array.from({ length: n }, () => Array(n).fill(0)); }
  const mine = () => { try { return JSON.parse(kit.load(MINE_KEY) || "[]").filter((t) => Board.unpack(t)); } catch { return []; } };

  function paint(ctx, m, size, lines) {
    const c = size / m.length;
    ctx.clearRect(0, 0, size, size);
    if (lines) { ctx.fillStyle = "#cfc8ee"; m.forEach((row, y) => row.forEach((_, x) => { ctx.beginPath(); ctx.arc((x + 0.5) * c, (y + 0.5) * c, Math.max(1.5, c * 0.07), 0, 7); ctx.fill(); })); }
    ctx.fillStyle = "#6b4de6";
    m.forEach((row, y) => row.forEach((v, x) => { if (v) ctx.fillRect(x * c, y * c, c + 0.5, c + 0.5); }));
  }
  function show() {
    const size = Math.round(grid.clientWidth * Math.min(window.devicePixelRatio || 1, 2)) || 600;
    grid.width = grid.height = size;
    paint(pen, art, size, true);
    const n = art.length, c = size / n;
    if (mirror) { pen.strokeStyle = "#d6336c"; pen.lineWidth = 2; pen.setLineDash([8, 8]); pen.beginPath(); pen.moveTo(size / 2, 0); pen.lineTo(size / 2, size); pen.stroke(); pen.setLineDash([]); }
    if (spot) { pen.strokeStyle = "#d6336c"; pen.lineWidth = 4; pen.strokeRect(spot[0] * c + 2, spot[1] * c + 2, c - 4, c - 4); }
    const cells = Board.count(art);
    $("play").disabled = $("share").disabled = cells < SMALLEST;
    $("note").textContent = cells ? (cells < SMALLEST ? `Fill ${SMALLEST - cells} more ${SMALLEST - cells === 1 ? "square" : "squares"} to play` : "") : "Draw anything on the grid";
    for (const [id, on] of [["pen", tool === 1], ["rub", tool === 0], ["twin", mirror]]) $(id).setAttribute("aria-pressed", String(on));
    for (const b of $("sizes").querySelectorAll("[data-n]")) b.setAttribute("aria-pressed", String(+b.dataset.n === n));
  }
  function mark(x, y, v = tool) {
    const n = art.length;
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    art[y][x] = v;
    if (mirror) art[y][n - 1 - x] = v;
  }
  const cellAt = (e) => { const r = grid.getBoundingClientRect(), n = art.length; return [Math.floor(((e.clientX - r.left) / r.width) * n), Math.floor(((e.clientY - r.top) / r.height) * n)]; };
  grid.addEventListener("pointerdown", (e) => { e.preventDefault(); grid.focus({ preventScroll: true }); try { grid.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } spot = null; stroke = cellAt(e); mark(...stroke); show(); });
  grid.addEventListener("pointermove", (e) => {
    if (!stroke) return;
    const [x, y] = cellAt(e), [a, b] = stroke, steps = Math.max(Math.abs(x - a), Math.abs(y - b));
    for (let i = 1; i <= steps; i++) mark(Math.round(a + ((x - a) * i) / steps), Math.round(b + ((y - b) * i) / steps)); // no gaps in quick strokes
    stroke = [x, y];
    if (steps) show();
  });
  for (const t of ["pointerup", "pointercancel"]) grid.addEventListener(t, () => { stroke = null; });
  grid.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], n = art.length;
    if (d) { spot = spot ? [Math.max(0, Math.min(n - 1, spot[0] + d[0])), Math.max(0, Math.min(n - 1, spot[1] + d[1]))] : [n >> 1, n >> 1]; }
    else if (e.code === "Space" && spot) mark(...spot, art[spot[1]][spot[0]] ? 0 : 1);
    else return;
    e.preventDefault(); show();
  });

  // Keep the picture when the size changes
  function resize(n) {
    const m = art.length;
    art = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => art[Math.floor(((y + 0.5) * m) / n)][Math.floor(((x + 0.5) * m) / n)]));
  }
  const link = () => `${location.origin}/devsneongames/arrow-unwind#shape=${Board.pack(art)}`;
  function keep() {
    const t = Board.pack(art);
    kit.save(MINE_KEY, JSON.stringify([t, ...mine().filter((q) => q !== t)].slice(0, 12)));
  }
  function gallery() {
    $("mine").replaceChildren(...mine().map((t, i) => {
      const b = document.createElement("button"), c = document.createElement("canvas");
      b.type = "button"; b.setAttribute("aria-label", `Open your shape ${i + 1}`);
      c.width = c.height = 80; paint(c.getContext("2d"), Board.unpack(t), 80);
      b.append(c);
      b.onclick = () => { art = Board.unpack(t); spot = null; show(); };
      return b;
    }));
  }
  function openMaker() { maker.hidden = false; kit.hide(); gallery(); show(); grid.focus({ preventScroll: true }); }
  function closeMaker() {
    maker.hidden = true;
    if (state === "ready" || state === "won" || state === "lost") { if (state === "won") { if (own) take++; else level++; } load(); begin(); }
    window.focus(); document.activeElement?.blur?.();
  }
  function playOwn(m) { own = m; take = 0; load(); begin(); }

  maker.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMaker(); e.stopPropagation(); }); // the game must not hear keys typed here
  maker.addEventListener("keyup", (e) => e.stopPropagation());
  $("bar").addEventListener("keydown", (e) => { if (["Space", "Enter"].includes(e.code)) e.stopPropagation(); });
  $("pen").onclick = () => { tool = 1; show(); };
  $("rub").onclick = () => { tool = 0; show(); };
  $("twin").onclick = () => { mirror = !mirror; show(); };
  $("wipe").onclick = () => { art = blank(art.length); show(); };
  $("sizes").onclick = (e) => { const n = +e.target.dataset.n; if (n) { resize(n); spot = null; show(); } };
  $("idea").onclick = () => { const fits = Shapes.list.slice(1).filter((s) => s[1] <= art.length); ideas = (ideas + 1 + Math.floor(Math.random() * (fits.length - 1))) % fits.length; art = Shapes.cut(fits[ideas], art.length); show(); };
  $("words").onsubmit = (e) => {
    e.preventDefault();
    const text = $("text").value, m = Shapes.write(text, 18);
    $("text").blur();
    if (!m || !Board.count(m)) { show(); $("note").textContent = "Type a letter or an emoji first"; return; }
    art = m; spot = null; show();
  };
  $("play").onclick = () => { keep(); const m = art.map((r) => r.slice()); maker.hidden = true; playOwn(m); window.focus(); $("play").blur(); };
  $("share").onclick = async () => {
    keep(); gallery();
    const url = link();
    try { await navigator.clipboard.writeText(url); $("note").textContent = "Link copied. Send it to a friend."; }
    catch { $("text").value = url; $("text").select(); $("note").textContent = "Copy the link from the box above"; }
  };
  $("shut").onclick = closeMaker;
  $("make").onclick = openMaker;
  $("hint").onclick = () => { hint(); $("hint").blur(); };
  $("again").onclick = () => { if (state === "play" || state === "lost") { load(); begin(); } $("again").blur(); };
  $("levels").onclick = () => { own = null; load(); begin(); $("levels").blur(); };
  window.addEventListener("resize", () => { if (!maker.hidden) show(); });

  /* ---------- start ---------- */
  const saved = Math.floor(Number(kit.load(LEVEL_KEY)));
  if (saved >= 1 && saved < 1e6) level = saved;
  // A shared shape arrives in the address of the page around the game
  let hash = location.hash;
  try { hash = hash || window.parent.location.hash; } catch { /* the game is on another site */ }
  const gift = Board.unpack(/shape=([\w-]+)/.exec(hash)?.[1]);
  if (gift && Board.count(gift) >= SMALLEST) { own = gift; art = gift.map((r) => r.slice()); }
  load();
  kit.show(gift && own ? "A shape for you" : "Arrow Unwind", gift && own ? "Someone made this puzzle. Send every arrow off the board." : "Tap an arrow to send it off the board. It needs a clear way out.", "Tap to start");
  kit.start();
})();
