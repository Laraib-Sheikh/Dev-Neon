// Splash Roller — roll the paint ball until every tile has colour. By Dev Neon.
(() => {
  "use strict";
  const SPEED = 26; // tiles a second
  const PAINTS = [["#ff6f91", "#ffc2d0"], ["#4db6f5", "#bfe4fc"], ["#ff9d3f", "#ffd9b0"], ["#53c98b", "#bfeed4"], ["#a77bf0", "#ddcbfb"], ["#f2c21b", "#fbeaa6"]];

  let state = "ready", number = 1, level, ball, path = [], paint, need = 0, moves = 0, next = null, clock = 0, squash = null, shine = 0;

  const kit = Arcade({
    id: "splash-roller",
    label: "Splash Roller. Swipe or use the arrow keys. The ball rolls until it hits a wall and paints the floor. Paint every tile.",
    labelColor: "#37306e", update, draw, press, key,
    move: (x, y, held) => swipe.move(x, y, held),
  });
  const swipe = Toon.swipe(kit, go, true);
  const buttons = Cozy.buttons(kit, [{ icon: "again", run: () => { if (state === "play") build(); } }], "#37306e");
  number = Math.max(1, Math.floor(Number(kit.load("splash-roller:level"))) || 1);
  const color = () => PAINTS[(number - 1) % PAINTS.length];

  function build() {
    level = Splash.make(number); ball = { x: level.x, y: level.y }; path = []; next = null; moves = 0; squash = null; shine = 0;
    paint = level.floor.map((r) => r.map(() => 0)); paint[ball.y][ball.x] = 1;
    need = level.floor.reduce((n, r) => n + r.filter(Boolean).length, 0) - 1;
    show();
  }
  const show = () => kit.hud(`Level ${number}`, need ? `${need} tiles left` : "All painted!");
  function press(x, y) {
    if (state === "done") { number++; build(); state = "play"; kit.hide(); return; }
    if (state === "ready") { state = "play"; kit.hide(); swipe.down(x, y); return; }
    if (!buttons.press(x, y)) swipe.down(x, y);
  }
  function key(code, down) { if (!down || !Toon.ARROWS[code] || state === "done") return; if (state === "ready") press(); go(Toon.ARROWS[code]); }

  function go(d) {
    if (state !== "play") return;
    if (path.length) { next = d; return; }
    path = Splash.roll(level, ball.x, ball.y, d);
    if (path.length) { moves++; squash = { d, t: 1 }; kit.tone(240, 0.12, "sine", 0.08, 420); }
  }
  function reach([x, y]) {
    if (paint[y][x]) return;
    paint[y][x] = 0.01; need--;
    const a = area(); if (Math.random() < 0.5) kit.burst(a.x + (x + 0.5) * a.c, a.y + (y + 0.5) * a.c, color()[0], 4);
    show();
  }
  function done() {
    state = "done"; shine = 1; kit.save("splash-roller:level", number + 1); kit.levelDone();
    Cozy.chime(kit, [523, 659, 784, 1046]);
    const a = area(); for (let i = 0; i < 6; i++) kit.burst(a.x + Math.random() * level.w * a.c, a.y + Math.random() * level.h * a.c, PAINTS[i][0], 18);
    kit.show(`Level ${number} painted!`, `You did it in ${moves} ${moves === 1 ? "roll" : "rolls"}.`, "Tap for the next level");
  }

  function update(dt) {
    clock += dt; shine = Math.max(0, shine - dt);
    if (squash) { squash.t -= dt * 6; if (squash.t <= 0) squash = null; }
    for (const r of paint) for (let i = 0; i < r.length; i++) if (r[i] > 0 && r[i] < 1) r[i] = Math.min(1, r[i] + dt * 7);
    let left = SPEED * dt;
    while (path.length && left > 0) {
      const [x, y] = path[0], far = Math.abs(x - ball.x) + Math.abs(y - ball.y);
      if (far > left) { ball.x += Math.sign(x - ball.x) * left; ball.y += Math.sign(y - ball.y) * left; break; }
      left -= far; ball.x = x; ball.y = y; path.shift(); reach([x, y]);
      if (!path.length) {
        kit.tone(150, 0.08, "triangle", 0.12, 95);
        if (!need) return done();
        if (next) { const d = next; next = null; go(d); }
      }
    }
  }

  const area = () => {
    const top = 92 * kit.px, bottom = 24, c = Math.min((kit.W - 50) / level.w, (kit.H - top - bottom - 20) / level.h, 74);
    return { c, x: (kit.W - level.w * c) / 2, y: top + (kit.H - top - bottom - level.h * c) * 0.42 };
  };

  function draw(ctx) {
    const a = area(), c = a.c, [strong, soft] = color(), w = kit.W, h = kit.H, lift = Math.min(9, c * 0.16);
    Toon.sky(ctx, w, h, "#e9e4ff", soft);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = PAINTS[i % 6][0] + "2e"; const x = (i * 191 + 40) % w, y = (i * 127 + 70) % h, r = 16 + (i % 4) * 8; Toon.dot(ctx, x, y, r); Toon.dot(ctx, x + r, y + r * 0.7, r * 0.35); Toon.dot(ctx, x - r * 0.9, y - r * 0.8, r * 0.25); }
    ctx.fillStyle = "#574c9c"; Toon.box(ctx, a.x - 12, a.y - 12, level.w * c + 24, level.h * c + 24 + lift, 18); ctx.fill();
    ctx.fillStyle = "#7a6cc9"; Toon.box(ctx, a.x - 12, a.y - 12, level.w * c + 24, level.h * c + 24, 18); ctx.fill();
    for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) {
      if (!level.floor[y][x]) continue;
      const px = a.x + x * c, py = a.y + y * c, p = paint[y][x];
      ctx.fillStyle = "#f7f4ff"; ctx.fillRect(px, py, c + 0.5, c + 0.5);
      if (p > 0) { ctx.save(); ctx.beginPath(); ctx.rect(px, py, c + 0.5, c + 0.5); ctx.clip(); ctx.fillStyle = strong; Toon.dot(ctx, px + c / 2, py + c / 2, c * 0.75 * p); ctx.restore(); }
      // Shade under a wall, so it is clear where the ball stops
      if (!level.floor[y - 1] || !level.floor[y - 1][x]) { ctx.fillStyle = "#2d246344"; ctx.fillRect(px, py, c + 0.5, lift); }
      ctx.strokeStyle = "#2d246314"; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, c, c);
    }
    const x = a.x + (ball.x + 0.5) * c, y = a.y + (ball.y + 0.5) * c, r = c * 0.4, s = squash ? squash.t * 0.16 : 0, flat = squash && squash.d[0] ? 1 : -1;
    ctx.fillStyle = "#0000002e"; ctx.beginPath(); ctx.ellipse(x, y + r * 0.75, r * 0.9, r * 0.4, 0, 0, kit.TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + s * flat, 1 - s * flat);
    ctx.fillStyle = "#37306e"; Toon.dot(ctx, 0, 0, r); ctx.fillStyle = "#fff"; Toon.dot(ctx, 0, 0, r * 0.92); ctx.fillStyle = strong; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    Toon.face(ctx, 0, r * 0.12, r * 0.85, state === "done" ? 2 : 0); ctx.restore();
    if (state !== "done") buttons.draw(ctx);
  }

  build();
  kit.show("Splash Roller", "Swipe to roll the ball. It stops only at a wall. Paint every white tile.", number > 1 ? `Tap to play level ${number}` : "Tap to start");
  kit.start();
})();
