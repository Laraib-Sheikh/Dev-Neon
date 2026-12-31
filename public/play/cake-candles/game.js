// Cake Candles — throw every candle into the turning cake without hitting another one. By Dev Neon.
(() => {
  "use strict";
  const CAKE = 82, LONG = 50, APART = 0.2, SPEED = 1500; // APART is the smallest angle between two candles. 13 of them always leave a gap
  const CAKES = [["#ff9fc0", "#ffd3e1", "#c9643f"], ["#a5dcc5", "#ddf5ea", "#8a5a3b"], ["#ffd873", "#fff0bf", "#b5703a"], ["#b9a2f0", "#e3d8ff", "#7a4a3a"], ["#8ccdf5", "#d7f0ff", "#9a6440"], ["#7a4a34", "#b98465", "#4e2c1e"]];
  const WAX = ["#ff5d7d", "#4fb4f0", "#ffb52e", "#5ec48a", "#a678ec"];

  let state = "ready", level = 1, score = 0, left = 0, stuck = [], berries = [], turn = 0, fly = null, bits = [], clock = 0, time = 0, done = 0, shake = 0, loose = null, enter = 0;

  const kit = Arcade({
    id: "cake-candles",
    label: "Cake Candles. Tap, click or press Space to throw a candle into the turning cake. Do not hit another candle.",
    labelColor: "#7a2f57", update, draw, press,
  });
  const cake = () => ({ x: kit.W / 2, y: Math.max(92 * kit.px + CAKE + LONG + 16, kit.H * 0.36) }), hand = () => kit.H - 92;
  const color = (n) => WAX[(n + level) % WAX.length];

  function build() {
    left = 6 + Math.min(3, Math.floor(level / 2)); time = 0; stuck = []; berries = []; fly = null; enter = 1;
    const ready = level < 3 ? 0 : Math.min(4, 1 + Math.floor(level / 4)), shift = Math.random() * 6;
    for (let i = 0; i < ready; i++) stuck.push({ a: shift + (i / ready) * kit.TAU, color: "#fff4d6" });
    for (let i = 0; i < (level % 2 ? 1 : 2); i++) berries.push({ a: shift + ((i + 0.5) / Math.max(2, ready)) * kit.TAU });
  }
  // Every level turns in its own way: steady, then with changes of speed, then both directions.
  function spin() {
    const fast = 1.5 + Math.min(1.5, level * 0.09), way = level % 2 ? 1 : -1;
    if (level < 3) return fast * way;
    if (level % 5 === 0) return fast * 1.5 * Math.sin(time * 1.1) * way;
    if (level % 3 === 0) return fast * (time % 3.4 < 2.3 ? 1 : -0.9) * way;
    return fast * (1 + 0.55 * Math.sin(time * 1.7)) * way;
  }
  function start() { level = 1; score = 0; done = shake = 0; loose = null; bits = []; turn = 0; build(); state = "play"; kit.hide(); show(); }
  const show = () => kit.hud(score, `Cake ${level}   Best ${kit.best}`);

  function press() {
    if (state !== "play") return start();
    if (fly || done || left < 1) return;
    fly = { y: hand(), color: color(left) }; left--; kit.tone(420, 0.07, "sine", 0.08, 620);
  }
  const apart = (a, b) => Math.abs(((a - b) % kit.TAU + kit.TAU * 1.5) % kit.TAU - Math.PI);

  function land() {
    const c = cake(), a = Math.PI / 2 - turn; // where the bottom of the cake is, seen from the cake
    if (stuck.some((s) => apart(s.a, a) < APART)) {
      loose = { x: c.x, y: fly.y, vx: 160, vy: 120, a: 0, color: fly.color }; fly = null; state = "over"; shake = 1;
      return kit.end(score, `Two candles bumped. You were on cake ${level}.`);
    }
    stuck.push({ a, color: fly.color, born: clock }); fly = null; shake = 0.35; score++;
    kit.burst(c.x, c.y + CAKE, "#fff3d0", 10); kit.tone(560 + stuck.length * 25, 0.1, "triangle", 0.12, 760);
    const b = berries.findIndex((b) => apart(b.a, a) < 0.24);
    if (b >= 0) { berries.splice(b, 1); score += 3; kit.label(c.x, c.y + CAKE + 70, "+3 berry"); kit.burst(c.x, c.y + CAKE, "#e8344e", 18); Cozy.chime(kit, [784, 1046]); }
    show();
    if (left < 1) {
      done = 1.5; score += 5; show(); kit.label(c.x, c.y - CAKE - 62, "Happy cake! +5"); Cozy.chime(kit, [523, 659, 784, 1046]);
      for (let i = 0; i < 5; i++) kit.burst(c.x + (i - 2) * 50, c.y - 40, WAX[i], 14);
    }
  }

  function update(dt) {
    clock += dt; shake = Math.max(0, shake - dt * 3); enter = Math.max(0, enter - dt * 3);
    if (loose) { loose.vy += 900 * dt; loose.x += loose.vx * dt; loose.y += loose.vy * dt; loose.a += 9 * dt; }
    if (state === "over") return;
    time += dt; turn += (done ? 5 : spin()) * dt;
    if (done) { done -= dt; if (done <= 0) { done = 0; level++; build(); show(); } return; }
    if (fly) { fly.y -= SPEED * dt; if (fly.y <= cake().y + CAKE + LONG - 10) land(); }
  }

  // A candle standing up, with the flame at the top. x, y is its foot.
  function candle(ctx, x, y, wax, lit) {
    ctx.fillStyle = "#0000001c"; Toon.box(ctx, x - 4, y - 38, 10, 38, 4); ctx.fill();
    ctx.fillStyle = wax; Toon.box(ctx, x - 5, y - 38, 10, 38, 4); ctx.fill();
    ctx.fillStyle = "#ffffffa0"; for (let i = 0; i < 3; i++) { ctx.beginPath(); const q = y - 8 - i * 11; ctx.moveTo(x - 5, q); ctx.lineTo(x + 5, q - 5); ctx.lineTo(x + 5, q - 9); ctx.lineTo(x - 5, q - 4); ctx.fill(); }
    ctx.fillStyle = "#5a3a2a"; ctx.fillRect(x - 0.8, y - 42, 1.6, 5);
    if (!lit) return;
    const f = 1 + Math.sin(clock * 17 + x) * 0.12;
    ctx.fillStyle = "#ffb52e"; ctx.beginPath(); ctx.ellipse(x, y - 47, 4.6, 7.5 * f, 0, 0, kit.TAU); ctx.fill(); ctx.fillStyle = "#fff6b8"; ctx.beginPath(); ctx.ellipse(x, y - 45, 2.2, 4 * f, 0, 0, kit.TAU); ctx.fill();
  }

  function draw(ctx) {
    const w = kit.W, h = kit.H, c = cake(), [icing, light, sponge] = CAKES[(level - 1) % CAKES.length];
    Toon.sky(ctx, w, h, "#fff1d9", "#ffd0dc");
    // Bunting along the top
    ctx.strokeStyle = "#d98aa8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 90 * kit.px); ctx.quadraticCurveTo(w / 2, 128 * kit.px, w, 90 * kit.px); ctx.stroke();
    for (let x = 14, i = 0; x < w; x += 36, i++) { const t = x / w, y = (90 + 76 * t * (1 - t)) * kit.px; ctx.fillStyle = WAX[i % 5]; ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 20); ctx.fill(); }
    ctx.fillStyle = "#ffffff66"; Toon.dot(ctx, c.x, c.y, CAKE + 74);
    ctx.fillStyle = "#e6a7b8"; ctx.fillRect(0, h - 40, w, 40); ctx.fillStyle = "#f7c3d0"; ctx.fillRect(0, h - 40, w, 7);

    ctx.save(); ctx.translate(c.x + Math.sin(clock * 60) * shake * 4, c.y); const grow = 1 - enter * 0.5; ctx.scale(grow, grow); ctx.rotate(turn);
    for (const s of stuck) { ctx.save(); ctx.rotate(s.a + Math.PI / 2); candle(ctx, 0, -CAKE + 9, s.color, true); ctx.restore(); }
    for (const b of berries) { ctx.save(); ctx.rotate(b.a + Math.PI / 2); ctx.translate(0, -CAKE - 8); ctx.fillStyle = "#e8344e"; ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(13, -12, 10, 0); ctx.quadraticCurveTo(5, 11, 0, 12); ctx.quadraticCurveTo(-5, 11, -10, 0); ctx.quadraticCurveTo(-13, -12, 0, -13); ctx.fill(); ctx.fillStyle = "#58ad58"; ctx.beginPath(); ctx.ellipse(0, -12, 8, 3.5, 0, 0, kit.TAU); ctx.fill(); ctx.fillStyle = "#ffe08a"; for (const [x, y] of [[-4, -4], [4, -4], [0, 3]]) Toon.dot(ctx, x, y, 1.2); ctx.restore(); }
    ctx.fillStyle = sponge; Toon.dot(ctx, 0, 0, CAKE); ctx.fillStyle = icing; Toon.dot(ctx, 0, 0, CAKE - 7);
    ctx.fillStyle = light; for (let i = 0; i < 14; i++) { const a = (i / 14) * kit.TAU; Toon.dot(ctx, Math.cos(a) * (CAKE - 16), Math.sin(a) * (CAKE - 16), 8); }
    for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 28 + (i % 4) * 7; ctx.save(); ctx.translate(Math.cos(a) * q, Math.sin(a) * q); ctx.rotate(a * 3); ctx.fillStyle = WAX[i % 5]; Toon.box(ctx, -4, -1.5, 8, 3, 1.5); ctx.fill(); ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = light; Toon.dot(ctx, c.x, c.y, 27); Toon.face(ctx, c.x, c.y, 25, state === "over" ? 1 : done ? 2 : 0);

    if (fly) candle(ctx, c.x, fly.y + 20, fly.color, true);
    else if (left > 0 && state !== "over") candle(ctx, c.x, hand() + 20, color(left), true);
    if (loose) { ctx.save(); ctx.translate(loose.x, loose.y); ctx.rotate(loose.a); candle(ctx, 0, 20, loose.color, false); ctx.restore(); }
    if (state === "play") for (let i = 0; i < left; i++) { ctx.fillStyle = color(i + 1); Toon.box(ctx, 20, h - 60 - i * 13, 26, 8, 4); ctx.fill(); }
  }

  build(); stuck = [0.4, 1.3, 2.5, 3.6, 5].map((a, i) => ({ a, color: WAX[i] }));
  kit.show("Cake Candles", "Tap to throw a candle into the turning cake. Do not hit another candle.", "Tap to start");
  kit.hud(0);
  kit.start();
})();
