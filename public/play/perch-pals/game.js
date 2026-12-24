// Perch Pals — a bird sorting puzzle by Dev Neon.
// Bring four matching birds together on one branch and they fly off. The rules are in rules.js.
(() => {
  "use strict";

  const LEVEL_KEY = "perch-pals:level", FLY = 0.42;
  // body, wing, beak, crest shape
  const BIRDS = [
    ["#f0484f", "#b92a3b", "#ffc247", 0], ["#2d8fe6", "#1a62ad", "#ffb13b", 1], ["#ffc928", "#e29a0c", "#f0632e", 2],
    ["#3fb56b", "#23824a", "#ffd45e", 0], ["#9a5be0", "#6c35ad", "#ffc247", 1], ["#ff8a3c", "#cf5b16", "#5b3a1a", 2],
    ["#ff86b8", "#dc4f8b", "#ffd45e", 0], ["#3a3f5c", "#22263d", "#ff9d2e", 1], ["#f6f3ea", "#cfc8b4", "#f0632e", 2],
  ];

  let state = "ready", level, branches, birds, past = [], held = -1, cursor = -1, clock = 0, spots = [];

  const kit = Arcade({
    id: "perch-pals",
    label: "Perch Pals bird sorting puzzle. Tap a branch, then the branch to fly to. Or use the arrow keys and Space.",
    update, draw, press, key, resize: layout,
  });
  const playing = () => state === "play";
  const buttons = Cozy.buttons(kit, [
    { icon: "again", on: () => past.length > 0, run: () => { if (playing() && past.length) load(level); } },
    { icon: "undo", on: () => past.length > 0, run: undo },
  ], "#2f2a63");

  function layout() {
    if (!branches) return;
    const top = 118 * kit.px, low = 26 * kit.px, wide = kit.W > kit.H * 1.1;
    const cols = wide ? 4 : 2, rows = Math.ceil(branches.length / cols), pad = 12 * kit.px;
    const w = Math.min((kit.W - pad * 2 - (cols - 1) * 22) / cols, 190), h = Math.min((kit.H - top - low) / rows, 118);
    const left = (kit.W - w * cols - (cols - 1) * 22) / 2, y0 = top + (kit.H - top - low - h * rows) / 2;
    spots = branches.map((_, i) => {
      const c = i % cols;
      return { x: left + c * (w + 22), y: y0 + (Math.floor(i / cols) + 0.82) * h, w, h, flip: c >= cols / 2, cols };
    });
  }

  // Seat positions run from the tree trunk to the tip of the branch.
  const seat = (b, i) => {
    const s = spots[b], t = (i + 0.5) / Perch.ROOM;
    return [s.flip ? s.x + s.w * (1 - t) : s.x + s.w * t, s.y];
  };
  const size = () => Math.min(spots[0].w / 4.4, spots[0].h * 0.52) / 2;

  function load(n) {
    level = n;
    branches = Perch.make(n);
    past = []; held = -1; cursor = -1;
    layout();
    deal();
    kit.hud(level, "Level");
  }
  function deal() {
    birds = branches.flatMap((row, b) => row.map((kind, i) => ({ kind, b, i, t: 1, from: null })));
  }

  function undo() {
    if (!playing() || !past.length) return;
    branches = past.pop();
    held = -1;
    deal();
    kit.tone(420, 0.12, "triangle", 0.07, 280);
  }

  function press(x, y) {
    if (buttons.press(x, y)) return;
    if (state === "ready") { state = "play"; kit.hide(); kit.tone(660, 0.12, "triangle", 0.09, 880); return; }
    if (state === "won") { load(level + 1); state = "play"; return kit.hide(); }
    if (!playing()) return;
    const at = x === undefined ? cursor : spots.findIndex((s) => x > s.x - 10 && x < s.x + s.w + 10 && y > s.y - s.h * 0.82 && y < s.y + s.h * 0.18);
    if (x !== undefined) cursor = -1;
    if (at < 0) { held = -1; return; }
    choose(at);
  }

  function choose(at) {
    if (held < 0) { if (branches[at].length) { held = at; kit.tone(700, 0.08, "sine", 0.08, 950); } return; }
    const n = Perch.count(branches, held, at);
    if (!n) {
      const other = at !== held && branches[at].length;
      if (at !== held) kit.tone(220, 0.12, "triangle", 0.07, 170);
      held = other ? at : -1;
      return;
    }
    past.push(branches.map((b) => b.slice()));
    const a = held;
    held = -1;
    for (let k = 0; k < n; k++) {
      const i = branches[a].length - 1, bird = birds.find((q) => !q.away && q.b === a && q.i === i);
      Object.assign(bird, { from: seat(a, i), b: at, i: branches[at].length, t: -k * 0.16 });
      branches[at].push(branches[a].pop());
    }
    kit.tone(520, 0.2, "sine", 0.07, 1040);
    if (Perch.full(branches[at])) {
      branches[at] = [];
      const delay = 0.16 * n + FLY;
      for (const q of birds) if (!q.away && q.b === at) q.away = { delay: delay + q.i * 0.07, t: 0 };
      setTimeout(() => Cozy.chime(kit, [659, 784, 1046]), delay * 1000);
    }
  }

  function key(code, down) {
    if (!down || !playing()) return;
    const cols = spots[0].cols, n = branches.length;
    if (cursor < 0) cursor = 0;
    else cursor = (cursor + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[code] + n) % n;
  }

  // No legal move that changes anything is left
  const stuck = () => branches.every((_, a) => branches.every((_, b) => !Perch.count(branches, a, b)));

  function update(dt) {
    clock += dt;
    for (const q of birds) {
      if (q.t < 1) q.t = Math.min(1, q.t + dt / FLY);
      if (q.away) q.away.delay > 0 ? (q.away.delay -= dt) : (q.away.t += dt * 0.9);
    }
    birds = birds.filter((q) => !q.away || q.away.t < 1);
    if (playing() && !birds.length) {
      state = "won";
      kit.levelDone();
      kit.save(LEVEL_KEY, level + 1);
      kit.show("Everyone found their flock", `Level ${level} complete`, "Tap for the next level");
      Cozy.chime(kit, [523, 659, 784, 1046, 1318]);
    }
  }

  function drawBird(ctx, x, y, r, kind, face, flap, hop) {
    const [body, wing, beak, crest] = BIRDS[kind];
    ctx.save();
    ctx.translate(x, y - r - hop);
    ctx.scale((face * r) / 20, r / 20);
    ctx.lineCap = ctx.lineJoin = "round";
    if (!flap) { ctx.strokeStyle = beak; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-5, 15); ctx.lineTo(-5, 21); ctx.moveTo(5, 15); ctx.lineTo(5, 21); ctx.stroke(); }
    ctx.fillStyle = wing;
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(-29, 4); ctx.lineTo(-26, 12); ctx.lineTo(-10, 13); ctx.fill();
    ctx.beginPath();
    if (crest === 0) { ctx.moveTo(-6, -15); ctx.lineTo(-9, -27); ctx.lineTo(0, -20); ctx.lineTo(3, -29); ctx.lineTo(8, -14); }
    if (crest === 1) { ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-16, -28, -2, -27); ctx.quadraticCurveTo(-4, -20, 6, -15); }
    if (crest === 2) { ctx.arc(-4, -20, 4, 0, kit.TAU); ctx.moveTo(8, -20); ctx.arc(4, -21, 4, 0, kit.TAU); }
    ctx.fill();
    ctx.fillStyle = body; kit.circle(0, 0, 18); ctx.fill();
    ctx.fillStyle = "#ffffff55"; ctx.beginPath(); ctx.ellipse(4, 8, 9, 8, 0, 0, kit.TAU); ctx.fill();
    ctx.fillStyle = beak; ctx.beginPath(); ctx.moveTo(15, -6); ctx.lineTo(27, -1); ctx.lineTo(15, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; kit.circle(8, -5, 6); ctx.fill();
    ctx.fillStyle = "#1c1830";
    if ((clock + kind * 0.7) % 4 < 0.12) ctx.fillRect(4, -5.5, 8, 2); else { kit.circle(9.5, -5, 3); ctx.fill(); }
    ctx.fillStyle = wing;
    ctx.save(); ctx.translate(-5, 2); ctx.rotate(flap ? Math.sin(clock * 34) * 0.9 - 0.4 : 0.25);
    ctx.beginPath(); ctx.ellipse(-5, 3, 12, 7, 0, 0, kit.TAU); ctx.fill(); ctx.restore();
    ctx.restore();
  }

  function draw(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, kit.H);
    sky.addColorStop(0, "#a9c8ff"); sky.addColorStop(0.7, "#ffe3cf"); sky.addColorStop(1, "#ffd0b8");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#fff4d6"; kit.circle(kit.W * 0.5, kit.H * 0.42, 74); ctx.fill();
    for (const [h, c] of [[0.8, "#c9b6e8"], [0.88, "#a892d6"], [0.95, "#8873bd"]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, kit.H);
      for (let x = 0; x <= kit.W + 20; x += 20) ctx.lineTo(x, kit.H * h + Math.sin(x / 70 + h * 40) * 13);
      ctx.lineTo(kit.W + 20, kit.H); ctx.fill();
    }
    ctx.lineCap = "round";
    // Trunks behind the inner or outer ends of the branches
    const trunks = new Set(spots.map((s) => (s.flip ? s.x + s.w + 8 : s.x - 8)));
    for (const x of trunks) { ctx.fillStyle = "#6b4530"; ctx.fillRect(x - 9, 0, 18, kit.H); ctx.fillStyle = "#875a3f"; ctx.fillRect(x - 6, 0, 5, kit.H); }

    spots.forEach((s, b) => {
      const root = s.flip ? s.x + s.w + 6 : s.x - 6, tip = s.flip ? s.x : s.x + s.w, d = s.flip ? 1 : -1;
      if (b === held || b === cursor) { ctx.fillStyle = b === held ? "#ffffffb0" : "#ffffff60"; ctx.beginPath(); ctx.roundRect(s.x - 6, s.y - s.h * 0.76, s.w + 12, s.h * 0.9, 16); ctx.fill(); }
      ctx.fillStyle = "#6b4530";
      ctx.beginPath(); ctx.moveTo(root, s.y - 3); ctx.lineTo(tip, s.y); ctx.lineTo(tip, s.y + 6); ctx.lineTo(root, s.y + 13); ctx.fill();
      ctx.fillStyle = "#59b06a";
      for (const [o, a] of [[0, 0.5], [10, -0.4]]) { ctx.beginPath(); ctx.ellipse(tip + d * o, s.y + 7, 9, 4.5, a * d, 0, kit.TAU); ctx.fill(); }
    });

    const r = size(), top = held >= 0 ? branches[held] : [];
    for (const q of birds) {
      const [x, y] = seat(q.b, q.i), face = spots[q.b].flip ? -1 : 1;
      if (q.away && q.away.delay <= 0) { const t = q.away.t; drawBird(ctx, x + face * t * 120, y - t * t * kit.H - t * 60, r, q.kind, face, true, 0); continue; }
      if (q.t < 1) {
        const t = Math.max(0, q.t), e = t * t * (3 - 2 * t), [fx, fy] = q.from;
        drawBird(ctx, fx + (x - fx) * e, fy + (y - fy) * e - Math.sin(e * Math.PI) * 34, r, q.kind, x >= fx ? 1 : -1, q.t > 0, 0);
        continue;
      }
      // The birds that would fly hop on the spot
      let lift = 0;
      if (q.b === held && !q.away) { let k = top.length - 1; while (k > 0 && top[k - 1] === top[top.length - 1]) k--; if (q.i >= k) lift = 5 + Math.abs(Math.sin(clock * 7 + q.i)) * 7; }
      drawBird(ctx, x, y - 3, r, q.kind, face, false, lift);
    }
    buttons.draw(ctx);
    if (playing() && birds.every((q) => q.t >= 1 && !q.away) && stuck()) {
      ctx.fillStyle = "#2f2a63"; ctx.font = `700 ${16 * kit.px}px "Trebuchet MS", system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.fillText("No moves left. Undo or start again.", kit.W / 2, kit.H - 12 * kit.px);
    }
  }

  const saved = Math.floor(Number(kit.load(LEVEL_KEY)));
  load(saved >= 1 && saved < 10000 ? saved : 1);
  kit.show("Perch Pals", "Tap a branch, then tap where its birds should fly. Four matching birds on one branch fly home.", "Tap to start");
  kit.start();
})();
