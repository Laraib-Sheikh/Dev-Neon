// Fence Farm — take turns to build fences. Close a field and it is yours. By Dev Neon.
(() => {
  "use strict";

  const SIZES = [[3, 3], [3, 5], [5, 5]]; // fields across and down: always an odd number, so nobody can draw
  const TEAM = [{ name: "Red", main: "#e4573d", soft: "#ffd3c4" }, { name: "Blue", main: "#3a82d8", soft: "#c9e2ff" }];

  let state = "ready", friend = false, round = 1, cols = 3, rows = 3, fences, fields, turn = 0, first = 0, think = 0, score = 0, chosen = null, over = null, clock = 0, cell = 60, ox = 0, oy = 0, last = null;

  const kit = Arcade({
    id: "fence-farm",
    label: "Fence Farm board game. Tap between two posts to build a fence, or choose a place with the arrow keys and press Space.",
    update, draw, press, move, key, resize: layout,
  });

  function layout() {
    const side = kit.W > kit.H * 1.15, top = (side ? 28 : 158) * kit.px, w = kit.W - (side ? 330 : 56) * kit.px, h = kit.H - top - (side ? 28 : 60) * kit.px;
    cell = Math.min(w / cols, h / rows, 150 * kit.px);
    ox = (kit.W - cell * cols) / 2; oy = top + (h - cell * rows) / 2;
  }

  // A fence is "h,x,y" (along the top of field x,y) or "v,x,y" (along its left side).
  const id = (d, x, y) => `${d},${x},${y}`;
  const sides = (x, y) => [id("h", x, y), id("h", x, y + 1), id("v", x, y), id("v", x + 1, y)];
  const all = () => { const out = []; for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) { if (x < cols) out.push(id("h", x, y)); if (y < rows) out.push(id("v", x, y)); } return out; };
  const touching = (f) => { const [d, a, b] = f.split(","), x = +a, y = +b; return (d === "h" ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]).filter(([p, q]) => p >= 0 && q >= 0 && p < cols && q < rows); };
  const built = (x, y, set = fences) => sides(x, y).filter((f) => set.has(f)).length;
  const count = (t) => fields.flat().filter((o) => o?.team === t).length;

  function deal() {
    [cols, rows] = SIZES[friend ? 2 : Math.min(round - 1, 2)];
    fences = new Map(); fields = Array.from({ length: rows }, () => Array(cols).fill(null));
    turn = first = friend ? 0 : (round + 1) % 2; think = 0.9; chosen = over = last = null;
    layout();
    state = "play";
    kit.hide();
    status();
  }
  function status() { kit.hud(friend ? "" : score, friend ? "Two players" : `Round ${round}`); }

  const modeButton = () => ({ x: kit.W - 158 * kit.px, y: 66 * kit.px, w: 142 * kit.px, h: 38 * kit.px });
  function press(x, y) {
    if (x !== undefined) {
      const b = modeButton();
      if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { friend = !friend; round = 1; score = 0; first = 0; kit.tone(500, 0.08, "sine", 0.08, 640); return deal(); }
    }
    if (state !== "play") { if (state !== "won") { round = 1; score = 0; } return deal(); }
    if (!friend && turn === 1) return;
    const f = x === undefined ? chosen : near(x, y);
    if (f && !fences.has(f)) { over = null; if (x !== undefined) chosen = null; build(f); }
  }
  function move(x, y) { over = near(x, y); }
  // The free place closest to a point
  function near(x, y) {
    let best = null;
    for (const f of all()) {
      if (fences.has(f)) continue;
      const [d, a, b] = f.split(","), mx = ox + (+a + (d === "h" ? 0.5 : 0)) * cell, my = oy + (+b + (d === "v" ? 0.5 : 0)) * cell, q = Math.hypot(x - mx, y - my);
      if (q < cell * 0.55 && (!best || q < best.q)) best = { f, q };
    }
    return best?.f ?? null;
  }
  function key(code, down) {
    if (!down || state !== "play") return;
    const open = all().filter((f) => !fences.has(f));
    if (!chosen || fences.has(chosen)) { chosen = open[Math.floor(open.length / 2)]; return; }
    const at = (f) => { const [d, a, b] = f.split(","); return [+a + (d === "h" ? 0.5 : 0), +b + (d === "v" ? 0.5 : 0)]; };
    const [cx, cy] = at(chosen), [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code];
    let best = null;
    for (const f of open) { const [x, y] = at(f), go = (x - cx) * dx + (y - cy) * dy, off = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx); if (go > 0.1 && (!best || go + off * 2 < best.q)) best = { f, q: go + off * 2 }; }
    if (best) chosen = best.f;
  }

  function build(f) {
    fences.set(f, { team: turn, born: clock });
    last = f;
    kit.tone(220, 0.07, "square", 0.06, 160);
    let won = 0;
    for (const [x, y] of touching(f)) if (built(x, y) === 4) {
      fields[y][x] = { team: turn, born: clock }; won++;
      kit.burst(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, TEAM[turn].main, 14);
    }
    if (won) { Cozy.chime(kit, turn ? [440, 554] : [523, 659, 784]); if (won === 2) kit.label(kit.W / 2, oy - 10 * kit.px, "Two at once!"); }
    if (fields.flat().every(Boolean)) return finish();
    if (!won) turn = 1 - turn;
    think = 0.55;
  }

  function finish() {
    const [a, b] = [count(0), count(1)];
    if (friend) { state = "done"; kit.levelDone(); kit.show(`${a > b ? "Red" : "Blue"} wins ${Math.max(a, b)} to ${Math.min(a, b)}`, "Close a field and you get another turn.", "Tap to play again"); Cozy.chime(kit, [523, 659, 784, 1046]); return; }
    if (a > b) {
      score += a; round++; state = "won"; status(); kit.levelDone();
      kit.show(`You win ${a} to ${b}`, round === 2 ? "The next farm is bigger." : round === 3 ? "Now for the biggest farm." : "The goat is getting smarter.", `Tap for round ${round}`);
      Cozy.chime(kit, [523, 659, 784, 1046]);
    } else { state = "over"; score += a; status(); kit.end(score, `The goat won round ${round}, ${b} to ${a}.`); }
  }

  // How many fields the other side gets in a row if this fence is built now
  function gift(f) {
    const set = new Map(fences); set.set(f, 1);
    let n = 0, found = true;
    while (found) { found = false; for (let y = 0; y < rows && !found; y++) for (let x = 0; x < cols && !found; x++) if (built(x, y, set) === 3) { set.set(sides(x, y).find((s) => !set.has(s)), 1); n++; found = true; } }
    return n;
  }
  function goat() {
    const open = all().filter((f) => !fences.has(f)), pick = (list) => list[Math.floor(Math.random() * list.length)], careless = Math.max(0.03, 0.6 - round * 0.14);
    const closing = open.filter((f) => touching(f).some(([x, y]) => built(x, y) === 3));
    if (closing.length && Math.random() > careless * 0.6) return pick(closing);
    const safe = open.filter((f) => touching(f).every(([x, y]) => built(x, y) < 2));
    if (safe.length && Math.random() > careless) return pick(safe);
    if (Math.random() < careless) return pick(open);
    const cost = open.map((f) => [gift(f), f]), least = Math.min(...cost.map((c) => c[0]));
    return pick(cost.filter((c) => c[0] === least))[1]; // nothing is safe: give away as little as possible
  }

  function update(dt) {
    clock += dt;
    if (state === "play" && !friend && turn === 1 && (think -= dt) <= 0) build(goat());
  }

  /* ---------- drawing ---------- */
  function animal(ctx, x, y, r, team, t) { // red keeps chicks, blue keeps sheep
    const hop = Math.abs(Math.sin(clock * 3 + x)) * r * 0.12, s = r * Math.min(1, t * 3.5);
    ctx.save(); ctx.translate(x, y - hop); ctx.scale(s, s);
    ctx.strokeStyle = "#4a3526"; ctx.lineWidth = 0.09; ctx.lineCap = "round";
    ctx.beginPath(); for (const k of [-0.22, 0.22]) { ctx.moveTo(k, 0.45); ctx.lineTo(k, 0.85); } ctx.stroke();
    if (team === 0) {
      ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.ellipse(0, 0.12, 0.62, 0.55, 0, 0, kit.TAU); ctx.fill(); kit.circle(0.18, -0.42, 0.38); ctx.fill();
      ctx.fillStyle = "#f4b400"; ctx.beginPath(); ctx.ellipse(-0.18, 0.12, 0.3, 0.2, -0.4, 0, kit.TAU); ctx.fill();
      ctx.fillStyle = "#ef7f2e"; ctx.beginPath(); ctx.moveTo(0.5, -0.5); ctx.lineTo(0.8, -0.36); ctx.lineTo(0.5, -0.26); ctx.fill();
      ctx.fillStyle = "#2c1f18"; kit.circle(0.28, -0.48, 0.06); ctx.fill();
    } else {
      ctx.fillStyle = "#ffffff"; for (const [a, b, q] of [[-0.35, 0, 0.36], [0, -0.16, 0.42], [0.32, 0, 0.36], [0, 0.22, 0.46], [-0.34, 0.24, 0.3], [0.34, 0.24, 0.3]]) { kit.circle(a, b, q); ctx.fill(); }
      ctx.fillStyle = "#5b4a55"; ctx.beginPath(); ctx.ellipse(0.5, -0.2, 0.24, 0.3, 0.2, 0, kit.TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.28, -0.34, 0.16, 0.08, 0.5, 0, kit.TAU); ctx.fill();
      ctx.fillStyle = "#fff"; kit.circle(0.55, -0.26, 0.065); ctx.fill(); ctx.fillStyle = "#1c1418"; kit.circle(0.57, -0.26, 0.035); ctx.fill();
    }
    ctx.restore();
  }
  function goatFace(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r);
    ctx.fillStyle = "#c9b29a"; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 0.2, -0.5); ctx.quadraticCurveTo(k * 0.7, -1, k * 0.62, -1.25); ctx.quadraticCurveTo(k * 0.2, -1.05, k * 0.05, -0.55); ctx.fill(); }
    ctx.fillStyle = "#f5efe6"; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 0.72, -0.25, 0.36, 0.15, k * 0.4, 0, kit.TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, 0, 0.56, 0.74, 0, 0, kit.TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-0.18, 0.66); ctx.lineTo(0, 1.12); ctx.lineTo(0.18, 0.66); ctx.fill();
    ctx.fillStyle = "#f2b8a8"; ctx.beginPath(); ctx.ellipse(0, 0.42, 0.28, 0.2, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#33261f"; for (const k of [-1, 1]) { kit.circle(k * 0.24, -0.14, 0.09); ctx.fill(); }
    ctx.restore();
  }

  function fence(ctx, f, color, light, alpha, grow = 1) {
    const [d, a, b] = f.split(","), x = ox + +a * cell, y = oy + +b * cell, w = cell * 0.13;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); if (d === "v") ctx.rotate(Math.PI / 2);
    const from = cell * 0.09, long = (cell - from * 2) * grow;
    ctx.fillStyle = color; for (const k of [-0.62, 0.22]) { ctx.beginPath(); ctx.roundRect(from, k * w, long, w * 0.42, w * 0.2); ctx.fill(); }
    ctx.fillStyle = light; for (let i = 1; i < 4; i++) if (i / 4 < grow) { ctx.beginPath(); ctx.roundRect((i * cell) / 4 - w * 0.22, -w, w * 0.44, w * 2, w * 0.2); ctx.fill(); }
    ctx.restore();
  }

  const font = (n) => `700 ${n * kit.px}px "Trebuchet MS", system-ui, sans-serif`;
  function draw(ctx) {
    const px = kit.px;
    ctx.fillStyle = "#b9dd7d"; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#aed46f"; for (let i = 0; i < 70; i++) { const x = (i * 97.3) % kit.W, y = (i * 61.7) % kit.H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 10); ctx.lineTo(x + 8, y); ctx.fill(); }
    ctx.fillStyle = "#8fbf55"; ctx.beginPath(); ctx.roundRect(ox - cell * 0.22, oy - cell * 0.22, cell * (cols + 0.44), cell * (rows + 0.44), cell * 0.2); ctx.fill();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const o = fields[y][x], X = ox + x * cell, Y = oy + y * cell;
      ctx.fillStyle = (x + y) % 2 ? "#a3d068" : "#9bc95f"; ctx.fillRect(X, Y, cell, cell);
      if (!o) continue;
      const t = clock - o.born, k = Math.min(1, t * 4);
      ctx.fillStyle = TEAM[o.team].soft; ctx.beginPath(); ctx.roundRect(X + (cell / 2) * (1 - k), Y + (cell / 2) * (1 - k), cell * k, cell * k, 6); ctx.fill();
      animal(ctx, X + cell / 2, Y + cell * 0.5, cell * 0.3, o.team, t);
    }
    const mine = state === "play" && (friend || turn === 0);
    for (const f of all()) {
      const q = fences.get(f);
      if (q) fence(ctx, f, TEAM[q.team].main, f === last ? "#fff6df" : "#fff0d0", 1, Math.min(1, (clock - q.born) * 7));
      else if (mine && f === (chosen ?? over)) fence(ctx, f, TEAM[turn].main, "#ffffff", 0.55);
      else { const [d, a, b] = f.split(","), x = ox + +a * cell, y = oy + +b * cell; ctx.strokeStyle = "#ffffff70"; ctx.lineWidth = 2.5 * px; ctx.setLineDash([5 * px, 6 * px]); ctx.beginPath(); ctx.moveTo(x + (d === "h" ? cell * 0.16 : 0), y + (d === "v" ? cell * 0.16 : 0)); ctx.lineTo(x + (d === "h" ? cell * 0.84 : 0), y + (d === "v" ? cell * 0.84 : 0)); ctx.stroke(); ctx.setLineDash([]); }
    }
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) { ctx.fillStyle = "#7a4b28"; kit.circle(ox + x * cell, oy + y * cell, cell * 0.095); ctx.fill(); ctx.fillStyle = "#b87b48"; kit.circle(ox + x * cell, oy + y * cell - cell * 0.02, cell * 0.065); ctx.fill(); }

    // The two sides, with the fields each has
    const side = kit.W > kit.H * 1.15;
    TEAM.forEach((t, i) => {
      const w = 148 * px, h = 44 * px, x = side ? (i ? kit.W - w - 12 * px : 12 * px) : kit.W / 2 + (i ? 8 * px : -w - 8 * px), y = side ? kit.H / 2 - h / 2 : 110 * px, on = state === "play" && turn === i;
      ctx.globalAlpha = on || state !== "play" ? 1 : 0.6;
      ctx.fillStyle = t.main; ctx.beginPath(); ctx.roundRect(x, y, w, h, 13 * px); ctx.fill();
      if (on) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3 * px; ctx.stroke(); }
      if (i && !friend) goatFace(ctx, x + 26 * px, y + 23 * px, 13 * px); else animal(ctx, x + 26 * px, y + 21 * px, 15 * px, i, 9);
      ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = font(16); ctx.fillText(friend ? t.name : i ? "Goat" : "You", x + 50 * px, y + h / 2);
      ctx.textAlign = "right"; ctx.font = font(22); ctx.fillText(String(count(i)), x + w - 14 * px, y + h / 2);
      ctx.globalAlpha = 1;
    });
    const b = modeButton();
    ctx.fillStyle = "#5a3a20"; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12 * px); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = font(14); ctx.fillText(friend ? "Play the goat" : "Play a friend", b.x + b.w / 2, b.y + b.h / 2 + px); ctx.textBaseline = "alphabetic";
  }

  deal();
  state = "ready";
  kit.show("Fence Farm", "Take turns to build one fence. Close a field on all four sides to win it and go again. Most fields wins.", "Tap to start");
  kit.start();
})();
