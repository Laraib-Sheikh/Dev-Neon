// Wiggle Worm — steer the worm, eat fruit and do not bump into yourself. By Dev Neon.
(() => {
  "use strict";
  const COLS = 13, ROWS = 15, LATE = 0.26; // seconds you may still turn away after touching a wall

  let state = "ready", body, old, dir, turns, food, treat, score = 0, eaten = 0, f = 0, late = 0, clock = 0, gulp = 0;

  const kit = Arcade({
    id: "wiggle-worm",
    label: "Wiggle Worm. Swipe or use the arrow keys to turn the worm. Eat fruit and do not hit the fence or yourself.",
    labelColor: "#2f5a22", update, draw, press, key,
    move: (x, y, held) => swipe.move(x, y, held),
  });
  const swipe = Toon.swipe(kit, turn, true);

  const free = () => {
    const open = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!body.some((b) => b[0] === x && b[1] === y) && !(food && food.x === x && food.y === y) && !(treat && treat.x === x && treat.y === y)) open.push([x, y]);
    }
    return open.length ? open[Math.floor(Math.random() * open.length)] : null;
  };
  const grow = () => { food = null; const at = free(); if (at) food = { x: at[0], y: at[1], kind: [1, 2, 3, 5, 6, 7][Math.floor(Math.random() * 6)] }; };
  const pace = () => Math.max(0.1, 0.2 - eaten * 0.002);

  function start() {
    body = [[4, 7], [3, 7], [2, 7]]; old = [1, 7]; dir = [1, 0]; turns = []; treat = null; food = null;
    score = eaten = f = late = gulp = 0;
    grow();
    state = "play"; kit.hide(); kit.hud(0);
  }

  function turn(d) {
    if (state !== "play") return;
    const last = turns.length ? turns[turns.length - 1] : dir;
    if (turns.length > 2 || d[0] === last[0] && d[1] === last[1] || d[0] === -last[0] && d[1] === -last[1]) return;
    turns.push(d);
  }
  function press(x, y) { if (state !== "play") start(); swipe.down(x, y); }
  function key(code, down) { if (down && Toon.ARROWS[code]) { if (state === "ready") start(); turn(Toon.ARROWS[code]); } }

  const blocked = (d) => {
    const x = body[0][0] + d[0], y = body[0][1] + d[1];
    // The tail moves out of the way in the same step, unless the worm is still growing.
    return x < 0 || y < 0 || x >= COLS || y >= ROWS || body.some((b, i) => i < body.length - 1 && b[0] === x && b[1] === y);
  };

  function step() {
    if (turns.length) dir = turns.shift();
    const head = [body[0][0] + dir[0], body[0][1] + dir[1]], at = spot(head[0], head[1]);
    body.unshift(head);
    if (food && food.x === head[0] && food.y === head[1]) {
      old = body[body.length - 1];
      eaten++; score++; gulp = 1;
      kit.burst(at.x, at.y, Fruit.KINDS[food.kind].color, 12); kit.label(at.x, at.y - 14, "+1");
      kit.tone(420 + (eaten % 8) * 50, 0.12, "triangle", 0.12, 760);
      grow();
      if (eaten % 5 === 0) { const t = free(); if (t) treat = { x: t[0], y: t[1], left: 7 }; }
    } else old = body.pop();
    if (treat && treat.x === head[0] && treat.y === head[1]) {
      score += 5; gulp = 1; treat = null;
      kit.burst(at.x, at.y, "#ffd45e", 24); kit.label(at.x, at.y - 14, "+5"); Cozy.chime(kit, [659, 784, 1046]);
    }
    kit.hud(score);
    if (!food) finish("You filled the whole garden. Amazing!");
  }
  function finish(why) { state = "over"; const h = spot(body[0][0], body[0][1]); kit.burst(h.x, h.y, "#ff8fb0", 20); kit.end(score, why); }

  function update(dt) {
    clock += dt; gulp = Math.max(0, gulp - dt * 4);
    if (state !== "play") return;
    if (treat && (treat.left -= dt) <= 0) treat = null;
    if (f < 1) f += dt / pace();
    if (f < 1) return;
    if (blocked(turns.length ? turns[0] : dir)) {
      f = 1; late += dt;
      if (turns.length > 1) turns.shift();
      if (late > LATE) {
        const to = turns[0] || dir, x = body[0][0] + to[0], y = body[0][1] + to[1];
        finish(x < 0 || y < 0 || x >= COLS || y >= ROWS ? "You bumped into the fence." : "You bumped into yourself.");
      }
      return;
    }
    late = 0; f = Math.min(f - 1, 0.9);
    step();
  }

  const area = () => {
    const top = 80 * kit.px, c = Math.min((kit.W - 26) / COLS, (kit.H - top - 20) / ROWS);
    return { c, x: (kit.W - COLS * c) / 2, y: top + (kit.H - top - 16 - ROWS * c) / 2 };
  };
  const spot = (x, y) => { const a = area(); return { x: a.x + (x + 0.5) * a.c, y: a.y + (y + 0.5) * a.c }; };
  const between = (a, b, t) => spot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);

  function draw(ctx) {
    const a = area(), c = a.c, t = Math.min(1, f);
    Toon.sky(ctx, kit.W, kit.H, "#d9f3a6", "#a5d86b");
    ctx.fillStyle = "#8cc452"; for (let i = 0; i < 60; i++) Toon.dot(ctx, (i * 137.5) % kit.W, (i * 89.3) % kit.H, 3);
    ctx.fillStyle = "#a8703f"; Toon.box(ctx, a.x - 9, a.y - 9, COLS * c + 18, ROWS * c + 18, 16); ctx.fill();
    ctx.fillStyle = "#d9a066"; Toon.box(ctx, a.x - 6, a.y - 6, COLS * c + 12, ROWS * c + 12, 13); ctx.fill();
    ctx.save(); Toon.box(ctx, a.x, a.y, COLS * c, ROWS * c, 8); ctx.clip();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { ctx.fillStyle = (x + y) % 2 ? "#8fd05a" : "#9bda66"; ctx.fillRect(a.x + x * c, a.y + y * c, c + 1, c + 1); }
    ctx.restore();

    if (food) { const p = spot(food.x, food.y); Fruit.draw(ctx, food.kind, p.x, p.y + Math.sin(clock * 4) * 1.5, c * 0.42); }
    if (treat && (treat.left > 2 || Math.floor(clock * 8) % 2)) {
      const p = spot(treat.x, treat.y), r = c * (0.46 + Math.sin(clock * 6) * 0.04);
      ctx.fillStyle = "#ffcf33"; ctx.strokeStyle = "#e09a12"; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.55 : r * 1.1; ctx.lineTo(p.x + Math.cos(q) * k, p.y + Math.sin(q) * k); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); Toon.face(ctx, p.x, p.y + 1, r * 0.55, 2);
    }

    // The worm is one thick line, with the head and tail sliding between squares.
    const head = between(body[1], body[0], t), tail = between(old, body[body.length - 1], t);
    const line = (width, color, drop) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(head.x, head.y + drop);
      for (let i = 1; i < body.length; i++) { const p = spot(body[i][0], body[i][1]); ctx.lineTo(p.x, p.y + drop); }
      ctx.lineTo(tail.x, tail.y + drop); ctx.stroke();
    };
    line(c * 0.74, "#0000001c", 4); line(c * 0.74, "#d9507e", 0); line(c * 0.6, "#ff86aa", 0);
    ctx.fillStyle = "#ffc1d3";
    for (let i = 1; i < body.length; i++) { const p = between(body[i + 1] || old, body[i], t); Toon.dot(ctx, p.x, p.y, c * 0.13); }
    const r = c * (0.52 + gulp * 0.12);
    ctx.fillStyle = "#d9507e"; Toon.dot(ctx, head.x, head.y, r); ctx.fillStyle = "#ff86aa"; Toon.dot(ctx, head.x, head.y, r - 2);
    Toon.face(ctx, head.x + dir[0] * 2, head.y + dir[1] * 2, r * 0.95, state === "over" || late > 0 ? 1 : gulp > 0 ? 2 : 0);
  }

  start(); state = "ready";
  kit.show("Wiggle Worm", "Swipe to turn the worm. Eat fruit to grow. Do not hit the fence or yourself.", "Tap to start");
  kit.start();
})();
