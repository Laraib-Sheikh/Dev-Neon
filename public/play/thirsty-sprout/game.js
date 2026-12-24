// Thirsty Sprout — draw one line to lead the water into the pot. By Dev Neon.
// The rules are in sim.js. Every level was solved by a checker and can be won.
(() => {
  "use strict";

  const LEVELS = [
    { tap: [204, 40], pot: [125, 337], need: 22, ink: 110, walls: [], hot: [] },
    { tap: [151, 40], pot: [242, 311], need: 22, ink: 151, walls: [], hot: [] },
    { tap: [159, 40], pot: [212, 344], need: 22, ink: 110, walls: [], hot: [[196, 168, 17]] },
    { tap: [165, 40], pot: [234, 340], need: 22, ink: 110, walls: [[96, 125, 96, 221]], hot: [] },
    { tap: [272, 40], pot: [164, 309], need: 22, ink: 121, walls: [[58, 202, 173, 202]], hot: [[299, 227, 16]] },
    { tap: [64, 40], pot: [112, 346], need: 22, ink: 110, walls: [[107, 280, 172, 245]], hot: [[109, 171, 14]] },
    { tap: [160, 40], pot: [81, 338], need: 22, ink: 110, walls: [[221, 123, 328, 123]], hot: [] },
    { tap: [64, 40], pot: [153, 317], need: 22, ink: 171, walls: [], hot: [[133, 168, 16]] },
    { tap: [243, 40], pot: [160, 300], need: 22, ink: 110, walls: [[225, 359, 277, 387], [108, 205, 201, 205]], hot: [] },
    { tap: [54, 40], pot: [116, 354], need: 22, ink: 129, walls: [[101, 119, 101, 179]], hot: [[307, 389, 16]] },
    { tap: [138, 40], pot: [233, 326], need: 22, ink: 151, walls: [], hot: [[247, 163, 17], [155, 347, 17]] },
    { tap: [208, 40], pot: [96, 339], need: 22, ink: 184, walls: [[38, 189, 112, 229], [165, 202, 231, 238]], hot: [] },
    { tap: [286, 40], pot: [201, 366], need: 22, ink: 117, walls: [[119, 164, 237, 164], [114, 262, 199, 262]], hot: [[263, 242, 17]] },
    { tap: [206, 40], pot: [288, 298], need: 22, ink: 131, walls: [[155, 148, 243, 148]], hot: [[97, 315, 18]] },
    { tap: [157, 40], pot: [216, 366], need: 22, ink: 175, walls: [[66, 288, 144, 245]], hot: [[288, 221, 15], [125, 162, 15], [209, 196, 15]] },
    { tap: [244, 40], pot: [112, 324], need: 22, ink: 207, walls: [[104, 155, 165, 189], [209, 217, 255, 242]], hot: [[293, 361, 16]] },
    { tap: [250, 40], pot: [120, 371], need: 22, ink: 323, walls: [[226, 180, 298, 219], [89, 179, 148, 211]], hot: [[189, 300, 19]] },
    { tap: [270, 40], pot: [52, 329], need: 22, ink: 426, walls: [[195, 242, 253, 242]], hot: [[121, 251, 15], [269, 173, 16]] },
    { tap: [116, 40], pot: [61, 347], need: 22, ink: 172, walls: [[187, 175, 259, 214], [107, 264, 208, 264]], hot: [[60, 247, 14], [146, 371, 19]] },
    { tap: [189, 40], pot: [269, 347], need: 22, ink: 158, walls: [[154, 167, 230, 209], [148, 338, 251, 282], [31, 296, 92, 263]], hot: [[85, 195, 14], [48, 377, 16]] },
  ];

  const STEP = Drops.STEP, LEVEL_KEY = "thirsty-sprout:level";
  let state = "ready", level, data, sim, points = [], used = 0, drawing = false, spare = 0, clock = 0, grown = 0, ending = 0, outcome = "";
  let puffs = [], view = { x: 0, y: 0, s: 1 };

  const kit = Arcade({
    id: "thirsty-sprout",
    label: "Thirsty Sprout drawing puzzle. Draw one line with a mouse or finger to lead the water into the pot.",
    update, draw, press, move, release, resize: layout,
  });
  const again = () => { if (state === "lost" || state === "flow" || state === "draw") { load(level); state = "draw"; kit.hide(); } };
  const buttons = Cozy.buttons(kit, [{ icon: "again", run: again }], "#0f4a52");

  function layout() {
    // On wide screens the board sits between the score and the buttons, at full height.
    const wide = kit.W > kit.H * 1.3, top = (wide ? 4 : 112) * kit.px, low = 16 * kit.px;
    const s = Math.min((kit.W - (wide ? 290 * kit.px : 12)) / 340, (kit.H - top - low) / 440, 1.6);
    view = { s, x: (kit.W - 340 * s) / 2, y: top + (kit.H - top - low - 440 * s) / 2 };
  }

  function load(n) {
    level = n; data = LEVELS[n - 1]; sim = SproutSim(data);
    points = []; used = 0; drawing = false; grown = 0; ending = 0; puffs = []; spare = 0;
    kit.hud(level, `of ${LEVELS.length}`);
  }

  const inside = (x, y) => [(x - view.x) / view.s, (y - view.y) / view.s];

  function press(x, y) {
    if (buttons.press(x, y)) return;
    if (state === "won") { load(level === LEVELS.length ? 1 : level + 1); state = "draw"; return kit.hide(); }
    if (state === "lost") { load(level); state = "draw"; return kit.hide(); }
    if (state === "ready") { state = "draw"; kit.hide(); }
    if (state !== "draw" || x === undefined) return;
    drawing = true;
    points = [inside(x, y)];
    used = 0;
  }

  function move(x, y, held) {
    if (!drawing || !held) return;
    const last = points[points.length - 1];
    let [px, py] = inside(x, y);
    const d = Math.hypot(px - last[0], py - last[1]);
    if (d < 6 || used >= data.ink) return;
    const k = Math.min(1, (data.ink - used) / d); // the line stops when the ink runs out
    points.push([last[0] + (px - last[0]) * k, last[1] + (py - last[1]) * k]);
    used += d * k;
  }

  function release() {
    if (!drawing) return;
    drawing = false;
    if (used < 20) { points = []; used = 0; return; } // a tap, not a line
    sim.draw(points);
    state = "flow";
    kit.tone(300, 0.2, "triangle", 0.08, 500);
  }

  function update(dt) {
    clock += dt;
    if (state === "flow" || state === "ending") {
      spare += dt;
      const before = sim.filled;
      while (spare >= STEP) { spare -= STEP; sim.step(); }
      if (sim.filled > before && sim.filled <= sim.need) kit.tone(380 + sim.filled * 9, 0.07, "sine", 0.05);
      for (const [, x, y] of sim.events.splice(0)) puffs.push({ x, y, t: 0 });
      grown += (Math.min(1, sim.filled / sim.need) - grown) * Math.min(1, dt * 5);
      if (state === "flow" && sim.state !== "play") {
        outcome = sim.state; state = "ending"; ending = outcome === "won" ? 0.9 : 0.4;
        if (outcome === "won") {
          kit.burst(view.x + data.pot[0] * view.s, view.y + (data.pot[1] - 50) * view.s, "#ff5f8a", 34);
          Cozy.chime(kit, [523, 659, 784, 1046]);
        } else kit.tone(260, 0.4, "triangle", 0.1, 90);
      }
    }
    for (const p of puffs) { p.t += dt * 1.6; p.y -= 26 * dt; }
    puffs = puffs.filter((p) => p.t < 1);
    if (state === "ending" && (ending -= dt) <= 0) {
      kit.levelDone();
      if (outcome === "won") {
        state = "won";
        const last = level === LEVELS.length;
        kit.save(LEVEL_KEY, last ? 1 : level + 1);
        kit.show("In full bloom", last ? "You finished every level" : `Level ${level} complete`, last ? "Tap to start again" : "Tap for the next level");
      } else {
        state = "lost";
        kit.show("Still thirsty", "Not enough water reached the pot. Try a different line.", "Tap to try again");
      }
    }
  }

  function sprout(ctx, x, y) {
    const h = 22 + grown * 34, sway = Math.sin(clock * 1.8) * 3, tx = x + sway, ty = y - h;
    ctx.strokeStyle = "#2f8f46"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.quadraticCurveTo(x - 4, y, tx, ty); ctx.stroke();
    ctx.fillStyle = "#46b45c";
    for (const side of [-1, 1]) {
      const droop = (1 - grown) * 0.9;
      ctx.save(); ctx.translate(x + side, y - 6); ctx.rotate(side * (-0.5 + droop)); ctx.beginPath(); ctx.ellipse(side * 13, 0, 13, 6, 0, 0, kit.TAU); ctx.fill(); ctx.restore();
    }
    if (grown > 0.55) {
      const p = (grown - 0.55) / 0.45;
      ctx.fillStyle = "#ff5f8a";
      for (let i = 0; i < 7; i++) { const a = (i / 7) * kit.TAU; ctx.beginPath(); ctx.ellipse(tx + Math.cos(a) * 14 * p, ty + Math.sin(a) * 14 * p, 9 * p, 9 * p, 0, 0, kit.TAU); ctx.fill(); }
    }
    ctx.fillStyle = grown > 0.55 ? "#ffd84d" : "#5fca70"; kit.circle(tx, ty, 13); ctx.fill();
    ctx.fillStyle = "#23452c"; ctx.strokeStyle = "#23452c"; ctx.lineWidth = 1.8;
    kit.circle(tx - 4.5, ty - 2, 1.9); ctx.fill(); kit.circle(tx + 4.5, ty - 2, 1.9); ctx.fill();
    ctx.beginPath(); grown > 0.55 ? ctx.arc(tx, ty + 1, 4.5, 0.2, Math.PI - 0.2) : ctx.arc(tx, ty + 7, 3.5, Math.PI + 0.4, -0.4); ctx.stroke();
  }

  function draw(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#8fe3e0"); sky.addColorStop(1, "#e9f9d2");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#ffffff99";
    for (const [cx, cy] of [[0.18, 0.28], [0.8, 0.2], [0.62, 0.5]]) for (const [dx, r] of [[-22, 15], [0, 21], [24, 14]]) { kit.circle(kit.W * cx + dx, kit.H * cy, r); ctx.fill(); }
    for (const [h, c] of [[0.8, "#b9e08a"], [0.89, "#8ecb68"]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, kit.H);
      for (let x = 0; x <= kit.W + 20; x += 20) ctx.lineTo(x, kit.H * h + Math.sin(x / 100 + h * 30) * 14);
      ctx.lineTo(kit.W + 20, kit.H); ctx.fill();
    }
    buttons.draw(ctx);

    // How much line is left
    const bw = 120 * kit.px, bx = 18 * kit.px, by = 90 * kit.px, bh = 10 * kit.px;
    ctx.fillStyle = "#0f4a5233"; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh / 2); ctx.fill();
    const left = Math.max(0, 1 - used / data.ink);
    if (left > 0.02) { ctx.fillStyle = "#6b4fd8"; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(bh, bw * left), bh, bh / 2); ctx.fill(); }

    ctx.translate(view.x, view.y);
    ctx.scale(view.s, view.s);
    ctx.lineCap = ctx.lineJoin = "round";
    const [px, py] = data.pot, [tx, ty] = data.tap;

    sprout(ctx, px, py);
    for (const b of sim.world.balls) { ctx.fillStyle = "#2f9fe8"; kit.circle(b.x, b.y, b.r + 1.7); ctx.fill(); }
    ctx.fillStyle = "#b9e6ff";
    for (const b of sim.world.balls) { kit.circle(b.x - 1.5, b.y - 1.7, 1.4); ctx.fill(); }

    // Glass pot with a clay rim
    ctx.fillStyle = "#ffffff40"; ctx.beginPath(); ctx.moveTo(px - 34, py); ctx.lineTo(px - 27, py + 56); ctx.lineTo(px + 27, py + 56); ctx.lineTo(px + 34, py); ctx.fill();
    ctx.strokeStyle = "#e07a45"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px - 34, py); ctx.lineTo(px - 27, py + 56); ctx.lineTo(px + 27, py + 56); ctx.lineTo(px + 34, py); ctx.stroke();
    // Fill mark, turning green when there is enough water
    const mark = py + 56 - data.need * 1.5;
    ctx.setLineDash([5, 6]); ctx.strokeStyle = sim.filled >= sim.need ? "#1f9d55" : "#0f4a52"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 28, mark); ctx.lineTo(px + 28, mark); ctx.stroke(); ctx.setLineDash([]);

    for (const l of sim.lines) if (l.wall) {
      ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(l.bx, l.by); ctx.stroke();
      ctx.strokeStyle = "#b98149"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(l.ax, l.ay - 1.5); ctx.lineTo(l.bx, l.by - 1.5); ctx.stroke();
    }
    for (const [x, y, r] of data.hot) {
      ctx.fillStyle = "#ff7a3355"; kit.circle(x, y, r + 5 + Math.sin(clock * 4) * 1.5); ctx.fill();
      ctx.fillStyle = "#7a2418"; kit.circle(x, y, r); ctx.fill();
      ctx.fillStyle = "#ff6a2b"; kit.circle(x, y, r * 0.72); ctx.fill();
      ctx.fillStyle = "#ffd15c"; kit.circle(x, y, r * 0.34); ctx.fill();
    }

    if (points.length > 1) {
      for (const [w, c] of [[9, "#4a34a8"], [5, "#8d74f0"]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke();
      }
    }
    // Watering can spout
    ctx.fillStyle = "#e8b13a"; ctx.beginPath(); ctx.roundRect(tx - 25, ty - 36, 50, 21, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 9, ty - 17); ctx.lineTo(tx + 9, ty - 17); ctx.lineTo(tx + 13, ty - 5); ctx.lineTo(tx - 13, ty - 5); ctx.fill();
    ctx.fillStyle = "#b97f16"; ctx.beginPath(); ctx.roundRect(tx - 14, ty - 8, 28, 6, 3); ctx.fill();
    if (state === "draw" && !drawing) { const y = ty + 10 + (clock * 14) % 12; ctx.fillStyle = "#2f9fe8"; kit.circle(tx, y, 4); ctx.fill(); }

    for (const p of puffs) { ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - p.t)})`; kit.circle(p.x, p.y, 4 + p.t * 9); ctx.fill(); }
  }

  const saved = Math.floor(Number(kit.load(LEVEL_KEY)));
  load(saved >= 1 && saved <= LEVELS.length ? saved : 1);
  kit.show("Thirsty Sprout", "Draw one line to lead the water into the pot. Fill it up to the mark.", "Tap, then draw");
  kit.start();
})();
