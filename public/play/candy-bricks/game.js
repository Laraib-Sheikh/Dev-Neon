// Candy Bricks — bounce the gumball and break every candy. By Dev Neon.
(() => {
  "use strict";
  const COLS = 8, BW = 46, BH = 22, FW = COLS * BW + 12, R = 8;
  const SWEETS = [["#ff5d7d", "#ff9db0"], ["#ff9a3d", "#ffcb8f"], ["#ffd23f", "#ffeb9c"], ["#5ed08a", "#abecc3"], ["#4fb4f0", "#a8dcfb"], ["#a678ec", "#d5bdfa"]];
  // Rows of a level. Each letter is a square: "." empty, "o" candy, "x" toffee that needs two hits.
  const PLANS = [
    ["oooooooo", "oooooooo", "oooooooo"],
    ["oo.oo.oo", "oooooooo", ".oooooo.", "..oooo.."],
    ["o.o.o.o.", ".o.o.o.o", "o.o.o.o.", ".o.o.o.o", "xxxxxxxx"],
    [".oo..oo.", "oooooooo", "oooooooo", ".oxxxxo.", "..oooo..", "...oo..."],
    ["oooooooo", "x......x", "x.oooo.x", "x......x", "oooooooo"],
    ["...oo...", "..oooo..", ".oxxxxo.", "oooooooo", ".oooooo.", "..x..x.."],
    ["xoxoxoxo", "oooooooo", "oxoxoxox", "oooooooo", "xoxoxoxo"],
    ["oo....oo", "ooo..ooo", ".oxxxxo.", ".oxxxxo.", "ooo..ooo", "oo....oo"],
  ];

  let state = "ready", level = 1, score = 0, lives = 3, combo = 0, bricks = [], balls = [], gifts = [], pad = { x: 0, w: 84, wide: 0 }, wait = 0, clock = 0, clear = 0, dry = 0;
  const keys = {};

  const kit = Arcade({
    id: "candy-bricks",
    label: "Candy Bricks. Move the paddle with the mouse, a finger or the left and right arrow keys. Bounce the ball to break all candies.",
    update, draw, press, move, key,
  });
  const left = () => (kit.W - FW) / 2, top = () => 90 * kit.px, floor = () => kit.H - 66;
  const pace = () => Math.min(640, 430 + level * 15);
  const hold = (x) => { pad.x = Math.max(pad.w / 2, Math.min(FW - pad.w / 2, x)); };

  function build() {
    const plan = PLANS[(level - 1) % PLANS.length];
    bricks = [];
    plan.forEach((row, y) => [...row].forEach((s, x) => {
      if (s !== ".") bricks.push({ x: 6 + x * BW, y: 20 + y * (BH + 4), hits: s === "x" ? 2 : 1, tough: s === "x", kind: (y + level) % SWEETS.length, shake: 0 });
    }));
    gifts = []; serve();
  }
  function serve() { balls = [{ stuck: true, x: pad.x, y: 0, vx: 0, vy: 0 }]; wait = 0.9; combo = dry = 0; }
  function start() {
    level = 1; score = 0; lives = 3; clear = 0; pad.w = 84; pad.wide = 0; hold(FW / 2);
    build(); state = "play"; kit.hide(); show();
  }
  const show = () => kit.hud(score, `Level ${level}   Best ${kit.best}`);

  function launch() {
    for (const b of balls) if (b.stuck) { const a = -Math.PI / 2 + (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.25); b.stuck = false; b.vx = Math.cos(a) * pace(); b.vy = Math.sin(a) * pace(); kit.tone(500, 0.1, "triangle", 0.1, 800); }
  }
  function press(x) { if (state !== "play") start(); else if (x === undefined && !clear) launch(); if (x !== undefined) hold(x - left()); }
  function move(x) { if (state === "play") hold(x - left()); }
  function key(code, down) { if (!code) { for (const k in keys) keys[k] = false; } else keys[code] = down; }

  function crack(b) {
    b.hits--; b.shake = 1; combo++; dry = 0;
    const x = left() + b.x + BW / 2, y = top() + b.y + BH / 2;
    const note = 330 * 2 ** (Math.min(combo, 18) / 12);
    kit.tone(note, 0.12, "triangle", 0.1, note * 1.3);
    if (b.hits > 0) return;
    const gain = 10 + Math.min(combo - 1, 10);
    score += gain; show();
    kit.burst(x, y, SWEETS[b.kind][0], 10);
    if (combo > 4) kit.label(x, y, `+${gain}`);
    if (Math.random() < 0.2 && gifts.length < 2) gifts.push({ x: b.x + BW / 2, y: b.y, kind: ["wide", "balls", "balls", "heart"][Math.floor(Math.random() * 4)] });
  }

  function gift(g) {
    const x = left() + g.x, y = floor() - 24;
    if (g.kind === "wide") { pad.w = 128; pad.wide = 12; hold(pad.x); kit.label(x, y, "Wide paddle!"); }
    else if (g.kind === "heart") { if (lives < 5) { lives++; kit.label(x, y, "+1 life"); } else { score += 50; show(); kit.label(x, y, "+50"); } }
    else {
      const more = [];
      for (const b of balls) if (!b.stuck && balls.length + more.length < 9) for (const s of [-0.4, 0.4]) more.push({ ...b, vx: b.vx * Math.cos(s) - b.vy * Math.sin(s), vy: b.vx * Math.sin(s) + b.vy * Math.cos(s) });
      balls.push(...more); kit.label(x, y, "More balls!");
    }
    Cozy.chime(kit, [523, 659, 784]);
  }

  function fly(b, dt) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < R && b.vx < 0 || b.x > FW - R && b.vx > 0) { b.vx *= -1; b.x = Math.max(R, Math.min(FW - R, b.x)); }
    if (b.y < R && b.vy < 0) { b.vy *= -1; b.y = R; }
    const py = floor() - top();
    if (b.vy > 0 && b.y + R > py && b.y < py + 14 && Math.abs(b.x - pad.x) < pad.w / 2 + R) {
      let a = Math.max(-1, Math.min(1, (b.x - pad.x) / (pad.w / 2))) * 1.05;
      const v = pace(), goal = dry > 7 && bricks.find((k) => k.hits > 0);
      // The last candies are hard to reach, so after a while without a hit the ball flies straight at one.
      if (goal) a = Math.max(-1.15, Math.min(1.15, Math.atan2(goal.x + BW / 2 - b.x, py - R - goal.y - BH)));
      b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.y = py - R; combo = 0;
      kit.tone(260, 0.08, "sine", 0.1, 380);
    }
    for (const k of bricks) {
      if (k.hits < 1) continue;
      const nx = Math.max(k.x + 1, Math.min(k.x + BW - 1, b.x)), ny = Math.max(k.y, Math.min(k.y + BH, b.y)), dx = b.x - nx, dy = b.y - ny;
      if (dx * dx + dy * dy > R * R) continue;
      if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.abs(b.vx) * Math.sign(dx); else b.vy = Math.abs(b.vy) * (Math.sign(dy) || -Math.sign(b.vy));
      // Never let the ball travel almost flat, or it would take ages to come down.
      const v = pace(); if (Math.abs(b.vy) < v * 0.3) { b.vy = v * 0.3 * (Math.sign(b.vy) || 1); b.vx = Math.sqrt(v * v - b.vy * b.vy) * Math.sign(b.vx || 1); }
      crack(k); break;
    }
  }

  function update(dt) {
    clock += dt;
    for (const b of bricks) b.shake = Math.max(0, b.shake - dt * 5);
    if (state !== "play") return;
    const go = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (go) hold(pad.x + go * 460 * dt);
    if (pad.wide > 0 && (pad.wide -= dt) <= 0) { pad.w = 84; hold(pad.x); }
    if (clear > 0) { clear -= dt; if (clear <= 0) { clear = 0; level++; build(); show(); } return; }
    wait -= dt; dry += dt;
    for (const b of balls) if (b.stuck) { b.x = pad.x; b.y = floor() - top() - R - 1; }
    if (wait <= 0) launch();
    for (let i = 0; i < 5; i++) for (const b of balls) if (!b.stuck) fly(b, dt / 5);
    balls = balls.filter((b) => b.y < kit.H - top() + 20);
    for (const g of gifts) { g.y += 130 * dt; if (Math.abs(g.y - (floor() - top())) < 16 && Math.abs(g.x - pad.x) < pad.w / 2 + 14) { g.done = true; gift(g); } }
    gifts = gifts.filter((g) => !g.done && g.y < kit.H);
    if (!bricks.some((b) => b.hits > 0)) {
      clear = 1.5; score += 100; gifts = []; show();
      kit.label(kit.W / 2, kit.H / 2, `Level ${level} clear! +100`); Cozy.chime(kit, [523, 659, 784, 1046]);
      for (let i = 0; i < 4; i++) kit.burst(left() + FW * (i + 0.5) / 4, kit.H * 0.35, SWEETS[i][0], 16);
    } else if (!balls.length) {
      lives--; kit.tone(220, 0.3, "sawtooth", 0.07, 90);
      if (lives < 1) { state = "over"; kit.end(score, `You reached level ${level}.`); } else serve();
    }
  }

  function draw(ctx) {
    const x0 = left(), y0 = top();
    Toon.sky(ctx, kit.W, kit.H, "#7b4fc9", "#e07bb8");
    ctx.fillStyle = "#ffffff12"; for (let i = 0; i < 26; i++) Toon.dot(ctx, (i * 173) % kit.W, (i * 97) % kit.H, 14 + (i % 4) * 9);
    ctx.fillStyle = "#3c1d5c66"; Toon.box(ctx, x0 - 5, y0 - 5, FW + 10, kit.H + 40, 16); ctx.fill();
    ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 3; ctx.stroke();
    for (const b of bricks) {
      if (b.hits < 1) continue;
      const x = x0 + b.x + 2 + Math.sin(b.shake * 20) * b.shake * 3, y = y0 + b.y, [dark, light] = b.tough ? ["#8a4b2a", "#c98a55"] : SWEETS[b.kind];
      ctx.fillStyle = "#0000002a"; Toon.box(ctx, x, y + 3, BW - 4, BH, 9); ctx.fill();
      ctx.fillStyle = dark; Toon.box(ctx, x, y, BW - 4, BH, 9); ctx.fill();
      ctx.fillStyle = light; Toon.box(ctx, x + 5, y + 4, BW - 14, 5, 3); ctx.fill();
      if (b.tough && b.hits === 1) { ctx.strokeStyle = "#4e2712"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 12, y + 2); ctx.lineTo(x + 20, y + 10); ctx.lineTo(x + 16, y + 14); ctx.lineTo(x + 27, y + 20); ctx.stroke(); }
    }
    for (const g of gifts) {
      const x = x0 + g.x, y = y0 + g.y;
      ctx.fillStyle = "#fff"; Toon.dot(ctx, x, y, 15);
      if (g.kind === "heart") Toon.heart(ctx, x, y, 8);
      else if (g.kind === "wide") { ctx.fillStyle = "#4fb4f0"; Toon.box(ctx, x - 10, y - 3, 20, 7, 4); ctx.fill(); }
      else { ctx.fillStyle = "#ff5d7d"; Toon.dot(ctx, x - 5, y + 3, 4); Toon.dot(ctx, x + 5, y + 3, 4); Toon.dot(ctx, x, y - 5, 4); }
    }
    const px = x0 + pad.x, py = floor();
    ctx.fillStyle = "#0000002a"; Toon.box(ctx, px - pad.w / 2, py + 4, pad.w, 16, 8); ctx.fill();
    ctx.fillStyle = "#fff"; Toon.box(ctx, px - pad.w / 2, py, pad.w, 16, 8); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = "#ff5d7d"; for (let i = -1; i < pad.w / 20 + 1; i++) { ctx.beginPath(); const q = px - pad.w / 2 + i * 22; ctx.moveTo(q, py + 16); ctx.lineTo(q + 10, py + 16); ctx.lineTo(q + 20, py); ctx.lineTo(q + 10, py); ctx.fill(); } ctx.restore();
    for (const b of balls) {
      const x = x0 + b.x, y = y0 + b.y;
      ctx.fillStyle = "#ffffff33"; if (!b.stuck) for (let i = 1; i < 4; i++) Toon.dot(ctx, x - b.vx * i * 0.014, y - b.vy * i * 0.014, R - i * 1.6);
      ctx.fillStyle = "#ffd23f"; Toon.dot(ctx, x, y, R); ctx.fillStyle = "#fff8"; Toon.dot(ctx, x - 2.5, y - 3, 2.6);
    }
    Toon.hearts(ctx, kit, lives, Math.max(3, lives));
  }

  hold(FW / 2); build();
  kit.show("Candy Bricks", "Move the paddle and bounce the ball. Break all the candies. Do not let the ball fall.", "Tap to start");
  kit.hud(0);
  kit.start();
})();
