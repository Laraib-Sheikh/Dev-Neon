// Pumpkin Haul — drive a wobbly truck over the hills without losing the load. By Dev Neon.
(() => {
  "use strict";

  const STEP = 1 / 240, GRAVITY = 900, LOAD = 6, WHEEL = 15, R = 9;
  const AXLES = [[-34, 16], [36, 16]]; // wheels, from the middle of the truck
  const BED = [[-58, -5, 4, -5], [-58, -5, -63, -40], [4, -5, 4, -46]]; // floor, tail board, back of the cab
  const EDGES = [[-60, 6], [-63, -38], [8, -40], [36, -40], [58, -8], [58, 6]]; // corners that can touch the ground

  let state = "ready", stage = 1, score = 0, hills, truck, pumpkins, gas = 0, keys = 0, time = 0, limit = 0, spare = 0, clock = 0, cam = { x: 0, y: 0 }, flipped = 0, wait = 0, dust = [];

  const kit = Arcade({
    id: "pumpkin-haul",
    label: "Pumpkin Haul driving game. Hold the right arrow to drive and the left arrow to brake. On a phone, hold the right or left side.",
    update, draw, press, release, key,
  });

  const need = () => Math.min(5, 2 + Math.ceil(stage / 2)); // how many the market wants

  /* ---------- the road ---------- */
  function build() {
    const r = () => Math.random() * 6.28, hard = Math.min(1, (stage - 1) / 8);
    hills = { a: r(), b: r(), c: r(), big: 48 + hard * 34, mid: 17 + hard * 15, small: 3 + hard * 3, end: 2500 + stage * 250 };
    limit = time = hills.end / (108 + hard * 62 + Math.min(50, Math.max(0, stage - 9) * 7));
    truck = { x: 130, y: ground(130) - 34, vx: 0, vy: 0, turn: 0, spin: 0, roll: 0 };
    pumpkins = Array.from({ length: LOAD }, (_, i) => ({ x: truck.x - 46 + (i % 3) * 19 + (Math.floor(i / 3) % 2) * 6, y: truck.y - 16 - Math.floor(i / 3) * 18, vx: 0, vy: 0, turn: i, out: false }));
    flipped = wait = spare = 0; dust = [];
    cam = { x: truck.x, y: truck.y };
    for (let i = 0; i < 200; i++) tick(0); // let the load settle
    kit.hud(score, `Trip ${stage}, bring ${need()}`);
  }
  function ground(x) {
    const calm = Math.max(0, Math.min(1, (x - 260) / 300)) * Math.max(0, Math.min(1, (hills.end - 120 - x) / 260));
    return 400 - calm * (Math.sin(x / 210 + hills.a) * hills.big + Math.sin(x / 88 + hills.b) * hills.mid + Math.sin(x / 31 + hills.c) * hills.small);
  }
  function normal(x) { const d = ground(x + 2) - ground(x - 2), l = Math.sqrt(d * d + 16); return [d / l, -4 / l]; }

  /* ---------- physics ---------- */
  const place = (x, y) => { const c = Math.cos(truck.turn), s = Math.sin(truck.turn); return [truck.x + x * c - y * s, truck.y + x * s + y * c]; };
  function push(px, py, fx, fy) { // a force on the truck at a point
    truck.vx += fx * STEP; truck.vy += fy * STEP;
    truck.spin += (((px - truck.x) * fy - (py - truck.y) * fx) / 1500) * STEP;
  }
  function contact(px, py, r, drive) {
    const [nx, ny] = normal(px), deep = r - (ground(px) - py) * -ny;
    if (deep <= 0) return false;
    const vx = truck.vx - truck.spin * (py - truck.y), vy = truck.vy + truck.spin * (px - truck.x), into = vx * nx + vy * ny, along = vx * -ny + vy * nx;
    const press = Math.max(0, deep * 190 - into * 14);
    let grip = drive === undefined ? -along * 3 : drive > 0 ? Math.max(0, 420 - along) * 2.6 : drive < 0 ? Math.max(-120 - along, -330) * 2.2 : -along * 0.25;
    grip = Math.max(-press * 1.1, Math.min(press * 1.1, grip));
    push(px, py, nx * press - ny * grip, ny * press + nx * grip);
    return true;
  }
  // Pushes a pumpkin out of a surface. ux, uy is how fast that surface moves.
  function bump(p, nx, ny, deep, ux, uy) {
    p.x += nx * deep; p.y += ny * deep;
    const vx = p.vx - ux, vy = p.vy - uy, into = vx * nx + vy * ny;
    if (into >= 0) return;
    const tx = -ny, ty = nx, along = (vx * tx + vy * ty) * 0.965;
    p.vx = ux + tx * along - nx * into * 0.12; p.vy = uy + ty * along - ny * into * 0.12;
  }

  function tick(drive) {
    truck.vy += GRAVITY * STEP;
    let grounded = 0;
    for (const [ax, ay] of AXLES) { const [x, y] = place(ax, ay); if (contact(x, y, WHEEL, drive)) grounded++; }
    for (const [ex, ey] of EDGES) { const [x, y] = place(ex, ey); contact(x, y, 0); }
    if (!grounded) truck.spin -= drive * 1.6 * STEP; // a little control in the air
    truck.spin *= 0.9985;
    truck.x += truck.vx * STEP; truck.y += truck.vy * STEP; truck.turn += truck.spin * STEP;
    truck.roll += (truck.vx * STEP) / WHEEL;

    const bed = BED.map(([a, b, c, d]) => [...place(a, b), ...place(c, d)]);
    for (const p of pumpkins) {
      p.vy += GRAVITY * STEP;
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.turn += (p.vx * STEP) / R;
      if (p.out && Math.abs(p.x - truck.x) > 900) continue;
      for (const [ax, ay, bx, by] of bed) {
        const lx = bx - ax, ly = by - ay, t = Math.max(0, Math.min(1, ((p.x - ax) * lx + (p.y - ay) * ly) / (lx * lx + ly * ly)));
        const cx = ax + lx * t, cy = ay + ly * t, dx = p.x - cx, dy = p.y - cy, d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        if (d < R + 3) bump(p, dx / d, dy / d, R + 3 - d, truck.vx - truck.spin * (cy - truck.y), truck.vy + truck.spin * (cx - truck.x));
      }
      const [nx, ny] = normal(p.x), deep = R - (ground(p.x) - p.y) * -ny;
      if (deep > 0) {
        bump(p, nx, ny, deep, 0, 0);
        p.vx *= 0.995;
        if (!p.out && state === "play") {
          p.out = true;
          kit.tone(200, 0.16, "triangle", 0.12, 110);
          const [sx, sy] = screen(p.x, p.y); kit.burst(sx, sy, "#ff8a2b", 12);
        }
      }
    }
    for (let i = 0; i < pumpkins.length; i++) for (let j = i + 1; j < pumpkins.length; j++) {
      const a = pumpkins[i], b = pumpkins[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R) continue;
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, half = (2 * R - d) / 2, into = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      a.x -= nx * half; a.y -= ny * half; b.x += nx * half; b.y += ny * half;
      if (into < 0) { const k = into * 0.55; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; }
    }
  }
  const aboard = () => pumpkins.filter((p) => !p.out).length;

  /* ---------- playing ---------- */
  function press(x) {
    if (state === "ready") { state = "play"; kit.hide(); }
    else if (state === "over") { score = 0; stage = 1; build(); state = "play"; kit.hide(); }
    else if (state === "sold") { stage++; build(); state = "play"; kit.hide(); }
    if (x !== undefined && state === "play") gas = x > kit.W * 0.4 ? 1 : -1;
  }
  function release() { gas = 0; }
  function key(code, down) { keys = down ? (code === "ArrowRight" || code === "ArrowUp" ? 1 : -1) : 0; }

  function update(dt) {
    clock += dt;
    const drive = state === "play" ? keys || gas : 0;
    spare += dt;
    while (spare >= STEP) { spare -= STEP; if (state !== "ready") tick(state === "play" ? drive : 0); }
    if (state === "sold" || state === "over") truck.vx *= 1 - dt * 4;
    if (state === "play") {
      time -= dt;
      if (drive > 0 && Math.random() < 0.4) { const [x, y] = place(-50, 26); dust.push({ x, y, t: 0 }); }
      flipped = Math.abs(((truck.turn + Math.PI) % kit.TAU + kit.TAU) % kit.TAU - Math.PI) > 1.7 ? flipped + dt : 0;
      if (Math.floor(clock * 9) !== Math.floor((clock - dt) * 9)) kit.tone(70 + Math.abs(truck.vx) * 0.12, 0.1, "sawtooth", 0.018);
      if (truck.x > hills.end) sell();
      else if (flipped > 0.8) lose("The truck rolled over.");
      else if (aboard() < need()) lose(`The market wanted ${need()} pumpkins, and only ${aboard()} are left.`);
      else if (time <= 0) lose("The market has closed for the day.");
    }
    for (const d of dust) d.t += dt * 1.8;
    dust = dust.filter((d) => d.t < 1);
    const k = Math.min(1, dt * 5);
    cam.x += (truck.x + truck.vx * 0.25 - cam.x) * k; cam.y += (truck.y - cam.y) * k * 0.7;
  }

  function sell() {
    const n = aboard(), extra = Math.floor(Math.max(0, time) / 3), full = n === LOAD;
    score += n + extra + (full ? 5 : 0);
    state = "sold"; gas = 0;
    kit.levelDone();
    kit.hud(score, `Trip ${stage}`);
    kit.burst(kit.W * 0.5, kit.H * 0.45, "#ff8a2b", 40);
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => kit.tone(f, 0.3, "triangle", 0.11), i * 90));
    kit.show(full ? "Not one lost" : `${n} of ${LOAD} sold`, `${n} for the pumpkins, ${extra} for being quick${full ? ", 5 for a full load" : ""}.`, `Tap to start trip ${stage + 1}`);
  }
  function lose(text) { state = "over"; gas = 0; kit.end(score, text); }

  /* ---------- drawing ---------- */
  const zoom = () => Math.max(0.72, Math.min(1.25, kit.W / 620));
  const screen = (x, y) => [kit.W * 0.42 + (x - cam.x) * zoom(), kit.H * 0.6 + (y - cam.y) * zoom()];

  function pumpkin(ctx, x, y, r, turn) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
    ctx.fillStyle = "#e8701a"; kit.circle(0, 0, r); ctx.fill();
    ctx.fillStyle = "#ff9a3c"; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.96, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#ffb35c"; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.24, r * 0.92, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#4c8a3a"; ctx.fillRect(-r * 0.14, -r * 1.3, r * 0.28, r * 0.42);
    ctx.restore();
  }

  function draw(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#ffb066"); sky.addColorStop(0.7, "#ffe7b0"); sky.addColorStop(1, "#ffe7b0");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#fff3cf"; kit.circle(kit.W * 0.74, kit.H * 0.27, 44); ctx.fill();
    const z = zoom();
    for (const [h, tall, slow, color] of [[0.6, 90, 0.08, "#f3b27c"], [0.68, 60, 0.18, "#dd8d5c"], [0.76, 46, 0.32, "#bf6b43"]]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, kit.H);
      for (let x = 0; x <= kit.W + 24; x += 24) { const w = x + cam.x * slow; ctx.lineTo(x, kit.H * h - Math.sin(w / 140 + h * 20) * tall * 0.5 - Math.sin(w / 61) * tall * 0.2); }
      ctx.lineTo(kit.W + 24, kit.H); ctx.fill();
    }
    // Time left and the way to the market
    const px = kit.px, bw = Math.min(200 * px, kit.W - 240 * px), bx = (kit.W - bw) / 2, by = 24 * px;
    if (state !== "ready") {
      ctx.fillStyle = "#4a231244"; ctx.beginPath(); ctx.roundRect(bx, by, bw, 9 * px, 5 * px); ctx.roundRect(bx, by + 18 * px, bw, 5 * px, 3 * px); ctx.fill();
      ctx.fillStyle = time < 7 ? "#d8322a" : "#4a8f3c"; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(9 * px, bw * Math.max(0, time / limit)), 9 * px, 5 * px); ctx.fill();
      ctx.fillStyle = "#4a2312"; kit.circle(bx + bw * Math.max(0, Math.min(1, (truck.x - 130) / (hills.end - 130))), by + 20.5 * px, 6 * px); ctx.fill();
    }

    ctx.translate(kit.W * 0.42, kit.H * 0.6); ctx.scale(z, z); ctx.translate(-cam.x, -cam.y);
    ctx.lineCap = ctx.lineJoin = "round";
    const left = cam.x - (kit.W * 0.42) / z - 40, right = cam.x + (kit.W * 0.58) / z + 40, deep = cam.y + kit.H;
    for (let i = Math.floor(left / 230); i * 230 < right; i++) { // trees
      const x = i * 230 + ((i * 71) % 90), y = ground(x); if (x > hills.end - 100 && x < hills.end + 260) continue;
      ctx.fillStyle = "#6b3d22"; ctx.fillRect(x - 5, y - 52, 10, 56);
      ctx.fillStyle = ["#d9502b", "#eb8a2f", "#c93f3a"][((i % 3) + 3) % 3]; for (const [dx, dy, r] of [[0, -78, 30], [-22, -60, 20], [22, -60, 21]]) { kit.circle(x + dx, y + dy, r); ctx.fill(); }
    }
    const barn = hills.end + 90, by0 = ground(barn);
    ctx.fillStyle = "#c43d2f"; ctx.beginPath(); ctx.moveTo(barn - 75, by0 + 4); ctx.lineTo(barn - 75, by0 - 85); ctx.lineTo(barn, by0 - 140); ctx.lineTo(barn + 75, by0 - 85); ctx.lineTo(barn + 75, by0 + 4); ctx.fill();
    ctx.strokeStyle = "#fff3dc"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(barn - 82, by0 - 82); ctx.lineTo(barn, by0 - 142); ctx.lineTo(barn + 82, by0 - 82); ctx.stroke();
    ctx.fillStyle = "#7a2219"; ctx.fillRect(barn - 32, by0 - 62, 64, 66); ctx.lineWidth = 4; ctx.strokeRect(barn - 32, by0 - 62, 64, 66);
    ctx.fillStyle = "#fff3dc"; ctx.beginPath(); ctx.roundRect(barn - 46, by0 - 100, 92, 26, 5); ctx.fill();
    ctx.fillStyle = "#4a2312"; ctx.font = '700 17px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = "center"; ctx.fillText("MARKET", barn, by0 - 81);

    ctx.beginPath(); ctx.moveTo(left, deep);
    for (let x = left; x <= right; x += 8) ctx.lineTo(x, ground(x));
    ctx.lineTo(right, deep); ctx.fillStyle = "#8a4f2b"; ctx.fill();
    ctx.beginPath(); for (let x = left; x <= right; x += 8) x === left ? ctx.moveTo(x, ground(x) + 5) : ctx.lineTo(x, ground(x) + 5);
    ctx.strokeStyle = "#7fae45"; ctx.lineWidth = 11; ctx.stroke();
    ctx.fillStyle = "#77411f"; for (let i = Math.floor(left / 70); i * 70 < right; i++) { ctx.beginPath(); ctx.ellipse(i * 70, ground(i * 70) + 46 + ((i * 31) % 60 + 60) % 60, 13, 7, 0, 0, kit.TAU); ctx.fill(); }

    for (const d of dust) { ctx.fillStyle = `rgba(255,240,214,${0.6 * (1 - d.t)})`; kit.circle(d.x - d.t * 14, d.y - d.t * 10, 4 + d.t * 9); ctx.fill(); }
    for (const p of pumpkins) pumpkin(ctx, p.x, p.y, R + 0.8, p.turn);

    ctx.save(); ctx.translate(truck.x, truck.y); ctx.rotate(truck.turn);
    ctx.strokeStyle = "#8d5a2b"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-63, -39); ctx.lineTo(-58, -4); ctx.lineTo(4, -4); ctx.stroke();
    ctx.fillStyle = "#2f8f88"; ctx.beginPath(); ctx.roundRect(-60, -2, 119, 13, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(6, -36); ctx.quadraticCurveTo(6, -42, 12, -42); ctx.lineTo(32, -42); ctx.quadraticCurveTo(38, -42, 41, -34); ctx.lineTo(46, -17); ctx.lineTo(56, -14); ctx.quadraticCurveTo(61, -12, 61, 6); ctx.fill();
    ctx.fillStyle = "#d8f3f0"; ctx.beginPath(); ctx.moveTo(14, -18); ctx.lineTo(14, -35); ctx.lineTo(31, -35); ctx.lineTo(38, -18); ctx.fill();
    ctx.fillStyle = "#6b4a3a"; kit.circle(24, -23, 7); ctx.fill(); ctx.fillStyle = "#e9c46a"; ctx.fillRect(15, -32, 18, 4); ctx.fillRect(19, -36, 10, 5); // the driver's hat
    ctx.fillStyle = "#ffe98a"; kit.circle(58, -4, 4.5); ctx.fill();
    ctx.restore();
    for (const [ax, ay] of AXLES) {
      const [x, y] = place(ax, ay), gy = Math.min(y, ground(x) - WHEEL + 2);
      ctx.fillStyle = "#2b2430"; kit.circle(x, gy, WHEEL); ctx.fill(); ctx.fillStyle = "#e9dcc8"; kit.circle(x, gy, 7); ctx.fill();
      ctx.strokeStyle = "#2b2430"; ctx.lineWidth = 2.5; ctx.beginPath(); for (const k of [0, 1.571]) { ctx.moveTo(x - Math.cos(truck.roll + k) * 6, gy - Math.sin(truck.roll + k) * 6); ctx.lineTo(x + Math.cos(truck.roll + k) * 6, gy + Math.sin(truck.roll + k) * 6); } ctx.stroke();
    }
  }

  build();
  kit.show("Pumpkin Haul", "Drive the pumpkins to the market before it closes. Lose too many over the bumps and the trip is over.", "Hold the right side or right arrow to drive");
  kit.start();
})();
