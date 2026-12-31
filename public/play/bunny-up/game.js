// Bunny Up — the bunny jumps by itself, you steer. How high can you go? By Dev Neon.
(() => {
  "use strict";
  const JUMP = 640, GRAVITY = 1150, R = 17; // one jump reaches about 178 units
  const COLORS = { cloud: "#ffffff", move: "#ffd1e6", weak: "#d5d3ea" };

  let state = "ready", bun, spots = [], stars = [], cam = 0, top = 0, bonus = 0, aim = null, next = 0, clock = 0, squash = 0;
  const keys = {};

  const kit = Arcade({
    id: "bunny-up",
    label: "Bunny Up. The bunny jumps by itself. Steer with the mouse, a finger or the left and right arrow keys and land on the clouds.",
    labelColor: "#3f3f80", update, draw, press, move, key,
    resize: () => { if (state === "ready" && bun) wait(); },
  });
  const FW = () => Math.min(kit.W, 430), left = () => (kit.W - FW()) / 2;
  const height = () => Math.floor(top / 10) + bonus;

  // Heights count upwards from the start. Every new cloud is within one jump of the last solid one.
  function more() {
    while (next < cam + kit.H + 200) {
      const hard = Math.min(1, next / 9000), w = 78 - hard * 24, x = w / 2 + Math.random() * (FW() - w);
      const moves = next > 900 && Math.random() < 0.12 + hard * 0.4;
      spots.push({ x, y: next, w, kind: moves ? "move" : "cloud", v: moves ? (Math.random() < 0.5 ? -1 : 1) * (45 + hard * 65) : 0, carrot: next > 300 && Math.random() < 0.08, sink: 0 });
      if (next > 600 && Math.random() < 0.3) spots.push({ x: w / 2 + Math.random() * (FW() - w), y: next + 32, w, kind: "weak", v: 0, sink: 0 });
      if (Math.random() < 0.25) stars.push({ x: 25 + Math.random() * (FW() - 50), y: next + 60 });
      next += 62 + hard * 62 + Math.random() * 14;
    }
  }
  function start() {
    cam = top = bonus = 0; spots = [{ x: FW() / 2, y: 70, w: 150, kind: "cloud", v: 0, sink: 0 }]; stars = []; next = 145;
    bun = { x: FW() / 2, y: 70 + R, v: JUMP, look: 1 }; aim = null;
    more(); state = "play"; kit.hide(); kit.hud(0);
  }
  function press(x) { if (state !== "play") start(); if (x !== undefined) aim = x - left(); }
  function move(x) { if (state === "play") aim = x - left(); }
  function key(code, down) { if (!code) { for (const k in keys) keys[k] = false; return; } keys[code] = down; if (down) { aim = null; if (state === "ready") start(); } }

  function update(dt) {
    clock += dt; squash = Math.max(0, squash - dt * 5);
    for (const s of spots) {
      if (s.v) { s.x += s.v * dt; if (s.x < s.w / 2 && s.v < 0 || s.x > FW() - s.w / 2 && s.v > 0) s.v *= -1; }
      if (s.gone) s.sink += 420 * dt;
    }
    if (state !== "play") return;
    const go = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), was = bun.x;
    if (go) bun.x += go * 330 * dt;
    else if (aim !== null) { const d = aim - bun.x; bun.x += Math.sign(d) * Math.min(Math.abs(d), 520 * dt); }
    bun.x = Math.max(R, Math.min(FW() - R, bun.x));
    if (Math.abs(bun.x - was) > 0.4) bun.look = Math.sign(bun.x - was);
    const before = bun.y;
    bun.v -= GRAVITY * dt; bun.y += bun.v * dt;
    if (bun.v < 0) for (const s of spots) {
      if (s.gone || before - R < s.y - 2 || bun.y - R > s.y || Math.abs(bun.x - s.x) > s.w / 2 + 9) continue;
      bun.y = s.y + R; squash = 1;
      const at = place(s.x, s.y);
      if (s.carrot) { s.carrot = false; bun.v = 1120; Cozy.chime(kit, [523, 784, 1046]); kit.burst(at.x, at.y, "#ff9a3d", 18); kit.label(at.x, at.y - 30, "Super jump!"); }
      else { bun.v = JUMP; kit.tone(300, 0.13, "sine", 0.1, 560); }
      if (s.kind === "weak") { s.gone = true; kit.burst(at.x, at.y, "#d5d3ea", 8); }
      break;
    }
    for (const s of stars) if (!s.got && (s.x - bun.x) ** 2 + (s.y - bun.y) ** 2 < 34 ** 2) {
      s.got = true; bonus += 10; const at = place(s.x, s.y); kit.burst(at.x, at.y, "#ffd23f", 12); kit.label(at.x, at.y - 14, "+10"); kit.tone(880, 0.15, "triangle", 0.1, 1320);
    }
    if (bun.y - 70 - R > top) top = bun.y - 70 - R;
    cam = Math.max(cam, bun.y - kit.H * 0.52);
    more();
    spots = spots.filter((s) => s.y - s.sink > cam - 60); stars = stars.filter((s) => !s.got && s.y > cam - 40);
    kit.hud(height());
    if (bun.y < cam - 40) { state = "over"; kit.end(height(), "The bunny missed a cloud."); }
  }

  const place = (x, y) => ({ x: left() + x, y: kit.H - (y - cam) });

  function bunny(ctx, x, y) {
    ctx.save(); ctx.translate(x, y + R); ctx.scale(bun.look * (1 + squash * 0.18), 1 - squash * 0.22); ctx.translate(0, -R);
    const lift = Math.max(-0.35, Math.min(0.35, bun.v / 1500));
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 7, -12); ctx.rotate(s * (0.12 + Math.max(0, -lift)) - 0.1);
      ctx.fillStyle = "#e9dcd2"; ctx.beginPath(); ctx.ellipse(0, -14, 6.5, 17, 0, 0, kit.TAU); ctx.fill(); ctx.fillStyle = "#fff8f2"; ctx.beginPath(); ctx.ellipse(0, -14, 5.3, 16, 0, 0, kit.TAU); ctx.fill();
      ctx.fillStyle = "#ffb3c4"; ctx.beginPath(); ctx.ellipse(0, -13, 2.6, 11, 0, 0, kit.TAU); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = "#e9dcd2"; Toon.dot(ctx, -17, 7, 6); for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 9, 15 + (bun.v > 0 ? 4 : 0), 7, 4.5, 0, 0, kit.TAU); ctx.fill(); }
    Toon.dot(ctx, 0, 0, 18.5); ctx.fillStyle = "#fff8f2"; Toon.dot(ctx, 0, -0.5, 17.3);
    Toon.face(ctx, 3, 0, 15, state === "over" ? 1 : bun.v > 800 ? 2 : 0);
    ctx.restore();
  }
  function carrot(ctx, x, y) {
    ctx.fillStyle = "#4fb35a"; for (const s of [-0.5, 0, 0.5]) { ctx.save(); ctx.translate(x, y - 20); ctx.rotate(s); ctx.beginPath(); ctx.ellipse(0, -5, 2.5, 8, 0, 0, kit.TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#ff8f33"; ctx.beginPath(); ctx.moveTo(x - 8, y - 19); ctx.quadraticCurveTo(x, y - 25, x + 8, y - 19); ctx.lineTo(x + 1.5, y); ctx.lineTo(x - 1.5, y); ctx.fill();
  }

  function draw(ctx) {
    const w = kit.W, h = kit.H, high = Math.min(1, cam / 12000), mix = (a, b) => Math.round(a + (b - a) * high);
    Toon.sky(ctx, w, h, `rgb(${mix(142, 120)},${mix(200, 128)},${mix(255, 224)})`, `rgb(${mix(255, 255)},${mix(226, 190)},${mix(238, 214)})`);
    for (let i = 0; i < 14; i++) { const span = h + 160, y = ((i * 151 + cam * 0.25) % span + span) % span - 80; Toon.cloud(ctx, (i * 197.3) % (w + 100) - 50, y, 26 + (i % 3) * 12, "#ffffff55"); }
    if (cam < 400) { Toon.hills(ctx, w, h + cam, h + cam * 0.6 - 10, 70, "#b7e3b0", 40); Toon.hills(ctx, w, h + cam, h + cam - 5, 45, "#8fd088", 200); }
    if (left() > 6) { ctx.fillStyle = "#ffffff30"; ctx.fillRect(left(), 0, FW(), h); }
    for (const s of spots) {
      const p = place(s.x, s.y), y = p.y + s.sink; ctx.globalAlpha = s.gone ? Math.max(0, 1 - s.sink / 130) : 1;
      ctx.fillStyle = "#6a6aa833"; Toon.box(ctx, p.x - s.w / 2, y + 5, s.w, 17, 9); ctx.fill();
      ctx.fillStyle = COLORS[s.kind]; Toon.box(ctx, p.x - s.w / 2, y, s.w, 17, 9); ctx.fill(); for (const [q, r] of [[-0.24, 10], [0.04, 13], [0.3, 9]]) { ctx.beginPath(); ctx.arc(p.x + q * s.w, y + 9, r, 0, Math.PI); ctx.fill(); }
      if (s.kind === "weak") { ctx.strokeStyle = "#8d8ab5"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - 9, y + 3); ctx.lineTo(p.x - 2, y + 9); ctx.lineTo(p.x - 6, y + 13); ctx.lineTo(p.x + 5, y + 19); ctx.stroke(); }
      if (s.carrot) carrot(ctx, p.x, y);
      ctx.globalAlpha = 1;
    }
    for (const s of stars) if (!s.got) {
      const p = place(s.x, s.y); ctx.fillStyle = "#ffcb2e"; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(clock * 3) * 0.15, r = i % 2 ? 6 : 13; ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } ctx.fill();
    }
    const p = place(bun.x, bun.y); bunny(ctx, p.x, p.y);
  }

  function wait() { start(); state = "ready"; bun.v = 0; }
  wait();
  kit.start();
  kit.show("Bunny Up", "The bunny jumps by itself. Slide left and right to land on the clouds. Carrots give a super jump.", "Tap to start");
})();
