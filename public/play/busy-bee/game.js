// Busy Bee — tap to flap, fly between the flowers and collect honey. By Dev Neon.
(() => {
  "use strict";
  const GAP_X = 235, STEM = 26, HEAD = 40, GRAVITY = 1150, FLAP = -365, R = 15;
  const PETALS = ["#ff7fa8", "#ffb03d", "#b18cf5", "#ff6b5e", "#ffffff"];

  let state = "ready", bee, gates = [], score = 0, speed = 135, far = 0, clock = 0, made = 0, lastMid = 0, combo = 0;

  const kit = Arcade({
    id: "busy-bee",
    label: "Busy Bee. Tap, click or press Space to flap. Fly between the flowers.",
    update, draw, press, key: (code, down) => { if (code === "ArrowUp" && down && state !== "over") press(); },
  });
  const ground = () => kit.H - 56, beeX = () => Math.min(kit.W * 0.3, 260);
  const gap = () => Math.max(158, 212 - made * 1.6);

  function gate(x) {
    const g = gap(), low = 90 * kit.px + g / 2, high = ground() - 70 - g / 2;
    // Never far from the last one, so every gap can be reached.
    const mid = Math.max(low, Math.min(high, lastMid + (Math.random() * 2 - 1) * 165));
    lastMid = mid; made++;
    gates.push({ x, mid, gap: g, color: PETALS[made % PETALS.length], honey: made % 2 === 0 ? (Math.random() - 0.5) * g * 0.45 : null, passed: false });
  }
  function start() {
    bee = { y: kit.H * 0.42, v: FLAP * 0.8, turn: 0, flap: 0 };
    gates = []; score = made = combo = 0; speed = 135; lastMid = kit.H * 0.42;
    for (let x = beeX() + 330; x < kit.W + GAP_X * 2; x += GAP_X) gate(x);
    state = "play"; kit.hide(); kit.hud(0);
  }
  function press() {
    if (state !== "play") return start();
    bee.v = FLAP; bee.flap = 1; kit.tone(330, 0.08, "triangle", 0.08, 470);
  }

  function update(dt) {
    clock += dt;
    if (state === "ready") { bee.y = kit.H * 0.42 + Math.sin(clock * 3) * 9; far += 60 * dt; return; }
    if (state === "over") { if (bee.y < ground() - R) { bee.v += GRAVITY * dt; bee.y += bee.v * dt; bee.turn += dt * 6; } return; }
    speed = Math.min(205, 135 + made * 0.9); far += speed * dt;
    bee.v += GRAVITY * dt; bee.y += bee.v * dt; bee.flap = Math.max(0, bee.flap - dt * 4);
    if (bee.y < R) { bee.y = R; bee.v = 0; }
    bee.turn = Math.max(-0.45, Math.min(0.8, bee.v / 700));
    const x = beeX();
    for (const g of gates) {
      g.x -= speed * dt;
      if (g.honey !== null && Math.abs(g.x - x) < 26 && Math.abs(g.mid + g.honey - bee.y) < 30) {
        g.honey = null; score += 2; kit.hud(score); kit.label(x, bee.y - 26, "+2 honey"); kit.burst(x, bee.y, "#ffc21f", 12); Cozy.chime(kit, [784, 1046]);
      }
      if (!g.passed && g.x < x - 10) { g.passed = true; score++; kit.hud(score); kit.tone(620, 0.1, "sine", 0.09, 820); }
      const dy = Math.abs(bee.y - g.mid), dx = Math.abs(g.x - x);
      if (dx < STEM / 2 + R - 4 && dy > g.gap / 2 - R + 4 || dx < HEAD * 0.8 && dy > g.gap / 2 - R + 5 && dy < g.gap / 2 + 30) return crash("You bumped into a flower.");
    }
    gates = gates.filter((g) => g.x > -80);
    const last = gates[gates.length - 1]; if (last.x < kit.W + GAP_X) gate(last.x + GAP_X);
    if (bee.y > ground() - R) crash("You landed in the grass.");
  }
  function crash(why) { state = "over"; kit.burst(beeX(), bee.y, "#ffd23f", 18); kit.end(score, why); }

  // A flower with its middle at the mouth of the gap. side: -1 hangs from the top, 1 grows from the ground
  function flower(ctx, g, side) {
    const y = g.mid + (side * g.gap) / 2, end = side < 0 ? -20 : ground() + 10;
    ctx.fillStyle = "#3d9a4a"; ctx.fillRect(g.x - STEM / 2, Math.min(y, end), STEM, Math.abs(end - y));
    ctx.fillStyle = "#62c065"; ctx.fillRect(g.x - STEM / 2 + 5, Math.min(y, end), 7, Math.abs(end - y));
    ctx.fillStyle = "#3d9a4a";
    for (let q = y + side * 78, s = 1; side < 0 ? q > 0 : q < ground() - 14; q += side * 66, s = -s) { ctx.save(); ctx.translate(g.x + s * 12, q); ctx.rotate(s * -0.4); ctx.beginPath(); ctx.ellipse(s * 17, 0, 20, 9, 0, 0, kit.TAU); ctx.fill(); ctx.restore(); }
    const cy = y + side * 17;
    ctx.fillStyle = "#0000001e"; ctx.beginPath(); ctx.ellipse(g.x, cy + 4, HEAD, 21, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = g.color; for (let i = 0; i < 8; i++) { const a = (i / 8) * kit.TAU; ctx.beginPath(); ctx.ellipse(g.x + Math.cos(a) * 23, cy + Math.sin(a) * 9, 16, 10, 0, 0, kit.TAU); ctx.fill(); }
    ctx.fillStyle = "#ffcf3d"; ctx.beginPath(); ctx.ellipse(g.x, cy, 17, 11, 0, 0, kit.TAU); ctx.fill();
  }
  function drawBee(ctx, x, y, turn) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
    const wing = Math.sin(clock * 38) * 0.35 - bee.flap * 0.4;
    ctx.fillStyle = "#ffffffc8"; for (const s of [0, 1]) { ctx.save(); ctx.translate(-3 - s * 7, -11); ctx.rotate(-0.5 - s * 0.4 + wing); ctx.beginPath(); ctx.ellipse(0, -10, 7, 13, 0, 0, kit.TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#3b2a18"; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(-27, 0); ctx.lineTo(-18, 4); ctx.fill();
    ctx.fillStyle = "#e5a40f"; ctx.beginPath(); ctx.ellipse(0, 0, 21, 16, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.ellipse(0, -1, 19.5, 14.5, 0, 0, kit.TAU); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = "#3b2a18"; ctx.fillRect(-13, -20, 6, 40); ctx.fillRect(-3, -20, 5, 40); ctx.restore();
    ctx.strokeStyle = "#3b2a18"; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(10, -13); ctx.quadraticCurveTo(12, -22, 18, -22); ctx.stroke(); ctx.fillStyle = "#3b2a18"; Toon.dot(ctx, 18, -22, 2.5);
    Toon.face(ctx, 11, -1, 9.5, state === "over" ? 1 : 0);
    ctx.restore();
  }
  function drop(ctx, x, y) { ctx.fillStyle = "#f5a800"; ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.quadraticCurveTo(x + 13, y + 1, x + 9, y + 7); ctx.quadraticCurveTo(x, y + 16, x - 9, y + 7); ctx.quadraticCurveTo(x - 13, y + 1, x, y - 15); ctx.fill(); ctx.fillStyle = "#ffffff99"; Toon.dot(ctx, x - 3, y + 3, 3); }

  function draw(ctx) {
    const w = kit.W, h = kit.H, g0 = ground();
    Toon.sky(ctx, w, h, "#5bbdf0", "#d8f4ff");
    for (let i = 0; i < Math.ceil(w / 210) + 1; i++) { const span = (Math.ceil(w / 210) + 1) * 210; Toon.cloud(ctx, ((i * 210 - far * 0.18) % span + span) % span - 60, 110 + (i * 83) % (h * 0.35), 44, "#ffffffc0"); }
    Toon.hills(ctx, w, h, g0 - 30, 90, "#a9dfae", far * 0.3); Toon.hills(ctx, w, h, g0, 50, "#83cf7f", far * 0.6);
    for (const g of gates) { flower(ctx, g, -1); flower(ctx, g, 1); if (g.honey !== null) drop(ctx, g.x, g.mid + g.honey + Math.sin(clock * 4) * 2); }
    ctx.fillStyle = "#5cb450"; ctx.fillRect(0, g0, w, h); ctx.fillStyle = "#77cc62"; ctx.fillRect(0, g0, w, 9);
    ctx.fillStyle = "#4a9c42"; for (let x = -(far % 34); x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, g0 + 26); ctx.lineTo(x + 5, g0 + 13); ctx.lineTo(x + 10, g0 + 26); ctx.fill(); }
    drawBee(ctx, beeX(), bee.y, bee.turn);
  }

  bee = { y: 270, v: 0, turn: 0, flap: 0 };
  kit.show("Busy Bee", "Tap to flap your wings. Fly between the flowers and collect the honey.", "Tap to start");
  kit.hud(0);
  kit.start();
})();
