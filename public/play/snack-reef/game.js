// Snack Reef — eat small fish, dodge big ones and grow. By Dev Neon.
(() => {
  "use strict";

  // body, belly or stripes, shape: 0 round, 1 long, 2 tall
  const KINDS = [["#ffb238", "#fff0c9", 0], ["#ff6f7d", "#ffd3cf", 1], ["#7bdc8a", "#e2ffd0", 2], ["#c58bff", "#f0dcff", 0], ["#4fd3e6", "#dcfbff", 1], ["#ff8fce", "#ffe0f2", 2]];
  const BAD = ["#40527a", "#5b4674", "#3d6470"];
  const TITLES = ["Tiddler", "Nibbler", "Swimmer", "Hunter", "Reef boss", "Sea legend"];
  let state = "ready", me, fish, bubbles, stars, score = 0, lives = 3, safe = 0, power = 0, aim = null, clock = 0, rank = 0, wait = 0, combo = 0, comboLeft = 0;
  const keys = {};

  const kit = Arcade({
    id: "snack-reef",
    label: "Snack Reef fish game. Steer with the mouse, a finger or the arrow keys. Eat smaller fish and avoid bigger ones.",
    update, draw, press, move, key, resize: () => {},
  });
  const between = (a, b) => a + Math.random() * (b - a);
  // The camera moves back as the player grows, so the size on screen changes only a little.
  const zoom = () => (Math.min(kit.W, kit.H * 1.1) / 460) * (20 / me.r) ** 0.82 * 1.15;

  function start() {
    me = { x: 0, y: 0, vx: 0, vy: 0, r: 16, face: 1, bite: 0, tail: 0 };
    fish = []; stars = []; score = rank = combo = comboLeft = power = 0; lives = 3; safe = 2; aim = null; wait = 0;
    bubbles = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), s: between(0.4, 1) }));
    for (let i = 0; i < 16; i++) spawn(true);
    state = "play";
    kit.hide();
    status();
  }
  const status = () => kit.hud(score, `${TITLES[rank]}  ${"♥".repeat(lives)}`);

  function spawn(first) {
    const z = zoom(), w = kit.W / z / 2, h = kit.H / z / 2, side = Math.random() < 0.5 ? -1 : 1, hard = Math.min(1, score / 900);
    const big = !first && Math.random() < 0.26 + hard * 0.2;
    // A size is always clearly smaller or clearly bigger than the player, never a guess.
    const size = big ? between(1.35, 2.1 + hard) : between(0.38, 0.78);
    const f = {
      r: me.r * size, x: me.x + side * (first ? between(w * 0.35, w) : w + me.r * 4), y: me.y + between(-h, h),
      vx: -side * between(36, 78) * (big ? 0.95 : 1), wave: Math.random() * 6, kind: Math.floor(Math.random() * KINDS.length), bad: Math.floor(Math.random() * 3), tail: Math.random() * 6, face: -side,
    };
    fish.push(f);
  }

  function press(x, y) { if (state !== "play") return start(); if (x !== undefined) aim = [x, y]; }
  function move(x, y) { aim = [x, y]; }
  function key(code, down) { if (!code) { for (const k in keys) keys[k] = false; return; } keys[code] = down; if (down) aim = null; }

  function update(dt) {
    clock += dt;
    if (state === "ready") return;
    const z = zoom(), pace = 1 / z;
    if (state === "play") {
      let dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
      if (aim && !dx && !dy) { dx = (aim[0] - kit.W / 2) / 70; dy = (aim[1] - kit.H / 2) / 70; }
      const d = Math.hypot(dx, dy), k = d > 1 ? 1 / d : 1, top = (power > 0 ? 250 : 205) * pace, soft = Math.min(1, dt * 7);
      me.vx += (dx * k * top - me.vx) * soft; me.vy += (dy * k * top - me.vy) * soft;
      me.x += me.vx * dt; me.y += me.vy * dt; me.tail += dt * (6 + Math.hypot(me.vx, me.vy) * z * 0.06);
      if (Math.abs(me.vx) > 8 * pace) me.face = Math.sign(me.vx);
      safe -= dt; power -= dt; me.bite = Math.max(0, me.bite - dt * 4); comboLeft -= dt; if (comboLeft <= 0) combo = 0;
      if ((wait -= dt) <= 0) { wait = 0.24; if (fish.length < 26) spawn(false); }
      if (!stars.length && Math.random() < dt / 16) stars.push({ x: me.x + (Math.random() < 0.5 ? -1 : 1) * kit.W / z * 0.4, y: me.y + between(-0.35, 0.35) * kit.H / z, t: 11 });
    }
    for (const f of fish) {
      f.wave += dt * 1.6; f.tail += dt * 9;
      const dx = me.x - f.x, dy = me.y - f.y, d = Math.hypot(dx, dy) || 1, near = d < 190 * pace + f.r, bigger = f.r > me.r;
      let vy = Math.sin(f.wave) * 14 * pace;
      let vx = f.vx * pace;
      if (near && state === "play") {
        const chase = bigger && power <= 0 && safe <= 0 ? 88 : bigger && power > 0 ? -120 : bigger ? 0 : -74;
        if (chase) { vx = (dx / d) * chase * pace; vy = (dy / d) * chase * pace; f.vx = Math.sign(vx || 1) * Math.abs(f.vx); }
      }
      f.x += vx * dt; f.y += vy * dt; if (Math.abs(vx) > 4 * pace) f.face = Math.sign(vx);
      if (state !== "play" || d > (f.r + me.r) * 0.86) continue;
      if (!bigger || power > 0) eat(f);
      else if (safe <= 0) hurt(f);
    }
    const w = kit.W / z, h = kit.H / z;
    fish = fish.filter((f) => !f.gone && Math.abs(f.x - me.x) < w * 0.5 + me.r * 9 + f.r && Math.abs(f.y - me.y) < h * 0.95);
    for (const s of stars) {
      s.t -= dt;
      if (state === "play" && Math.hypot(s.x - me.x, s.y - me.y) < me.r + 18 * pace) {
        s.t = 0; power = 6; kit.label(kit.W / 2, kit.H / 2 - 60, "Eat anything!");
        [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => kit.tone(n, 0.2, "triangle", 0.11), i * 70));
      }
    }
    stars = stars.filter((s) => s.t > 0);
    for (const b of bubbles) { b.y -= dt * 0.07 * b.s; if (b.y < -0.05) b.y = 1.05; }
  }

  function eat(f) {
    f.gone = true; me.bite = 1;
    combo++; comboLeft = 1.6;
    const gain = Math.max(1, Math.round((f.r / me.r) * 6)) + Math.min(combo - 1, 5);
    score += gain;
    me.r += (f.r / me.r) * 0.55 * (20 / (me.r + 10));
    kit.label(kit.W / 2, kit.H / 2 - 34, `+${gain}`);
    const note = 360 * 2 ** (Math.min(combo, 12) / 12);
    kit.tone(note, 0.1, "square", 0.045, note * 1.6);
    kit.burst(kit.W / 2 + me.face * 16, kit.H / 2, KINDS[f.kind][0], 9);
    const now = [0, 60, 180, 400, 800, 1500].filter((n) => score >= n).length - 1;
    if (now > rank) { rank = now; kit.label(kit.W / 2, kit.H / 2 - 74, `You are a ${TITLES[rank]}`); kit.tone(523, 0.4, "triangle", 0.12, 1046); }
    status();
  }

  function hurt(f) {
    lives--; safe = 2.4; combo = 0;
    const d = Math.hypot(me.x - f.x, me.y - f.y) || 1, pace = 1 / zoom();
    me.vx = ((me.x - f.x) / d) * 520 * pace; me.vy = ((me.y - f.y) / d) * 520 * pace;
    kit.tone(240, 0.35, "sawtooth", 0.09, 80);
    kit.burst(kit.W / 2, kit.H / 2, "#ffffff", 22);
    status();
    if (lives <= 0) { state = "over"; kit.end(score, `A bigger fish had you for lunch. You were a ${TITLES[rank]}.`); }
  }

  function drawFish(ctx, x, y, r, kind, face, tail, danger, bite, bad, gold) {
    const [body, belly, form] = danger ? [BAD[bad], "#a9b7cf", 1] : KINDS[kind], c = gold ? `hsl(${(clock * 260) % 360} 90% 62%)` : body;
    const long = [1.12, 1.36, 0.98][form], tall = [0.86, 0.72, 1.02][form], wag = Math.sin(tail) * 0.35;
    ctx.save(); ctx.translate(x, y); ctx.scale(face * r, r);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-long * 0.72, 0); ctx.lineTo(-long - 0.55, -0.62 + wag); ctx.quadraticCurveTo(-long - 0.2, wag, -long - 0.55, 0.62 + wag); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-0.55, -tall * 0.7); ctx.quadraticCurveTo(-0.1, -tall - (danger ? 0.72 : 0.42), 0.42, -tall * 0.75); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, long, tall, 0, 0, kit.TAU); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = belly; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(0.12, tall * 0.85, long * 0.95, tall * 0.6, 0, 0, kit.TAU); ctx.fill();
    if (!danger) { ctx.globalAlpha = 0.5; ctx.fillRect(-0.5, -1.2, 0.2, 2.4); ctx.fillRect(-0.08, -1.2, 0.16, 2.4); }
    ctx.restore();
    const open = Math.max(bite, danger ? 0.35 : 0);
    if (danger) {
      ctx.fillStyle = "#2a1326"; ctx.beginPath(); ctx.moveTo(long * 0.3, 0.2); ctx.lineTo(long * 0.99, 0.02); ctx.lineTo(long * 0.86, 0.42); ctx.fill();
      ctx.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { const q = long * (0.44 + i * 0.14); ctx.beginPath(); ctx.moveTo(q, 0.17 - i * 0.045); ctx.lineTo(q + 0.13, 0.13 - i * 0.045); ctx.lineTo(q + 0.07, 0.31 - i * 0.03); ctx.fill(); }
    } else if (open > 0) { ctx.fillStyle = "#6b2333"; ctx.beginPath(); ctx.ellipse(long * 0.86, 0.2, 0.2 * open + 0.05, 0.26 * open + 0.05, 0, 0, kit.TAU); ctx.fill(); }
    else { ctx.strokeStyle = "#5a2436"; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(long * 0.72, 0.14, 0.18, 0.2, 1.7); ctx.stroke(); }
    ctx.fillStyle = "#fff"; kit.circle(long * 0.5, -0.24, danger ? 0.2 : 0.27); ctx.fill();
    ctx.fillStyle = "#17202e"; kit.circle(long * 0.56, -0.23, danger ? 0.1 : 0.15); ctx.fill();
    if (danger) { ctx.strokeStyle = "#17202e"; ctx.lineWidth = 0.11; ctx.beginPath(); ctx.moveTo(long * 0.28, -0.55); ctx.lineTo(long * 0.72, -0.36); ctx.stroke(); }
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-0.12, 0.26, 0.32, 0.17, 0.5 + wag * 0.6, 0, kit.TAU); ctx.fill();
    ctx.restore();
  }

  function draw(ctx) {
    const sea = ctx.createLinearGradient(0, 0, 0, kit.H);
    sea.addColorStop(0, "#39c0dd"); sea.addColorStop(0.55, "#1b86bd"); sea.addColorStop(1, "#0f4f8a");
    ctx.fillStyle = sea; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#ffffff12";
    for (let i = 0; i < 5; i++) { const x = kit.W * (0.1 + i * 0.22) + Math.sin(clock * 0.4 + i) * 26; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 54, 0); ctx.lineTo(x - 40, kit.H); ctx.lineTo(x - 170, kit.H); ctx.fill(); }
    // Coral slides past slowly as you swim
    const far = me.x * zoom();
    for (const [slow, base, color, size] of [[0.12, 0.92, "#12659c", 1.25], [0.26, 0.99, "#0c4a7c", 1]]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, kit.H);
      for (let x = 0; x <= kit.W + 20; x += 20) { const w = x + far * slow; ctx.lineTo(x, kit.H * base - 24 - Math.sin(w / 90) * 16 - Math.sin(w / 37) * 7); }
      ctx.lineTo(kit.W + 20, kit.H); ctx.fill();
      ctx.lineCap = "round"; ctx.strokeStyle = color; ctx.lineWidth = 10 * size;
      const gap = 150, off = ((far * slow) % gap + gap) % gap;
      for (let x = -off; x < kit.W + gap; x += gap) { const y = kit.H * base - 20, n = Math.round((x + far * slow) / gap); for (const [a, l] of [[-0.5, 58], [0, 86], [0.45, 62]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + a * 26, y - l * 0.5, x + a * 78 + Math.sin(clock + n) * 4, y - l * size); ctx.stroke(); } }
    }
    ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 1.5;
    for (const b of bubbles) { kit.circle((((b.x * kit.W - far * 0.5 * b.s) % kit.W) + kit.W) % kit.W + Math.sin(clock * 2 + b.x * 9) * 4, b.y * kit.H, 2 + b.s * 4); ctx.stroke(); }

    const z = zoom(), sx = (x) => kit.W / 2 + (x - me.x) * z, sy = (y) => kit.H / 2 + (y - me.y) * z;
    for (const s of stars) {
      const x = sx(s.x), y = sy(s.y) + Math.sin(clock * 3) * 5; kit.glow(x, y, 40, "255,230,110", 0.8);
      ctx.fillStyle = "#ffe066"; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * kit.TAU - Math.PI / 2 + clock, q = i % 2 ? 8 : 18; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill();
    }
    for (const f of [...fish].sort((a, b) => a.r - b.r)) drawFish(ctx, sx(f.x), sy(f.y), f.r * z, f.kind, f.face, f.tail, f.r > me.r, 0, f.bad, false);
    if (state === "over") return;
    if (safe > 0 && state === "play" && Math.floor(clock * 10) % 2) ctx.globalAlpha = 0.45;
    if (power > 0) kit.glow(kit.W / 2, kit.H / 2, me.r * z * 2.4, "255,235,130", 0.7);
    drawFish(ctx, kit.W / 2, kit.H / 2, me.r * z, 0, me.face, me.tail, false, me.bite, 0, power > 0);
    ctx.globalAlpha = 1;
    if (state === "play" && score < 12) { ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); kit.circle(kit.W / 2, kit.H / 2, me.r * z * 1.9); ctx.stroke(); ctx.setLineDash([]); }
  }

  start();
  state = "ready";
  kit.show("Snack Reef", "Eat the bright fish that are smaller than you. Stay away from the dark ones with teeth. Grow as big as you can.", "Tap to dive in");
  kit.start();
})();
