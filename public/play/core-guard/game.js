// Core Guard — a reflex game by Dev Neon.
// Turn the shield to stop orange threats, and move it aside to let green data in.
(() => {
  "use strict";

  const SHIELD_R = 82;
  const SHIELD_HALF = 0.72; // half the shield's width, in radians
  const CORE_R = 30;
  const SPAWN_R = 370;
  const TURN_SPEED = 11; // rad/s
  const LIVES = 3;

  let state = "ready", items, score, lives, streak, elapsed, nextSpawn, angle = -Math.PI / 2, target = angle, held = 0, hurt = 0;

  const kit = Arcade({
    id: "core-guard",
    label: "Core Guard game. Turn the shield with the pointer or arrow keys to block orange threats and let green data in.",
    update, draw, press, move, key,
  });

  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const ramp = (from, to) => from + (to - from) * Math.min(elapsed / 90, 1); // hardest after 90 s
  const cx = () => kit.W / 2;
  const cy = () => kit.H * 0.48;

  function reset() {
    items = []; score = 0; lives = LIVES; streak = 0; elapsed = 0; nextSpawn = 0.3; hurt = 0;
    kit.hud(0);
  }

  function press(x, y) {
    if (x !== undefined) move(x, y);
    if (state === "play") return;
    if (state === "over" && !kit.canRestart()) return;
    reset();
    state = "play";
    kit.hide();
    kit.tone(440, 0.15, "triangle", 0.1, 660);
  }

  function move(x, y) {
    const dx = x - cx(), dy = y - cy();
    if (Math.hypot(dx, dy) > 12) target = Math.atan2(dy, dx);
  }

  function key(code, down) {
    const dir = code === "ArrowLeft" || code === "ArrowUp" ? -1 : 1;
    if (!code) held = 0;
    else if (down) held = dir;
    else if (held === dir) held = 0;
  }

  function spawn() {
    const threat = Math.random() < 0.65;
    items.push({ a: Math.random() * kit.TAU, r: SPAWN_R, threat, speed: ramp(105, 215) });
    nextSpawn = ramp(1.35, 0.62) * (0.9 + Math.random() * 0.25);
  }

  function hit(item, text, color, points) {
    const x = cx() + Math.cos(item.a) * item.r, y = cy() + Math.sin(item.a) * item.r;
    kit.burst(x, y, color, 12);
    if (text) kit.label(x, y - 12, text);
    if (points) { score += points; kit.hud(score); }
    item.done = true;
  }

  function update(dt) {
    hurt = Math.max(0, hurt - dt * 2);
    if (held) target = angle + held * 0.5;
    const gap = wrap(target - angle);
    const speed = held ? 5 : TURN_SPEED;
    angle = wrap(angle + Math.sign(gap) * Math.min(Math.abs(gap), speed * dt));
    if (state !== "play") return;

    elapsed += dt;
    nextSpawn -= dt;
    if (nextSpawn <= 0) spawn();

    for (const it of items) {
      const before = it.r;
      it.r -= it.speed * dt;
      if (before > SHIELD_R && it.r <= SHIELD_R && Math.abs(wrap(it.a - angle)) < SHIELD_HALF) {
        if (it.threat) {
          streak++;
          const bonus = streak % 10 === 0 ? 5 : 0;
          hit(it, bonus ? "10 in a row +5" : "", kit.rust, 1 + bonus);
          kit.tone(360 + Math.min(streak, 10) * 22, 0.1, "square", 0.05);
        } else {
          streak = 0;
          hit(it, "Data blocked", kit.neon, 0);
          kit.tone(200, 0.15, "triangle", 0.09);
        }
      } else if (it.r <= CORE_R) {
        if (it.threat) {
          streak = 0;
          lives--;
          hurt = 1;
          hit(it, "", kit.rust, 0);
          kit.tone(150, 0.3, "sawtooth", 0.08, 70);
          if (lives === 0) {
            state = "over";
            kit.burst(cx(), cy(), kit.rust, 40);
            kit.end(score, "The core was hit three times. Block orange, let green through.");
            break;
          }
        } else {
          hit(it, "+2", kit.neon, 2);
          kit.tone(660, 0.14, "sine", 0.11, 880);
        }
      }
    }
    items = items.filter((it) => !it.done);
  }

  function draw(ctx) {
    ctx.translate(cx(), cy());
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(59,227,180,0.1)";
    for (let r = 140; r < 700; r += 70) { kit.circle(0, 0, r); ctx.stroke(); }

    for (const it of items) {
      const c = Math.cos(it.a), s = Math.sin(it.a);
      const rgb = it.threat ? "255,138,76" : "59,227,180";
      // Path line, so arrivals from the narrow sides of a phone are visible early.
      ctx.setLineDash([2, 8]);
      ctx.strokeStyle = `rgba(${rgb},0.4)`;
      ctx.beginPath();
      ctx.moveTo(c * (SHIELD_R + 10), s * (SHIELD_R + 10));
      ctx.lineTo(c * it.r, s * it.r);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(c * it.r, s * it.r);
      kit.glow(0, 0, 22, rgb, 0.45);
      ctx.fillStyle = `rgb(${rgb})`;
      if (it.threat) { // spiked diamond; data is round, so shape alone tells them apart
        ctx.rotate(it.a);
        ctx.beginPath();
        ctx.moveTo(-14, 0); ctx.lineTo(0, 9); ctx.lineTo(9, 0); ctx.lineTo(0, -9);
        ctx.closePath();
      } else kit.circle(0, 0, 8);
      ctx.fill();
      ctx.restore();
    }

    kit.glow(0, 0, 64, hurt > 0 ? "255,138,76" : "59,227,180", 0.3 + hurt * 0.4);
    kit.circle(0, 0, CORE_R - 4);
    ctx.fillStyle = "#10241d";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hurt > 0 ? kit.rust : kit.neon;
    ctx.stroke();
    // Lives sit inside the core, where the player is already looking.
    for (let i = 0; i < LIVES; i++) {
      kit.circle((i - 1) * 13, 0, 4);
      ctx.fillStyle = i < lives ? kit.paper : "rgba(250,250,247,0.18)";
      ctx.fill();
    }

    ctx.lineCap = "round";
    ctx.lineWidth = 9;
    ctx.strokeStyle = kit.neon;
    ctx.beginPath();
    ctx.arc(0, 0, SHIELD_R, angle - SHIELD_HALF + 0.05, angle + SHIELD_HALF - 0.05);
    ctx.stroke();
  }

  reset();
  kit.show("Core Guard", "Block orange threats with the shield. Let green data reach the core.", "Tap or press Space to start");
  kit.start();
})();
