// Burger Catch — catch what the customer ordered and leave the rest. By Dev Neon.
(() => {
  "use strict";
  const FOOD = {
    patty: { h: 15, name: "patty" }, cheese: { h: 8, name: "cheese" }, tomato: { h: 9, name: "tomato" }, lettuce: { h: 11, name: "lettuce" }, onion: { h: 9, name: "onion" }, egg: { h: 11, name: "egg" },
  };
  const ALL = Object.keys(FOOD), WIDE = 74; // width of a burger
  const GUESTS = [["#c98a55", "#8a5a30", "bear"], ["#ffb0c0", "#d9708a", "pig"], ["#d6d9e0", "#9aa0ae", "cat"], ["#ffb454", "#d07f1c", "fox"], ["#9be08a", "#5aa84b", "frog"]];

  let state = "ready", plate = { x: 0, lean: 0 }, stack = [], order = [], falling = [], score = 0, lives = 3, served = 0, wait = 0, clock = 0, aim = null, sent = null, clean = true, guest = 0, mood = 0, moodLeft = 0, since = 0;
  const keys = {};

  const kit = Arcade({
    id: "burger-catch",
    label: "Burger Catch. Move the plate with the mouse, a finger or the left and right arrow keys. Catch only the food on the order.",
    labelColor: "#7a2d1c", update, draw, press, move, key,
  });
  const FW = () => Math.min(kit.W, 560), left = () => (kit.W - FW()) / 2, base = () => kit.H - 74;
  const tall = () => 15 + stack.reduce((n, k) => n + FOOD[k].h, 0);
  const hold = (x) => Math.max(WIDE / 2 + 4, Math.min(FW() - WIDE / 2 - 4, x));
  const missing = () => order.filter((o) => !o.done);

  function ask() {
    const size = Math.min(6, 2 + Math.floor(served / 2)); order = [];
    const list = [...ALL].sort(() => Math.random() - 0.5);
    for (let i = 0; i < size; i++) order.push({ kind: i === 0 ? "patty" : list.filter((k) => k !== "patty")[(i - 1) % 5], done: false });
    stack = []; clean = true; guest = (guest + 1 + Math.floor(Math.random() * 3)) % GUESTS.length; wait = 0.5; since = 0;
  }
  function start() {
    score = served = 0; lives = 3; falling = []; sent = null; moodLeft = 0; plate.x = FW() / 2; aim = null; ask(); state = "play"; kit.hide(); kit.hud(0);
  }
  function press(x) { if (state !== "play") start(); if (x !== undefined) aim = hold(x - left()); }
  function move(x) { if (state === "play") aim = hold(x - left()); }
  function key(code, down) { if (!code) { for (const k in keys) keys[k] = false; return; } keys[code] = down; aim = null; }

  function throwOne() {
    const need = missing(), others = [...ALL.filter((k) => !need.some((o) => o.kind === k)), "sock"];
    // At least every third thing is one the customer wants.
    const good = since >= 2 || Math.random() < 0.52; since = good ? 0 : since + 1;
    const kind = good ? need[Math.floor(Math.random() * need.length)].kind : others[Math.floor(Math.random() * others.length)];
    const last = falling.length ? falling[falling.length - 1].x : FW() / 2;
    let x = 45 + Math.random() * (FW() - 90); if (Math.abs(x - last) < 60) x = hold(x < FW() / 2 ? x + 110 : x - 110);
    falling.push({ kind, x, y: 150 * kit.px, a: 0, spin: (Math.random() - 0.5) * 1.6 });
    wait = Math.max(0.55, 1.15 - served * 0.045);
  }
  function caught(f) {
    const o = missing().find((o) => o.kind === f.kind), x = left() + plate.x, y = base() - tall();
    if (o) {
      o.done = true; stack.push(f.kind); score++; kit.hud(score); kit.label(x, y - 24, "+1"); kit.tone(400 + stack.length * 70, 0.12, "triangle", 0.12, 560 + stack.length * 70);
      if (!missing().length) serve();
      return;
    }
    clean = false; lives--; mood = 1; moodLeft = 1.2; kit.burst(x, y, "#8a5a30", 14); kit.tone(190, 0.28, "sawtooth", 0.08, 90);
    kit.label(x, y - 24, f.kind === "sock" ? "Yuck, a sock!" : "Not on the order");
    if (lives < 1) { state = "over"; kit.end(score, `You served ${served} ${served === 1 ? "burger" : "burgers"}.`); }
  }
  function serve() {
    const gain = 5 + (clean ? order.length : 0); served++; score += gain; kit.hud(score);
    kit.label(kit.W / 2, 172 * kit.px, clean ? `Perfect burger! +${gain}` : `Burger served! +${gain}`);
    sent = { stack, x: plate.x, y: base(), t: 0 }; mood = 2; moodLeft = 1.4; falling = [];
    Cozy.chime(kit, [523, 659, 784, 1046]); stack = []; state = "serve";
  }

  function update(dt) {
    clock += dt; moodLeft -= dt;
    if (state === "serve") { sent.t += dt; if (sent.t > 1.05) { sent = null; ask(); state = "play"; } }
    if (state !== "play" && state !== "serve") return;
    const go = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), was = plate.x;
    if (go) plate.x = hold(plate.x + go * 430 * dt); else if (aim !== null) { const d = aim - plate.x; plate.x += Math.sign(d) * Math.min(Math.abs(d), 1100 * dt); }
    plate.lean += ((was - plate.x) / Math.max(dt, 0.001) / 9000 - plate.lean) * Math.min(1, dt * 10);
    if (state === "serve") return;
    if ((wait -= dt) <= 0) throwOne();
    const speed = Math.min(400, 185 + served * 13), top = base() - tall();
    for (const f of falling) {
      const before = f.y; f.y += speed * dt; f.a += f.spin * dt;
      if (state === "play" && before <= top && f.y > top - 6 && Math.abs(f.x - plate.x) < WIDE / 2 + 12) { f.gone = true; caught(f); }
    }
    falling = falling.filter((f) => !f.gone && f.y < kit.H + 30);
  }

  /* ---------- pictures ---------- */
  // x, y is the middle of the bottom edge, w the width.
  function food(ctx, kind, x, y, w) {
    const k = w / WIDE, h = (FOOD[kind] ? FOOD[kind].h : 24) * k, l = x - w / 2;
    const bar = (color, dx, y0, ww, hh, r) => { ctx.fillStyle = color; Toon.box(ctx, dx, y0, ww, hh, r); ctx.fill(); };
    if (kind === "patty") { bar("#5f3219", l, y - h, w, h, 7 * k); bar("#7f4726", l, y - h, w, h * 0.7, 6 * k); ctx.fillStyle = "#4b2612"; for (let i = 0; i < 5; i++) Toon.dot(ctx, l + w * (0.15 + i * 0.17), y - h * (i % 2 ? 0.4 : 0.6), 1.8 * k); }
    else if (kind === "cheese") { bar("#ffc52e", l - 2 * k, y - h, w + 4 * k, h * 0.7, 2 * k); ctx.fillStyle = "#ffc52e"; for (const [q, d] of [[0.12, 9], [0.45, 13], [0.75, 8]]) { ctx.beginPath(); ctx.moveTo(l + w * q, y - h * 0.4); ctx.lineTo(l + w * (q + 0.2), y - h * 0.4); ctx.lineTo(l + w * (q + 0.1), y - h * 0.4 + d * k); ctx.fill(); } }
    else if (kind === "tomato") { bar("#c9281f", l + w * 0.04, y - h, w * 0.92, h, 5 * k); bar("#f0503f", l + w * 0.04, y - h, w * 0.92, h * 0.65, 4 * k); ctx.fillStyle = "#ffd98a"; for (const q of [0.25, 0.5, 0.75]) Toon.dot(ctx, l + w * q, y - h * 0.62, 1.6 * k); }
    else if (kind === "lettuce") { ctx.fillStyle = "#4fa83a"; ctx.beginPath(); ctx.moveTo(l - 4 * k, y - h * 0.5); for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(l - 4 * k + (w + 8 * k) * ((i - 0.5) / 8), y + (i % 2 ? 3 : -3) * k, l - 4 * k + (w + 8 * k) * (i / 8), y - h * 0.4); ctx.lineTo(l + w, y - h); ctx.lineTo(l, y - h); ctx.fill(); bar("#86d35c", l - 2 * k, y - h, w + 4 * k, h * 0.45, 4 * k); }
    else if (kind === "onion") { bar("#b565b8", l + w * 0.06, y - h, w * 0.88, h, 4 * k); bar("#f3dcf5", l + w * 0.06, y - h + 2 * k, w * 0.88, h - 4.5 * k, 3 * k); ctx.fillStyle = "#b565b8"; for (const q of [0.3, 0.5, 0.7]) ctx.fillRect(l + w * q, y - h, 1.8 * k, h); }
    else if (kind === "egg") { bar("#fff", l - 1 * k, y - h * 0.6, w + 2 * k, h * 0.6, 4 * k); ctx.fillStyle = "#ffb71f"; ctx.beginPath(); ctx.arc(x, y - h * 0.5, 11 * k, Math.PI, 0); ctx.fill(); }
    else if (kind === "sock") { ctx.fillStyle = "#6b86c9"; Toon.box(ctx, x - 12 * k, y - 32 * k, 18 * k, 30 * k, 5 * k); ctx.fill(); Toon.box(ctx, x - 12 * k, y - 15 * k, 36 * k, 15 * k, 7 * k); ctx.fill(); ctx.fillStyle = "#e9eefc"; ctx.fillRect(x - 12 * k, y - 28 * k, 18 * k, 4 * k); ctx.fillRect(x - 12 * k, y - 20 * k, 18 * k, 4 * k); ctx.strokeStyle = "#7fae3f"; ctx.lineWidth = 2 * k; for (const q of [-2, 10]) { ctx.beginPath(); ctx.moveTo(x + q * k, y - 36 * k); ctx.quadraticCurveTo(x + (q + 5) * k, y - 41 * k, x + q * k, y - 46 * k); ctx.stroke(); } }
  }
  function bun(ctx, x, y, w, topHalf) {
    const k = w / WIDE; ctx.fillStyle = topHalf ? "#e59b45" : "#d98d3a";
    if (!topHalf) { Toon.box(ctx, x - w / 2, y - 15 * k, w, 15 * k, 7 * k); ctx.fill(); ctx.fillStyle = "#ffdca3"; Toon.box(ctx, x - w / 2 + 2 * k, y - 15 * k, w - 4 * k, 5 * k, 3 * k); ctx.fill(); return; }
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.bezierCurveTo(x - w / 2, y - 38 * k, x + w / 2, y - 38 * k, x + w / 2, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff1cd"; for (const [q, r] of [[-18, 14], [-6, 21], [8, 17], [19, 12], [0, 10]]) { ctx.beginPath(); ctx.ellipse(x + q * k, y - r * k, 2.6 * k, 1.6 * k, 0.4, 0, kit.TAU); ctx.fill(); }
  }
  function burger(ctx, list, x, y, w, closed) {
    const k = w / WIDE; bun(ctx, x, y, w, false); y -= 15 * k;
    for (const kind of list) { food(ctx, kind, x, y, w); y -= FOOD[kind].h * k; }
    if (closed !== undefined) bun(ctx, x, y - closed, w, true);
  }
  function customer(ctx, x, y, r) {
    const [light, dark, kind] = GUESTS[guest];
    ctx.fillStyle = dark; for (const s of [-1, 1]) { if (kind === "bear" || kind === "frog") Toon.dot(ctx, x + s * r * 0.68, y - r * 0.72, r * 0.34); else { ctx.beginPath(); ctx.moveTo(x + s * r * 0.95, y - r * 0.35); ctx.lineTo(x + s * r * 0.8, y - r * 1.25); ctx.lineTo(x + s * r * 0.2, y - r * 0.85); ctx.fill(); } }
    Toon.dot(ctx, x, y, r); ctx.fillStyle = light; Toon.dot(ctx, x, y, r * 0.92);
    if (kind === "pig") { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x, y + r * 0.14, r * 0.22, r * 0.15, 0, 0, kit.TAU); ctx.fill(); }
    Toon.face(ctx, x, y, r * 0.95, moodLeft > 0 ? mood : 0);
  }

  function draw(ctx) {
    const w = kit.W, h = kit.H, px = kit.px, y0 = base();
    Toon.sky(ctx, w, h, "#fff0cf", "#ffd49a");
    ctx.fillStyle = "#ff8a6a30"; for (let x = 0; x < w; x += 60) ctx.fillRect(x, 0, 30, h);
    ctx.fillStyle = "#b5533a"; ctx.fillRect(0, h - 58, w, 58); ctx.fillStyle = "#d9714f"; ctx.fillRect(0, h - 58, w, 9);

    // The order, with ticks for what is on the plate
    const n = Math.max(1, order.length), cell = Math.min(46 * px, (w - 90 * px) / Math.max(n, 3)), wide = cell * n + 62 * px, x = (w - wide) / 2, y = 84 * px, high = 54 * px;
    ctx.fillStyle = "#7a2d1c22"; Toon.box(ctx, x, y + 4, wide, high, 16 * px); ctx.fill(); ctx.fillStyle = "#fff"; Toon.box(ctx, x, y, wide, high, 16 * px); ctx.fill();
    customer(ctx, x + 28 * px, y + high / 2 + 3 * px, 20 * px);
    order.forEach((o, i) => {
      const cx = x + 56 * px + (i + 0.5) * cell, cy = y + high / 2; ctx.globalAlpha = o.done ? 0.35 : 1; ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 1.8); food(ctx, o.kind, 0, 4 * px, cell * 0.8); ctx.restore(); ctx.globalAlpha = 1;
      if (o.done) { ctx.strokeStyle = "#2fa84f"; ctx.lineWidth = 4 * px; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(cx - 8 * px, cy); ctx.lineTo(cx - 2 * px, cy + 7 * px); ctx.lineTo(cx + 10 * px, cy - 8 * px); ctx.stroke(); }
    });

    for (const f of falling) { ctx.save(); ctx.translate(left() + f.x, f.y - 6); ctx.rotate(Math.sin(f.a) * 0.25); food(ctx, f.kind, 0, 6, f.kind === "sock" ? 74 : 66); ctx.restore(); }
    ctx.save(); ctx.translate(left() + plate.x, y0); ctx.rotate(Math.max(-0.12, Math.min(0.12, plate.lean)));
    ctx.fillStyle = "#0000001e"; ctx.beginPath(); ctx.ellipse(0, 13, 58, 7, 0, 0, kit.TAU); ctx.fill(); ctx.fillStyle = "#cfe0ea"; Toon.box(ctx, -54, 0, 108, 11, 6); ctx.fill(); ctx.fillStyle = "#fff"; Toon.box(ctx, -54, 0, 108, 6, 4); ctx.fill();
    if (!sent) burger(ctx, stack, 0, 0, WIDE);
    ctx.restore();
    if (sent) {
      // The bun drops on top, then the burger goes to the customer.
      const shut = Math.max(0, 1 - sent.t / 0.3) ** 2 * 120, q = Math.max(0, (sent.t - 0.45) / 0.6), e = q * q, tx = x + 28 * px;
      burger(ctx, sent.stack, left() + sent.x + (tx - left() - sent.x) * e, sent.y + (y + high - sent.y) * e, WIDE * (1 - e * 0.65), shut);
    }
    Toon.hearts(ctx, kit, lives, 3);
  }

  plate.x = FW() / 2; order = ["patty", "cheese", "tomato"].map((kind) => ({ kind, done: false })); stack = [];
  kit.show("Burger Catch", "Look at the order at the top. Move the plate and catch only that food. Wrong food costs a heart.", "Tap to start");
  kit.hud(0);
  kit.start();
})();
