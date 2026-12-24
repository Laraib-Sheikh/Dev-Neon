// Ribbit Swing — swing from lantern to lantern by the tongue. By Dev Neon.
(() => {
  "use strict";

  const GRAVITY = 900, WATER = 560, REACH = 265, STEP = 1 / 120, FASTEST = 640;
  let state = "ready", frog, lamps, flies, rope = null, holding = false, score = 0, eaten = 0, cam = 0, spare = 0, clock = 0, splash = 0, lastX = 0;

  const kit = Arcade({
    id: "ribbit-swing",
    label: "Ribbit Swing swinging game. Hold Space, the mouse or a finger to grab a lantern, let go to fly.",
    update, draw, press, release, key, resize: () => {},
  });
  const between = (a, b) => a + Math.random() * (b - a);

  function reset() {
    lamps = [{ x: 250, y: 215, hue: 0 }];
    flies = [];
    frog = { x: 60, y: WATER - 56, vx: 0, vy: 0, turn: 0, passed: 0 };
    rope = null; holding = false; score = eaten = cam = spare = splash = 0; lastX = 0;
    grow();
    kit.hud(0);
  }

  function grow() {
    while (lamps[lamps.length - 1].x < cam + kit.W + 500) {
      const last = lamps[lamps.length - 1], hard = Math.min(1, lamps.length / 70);
      const x = last.x + between(165, 200 + hard * 62), y = Math.max(140, Math.min(300, last.y + between(-55, 55)));
      lamps.push({ x, y, hue: lamps.length % 4 });
      if (Math.random() < 0.6) flies.push({ x: (last.x + x) / 2 + between(-20, 20), y: Math.max(last.y, y) + between(70, 170) });
    }
  }

  // The nearest lantern ahead that the tongue can reach
  const nearest = () => lamps.reduce((best, l) => {
    const d = Math.hypot(l.x - frog.x, l.y - frog.y);
    return l.x > frog.x - 20 && d < REACH && !l.drop && (!best || d < best.d) ? { lamp: l, d } : best;
  }, null);

  function press() {
    if (state === "ready" || state === "over") {
      if (state === "over") reset();
      state = "play";
      kit.hide();
      frog.vx = 250; frog.vy = -560; // the first hop off the lily pad
      kit.tone(260, 0.2, "sine", 0.1, 520);
      return;
    }
    holding = true;
    grab();
  }
  function grab() {
    const found = nearest();
    if (!found || rope) return;
    rope = { lamp: found.lamp, held: 0, long: found.d, short: Math.max(80, found.d * 0.72) };
    kit.tone(620, 0.1, "triangle", 0.09, 880);
  }
  function release() {
    holding = false;
    if (!rope) return;
    rope = null;
    if (state === "play") { frog.vy -= 60; kit.tone(420, 0.14, "sine", 0.07, 300); }
  }
  function key(code, on) { if (code === "ArrowUp" && state === "play") { if (on && !holding) press(); else if (!on) release(); } }

  function tick() {
    if (holding && !rope && state === "play") grab(); // keep trying while held
    frog.vy += GRAVITY * STEP;
    const v = Math.hypot(frog.vx, frog.vy);
    if (v > FASTEST) { frog.vx *= FASTEST / v; frog.vy *= FASTEST / v; }
    frog.x += frog.vx * STEP;
    frog.y += frog.vy * STEP;
    for (const l of lamps) if (l.drop) { l.drop += GRAVITY * STEP; l.y = Math.min(WATER + 90, l.y + l.drop * STEP); }
    // A lantern only holds for a short while, and less the further you get.
    if (rope) { rope.held += STEP / Math.max(1.25, 2.6 - frog.passed * 0.018); rope.lamp.tired = rope.held; if (rope.held > 1) { rope.lamp.drop = 1; rope = null; kit.tone(240, 0.2, "triangle", 0.1, 120); } }
    if (rope) {
      rope.long = Math.max(rope.short, rope.long - 150 * STEP); // the tongue pulls in a little
      const dx = frog.x - rope.lamp.x, dy = frog.y - rope.lamp.y, d = Math.hypot(dx, dy) || 1;
      if (d > rope.long) {
        const nx = dx / d, ny = dy / d, out = frog.vx * nx + frog.vy * ny;
        frog.x = rope.lamp.x + nx * rope.long; frog.y = rope.lamp.y + ny * rope.long;
        if (out > 0) { frog.vx -= out * nx; frog.vy -= out * ny; }
      }
    } else frog.vx = Math.max(frog.vx, 60);
    if (frog.y < 30) { frog.y = 30; frog.vy = Math.max(0, frog.vy); }
    for (const f of flies) if (!f.got && Math.hypot(f.x - frog.x, f.y - frog.y) < 32) {
      f.got = true; eaten++;
      kit.tone(880, 0.12, "sine", 0.12, 1320);
      kit.burst(f.x - cam, f.y + shift(), "#ffe066", 10);
      kit.label(f.x - cam, f.y + shift() - 16, "+3");
    }
    while (lamps[frog.passed] && frog.x > lamps[frog.passed].x) { frog.passed++; }
    const total = frog.passed + eaten * 3;
    if (total !== score) { score = total; kit.hud(score); }
    if (frog.y > WATER - 6) {
      state = "sink"; splash = 0.9; rope = null; holding = false; lastX = frog.x;
      kit.burst(frog.x - cam, WATER + shift(), "#bfefff", 34);
      kit.tone(300, 0.4, "sine", 0.13, 70);
    }
  }

  const shift = () => (kit.H - 640) * 0.45;

  function update(dt) {
    clock += dt;
    if (state === "play") {
      spare += dt;
      while (spare >= STEP && state === "play") { spare -= STEP; tick(); }
      frog.turn += ((rope ? Math.atan2(rope.lamp.x - frog.x, frog.y - rope.lamp.y) * 0.7 : Math.max(-0.5, Math.min(0.9, frog.vy / 700))) - frog.turn) * Math.min(1, dt * 12);
    } else if (state === "sink" && (splash -= dt) <= 0) {
      state = "over";
      kit.end(score, `You passed ${frog.passed} ${frog.passed === 1 ? "lantern" : "lanterns"} and ate ${eaten} ${eaten === 1 ? "firefly" : "fireflies"}.`);
    }
    if (state === "play") cam += (Math.max(0, frog.x - kit.W * 0.34) - cam) * Math.min(1, dt * 7);
    grow();
  }

  function hills(ctx, base, tall, slow, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, kit.H);
    for (let x = 0; x <= kit.W + 24; x += 24) { const w = x + cam * slow; ctx.lineTo(x, base - Math.abs(Math.sin(w / 130)) * tall - Math.abs(Math.sin(w / 57 + 1)) * tall * 0.45); }
    ctx.lineTo(kit.W + 24, kit.H); ctx.fill();
  }

  function draw(ctx) {
    const up = shift(), sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#1b3a63"); sky.addColorStop(0.55, "#3f7f8f"); sky.addColorStop(1, "#f0b27a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#fdf1cf"; kit.circle(kit.W * 0.72, kit.H * 0.2, 34); ctx.fill();
    ctx.fillStyle = "#ffffffaa"; for (let i = 0; i < 34; i++) { kit.circle((i * 97.3) % kit.W, (i * 41.7) % (kit.H * 0.4), 0.9 + (i % 3) * 0.4); ctx.fill(); }
    hills(ctx, WATER + up + 4, 150, 0.12, "#2f6b78"); hills(ctx, WATER + up + 4, 90, 0.28, "#22535c");

    ctx.fillStyle = "#184a5e"; ctx.fillRect(0, WATER + up, kit.W, kit.H);
    ctx.fillStyle = "#f0b27a55";
    for (let i = 0; i < 26; i++) { const x = (((i * 83 - cam * 0.8) % (kit.W + 80)) + kit.W + 80) % (kit.W + 80) - 40; ctx.fillRect(x, WATER + up + 8 + ((i * 29) % 90), 22 + (i % 4) * 9, 2.4); }

    ctx.save();
    ctx.translate(-cam, up);
    ctx.lineCap = ctx.lineJoin = "round";
    for (let i = Math.floor(cam / 120) - 1; i * 120 < cam + kit.W + 120; i++) { // reeds and lily pads
      const x = i * 120 + ((i * 37) % 50), h = 44 + ((i * 53) % 40 + 40) % 40;
      ctx.strokeStyle = "#0f3a34"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, WATER + 20); ctx.quadraticCurveTo(x + 4, WATER - h / 2, x + 8 + Math.sin(clock + i) * 4, WATER - h); ctx.stroke();
      ctx.lineWidth = 11; ctx.strokeStyle = "#7a4a2b"; ctx.beginPath(); ctx.moveTo(x + 8 + Math.sin(clock + i) * 4, WATER - h); ctx.lineTo(x + 8 + Math.sin(clock + i) * 4, WATER - h - 15); ctx.stroke();
    }
    ctx.fillStyle = "#3f9f56"; ctx.beginPath(); ctx.ellipse(60, WATER - 4, 46, 12, 0, 0.1, kit.TAU - 0.25); ctx.fill();

    const goal = state === "play" && !rope ? nearest()?.lamp : null;
    for (const l of lamps) {
      if (l.x < cam - 80 || l.x > cam + kit.W + 80) continue;
      const tint = ["#ff6f61", "#ffb03a", "#ff86b0", "#8fd45a"][l.hue], sway = Math.sin(clock * 1.5 + l.x) * 3 + (l.tired > 0.45 ? Math.sin(clock * 60) * l.tired * 4 : 0);
      ctx.strokeStyle = "#10262e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l.x, -up - 10); ctx.lineTo(l.x, l.drop ? 60 : l.y - 20); ctx.stroke();
      kit.glow(l.x + sway, l.y, 66, "255,214,120", 0.55);
      ctx.fillStyle = tint; ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 21, 24, 0, 0, kit.TAU); ctx.fill();
      ctx.strokeStyle = "#fff6"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 9, 24, 0, 0, kit.TAU); ctx.stroke();
      ctx.fillStyle = "#4a2a1a"; ctx.fillRect(l.x + sway - 11, l.y - 28, 22, 7); ctx.fillRect(l.x + sway - 11, l.y + 21, 22, 6);
      if (l === goal) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); kit.circle(l.x + sway, l.y, 38); ctx.stroke(); ctx.setLineDash([]); }
    }
    for (const f of flies) if (!f.got) {
      const y = f.y + Math.sin(clock * 3 + f.x) * 5;
      kit.glow(f.x, y, 20, "255,240,120", 0.8);
      ctx.fillStyle = "#fff8c9"; kit.circle(f.x, y, 4.5); ctx.fill();
      ctx.fillStyle = "#ffffff99"; const w = Math.sin(clock * 40 + f.x) * 3; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(f.x + k * 5, y - 5, 5, 2.5 + w * 0.3, k * 0.6, 0, kit.TAU); ctx.fill(); }
    }
    if (state !== "sink" && state !== "over") drawFrog(ctx);
    else { ctx.strokeStyle = "#cdf3ff"; ctx.lineWidth = 3; ctx.globalAlpha = Math.max(0, splash); for (const k of [30, 55]) { ctx.beginPath(); ctx.ellipse(lastX, WATER + 4, k * (1.7 - splash), 9 * (1.7 - splash), 0, 0, kit.TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
    ctx.restore();
  }

  function drawFrog(ctx) {
    if (rope) {
      ctx.strokeStyle = "#ff7f96"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(frog.x, frog.y - 8); ctx.lineTo(rope.lamp.x, rope.lamp.y + 12); ctx.stroke();
      ctx.fillStyle = "#ff7f96"; kit.circle(rope.lamp.x, rope.lamp.y + 12, 8); ctx.fill();
    }
    ctx.save();
    ctx.translate(frog.x, frog.y);
    ctx.rotate(state === "ready" ? 0 : frog.turn);
    const jump = state !== "ready";
    ctx.strokeStyle = "#3d9a45"; ctx.lineWidth = 9;
    for (const k of [-1, 1]) { // back legs trail behind in the air
      ctx.beginPath(); ctx.moveTo(k * 10, 14);
      if (jump) { ctx.quadraticCurveTo(k * 20, 26, k * 9 + Math.sin(clock * 9 + k) * 3, 42); } else { ctx.quadraticCurveTo(k * 32, 14, k * 24, 34); }
      ctx.stroke();
    }
    ctx.fillStyle = "#5fc75a"; ctx.beginPath(); ctx.ellipse(0, 6, 22, 20, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#dff5b8"; ctx.beginPath(); ctx.ellipse(1, 13, 14, 12, 0, 0, kit.TAU); ctx.fill();
    for (const k of [-1, 1]) {
      ctx.fillStyle = "#5fc75a"; kit.circle(k * 12, -13, 10); ctx.fill();
      ctx.fillStyle = "#fff"; kit.circle(k * 12 + 1, -14, 7); ctx.fill();
      ctx.fillStyle = "#1b2a1e"; kit.circle(k * 12 + 3, -14, 3.6); ctx.fill();
    }
    ctx.strokeStyle = "#1f5a2b"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(2, -1, 10, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = "#ff8f7a77"; for (const k of [-1, 1]) { kit.circle(k * 16, 2, 4); ctx.fill(); }
    ctx.restore();
  }

  reset();
  kit.show("Ribbit Swing", "Hold to grab a lantern with your tongue and swing. Let go to fly to the next one, before the lantern falls. Stay out of the water.", "Tap to jump");
  kit.start();
})();
