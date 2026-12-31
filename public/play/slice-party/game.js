// Slice Party — swipe through the flying fruit and leave the cactus alone. By Dev Neon.
(() => {
  "use strict";
  const GRAVITY = 640, SIZES = [21, 23, 26, 31, 29, 33, 32, 35, 39, 46];

  let state = "ready", things = [], halves = [], trail = [], splats = [], score = 0, lives = 3, wait = 0, wave = 0, clock = 0, cut = 0, cutLeft = 0, last = null, flash = 0;

  const kit = Arcade({
    id: "slice-party",
    label: "Slice Party. Hold and swipe with a finger or the mouse to slice the fruit. Do not touch the cactus.",
    update, draw, press, move, release: () => { last = null; combo(); },
    resize: () => { if (state === "ready") pose(); },
  });

  function start() {
    things = []; halves = []; trail = []; splats = []; score = wave = cut = cutLeft = flash = 0; lives = 3; wait = 0.4; last = null;
    state = "play"; kit.hide(); kit.hud(0);
  }
  function toss(delay, cactus) {
    const wide = Math.min(kit.W, 640), x = kit.W / 2 + (Math.random() - 0.5) * (wide - 110);
    const kind = Math.floor(Math.random() * 10), rise = kit.H * (0.55 + Math.random() * 0.25);
    things.push({ x, y: kit.H + 50, vx: (kit.W / 2 - x) * (0.15 + Math.random() * 0.35), vy: -Math.sqrt(2 * GRAVITY * rise), kind, r: cactus ? 30 : SIZES[kind], a: 0, spin: (Math.random() - 0.5) * 4, delay, cactus });
  }
  function throwWave() {
    wave++;
    const n = wave < 4 ? 1 : 1 + Math.floor(Math.random() * Math.min(4, 1 + wave / 6)), gap = Math.random() < 0.4 ? 0.05 : 0.22;
    for (let i = 0; i < n; i++) toss(i * gap, false);
    if (wave > 5 && Math.random() < Math.min(0.5, 0.2 + wave * 0.008)) toss(Math.random() * 0.4, true);
    wait = Math.max(0.85, 1.75 - wave * 0.022) + n * 0.12;
  }

  function combo() {
    if (cut >= 3 && state === "play") { score += cut; kit.hud(score); kit.label(kit.W / 2, kit.H * 0.36, `${cut} in one go! +${cut}`); Cozy.chime(kit, [659, 784, 988, 1175]); }
    cut = 0;
  }
  function slice(t, angle) {
    t.hit = true;
    if (t.cactus) {
      flash = 1; kit.burst(t.x, t.y, "#6cc05a", 20); kit.tone(140, 0.35, "sawtooth", 0.1, 60); kit.label(t.x, t.y - 34, "Ouch!");
      return lose("That cactus was spiky.");
    }
    const color = Fruit.KINDS[t.kind].color; cut++; cutLeft = 0.35; score++; kit.hud(score);
    for (const s of [-1, 1]) halves.push({ ...t, side: s, cutAt: angle - t.a, vx: t.vx - Math.sin(angle) * s * 95, vy: t.vy * 0.5 + Math.cos(angle) * s * 95, spin: s * 2.5 });
    splats.push({ x: t.x, y: t.y, color, r: t.r * 1.25, life: 1, seed: Math.random() * 6 });
    kit.burst(t.x, t.y, color, 16); kit.tone(700 + cut * 90, 0.09, "triangle", 0.12, 320);
  }
  function lose(why) { lives--; if (lives < 1 && state === "play") { state = "over"; last = null; kit.end(score, why); } }

  function press(x, y) { if (state !== "play") start(); last = x === undefined ? null : [x, y]; }
  function move(x, y, held) {
    if (state !== "play" || !held || !last) return;
    const [ax, ay] = last, dx = x - ax, dy = y - ay, len = dx * dx + dy * dy;
    if (len < 9) return;
    for (const t of things) {
      if (t.hit || t.delay > 0 || state !== "play") continue;
      const q = Math.max(0, Math.min(1, ((t.x - ax) * dx + (t.y - ay) * dy) / len)), ex = ax + dx * q - t.x, ey = ay + dy * q - t.y, reach = t.cactus ? t.r * 0.8 : t.r + 7;
      if (ex * ex + ey * ey < reach * reach) slice(t, Math.atan2(dy, dx));
    }
    last = [x, y]; trail.push({ x, y, ax, ay, life: 1 });
  }

  function update(dt) {
    clock += dt; flash = Math.max(0, flash - dt * 2.5);
    for (const t of trail) t.life -= dt * 6;
    trail = trail.filter((t) => t.life > 0);
    for (const s of splats) s.life -= dt * 0.7;
    splats = splats.filter((s) => s.life > 0);
    for (const t of [...things, ...halves]) { if (t.delay > 0) { t.delay -= dt; continue; } t.vy += GRAVITY * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.spin * dt; }
    halves = halves.filter((t) => t.y < kit.H + 90);
    if (state === "play") {
      cutLeft -= dt; if (cut && cutLeft <= 0) combo();
      for (const t of things) if (!t.hit && !t.cactus && t.vy > 0 && t.y > kit.H + 55 && state === "play") {
        t.hit = true; kit.tone(200, 0.2, "sine", 0.1, 110); kit.label(Math.max(40, Math.min(kit.W - 40, t.x)), kit.H - 26, "Missed"); lose("Three misses and the party is over.");
      }
      if ((wait -= dt) <= 0) throwWave();
    }
    things = things.filter((t) => !t.hit && t.y < kit.H + 90);
  }

  function cactus(ctx, t) {
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a * 0.4);
    ctx.fillStyle = "#c8643c"; Toon.box(ctx, -17, 14, 34, 19, 5); ctx.fill(); ctx.fillStyle = "#e08252"; Toon.box(ctx, -20, 11, 40, 9, 4); ctx.fill();
    ctx.strokeStyle = "#3f8f45"; ctx.lineWidth = 11; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(-25, -4); ctx.lineTo(-25, -15); ctx.moveTo(13, -9); ctx.lineTo(25, -9); ctx.lineTo(25, -21); ctx.stroke();
    ctx.fillStyle = "#3f8f45"; Toon.box(ctx, -16, -34, 32, 46, 16); ctx.fill(); ctx.fillStyle = "#58ad58"; Toon.box(ctx, -13, -32, 26, 44, 13); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); for (const [x, y] of [[-9, -24], [8, -26], [0, -30], [-10, 6], [10, 5], [0, 8], [-25, -14], [25, -19]]) { ctx.moveTo(x - 3, y - 2); ctx.lineTo(x + 3, y + 2); ctx.moveTo(x + 3, y - 2); ctx.lineTo(x - 3, y + 2); } ctx.stroke();
    Toon.face(ctx, 0, -11, 15, 1); ctx.restore();
    ctx.strokeStyle = "#ff3b3b"; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); kit.circle(t.x, t.y, 43); ctx.stroke(); ctx.setLineDash([]);
  }
  function half(ctx, t) {
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a + t.cutAt);
    ctx.beginPath(); ctx.rect(-t.r * 1.5, t.side < 0 ? -t.r * 1.5 : 0, t.r * 3, t.r * 1.5); ctx.clip();
    Fruit.draw(ctx, t.kind, 0, 0, t.r, -t.cutAt, 2);
    const melon = t.kind === 9; ctx.fillStyle = "#fff6e0"; ctx.beginPath(); ctx.ellipse(0, 0, t.r * 0.96, t.r * 0.3, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = melon ? "#ff5a66" : Fruit.KINDS[t.kind].color; ctx.beginPath(); ctx.ellipse(0, 0, t.r * 0.84, t.r * 0.22, 0, 0, kit.TAU); ctx.fill();
    ctx.restore();
  }

  function draw(ctx) {
    const w = kit.W, h = kit.H;
    Toon.sky(ctx, w, h, "#b8764a", "#8d5232");
    for (let x = 0, i = 0; x < w; x += 92, i++) { ctx.fillStyle = i % 2 ? "#ffffff0c" : "#0000000d"; ctx.fillRect(x, 0, 92, h); ctx.fillStyle = "#5f331d55"; ctx.fillRect(x, 0, 3, h); }
    for (const s of splats) { ctx.globalAlpha = s.life * 0.45; ctx.fillStyle = s.color; Toon.dot(ctx, s.x, s.y, s.r); for (let i = 0; i < 7; i++) Toon.dot(ctx, s.x + Math.cos(s.seed + i * 0.9) * s.r * 1.25, s.y + Math.sin(s.seed + i * 0.9) * s.r * 1.25, s.r * (0.14 + (i % 3) * 0.09)); }
    ctx.globalAlpha = 1;
    for (const t of halves) half(ctx, t);
    for (const t of things) if (!(t.delay > 0) || state === "ready") { if (t.cactus) cactus(ctx, t); else Fruit.draw(ctx, t.kind, t.x, t.y, t.r, t.a); }
    ctx.lineCap = "round"; for (const [wide, color] of [[13, "#ffffff55"], [6, "#ffffff"]]) for (const t of trail) { ctx.strokeStyle = color; ctx.lineWidth = wide * t.life; ctx.beginPath(); ctx.moveTo(t.ax, t.ay); ctx.lineTo(t.x, t.y); ctx.stroke(); }
    if (flash) { ctx.fillStyle = `rgba(255,60,60,${flash * 0.35})`; ctx.fillRect(0, 0, w, h); }
    Toon.hearts(ctx, kit, lives, 3);
  }

  function pose() {
    things = [[9, 0.32, 0.44], [3, 0.68, 0.34], [7, 0.62, 0.6], [2, 0.3, 0.24]].map(([kind, x, y]) => ({ kind, x: kit.W * x, y: kit.H * y, r: SIZES[kind], vx: 0, vy: 0, a: 0, spin: 0, delay: 1e9 }));
  }
  kit.show("Slice Party", "Hold and swipe to slice the fruit. Three misses end the party. Do not touch the cactus.", "Tap to start");
  kit.hud(0);
  kit.start();
})();
