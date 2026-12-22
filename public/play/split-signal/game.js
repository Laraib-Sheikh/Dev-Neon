// Split Signal — a one-button runner by Dev Neon.
// Two mirrored sparks: hold to spread them apart, let go to bring them together.
(() => {
  "use strict";

  const NARROW = 24, WIDE = 128; // distance of each spark from the centre line
  const SHIFT = 430; // how fast the sparks slide, units/s
  const SPARK_R = 8;
  const CENTRE_HALF = 72; // half-width of a block in the middle
  const SIDE_IN = 78, SIDE_OUT = 180; // edges of the blocks at the sides

  let state = "ready", holding = false, offset = NARROW, rows, bits, trail, score, distance, lastKind, topY;

  const kit = Arcade({
    id: "split-signal",
    label: "Split Signal game. Hold to spread two sparks apart, release to bring them together, and dodge the blocks.",
    update, draw, press, release,
  });

  const cx = () => kit.W / 2;
  const sparkY = () => kit.H * 0.7;
  const ramp = (from, to) => from + (to - from) * Math.min(score / 60, 1);

  function reset() {
    rows = []; bits = []; trail = []; score = 0; distance = 0; lastKind = "centre"; topY = -40; offset = NARROW;
    kit.hud(0);
  }

  function press() {
    if (state === "over" && !kit.canRestart()) return;
    holding = true;
    if (state === "play") return kit.tone(420, 0.08, "triangle", 0.06, 560);
    reset();
    state = "play";
    kit.hide();
    kit.tone(440, 0.15, "triangle", 0.1, 660);
  }

  function release() { holding = false; }

  function addRow() {
    const swap = Math.random() < 0.65;
    const kind = swap === (lastKind === "centre") ? "sides" : "centre";
    const h = 22 + Math.random() * ramp(20, 110);
    const gap = ramp(250, 215);
    const y = topY - h;
    // One-sided blocks are only for looks: the sparks are mirrored, so the move is the same.
    const only = kind === "sides" && Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    rows.push({ kind, only, y, h });
    if (Math.random() < 0.45) bits.push({ side: Math.random() < 0.5 ? -1 : 1, off: Math.random() < 0.5 ? NARROW : WIDE, y: y - gap / 2 });
    lastKind = kind;
    topY = y - gap;
  }

  const rects = (row) =>
    row.kind === "centre"
      ? [[-CENTRE_HALF, CENTRE_HALF]]
      : [[-SIDE_OUT, -SIDE_IN], [SIDE_IN, SIDE_OUT]].filter((_, i) => !row.only || (row.only < 0) === (i === 0));

  function touches(row, x, y) {
    return rects(row).some(([l, r]) => {
      const nx = Math.max(l, Math.min(r, x)), ny = Math.max(row.y, Math.min(row.y + row.h, y));
      return Math.hypot(x - nx, y - ny) < SPARK_R - 1;
    });
  }

  function update(dt) {
    if (state === "over") return;
    const goal = holding ? WIDE : NARROW;
    offset += Math.sign(goal - offset) * Math.min(Math.abs(goal - offset), SHIFT * dt);
    const fall = (state === "play" ? ramp(235, 400) : 120) * dt;
    distance += fall;
    for (const t of trail) t.y += fall;
    trail.push({ off: offset, y: sparkY() });
    if (trail.length > 34) trail.shift();
    if (state !== "play") return;

    topY += fall;
    while (topY > -60) addRow();
    for (const b of bits) {
      b.y += fall;
      if (Math.abs(b.y - sparkY()) < 16 && Math.abs(b.off - offset) < 18) {
        b.done = true;
        score += 2;
        kit.hud(score);
        kit.tone(720, 0.12, "sine", 0.1, 960);
        kit.burst(cx() + b.side * b.off, b.y, kit.neon, 10);
        kit.label(cx() + b.side * b.off, b.y - 14, "+2");
      }
    }
    for (const row of rows) {
      row.y += fall;
      if (!row.passed && row.y > sparkY() + SPARK_R) {
        row.passed = true;
        score++;
        kit.hud(score);
        kit.tone(330, 0.06, "sine", 0.05);
      }
      const side = [-1, 1].find((s) => touches(row, s * offset, sparkY()));
      if (side) {
        state = "over";
        kit.burst(cx() - offset, sparkY(), kit.neon, 24);
        kit.burst(cx() + offset, sparkY(), kit.rust, 24);
        kit.end(score, row.kind === "centre" ? "Hold to go around a block in the middle." : "Let go to slip between blocks at the sides.");
        return;
      }
    }
    rows = rows.filter((r) => r.y < kit.H + 20);
    bits = bits.filter((b) => !b.done && b.y < kit.H + 20);
  }

  function draw(ctx) {
    ctx.translate(cx(), 0);
    // Track edges and moving ticks give a sense of speed.
    ctx.strokeStyle = "rgba(59,227,180,0.2)";
    ctx.lineWidth = 2;
    ctx.strokeRect(-SIDE_OUT, -10, SIDE_OUT * 2, kit.H + 20);
    ctx.fillStyle = "rgba(59,227,180,0.16)";
    for (let y = (distance % 60) - 60; y < kit.H; y += 60) ctx.fillRect(-1, y, 2, 22);

    for (const row of rows) for (const [l, r] of rects(row)) {
      ctx.beginPath();
      ctx.roundRect(l, row.y, r - l, row.h, 5);
      ctx.fillStyle = "#1d3a30";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#7fa395";
      ctx.stroke();
    }

    ctx.fillStyle = kit.paper;
    for (const b of bits) {
      ctx.save();
      ctx.translate(b.side * b.off, b.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }

    for (const [side, color, rgb] of [[-1, kit.neon, "59,227,180"], [1, kit.rust, "255,138,76"]]) {
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        ctx.globalAlpha = (i / trail.length) * 0.7;
        ctx.lineWidth = (i / trail.length) * 7;
        ctx.beginPath();
        ctx.moveTo(side * trail[i - 1].off, trail[i - 1].y);
        ctx.lineTo(side * trail[i].off, trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (state === "over") continue;
      kit.glow(side * offset, sparkY(), 26, rgb);
      kit.circle(side * offset, sparkY(), SPARK_R);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  reset();
  kit.show("Split Signal", "Hold to spread the sparks apart. Let go to bring them together.", "Tap or press Space to start");
  kit.start();
})();
