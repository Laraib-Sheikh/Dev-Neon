// Hedgehog Hearts — a pull-the-pin puzzle by Dev Neon.
// Pull the pins in the right order so the two hedgehogs can roll together.
// The rules are in sim.js. Every level was played through by a checker and can be won.
(() => {
  "use strict";

  const LEVELS = [
    ".xxhpx.xx c",
    ".xxhpxepx c",
    "bxxhppelx bpx.op.px r",
    "hpxwxpepx .opepxwxx l",
    "hpowpowlx .oxbpxepx r",
    "epphpxepx .oo.ox.px r",
    "bxpwxxhpx wrpepx.px r",
    "wpphlxwpx .oo.ppelx l",
    ".xo.pxhpx .xpepx.px c",
    "hpxerpbxx .xowppblx c",
    ".px.xxhpx eppelx.px c",
    "hpobxowpx .ppexoepx l",
    ".ooblxepx .ox.oohpx .pxwrp.px r",
    "bpxhppexx .oxwpp.xx c",
    "hppelo.ox .ppblxwpx c",
    "hpo.ooexx .pp.rpwpx r",
    "epo.oxhpx epo.lp.px c",
    "hpxexpbpx wxp.op.lx c",
    ".po.lohpx epoexowpx l",
    ".oo.oohpx epp.op.px c",
    ".oohpxwpx epowpxbpx r",
    "exphpo.ox .xx.ppepx r",
    "hpxbxowpx wppelxbpx r",
    "hpxerp.xx wpxbpxbpx r",
    ".ophpx.ox eppwpx.ox l",
    "brphxpwpx expwlx.ox r",
    "wxoexxhpx .rpwpobxx r",
    "hpxbxoepx .rp.ppwlx l",
    "wpxhrpbpx .poexx.px c",
    "erp.pphlx wrpbpowlx c",
  ];

  const STEP = Drops.STEP, LEVEL_KEY = "hedgehog-hearts:level";
  let state = "ready", level, sim, spare = 0, clock = 0, ending = 0, picked = -1, view = { x: 0, y: 0, s: 1 };
  let puffs = [], hearts = [], slide = [];

  const kit = Arcade({
    id: "hedgehog-hearts",
    label: "Hedgehog Hearts pin puzzle. Tap a pin to pull it out, or choose one with the arrow keys and press Space.",
    update, draw, press, key, move, resize: layout,
  });
  const buttons = Cozy.buttons(kit, [{ icon: "again", run: () => { if (state === "play" || state === "lost") { load(level); state = "play"; kit.hide(); } } }], "#3d2417");

  function layout() {
    if (!sim) return;
    // On wide screens the board sits between the score and the buttons, at full height.
    const wide = kit.W > kit.H * 1.3, top = (wide ? 20 : 112) * kit.px, low = 20 * kit.px;
    const s = Math.min((kit.W - (wide ? 270 * kit.px : 24)) / sim.W, (kit.H - top - low) / sim.H, wide ? 2.4 : 1.5);
    view = { s, x: (kit.W - sim.W * s) / 2, y: top + (kit.H - top - low - sim.H * s) / 2 };
  }

  function load(n) {
    level = n;
    sim = HeartSim(LEVELS[n - 1]);
    for (let i = 0; i < 1100 && !sim.resting(); i++) sim.step(); // let everything settle first
    sim.events.length = 0;
    puffs = []; hearts = []; slide = [];
    picked = -1; ending = 0; spare = 0;
    layout();
    kit.hud(level, `of ${LEVELS.length}`);
  }

  const inside = (x, y) => [(x - view.x) / view.s, (y - view.y) / view.s];
  function pinAt(x, y) {
    const [px, py] = inside(x, y);
    let best = -1, near = 24;
    sim.pins.forEach((l, i) => {
      if (l.off) return;
      const lx = l.bx - l.ax, ly = l.by - l.ay;
      const t = Math.max(0, Math.min(1, ((px - l.ax) * lx + (py - l.ay) * ly) / (lx * lx + ly * ly)));
      const d = Math.hypot(px - l.ax - lx * t, py - l.ay - ly * t);
      if (d < near) { near = d; best = i; }
    });
    return best;
  }

  function press(x, y) {
    if (buttons.press(x, y)) return;
    if (state === "ready") { state = "play"; kit.hide(); kit.tone(440, 0.15, "triangle", 0.1, 660); return; }
    if (state === "won") { load(level === LEVELS.length ? 1 : level + 1); state = "play"; return kit.hide(); }
    if (state === "lost") { load(level); state = "play"; return kit.hide(); }
    if (state !== "play") return;
    pull(x === undefined ? picked : pinAt(x, y));
  }

  function pull(i) {
    if (!sim.pull(i)) return;
    slide.push({ pin: sim.pins[i], t: 0 });
    if (picked === i) picked = -1;
    kit.tone(520, 0.12, "square", 0.05, 900);
  }

  function key(code, down) {
    if (!down || state !== "play") return;
    const n = sim.pins.length, dir = code === "ArrowLeft" || code === "ArrowUp" ? -1 : 1;
    for (let k = 1, i = picked < 0 && dir < 0 ? 0 : picked; k <= n; k++) {
      i = (i + dir + n) % n;
      if (!sim.pins[i].off) { picked = i; return; }
    }
  }

  function move(x, y, held) { if (!held && state === "play") picked = pinAt(x, y); }

  function update(dt) {
    clock += dt;
    if (state === "play" || state === "ending") {
      spare += dt;
      while (spare >= STEP) {
        spare -= STEP;
        sim.step();
        if (state === "play" && !sim.pins.some((p) => !p.off) && sim.state === "play" && sim.resting()) finish("apart");
      }
      if (state === "play" && sim.state !== "play") finish(sim.state);
      if (sim.events.length) kit.tone(900, 0.12, "sine", 0.025, 200);
      for (const [, x, y] of sim.events.splice(0)) puffs.push({ x, y, t: 0 });
    }
    for (const p of puffs) { p.t += dt * 1.4; p.y -= 26 * dt; }
    for (const h of hearts) { h.t += dt * 0.6; h.y -= 42 * dt; }
    for (const s of slide) s.t += dt * 4;
    puffs = puffs.filter((p) => p.t < 1);
    hearts = hearts.filter((h) => h.t < 1);
    slide = slide.filter((s) => s.t < 1);
    if (state === "ending" && (ending -= dt) <= 0) result();
  }

  let outcome = "";
  function finish(how) {
    outcome = how;
    state = "ending";
    ending = how === "won" ? 1.1 : 0.8;
    if (how === "won") {
      const [a, b] = sim.hogs;
      for (let i = 0; i < 9; i++) hearts.push({ x: (a.x + b.x) / 2 + (i % 3 - 1) * 20, y: (a.y + b.y) / 2 - i * 7, t: -i * 0.07, s: 0.8 + (i % 4) * 0.25 });
      Cozy.chime(kit, [523, 659, 784, 1046]);
    } else kit.tone(260, 0.4, "triangle", 0.1, 90);
  }

  function result() {
    kit.levelDone();
    if (outcome === "won") {
      state = "won";
      const last = level === LEVELS.length;
      kit.save(LEVEL_KEY, last ? 1 : level + 1);
      kit.show("Together again", last ? "You finished every level" : `Level ${level} complete`, last ? "Tap to start again" : "Tap for the next level");
    } else {
      state = "lost";
      kit.show("Not this time", { burnt: "The embers were too hot. Cool them with water first.", crushed: "The boulder fell on a hedgehog.", apart: "They could not reach each other." }[outcome], "Tap to try again");
    }
  }

  /* ---------- drawing ---------- */
  function stroke(ctx, l, width, color) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(l.bx, l.by); ctx.stroke();
  }

  function drawPin(ctx, l, lit) {
    const [hx, hy, ex, ey] = l.head ? [l.bx, l.by, l.ax, l.ay] : [l.ax, l.ay, l.bx, l.by];
    if (lit) stroke(ctx, l, 17, "#fff8");
    stroke(ctx, l, 10, "#7a4a12");
    stroke(ctx, l, 7, "#ffc53d");
    ctx.strokeStyle = "#ffe9a3"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx + (ex - hx) * 0.15 - (hx === ex ? 1.5 : 0), hy + (ey - hy) * 0.15 - (hy === ey ? 1.5 : 0));
    ctx.lineTo(ex - (hx === ex ? 1.5 : 0), ey - (hy === ey ? 1.5 : 0)); ctx.stroke();
    ctx.lineWidth = 10; ctx.strokeStyle = "#7a4a12"; kit.circle(hx, hy, 9); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = "#ffc53d"; kit.circle(hx, hy, 9); ctx.stroke();
  }

  function drawHog(ctx, b, other) {
    const happy = sim.state === "won", sad = sim.victim === b;
    const face = other.x >= b.x ? 1 : -1;
    ctx.save();
    ctx.translate(b.x, b.y);
    // Spikes turn as the hedgehog rolls; the face stays upright.
    ctx.save();
    ctx.rotate(b.turn);
    ctx.fillStyle = b.waiting ? "#8a5a3c" : "#5f4130";
    ctx.beginPath();
    for (let i = 0; i < 28; i++) { const a = (i / 28) * kit.TAU, r = i % 2 ? 15.5 : 21; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.fill();
    ctx.restore();
    ctx.scale(face, 1);
    ctx.fillStyle = "#f6d3a5";
    ctx.beginPath(); ctx.ellipse(5, 3, 11.5, 11, 0, 0, kit.TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, -9, 4.5, 4.5, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = "#2b1a10";
    kit.circle(16.5, 3, 3.1); ctx.fill();
    ctx.strokeStyle = "#2b1a10"; ctx.lineWidth = 1.8;
    const blink = clock % 3.4 < 0.12;
    if (sad) for (const x of [3, 11]) { ctx.beginPath(); ctx.moveTo(x - 2, -3); ctx.lineTo(x + 2, 1); ctx.moveTo(x + 2, -3); ctx.lineTo(x - 2, 1); ctx.stroke(); }
    else if (happy || blink) for (const x of [3, 11]) { ctx.beginPath(); ctx.arc(x, 0.5, 2.6, Math.PI, 0); ctx.stroke(); }
    else for (const x of [3, 11]) { kit.circle(x, -1, 2.5); ctx.fill(); ctx.fillStyle = "#fff"; kit.circle(x + 0.8, -2, 0.9); ctx.fill(); ctx.fillStyle = "#2b1a10"; }
    ctx.beginPath(); sad ? ctx.arc(9, 10, 3, Math.PI + 0.4, -0.4) : ctx.arc(9, 6, 3, 0.4, Math.PI - 0.4); ctx.stroke();
    ctx.fillStyle = "#ff8f7a99"; kit.circle(0, 6, 2.8); ctx.fill();
    if (b.waiting) { // a red bow
      ctx.fillStyle = "#e8415a";
      ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(-13, -21); ctx.lineTo(-12, -11); ctx.closePath(); ctx.moveTo(-4, -16); ctx.lineTo(5, -22); ctx.lineTo(5, -12); ctx.closePath(); ctx.fill();
      kit.circle(-4, -16, 3); ctx.fill();
    }
    ctx.restore();
  }

  function heart(ctx, x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + 9 * s);
    ctx.bezierCurveTo(x - 17 * s, y - 3 * s, x - 7 * s, y - 14 * s, x, y - 5 * s);
    ctx.bezierCurveTo(x + 7 * s, y - 14 * s, x + 17 * s, y - 3 * s, x, y + 9 * s);
    ctx.fill();
  }

  function draw(ctx) {
    // Autumn sky and hills behind the burrow
    const sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#f58f52"); sky.addColorStop(1, "#ffd08a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    for (const [h, a, c] of [[0.42, 26, "#e8743f"], [0.58, 20, "#c95732"], [0.76, 16, "#99402c"]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, kit.H);
      for (let x = 0; x <= kit.W + 20; x += 20) ctx.lineTo(x, kit.H * h + Math.sin(x / 90 + h * 9) * a);
      ctx.lineTo(kit.W + 20, kit.H); ctx.fill();
    }
    buttons.draw(ctx);

    ctx.translate(view.x, view.y);
    ctx.scale(view.s, view.s);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.fillStyle = "#4a2a1a"; ctx.beginPath(); ctx.roundRect(-9, -9, sim.W + 18, sim.H + 18, 18); ctx.fill();
    ctx.fillStyle = "#7d4a2d"; ctx.fillRect(0, 0, sim.W, sim.H);
    ctx.fillStyle = "#6f4027";
    for (let i = 0; i < 26; i++) { kit.circle((i * 97) % sim.W, (i * 61) % sim.H, 4 + (i % 4) * 2); ctx.fill(); }

    // Ground under the sloping burrow floor
    const f = sim.lines.filter((l) => !l.pin).slice(-3);
    ctx.fillStyle = "#4a2a1a";
    ctx.beginPath(); ctx.moveTo(0, sim.H); ctx.lineTo(f[0].ax, f[0].ay); for (const l of f) ctx.lineTo(l.bx, l.by); ctx.lineTo(sim.W, sim.H); ctx.fill();
    for (const l of sim.lines) if (!l.pin) stroke(ctx, l, 9, "#4a2a1a");
    for (const l of sim.lines) if (!l.pin && l.ax !== l.bx && l.ay > 0) { ctx.save(); ctx.translate(0, -3); stroke(ctx, l, 3, "#8fbf4a"); ctx.restore(); }

    for (const b of sim.world.balls) {
      if (b.kind === "water") { ctx.fillStyle = "#3fb7f2"; kit.circle(b.x, b.y, b.r + 1.8); ctx.fill(); }
    }
    for (const b of sim.world.balls) {
      if (b.kind === "water") { ctx.fillStyle = "#a9e4ff"; kit.circle(b.x - 2, b.y - 2, 1.7); ctx.fill(); }
      if (b.kind === "ember") {
        ctx.fillStyle = "#c22a12"; kit.circle(b.x, b.y, b.r + 1); ctx.fill();
        ctx.fillStyle = Math.sin(clock * 5 + b.x) > 0 ? "#ff8a1f" : "#ff6d1a"; kit.circle(b.x, b.y, b.r - 1.2); ctx.fill();
        ctx.fillStyle = "#ffe26b"; kit.circle(b.x, b.y + 0.5, 2.3); ctx.fill();
      }
      if (b.kind === "stone") {
        ctx.fillStyle = "#6d6a72"; kit.circle(b.x, b.y, b.r + 0.6); ctx.fill();
        ctx.fillStyle = "#9b98a1"; kit.circle(b.x - 1, b.y - 1.4, b.r - 2.4); ctx.fill();
      }
      if (b.kind === "boulder") {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.turn);
        ctx.fillStyle = "#55525c"; ctx.beginPath();
        for (let i = 0; i < 9; i++) { const a = (i / 9) * kit.TAU; ctx.lineTo(Math.cos(a) * 20.5, Math.sin(a) * 20.5); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#8b8794"; ctx.beginPath(); ctx.arc(-2, -3, 13, 0, kit.TAU); ctx.fill();
        ctx.strokeStyle = "#55525c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(0, 0); ctx.lineTo(-2, 8); ctx.stroke();
        ctx.restore();
      }
    }
    sim.pins.forEach((l, i) => { if (!l.off) drawPin(ctx, l, i === picked); });
    for (const { pin, t } of slide) {
      const dx = pin.ax === pin.bx ? 0 : (pin.head ? 1 : -1) * 90 * t, dy = pin.ax === pin.bx ? -80 * t : 0;
      ctx.save(); ctx.globalAlpha = 1 - t; ctx.translate(dx, dy); drawPin(ctx, pin, false); ctx.restore();
    }
    const [a, b] = sim.hogs;
    drawHog(ctx, a, b); drawHog(ctx, b, a);
    for (const p of puffs) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - p.t)})`; kit.circle(p.x, p.y, 5 + p.t * 9); ctx.fill(); }
    for (const h of hearts) if (h.t > 0) { ctx.globalAlpha = Math.min(1, 2 * (1 - h.t)); ctx.fillStyle = "#ff5a78"; heart(ctx, h.x + Math.sin(h.t * 9 + h.s * 5) * 6, h.y, h.s); }
    ctx.globalAlpha = 1;
  }

  const saved = Math.floor(Number(kit.load(LEVEL_KEY)));
  load(saved >= 1 && saved <= LEVELS.length ? saved : 1);
  kit.show("Hedgehog Hearts", "Pull the pins in the right order so the hedgehogs can meet. Keep them away from embers and falling boulders.", "Tap to start");
  kit.start();
})();
