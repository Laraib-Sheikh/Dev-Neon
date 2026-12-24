// Bubble Bay — a bubble shooter by Dev Neon.
(() => {
  "use strict";

  const R = 18, COLS = 9, ROW = R * 1.732, W = R * (COLS * 2 + 1), H = 500, LAST = 12; // LAST is the row that ends the game
  const GUN = { x: W / 2, y: H - 34 };
  const COLORS = [["#ff5d6c", "#ffb3ba"], ["#ffb52e", "#ffe3a3"], ["#3fbf74", "#b4efc9"], ["#3d8ff0", "#b2d6ff"], ["#a565e8", "#e0c4ff"], ["#ff83c6", "#ffd3ec"]];

  let state = "ready", grid, odd, now, after, shot = null, angle = -Math.PI / 2, score = 0, misses = 0, popped = 0, falling = [], clock = 0, slide = 0, turning = 0, view = { x: 0, y: 0, s: 1 }, aiming = false;

  const kit = Arcade({
    id: "bubble-bay",
    label: "Bubble Bay bubble shooter. Aim with the mouse, a finger or the left and right arrow keys. Click, let go or press Space to shoot.",
    update, draw, press, move, release, key, resize: layout,
  });

  function layout() {
    const side = kit.W > kit.H * 1.2, top = (side ? 14 : 92) * kit.px, s = Math.min((kit.W - 16) / W, (kit.H - top - 12 * kit.px) / H, 1.8);
    view = { s, x: (kit.W - W * s) / 2, y: top };
  }
  // Every second row sits half a bubble to the right.
  const spot = (r, c) => [R + c * 2 * R + ((r + odd) % 2 ? R : 0), R + r * ROW];
  const around = (r, c) => { const d = (r + odd) % 2 ? 0 : -1; return [[r, c - 1], [r, c + 1], [r - 1, c + d], [r - 1, c + d + 1], [r + 1, c + d], [r + 1, c + d + 1]].filter(([a, b]) => grid[a]?.[b] !== undefined); };
  const shots = () => Math.max(3, 5 - Math.floor(popped / 160)); // misses before a new row
  const kinds = () => Math.min(COLORS.length, 4 + Math.floor(popped / 90));
  function row() { // neighbours often match, so there is always something to aim at
    const out = [];
    for (let c = 0; c < COLS; c++) out.push(c && Math.random() < 0.45 ? out[c - 1] : Math.floor(Math.random() * kinds()));
    return out;
  }
  function choose() {
    const left = [...new Set(grid.flat().filter((k) => k >= 0))];
    return left.length ? left[Math.floor(Math.random() * left.length)] : Math.floor(Math.random() * kinds());
  }

  function start() {
    odd = 0; popped = 0; score = misses = 0; shot = null; falling = []; slide = 0; angle = -Math.PI / 2; turning = 0; aiming = false;
    grid = Array.from({ length: LAST + 3 }, (_, r) => (r < 6 ? row() : Array(COLS).fill(-1)));
    now = choose(); after = choose();
    state = "play";
    kit.hide();
    kit.hud(0);
  }
  function addRow() { grid.unshift(row()); grid.pop(); odd = 1 - odd; slide = 1; kit.tone(180, 0.15, "triangle", 0.09, 130); }

  function aimAt(x, y) {
    const dx = (x - view.x) / view.s - GUN.x, dy = Math.min((y - view.y) / view.s - GUN.y, -12);
    angle = Math.max(-Math.PI + 0.16, Math.min(-0.16, Math.atan2(dy, dx)));
  }
  function press(x, y) {
    if (state !== "play") return start();
    if (x === undefined) return fire();
    const px = (x - view.x) / view.s, py = (y - view.y) / view.s;
    if (Math.hypot(px - GUN.x - 62, py - GUN.y - 8) < 24 && !shot) { [now, after] = [after, now]; kit.tone(500, 0.08, "sine", 0.08, 650); return; }
    aiming = true;
    aimAt(x, y);
  }
  function move(x, y) { if (state === "play") aimAt(x, y); }
  function release() { if (aiming) { aiming = false; if (state === "play") fire(); } }
  function key(code, down) {
    turning = down ? { ArrowLeft: -1, ArrowRight: 1 }[code] ?? 0 : 0;
    if (down && code === "ArrowDown" && state === "play" && !shot) [now, after] = [after, now];
  }
  function fire() {
    if (shot || slide > 0) return;
    shot = { x: GUN.x, y: GUN.y, vx: Math.cos(angle), vy: Math.sin(angle), kind: now };
    now = after; after = choose();
    kit.tone(320, 0.1, "sine", 0.1, 620);
  }

  // Moves a bubble one small step. Returns true when it has touched something.
  function advance(b, d) {
    b.x += b.vx * d; b.y += b.vy * d;
    if (b.x < R) { b.x = 2 * R - b.x; b.vx *= -1; }
    if (b.x > W - R) { b.x = 2 * (W - R) - b.x; b.vx *= -1; }
    if (b.y <= R) return true;
    const near = Math.floor((b.y - R) / ROW);
    for (let r = Math.max(0, near - 1); r <= near + 2; r++) for (let c = 0; c < COLS; c++) if (grid[r]?.[c] >= 0) {
      const [x, y] = spot(r, c);
      if ((x - b.x) ** 2 + (y - b.y) ** 2 < (R * 1.74) ** 2) return true;
    }
    return false;
  }

  function land(b) {
    let best = null;
    grid.forEach((line, r) => line.forEach((k, c) => {
      if (k >= 0) return;
      if (r && !around(r, c).some(([a, d]) => grid[a][d] >= 0)) return;
      const [x, y] = spot(r, c), d = (x - b.x) ** 2 + (y - b.y) ** 2;
      if (!best || d < best.d) best = { r, c, d };
    }));
    grid[best.r][best.c] = b.kind;
    const same = flood([[best.r, best.c]], (r, c) => grid[r][c] === b.kind);
    if (same.length >= 3) {
      same.forEach(([r, c], i) => pop(r, c, i));
      // Whatever no longer hangs from the top falls down.
      const safe = new Set(flood(grid[0].flatMap((k, c) => (k >= 0 ? [[0, c]] : [])), (r, c) => grid[r][c] >= 0).map(String));
      let fell = 0;
      grid.forEach((line, r) => line.forEach((k, c) => {
        if (k < 0 || safe.has(`${r},${c}`)) return;
        const [x, y] = spot(r, c); falling.push({ x, y, kind: k, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 90 });
        grid[r][c] = -1; fell++;
      }));
      const gain = same.length + fell * 2;
      popped += same.length + fell;
      score += gain;
      kit.hud(score);
      kit.label(view.x + b.x * view.s, view.y + b.y * view.s, fell ? `+${gain}, ${fell} fell` : `+${gain}`);
      misses = 0;
      if (grid.every((line) => line.every((k) => k < 0))) { score += 50; kit.hud(score); kit.label(kit.W / 2, kit.H / 2, "Bay cleared! +50"); for (let i = 0; i < 6; i++) grid[i] = row(); slide = 1; }
    } else {
      kit.tone(240, 0.07, "triangle", 0.08, 200);
      if (++misses >= shots()) { misses = 0; addRow(); }
    }
    const left = new Set(grid.flat());
    if (!left.has(now)) now = choose();
    if (!left.has(after)) after = choose();
    if (grid[LAST].some((k) => k >= 0) || grid[LAST + 1].some((k) => k >= 0)) { state = "over"; kit.end(score, "The bubbles reached the otter."); }
  }
  function flood(from, ok) {
    const seen = new Set(from.map(String)), out = [...from];
    for (let i = 0; i < out.length; i++) for (const q of around(...out[i])) if (!seen.has(String(q)) && ok(...q)) { seen.add(String(q)); out.push(q); }
    return out;
  }
  function pop(r, c, i) {
    const [x, y] = spot(r, c);
    kit.burst(view.x + x * view.s, view.y + y * view.s, COLORS[grid[r][c]][0], 7);
    if (i < 9) setTimeout(() => kit.tone(440 * 2 ** (i / 12), 0.09, "triangle", 0.1, 700 * 2 ** (i / 12)), i * 35);
    grid[r][c] = -1;
  }

  function update(dt) {
    clock += dt;
    slide = Math.max(0, slide - dt * 5);
    if (turning) angle = Math.max(-Math.PI + 0.16, Math.min(-0.16, angle + turning * 1.5 * dt));
    if (shot && state === "play") for (let d = 860 * dt; d > 0 && shot; d -= 5) if (advance(shot, Math.min(5, d))) { const b = shot; shot = null; land(b); }
    for (const f of falling) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    falling = falling.filter((f) => f.y < H + 160);
  }

  function bubble(ctx, x, y, r, kind) {
    const [main, light] = COLORS[kind];
    ctx.fillStyle = main; kit.circle(x, y, r); ctx.fill();
    // Each colour has its own sea shape too.
    ctx.fillStyle = ctx.strokeStyle = light; ctx.lineWidth = r * 0.16; ctx.lineCap = "round";
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineWidth = 0.16; ctx.beginPath();
    if (kind === 0) { for (let i = 0; i < 10; i++) { const a = (i / 10) * kit.TAU - 1.57, q = i % 2 ? 0.24 : 0.56; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fill(); }
    if (kind === 1) { ctx.ellipse(-0.08, 0, 0.4, 0.27, 0, 0, kit.TAU); ctx.moveTo(0.25, 0); ctx.lineTo(0.58, -0.26); ctx.lineTo(0.58, 0.26); ctx.fill(); }
    if (kind === 2) for (const k of [-0.24, 0.12]) { ctx.beginPath(); ctx.moveTo(-0.5, k + 0.08); ctx.quadraticCurveTo(-0.25, k - 0.2, 0, k + 0.08); ctx.quadraticCurveTo(0.25, k + 0.34, 0.5, k + 0.08); ctx.stroke(); }
    if (kind === 3) { ctx.moveTo(0, -0.56); ctx.quadraticCurveTo(0.62, 0.2, 0, 0.5); ctx.quadraticCurveTo(-0.62, 0.2, 0, -0.56); ctx.fill(); }
    if (kind === 4) { ctx.arc(0, 0.28, 0.55, Math.PI, 0); ctx.fill(); }
    if (kind === 5) { ctx.arc(0, 0, 0.34, 0, kit.TAU); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = "#ffffff90"; ctx.beginPath(); ctx.ellipse(x - r * 0.42, y - r * 0.5, r * 0.24, r * 0.14, -0.7, 0, kit.TAU); ctx.fill();
  }

  function draw(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#a5e4f5"); sky.addColorStop(0.62, "#fdf0c8"); sky.addColorStop(0.62, "#4cb6d8"); sky.addColorStop(1, "#2487b8");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#ffffff66"; for (let i = 0; i < 16; i++) ctx.fillRect(((i * 97 + clock * 8) % (kit.W + 60)) - 30, kit.H * (0.65 + (i % 7) * 0.045), 26 + (i % 3) * 10, 2.5);
    ctx.translate(view.x, view.y); ctx.scale(view.s, view.s);
    ctx.fillStyle = "#0f4a7a42"; ctx.beginPath(); ctx.roundRect(-5, -view.y / view.s - 20, W + 10, H + view.y / view.s + 16, 16); ctx.fill();
    const line = R + (LAST - 0.5) * ROW;
    ctx.setLineDash([8, 9]); ctx.strokeStyle = "#ffffff88"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, line); ctx.lineTo(W - 4, line); ctx.stroke(); ctx.setLineDash([]);

    const drop = -slide * ROW;
    grid.forEach((l, r) => l.forEach((k, c) => { if (k >= 0) { const [x, y] = spot(r, c); bubble(ctx, x, y + drop, R - 0.7, k); } }));
    for (const f of falling) bubble(ctx, f.x, f.y, R - 1, f.kind);

    if (state === "play" && !shot) { // the dotted line follows the bounces
      const b = { x: GUN.x, y: GUN.y, vx: Math.cos(angle), vy: Math.sin(angle) };
      ctx.fillStyle = "#ffffffd0";
      for (let i = 0; i < 150 && !advance(b, 6); i++) if (i > 4 && i % 3 === 0) { kit.circle(b.x, b.y, 2.6); ctx.fill(); }
      ctx.strokeStyle = "#ffffffb0"; ctx.lineWidth = 2; kit.circle(b.x, b.y, R - 3); ctx.stroke();
    }
    // Shots left before a new row comes
    for (let i = 0; i < shots(); i++) { ctx.fillStyle = i < shots() - misses ? "#ffffff" : "#ffffff40"; kit.circle(20 + i * 14, H - 14, 4.5); ctx.fill(); }

    otter(ctx, GUN.x - 62, H - 30);
    ctx.fillStyle = "#c98b52"; ctx.beginPath(); ctx.ellipse(GUN.x, H - 8, 34, 13, 0, 0, kit.TAU); ctx.fill();
    ctx.save(); ctx.translate(GUN.x, GUN.y); ctx.rotate(angle + Math.PI / 2); ctx.fillStyle = "#fff3dc"; ctx.beginPath(); ctx.moveTo(-21, 14); ctx.quadraticCurveTo(-25, -12, -13, -27); ctx.lineTo(13, -27); ctx.quadraticCurveTo(25, -12, 21, 14); ctx.fill(); ctx.strokeStyle = "#e7b98a"; ctx.lineWidth = 2.5; for (const k of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(k * 0.8, -25); ctx.lineTo(k * 1.4, 12); ctx.stroke(); } ctx.restore();
    bubble(ctx, GUN.x, GUN.y, R - 1, now);
    ctx.fillStyle = "#ffffff55"; kit.circle(GUN.x + 62, GUN.y + 8, 17); ctx.fill(); bubble(ctx, GUN.x + 62, GUN.y + 8, 12, after);
    if (shot) bubble(ctx, shot.x, shot.y, R - 1, shot.kind);
  }

  function otter(ctx, x, y) {
    const b = Math.sin(clock * 3) * 1.5;
    ctx.fillStyle = "#8a5a3c"; ctx.beginPath(); ctx.ellipse(x, y + 20, 19, 20, 0, 0, kit.TAU); ctx.fill();
    for (const k of [-1, 1]) { kit.circle(x + k * 16, y - 8 + b, 3.6); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(x, y - 1 + b, 18, 16, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#f1d3ac"; ctx.beginPath(); ctx.ellipse(x, y + 5 + b, 11, 8, 0, 0, kit.TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + 26, 11, 12, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#2c1a14"; for (const k of [-1, 1]) { kit.circle(x + k * 7, y - 4 + b, 2.4); ctx.fill(); } ctx.beginPath(); ctx.ellipse(x, y + 1 + b, 3.6, 2.6, 0, 0, kit.TAU); ctx.fill();
    ctx.strokeStyle = "#2c1a14"; ctx.lineWidth = 1; for (const k of [-1, 1]) for (const d of [-2, 1, 4]) { ctx.beginPath(); ctx.moveTo(x + k * 8, y + 3 + b + d * 0.5); ctx.lineTo(x + k * 21, y + 1 + b + d * 1.6); ctx.stroke(); }
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y + 4 + b, 4, 0.3, Math.PI - 0.3); ctx.stroke();
  }

  start();
  state = "ready";
  kit.show("Bubble Bay", "Shoot bubbles to join three or more of a colour. Miss too often and a new row comes down.", "Tap to start");
  kit.start();
})();
