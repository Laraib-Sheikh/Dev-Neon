// Bank Shot — an aiming game by Dev Neon.
// Bounce one shot off the walls to hit every target. Three shots per level.
(() => {
  "use strict";

  const AW = 340, AH = 480; // arena size
  const R = 7, TARGET = 15;
  const SPEED = 640, STEP = 1 / 240;
  const SHOTS = 3;
  const LIME = "#b8e94f";
  const HOME = { x: AW / 2, y: AH - 22 };

  let state = "ready", level, score, shots, targets, blocks, bounces, aim = -Math.PI / 2;
  let ball = null, trail = [], spare = 0, wait = 0, held = 0, aiming = false, fire = false, answer, view = { x: 0, y: 0, s: 1 };

  const kit = Arcade({
    id: "bank-shot",
    label: "Bank Shot aiming game. Drag to aim and let go to shoot, or use the left and right arrow keys and Space.",
    update, draw, press, move, release, key, resize: layout,
  });

  function layout() {
    const top = 70 * kit.px, free = kit.H - top - 26 * kit.px;
    const s = Math.min((kit.W - 20) / AW, free / AH);
    view = { s, x: (kit.W - AW * s) / 2, y: top + (free - AH * s) / 2 };
  }

  const inside = (x, y) => x < R || x > AW - R || y < R || y > AH - R
    || blocks.some((b) => x > b.x - R && x < b.x + b.w + R && y > b.y - R && y < b.y + b.h + R);

  const launch = (angle) => ({ x: HOME.x, y: HOME.y, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED, left: bounces });

  // One fixed step. The aiming line, the level builder and real shots all use it,
  // so a shot always goes exactly where the line says.
  function advance(b) {
    let hit = false;
    const nx = b.x + b.vx * STEP, ny = b.y + b.vy * STEP;
    if (inside(nx, b.y)) { b.vx *= -1; hit = true; } else b.x = nx;
    if (inside(b.x, ny)) { b.vy *= -1; hit = true; } else b.y = ny;
    if (hit) b.left--;
    return hit;
  }

  const touches = (b, t) => Math.hypot(b.x - t.x, b.y - t.y) < R + TARGET;

  function clears(angle, list) {
    const b = launch(angle), open = new Set(list);
    while (b.left >= 0 && open.size) {
      advance(b);
      for (const t of open) if (touches(b, t)) open.delete(t);
    }
    return !open.size;
  }

  // Plays a random shot first, then puts the targets on its path. That way every
  // level can be cleared with a single shot.
  function build() {
    bounces = Math.min(3 + Math.floor(level / 3), 7);
    const want = Math.min(2 + Math.floor(level / 2), 7), walls = Math.min(Math.floor(level / 2), 5);
    for (let tries = 0; ; tries++) {
      blocks = [];
      while (blocks.length < walls) {
        const flat = Math.random() < 0.5, w = flat ? 60 + Math.random() * 50 : 16, h = flat ? 16 : 60 + Math.random() * 50;
        const b = { x: 34 + Math.random() * (AW - 68 - w), y: 50 + Math.random() * (AH - 210 - h), w, h };
        if (blocks.every((o) => b.x > o.x + o.w + 26 || o.x > b.x + b.w + 26 || b.y > o.y + o.h + 26 || o.y > b.y + b.h + 26)) blocks.push(b);
        else if (Math.random() < 0.05) break;
      }
      answer = -Math.PI * (0.12 + Math.random() * 0.76);
      const b = launch(answer), path = [];
      while (b.left >= 0) { advance(b); path.push({ x: b.x, y: b.y, bounced: b.left < bounces }); }
      targets = [];
      const count = tries < 200 ? want : 2;
      for (let k = 0; k < 90 && targets.length < count; k++) {
        const p = path[Math.floor(Math.random() * path.length)];
        // At least all but one target needs a bounce.
        if (!p.bounced && (targets.some((t) => !t.bounced) || level > 3)) continue;
        const free = p.y < AH - 90 && p.x > TARGET + 4 && p.x < AW - TARGET - 4 && p.y > TARGET + 4
          && targets.every((t) => Math.hypot(t.x - p.x, t.y - p.y) > 54)
          && blocks.every((o) => p.x > o.x + o.w + TARGET || p.x < o.x - TARGET || p.y > o.y + o.h + TARGET || p.y < o.y - TARGET);
        if (free) targets.push({ ...p, r: TARGET });
      }
      // Must also work when the aim is slightly off.
      if (targets.length === count && [-0.006, 0, 0.006].every((d) => clears(answer + d, targets))) return;
    }
  }

  const status = () => kit.hud(score, `Level ${level} · ${shots} ${shots === 1 ? "shot" : "shots"} left`);

  function startLevel(n) {
    level = n;
    shots = SHOTS;
    ball = null;
    trail = [];
    build();
    aim = -Math.PI / 2;
    status();
  }

  function reset() { score = 0; startLevel(1); }

  function press(x, y) {
    if (state !== "play") {
      if (state === "over") reset();
      state = "play";
      kit.hide();
      return kit.tone(440, 0.15, "triangle", 0.1, 660);
    }
    if (x === undefined) return shoot();
    aiming = true;
    point(x, y);
  }
  function move(x, y) { if (state === "play") point(x, y); }
  function release() { if (aiming) fire = true; aiming = false; }
  function key(code, down) {
    if (!code) { held = 0; fire = aiming = false; return; } // window lost focus: cancel the shot
    const dir = code === "ArrowLeft" ? -1 : code === "ArrowRight" ? 1 : 0;
    if (dir && down) held = held || dir * 0.001;
    else if (dir) held = 0;
  }

  function point(x, y) {
    const dx = (x - view.x) / view.s - HOME.x, dy = (y - view.y) / view.s - HOME.y;
    if (Math.hypot(dx, dy) > 14) setAim(Math.atan2(dy, dx));
  }
  function setAim(a) {
    if (a > Math.PI / 2) a -= kit.TAU; // left and below
    aim = Math.max(-Math.PI + 0.12, Math.min(-0.12, a));
  }

  function shoot() {
    if (ball || wait > 0 || shots <= 0) return;
    shots--;
    ball = launch(aim);
    trail = [];
    spare = 0;
    status();
    kit.tone(300, 0.18, "square", 0.05, 720);
  }

  const screen = (o) => [view.x + o.x * view.s, view.y + o.y * view.s];

  function update(dt) {
    if (state !== "play") return;
    if (held) { // turns slowly at first, for fine aiming
      held = Math.sign(held) * Math.min(Math.abs(held) + dt * 1.6, 1.5);
      setAim(aim + held * dt);
    }
    if (fire) { fire = false; shoot(); }
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) startLevel(level + 1);
      return;
    }
    if (!ball) return;
    spare += dt;
    while (ball && spare >= STEP) {
      spare -= STEP;
      if (advance(ball)) {
        if (ball.left < 0) { kit.burst(...screen(ball), LIME, 6); ball = null; break; }
        kit.tone(260 + (bounces - ball.left) * 45, 0.07, "triangle", 0.08);
      }
      for (const t of targets) if (!t.done && touches(ball, t)) {
        t.done = true;
        kit.burst(...screen(t), LIME, 16);
        kit.tone(520 + targets.filter((o) => o.done).length * 80, 0.16, "sine", 0.12);
      }
    }
    if (ball) { trail.push([ball.x, ball.y]); if (trail.length > 26) trail.shift(); }
    if (targets.every((t) => t.done)) {
      const points = shots + 1; // 3 for one shot, 2 for two, 1 for three
      score += points;
      ball = null;
      wait = 0.9;
      status();
      kit.label(kit.W / 2, view.y + 150 * view.s, points === 3 ? "One shot! +3" : `Cleared +${points}`);
      kit.tone(523, 0.35, "sine", 0.12, 1046);
    } else if (!ball && shots === 0) {
      state = "over";
      const left = targets.filter((t) => !t.done).length;
      kit.end(score, `${left} ${left === 1 ? "target" : "targets"} left on level ${level}. Every level can be cleared in one shot.`);
    }
  }

  function draw(ctx) {
    ctx.translate(view.x, view.y);
    ctx.scale(view.s, view.s);
    ctx.fillStyle = "#11200f";
    ctx.strokeStyle = LIME;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, 0, AW, AH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#55782a";
    for (const b of blocks) { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 4); ctx.fill(); }

    for (const t of targets) {
      kit.circle(t.x, t.y, TARGET);
      ctx.lineWidth = 3;
      ctx.strokeStyle = t.done ? "rgba(250,250,247,0.15)" : kit.rust;
      ctx.stroke();
      if (t.done) continue;
      kit.circle(t.x, t.y, 6);
      ctx.fillStyle = kit.rust;
      ctx.fill();
    }

    // Aiming line: up to the first bounce and a little way after it.
    if (!ball && wait <= 0 && state !== "over") {
      const b = launch(aim);
      let after = 0;
      ctx.fillStyle = kit.paper;
      for (let i = 0; i < 700 && after < 26; i++) {
        advance(b);
        if (b.left < bounces) after++;
        if (i % 7 === 6) { ctx.globalAlpha = after ? 0.4 : 0.75; ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3); }
      }
      ctx.globalAlpha = 1;
    }

    // Launcher
    ctx.save();
    ctx.translate(HOME.x, HOME.y);
    ctx.rotate(aim);
    ctx.fillStyle = LIME;
    ctx.beginPath();
    ctx.roundRect(4, -6, 24, 12, 4);
    ctx.fill();
    ctx.restore();
    kit.circle(HOME.x, HOME.y, 13);
    ctx.fillStyle = kit.paper;
    ctx.fill();
    // Dots on the launcher show the shots left.
    ctx.fillStyle = "#11200f";
    for (let i = 0; i < shots; i++) { kit.circle(HOME.x + (i - (shots - 1) / 2) * 7, HOME.y, 2.5); ctx.fill(); }

    if (ball) {
      ctx.fillStyle = LIME;
      trail.forEach(([x, y], i) => { ctx.globalAlpha = (i / trail.length) * 0.5; kit.circle(x, y, R * (0.4 + (0.6 * i) / trail.length)); ctx.fill(); });
      ctx.globalAlpha = 1;
      kit.circle(ball.x, ball.y, R);
      ctx.fillStyle = kit.paper;
      ctx.fill();
    }
  }

  layout();
  reset();
  kit.show("Bank Shot", "Hit every target by bouncing off the walls. You get three shots per level.", "Tap or press Space to start");
  kit.start();
})();
