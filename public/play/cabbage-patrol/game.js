// Cabbage Patrol — tower defence in a vegetable garden. By Dev Neon.
(() => {
  "use strict";

  // The garden is 8 by 10 squares. On wide screens it is turned on its side, so all rules use (u, v).
  const U = 8, V = 10;
  const PATHS = [
    [[1, -1], [1, 2], [6, 2], [6, 5], [2, 5], [2, 8], [5, 8], [5, 10]],
    [[6, -1], [6, 1], [1, 1], [1, 4], [5, 4], [5, 7], [2, 7], [2, 10]],
    [[3, -1], [3, 2], [6, 2], [6, 4], [1, 4], [1, 7], [6, 7], [6, 10]],
  ];
  const PLANTS = [
    { name: "Pea pod", cost: 30, range: 2.1, rate: 0.55, hit: 5, color: "#7ccf4d" },
    { name: "Mushroom", cost: 55, range: 1.7, rate: 1.6, hit: 13, splash: 0.95, color: "#ef6a5a" },
    { name: "Frost fern", cost: 45, range: 1.8, rate: 0.9, hit: 2, slow: 2, color: "#76d6ee" },
    { name: "Sunflower", cost: 80, range: 3.4, rate: 1.7, hit: 26, color: "#ffc93c" },
  ];
  const PESTS = { // health, speed, coins, size
    slug: [18, 0.85, 4, 0.27], ant: [11, 1.7, 3, 0.2], beetle: [62, 0.62, 9, 0.32], boss: [420, 0.42, 60, 0.5],
  };

  let state = "ready", path, blocked, towers, pests, shots, puffs, queue, coins, cabbages, wave, score, pause = 0, gap = 0, clock = 0, chosen = 0, open = null, cursor = null, view = { x: 0, y: 0, c: 40, side: false }, length = 0;

  const kit = Arcade({
    id: "cabbage-patrol",
    label: "Cabbage Patrol tower defence. Choose a plant at the bottom, then tap a free square. Tap a plant to grow it or dig it up.",
    update, draw, press, move, key, resize: layout,
  });

  function layout() {
    const side = kit.W > kit.H * 1.1, px = kit.px;
    if (side) { const c = Math.min((kit.W - 210 * px) / V, (kit.H - 20 * px) / U); view = { side, c, x: (kit.W - 74 * px - V * c) / 2, y: (kit.H - U * c) / 2 }; }
    else { const top = 84 * px, c = Math.min((kit.W - 12) / U, (kit.H - top - 88 * px) / V); view = { side, c, x: (kit.W - U * c) / 2, y: top + (kit.H - top - 88 * px - V * c) / 2 }; }
  }
  const at = (u, v) => (view.side ? [view.x + v * view.c, view.y + u * view.c] : [view.x + u * view.c, view.y + v * view.c]);
  const buttons = () => PLANTS.map((p, i) => {
    const px = kit.px, s = 60 * px;
    return view.side ? { x: kit.W - 72 * px, y: kit.H / 2 + (i - 2) * 70 * px + 34 * px, s } : { x: kit.W / 2 + (i - 2) * 74 * px + 7 * px, y: kit.H - 72 * px, s };
  });

  function start() {
    path = PATHS[Math.floor(Math.random() * PATHS.length)];
    blocked = new Set(); length = 0;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [c, d] = path[i], n = Math.abs(c - a) + Math.abs(d - b); length += n;
      for (let k = 0; k <= n; k++) blocked.add(`${a + ((c - a) * k) / n},${b + ((d - b) * k) / n}`);
    }
    towers = []; pests = []; shots = []; puffs = []; queue = [];
    coins = 95; cabbages = 10; wave = 0; score = 0; pause = 6; gap = 0; open = cursor = null; chosen = 0;
    state = "play";
    kit.hide();
    status();
  }
  const status = () => kit.hud(score, `Wave ${Math.max(1, wave)}`);

  // Where a pest is after walking this far
  function along(d) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [c, e] = path[i], n = Math.abs(c - a) + Math.abs(e - b);
      if (d <= n || i === path.length - 1) { const k = Math.min(1, d / n); return [a + (c - a) * k + 0.5, b + (e - b) * k + 0.5]; }
      d -= n;
    }
  }

  function nextWave() {
    wave++;
    const n = 5 + Math.floor(wave * 1.5), kinds = [];
    for (let i = 0; i < n; i++) kinds.push(wave > 2 && Math.random() < Math.min(0.12 + wave * 0.02, 0.42) ? "beetle" : wave > 1 && Math.random() < 0.38 ? "ant" : "slug");
    if (wave % 5 === 0) kinds.push("boss");
    queue = kinds; gap = 0;
    status();
    kit.label(kit.W / 2, kit.H * 0.42, wave % 5 === 0 ? `Wave ${wave}: the snail king` : `Wave ${wave}`);
    kit.tone(330, 0.3, "triangle", 0.1, 440);
  }

  const free = (u, v) => u >= 0 && v >= 0 && u < U && v < V && !blocked.has(`${u},${v}`) && !towers.some((t) => t.u === u && t.v === v);
  const growCost = (t) => Math.round(PLANTS[t.kind].cost * (0.7 + t.level * 0.6));

  function press(x, y) {
    if (state !== "play") return start();
    if (x === undefined) { if (cursor) act(...cursor); return; }
    cursor = null;
    if (open) { // the little menu of a plant
      const [cx, cy] = menuAt(open), px = kit.px;
      if (Math.abs(y - cy) < 24 * px && Math.abs(x - cx) < 76 * px) return x < cx + 20 * px ? grow(open) : dig(open);
    }
    const b = buttons().findIndex((q) => x > q.x - 5 && x < q.x + q.s + 5 && y > q.y - 5 && y < q.y + q.s + 5);
    if (b >= 0) { chosen = b; open = null; kit.tone(520, 0.06, "sine", 0.07, 620); return; }
    const p = (x - view.x) / view.c, q = (y - view.y) / view.c;
    act(Math.floor(view.side ? q : p), Math.floor(view.side ? p : q));
  }
  function act(u, v) {
    const t = towers.find((k) => k.u === u && k.v === v);
    if (t) { if (cursor && open === t) return grow(t); open = open === t ? null : t; return; }
    if (open) { open = null; return; }
    if (!free(u, v)) return;
    const p = PLANTS[chosen];
    if (coins < p.cost) { kit.tone(200, 0.12, "triangle", 0.08, 150); kit.label(...at(u + 0.5, v + 0.5), `Needs ${p.cost} coins`); return; }
    coins -= p.cost;
    towers.push({ u, v, kind: chosen, level: 1, wait: 0.2, aim: 0, spent: p.cost, born: clock, kick: 0 });
    kit.tone(300, 0.14, "triangle", 0.11, 520);
    kit.burst(...at(u + 0.5, v + 0.7), "#8a5a33", 8);
  }
  function grow(t) {
    const cost = growCost(t);
    if (t.level >= 4) { open = null; return; }
    if (coins < cost) { kit.tone(200, 0.12, "triangle", 0.08, 150); return; }
    coins -= cost; t.spent += cost; t.level++; t.born = clock;
    kit.tone(440, 0.25, "triangle", 0.11, 880);
    kit.burst(...at(t.u + 0.5, t.v + 0.5), PLANTS[t.kind].color, 14);
  }
  function dig(t) { coins += Math.floor(t.spent * 0.6); towers.splice(towers.indexOf(t), 1); open = null; kit.tone(260, 0.15, "triangle", 0.09, 160); }
  let over = null;
  function move(x, y) { const p = (x - view.x) / view.c, q = (y - view.y) / view.c, u = Math.floor(view.side ? q : p), v = Math.floor(view.side ? p : q); over = free(u, v) ? [u, v] : null; }
  function key(code, down) {
    if (!down || state !== "play") return;
    if (!cursor) { cursor = [3, 4]; return; }
    let [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code];
    if (view.side) [dx, dy] = [dy, dx];
    cursor = [Math.max(0, Math.min(U - 1, cursor[0] + dx)), Math.max(0, Math.min(V - 1, cursor[1] + dy))];
  }

  function hurt(p, n, slow) {
    p.hp -= n; p.flash = 0.05;
    if (slow) p.slow = slow;
    if (p.hp > 0 || p.gone) return;
    p.gone = true;
    const pay = PESTS[p.kind][2];
    coins += pay; score += pay;
    status();
    kit.burst(...at(...p.at), "#b9e07a", p.kind === "boss" ? 40 : 9);
    kit.tone(p.kind === "boss" ? 220 : 520, 0.1, "square", 0.04, 760);
  }

  function update(dt) {
    clock += dt;
    for (const p of puffs) p.t += dt * 2.6;
    puffs = puffs.filter((p) => p.t < 1);
    if (state !== "play") return;
    if (!queue.length && !pests.length && (pause -= dt) <= 0) { if (wave) { coins += 12 + wave * 2; } nextWave(); pause = 3.5; }
    if (queue.length && (gap -= dt) <= 0) {
      const kind = queue.shift(), [hp, speed, , size] = PESTS[kind], strong = 1.17 ** (wave - 1);
      pests.push({ kind, hp: hp * strong, max: hp * strong, speed, size, d: 0, at: along(0), slow: 0, flash: 0, step: Math.random() * 6 });
      gap = Math.max(0.42, 1.1 - wave * 0.03) * (kind === "ant" ? 0.7 : 1);
    }
    for (const p of pests) {
      p.slow -= dt; p.flash -= dt; p.step += dt * p.speed * 6;
      p.d += p.speed * (p.slow > 0 ? 0.5 : 1) * dt;
      const was = p.at; p.at = along(p.d); if (p.at[0] !== was[0] || p.at[1] !== was[1]) p.way = [p.at[0] - was[0], p.at[1] - was[1]];
      if (p.d < length - 0.6 || p.gone) continue;
      p.gone = true;
      cabbages -= p.kind === "boss" ? 5 : 1;
      kit.tone(190, 0.3, "sawtooth", 0.08, 90);
      kit.burst(...at(...p.at), "#7ccf4d", 14);
      if (cabbages <= 0) { cabbages = 0; state = "over"; open = null; kit.end(score, `The pests ate every cabbage in wave ${wave}.`); return; }
    }
    for (const t of towers) {
      const p = PLANTS[t.kind], range = p.range + (t.level - 1) * 0.22, x = t.u + 0.5, y = t.v + 0.5;
      t.wait -= dt; t.kick = Math.max(0, t.kick - dt * 6);
      const near = pests.filter((q) => !q.gone && Math.hypot(q.at[0] - x, q.at[1] - y) < range + q.size);
      if (!near.length) continue;
      const q = near.reduce((a, b) => ((p.slow ? b.slow < a.slow - 0.3 : false) || b.d > a.d ? b : a)); // the one furthest along
      const [sx, sy] = at(x, y), [qx, qy] = at(...q.at);
      t.aim = Math.atan2(qy - sy, qx - sx);
      if (t.wait > 0) continue;
      t.wait = p.rate * 0.93 ** (t.level - 1); t.kick = 1;
      shots.push({ x, y, to: q, kind: t.kind, hit: p.hit * 1.62 ** (t.level - 1), speed: t.kind === 3 ? 15 : t.kind === 1 ? 5.5 : 9 });
      if (Math.random() < 0.5) kit.tone([620, 200, 900, 380][t.kind], 0.06, "triangle", 0.028, [420, 120, 1200, 260][t.kind]);
    }
    for (const s of shots) {
      const dx = s.to.at[0] - s.x, dy = s.to.at[1] - s.y, d = Math.hypot(dx, dy), step = s.speed * dt;
      if (d > step + 0.12) { s.x += (dx / d) * step; s.y += (dy / d) * step; continue; }
      s.gone = true;
      const p = PLANTS[s.kind];
      if (p.splash) { puffs.push({ x: s.to.at[0], y: s.to.at[1], r: p.splash, t: 0 }); for (const q of pests) if (!q.gone && Math.hypot(q.at[0] - s.to.at[0], q.at[1] - s.to.at[1]) < p.splash) hurt(q, s.hit); }
      else if (!s.to.gone) hurt(s.to, s.hit, p.slow);
    }
    shots = shots.filter((s) => !s.gone); pests = pests.filter((p) => !p.gone);
  }

  /* ---------- drawing ---------- */
  function plant(ctx, x, y, c, kind, level, aim, kick, born = -9) {
    const grow = Math.min(1, 0.5 + (clock - born) * 3), s = c * (0.78 + level * 0.07) * grow, sway = Math.sin(clock * 2 + x) * 0.04;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#6d4426"; ctx.beginPath(); ctx.ellipse(0, 0.36, 0.34, 0.12, 0, 0, kit.TAU); ctx.fill();
    ctx.lineCap = "round"; ctx.strokeStyle = "#3f8a3a"; ctx.lineWidth = 0.09;
    const dx = Math.cos(aim) * (0.06 - kick * 0.08), dy = Math.sin(aim) * (0.06 - kick * 0.08);
    if (kind !== 1) { ctx.beginPath(); ctx.moveTo(0, 0.36); ctx.quadraticCurveTo(sway, 0.1, dx, dy - 0.06); ctx.stroke(); }
    ctx.fillStyle = "#58b04c";
    if (kind !== 2) for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 0.2, 0.28, 0.18, 0.08, k * -0.4, 0, kit.TAU); ctx.fill(); }
    ctx.save(); ctx.translate(dx, dy - 0.08);
    if (kind === 0) { ctx.rotate(aim); ctx.fillStyle = "#5bb53c"; ctx.beginPath(); ctx.ellipse(0, 0, 0.3, 0.19, 0, 0, kit.TAU); ctx.fill(); ctx.fillStyle = "#c6f08a"; for (const k of [-0.13, 0.02, 0.17]) { kit.circle(k, 0, 0.082); ctx.fill(); } ctx.rotate(-aim); }
    if (kind === 1) { ctx.fillStyle = "#fff0dc"; ctx.beginPath(); ctx.roundRect(-0.12, 0, 0.24, 0.42, 0.08); ctx.fill(); ctx.fillStyle = "#ef5a4c"; ctx.beginPath(); ctx.arc(0, 0.06 + kick * 0.06, 0.34, Math.PI, 0); ctx.quadraticCurveTo(0, 0.2, -0.34, 0.06 + kick * 0.06); ctx.fill(); ctx.fillStyle = "#fff"; for (const [a, b, q] of [[-0.16, -0.08, 0.06], [0.05, -0.17, 0.07], [0.2, -0.03, 0.05]]) { kit.circle(a, b, q); ctx.fill(); } }
    if (kind === 2) { ctx.strokeStyle = "#5cc3e2"; ctx.lineWidth = 0.075; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.08 + i * 0.14), q = 0.36 + kick * 0.05; ctx.beginPath(); ctx.moveTo(0, 0.24); ctx.quadraticCurveTo(Math.cos(a) * q * 0.4, 0.24 + Math.sin(a) * q, Math.cos(a) * q, 0.12 + Math.sin(a) * q); ctx.stroke(); } ctx.fillStyle = "#dff8ff"; kit.circle(0, 0.02, 0.13); ctx.fill(); }
    if (kind === 3) { ctx.fillStyle = "#ffc42e"; for (let i = 0; i < 11; i++) { const a = (i / 11) * kit.TAU + clock * 0.3; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.13, 0.075, a, 0, kit.TAU); ctx.fill(); } ctx.fillStyle = "#7a4a22"; kit.circle(0, 0, 0.18); ctx.fill(); }
    if (kind !== 1) { ctx.fillStyle = kind === 3 ? "#fff" : "#1f3a1c"; for (const k of [-1, 1]) { kit.circle(k * 0.06 + Math.cos(aim) * 0.03, -0.02, 0.03); ctx.fill(); } }
    else { ctx.fillStyle = "#3a2018"; for (const k of [-1, 1]) { kit.circle(k * 0.055, 0.2, 0.026); ctx.fill(); } }
    ctx.restore();
    ctx.fillStyle = "#ffd95e"; for (let i = 1; i < level; i++) { kit.circle((i - level / 2) * 0.16, 0.44, 0.05); ctx.fill(); }
    ctx.restore();
  }

  function pest(ctx, p) {
    const [x, y] = at(...p.at), c = view.c * p.size * 2, w = p.way ?? [0, 1], a = view.side ? Math.atan2(w[0], w[1]) : Math.atan2(w[1], w[0]), left = Math.cos(a) < -0.1;
    ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate(a); if (left) ctx.scale(1, -1); ctx.scale(c, c);
    const cold = p.slow > 0, tint = p.flash > 0 ? "#ffffff" : null, wob = Math.sin(p.step * 2) * 0.05;
    if (p.kind === "slug") { ctx.fillStyle = tint ?? (cold ? "#9fc3e0" : "#c99ad6"); ctx.beginPath(); ctx.ellipse(0, 0.08, 0.52 + wob, 0.24, 0, 0, kit.TAU); ctx.fill(); kit.circle(0.36, -0.05, 0.22); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.4, -0.2); ctx.lineTo(0.48, -0.42); ctx.moveTo(0.28, -0.2); ctx.lineTo(0.26, -0.44); ctx.stroke(); }
    if (p.kind === "ant") { ctx.strokeStyle = "#5a2a1c"; ctx.lineWidth = 0.06; for (const k of [-0.2, 0, 0.2]) { ctx.beginPath(); ctx.moveTo(k, -0.4 + wob * 2); ctx.lineTo(k * 0.6, 0); ctx.lineTo(k, 0.4 - wob * 2); ctx.stroke(); } ctx.fillStyle = tint ?? (cold ? "#7a90b8" : "#a8452e"); for (const [k, q] of [[-0.36, 0.26], [0, 0.18], [0.34, 0.23]]) { kit.circle(k, 0, q); ctx.fill(); } }
    if (p.kind === "beetle") { ctx.fillStyle = "#2c2436"; kit.circle(0.42, 0, 0.23); ctx.fill(); ctx.fillStyle = tint ?? (cold ? "#5f86c9" : "#2f8f7a"); ctx.beginPath(); ctx.ellipse(-0.04, 0, 0.48, 0.42, 0, 0, kit.TAU); ctx.fill(); ctx.strokeStyle = "#1c5a4e"; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0.4, 0); ctx.lineTo(-0.5, 0); ctx.stroke(); ctx.fillStyle = "#ffffff55"; kit.circle(-0.1, -0.2, 0.09); ctx.fill(); }
    if (p.kind === "boss") { ctx.fillStyle = tint ?? (cold ? "#b7cfe6" : "#e8c79a"); ctx.beginPath(); ctx.ellipse(0.05, 0.3, 0.6 + wob, 0.18, 0, 0, kit.TAU); ctx.fill(); kit.circle(0.5, 0.08, 0.2); ctx.fill(); ctx.fillStyle = "#c4573f"; kit.circle(-0.1, -0.06, 0.42); ctx.fill(); ctx.strokeStyle = "#ffd6a0"; ctx.lineWidth = 0.07; ctx.beginPath(); for (let i = 0; i < 26; i++) { const q = i * 0.42, k = 0.34 - i * 0.012; ctx.lineTo(-0.1 + Math.cos(q) * k, -0.06 + Math.sin(q) * k); } ctx.stroke(); ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(0.36, -0.12); ctx.lineTo(0.34, -0.36); ctx.lineTo(0.44, -0.22); ctx.lineTo(0.52, -0.4); ctx.lineTo(0.58, -0.22); ctx.lineTo(0.7, -0.34); ctx.lineTo(0.66, -0.1); ctx.fill(); }
    ctx.fillStyle = "#fff"; const ex = { slug: 0.44, ant: 0.42, beetle: 0.5, boss: 0.56 }[p.kind], ey = p.kind === "boss" ? 0.04 : -0.07; kit.circle(ex, ey, 0.075); ctx.fill(); ctx.fillStyle = "#1c1420"; kit.circle(ex + 0.025, ey, 0.04); ctx.fill();
    ctx.restore();
    if (p.hp < p.max) { const w2 = Math.max(c, 22); ctx.fillStyle = "#0005"; ctx.fillRect(-w2 / 2, -c * 0.55 - 6, w2, 4); ctx.fillStyle = "#ff5a4c"; ctx.fillRect(-w2 / 2, -c * 0.55 - 6, w2 * Math.max(0, p.hp / p.max), 4); }
    ctx.restore();
  }

  const menuAt = (t) => { const [x, y] = at(t.u + 0.5, t.v + 0.5), px = kit.px; return [Math.max(80 * px, Math.min(kit.W - 80 * px, x)), y - view.c * 0.5 - 28 * px < 70 * px ? y + view.c * 0.5 + 28 * px : y - view.c * 0.5 - 28 * px]; };
  const font = (n) => `700 ${n * kit.px}px "Trebuchet MS", system-ui, sans-serif`;
  function cabbage(ctx, x, y, r) { ctx.fillStyle = "#6fb548"; kit.circle(x, y, r); ctx.fill(); ctx.fillStyle = "#a5dc72"; kit.circle(x, y, r * 0.72); ctx.fill(); ctx.fillStyle = "#d3f0a2"; kit.circle(x, y - r * 0.08, r * 0.4); ctx.fill(); }

  function draw(ctx) {
    const { c } = view, px = kit.px;
    ctx.fillStyle = "#a9d86e"; ctx.fillRect(0, 0, kit.W, kit.H);
    ctx.fillStyle = "#9fd063"; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.ellipse((i * 83.7) % kit.W, (i * 47.9) % kit.H, 12, 4, 0, 0, kit.TAU); ctx.fill(); }
    for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) { const [x, y] = at(u, v); ctx.fillStyle = (u + v) % 2 ? "#97cb5c" : "#8fc455"; ctx.fillRect(x, y, c + 0.5, c + 0.5); }
    ctx.lineCap = ctx.lineJoin = "round";
    for (const [w, color] of [[0.86, "#b98a55"], [0.7, "#e0b67c"]]) { ctx.strokeStyle = color; ctx.lineWidth = c * w; ctx.beginPath(); path.forEach(([u, v], i) => { const [x, y] = at(u + 0.5, Math.min(v, V - 1) + 0.5); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); }
    ctx.fillStyle = "#cfa268"; for (let d = 0.5; d < length - 1; d += 0.8) { const [x, y] = at(...along(d)); kit.circle(x + Math.sin(d * 7) * c * 0.2, y + Math.cos(d * 5) * c * 0.2, c * 0.045); ctx.fill(); }
    const [hu, hv] = along(length - 1), [hx, hy] = at(hu, hv);
    for (let i = 0; i < Math.min(cabbages, 10); i++) { const a = (i / 5) * kit.TAU + (i > 4 ? 0.6 : 0), q = i > 4 ? 0.16 : 0.36; cabbage(ctx, hx + Math.cos(a) * c * q, hy + Math.sin(a) * c * q, c * 0.16); }

    const mark = cursor ?? (open ? null : over);
    if (mark && state === "play") {
      const p = PLANTS[chosen], [x, y] = at(...mark), ok = free(...mark) && coins >= p.cost;
      ctx.fillStyle = ok ? "#ffffff66" : "#ff5a4c44"; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, c - 4, c - 4, 8); ctx.fill();
      ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 2; kit.circle(x + c / 2, y + c / 2, p.range * c); ctx.stroke();
    }
    if (open) { const [x, y] = at(open.u + 0.5, open.v + 0.5); ctx.fillStyle = "#ffffff33"; kit.circle(x, y, (PLANTS[open.kind].range + (open.level - 1) * 0.22) * c); ctx.fill(); }
    for (const p of [...pests].sort((a, b) => a.at[1] - b.at[1])) pest(ctx, p);
    for (const t of [...towers].sort((a, b) => at(a.u, a.v)[1] - at(b.u, b.v)[1])) { const [x, y] = at(t.u + 0.5, t.v + 0.5); plant(ctx, x, y, c, t.kind, t.level, t.aim, t.kick, t.born); }
    for (const s of shots) { const [x, y] = at(s.x, s.y); ctx.fillStyle = ["#c6f08a", "#ef5a4c", "#dff8ff", "#ffd23f"][s.kind]; kit.circle(x, y, c * [0.1, 0.13, 0.1, 0.11][s.kind]); ctx.fill(); ctx.strokeStyle = "#0003"; ctx.lineWidth = 1; ctx.stroke(); }
    for (const p of puffs) { const [x, y] = at(p.x, p.y); ctx.fillStyle = `rgba(255,150,120,${0.5 * (1 - p.t)})`; kit.circle(x, y, p.r * c * (0.4 + p.t * 0.6)); ctx.fill(); }

    // Coins and cabbages
    ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = font(18);
    const [ix, iy] = view.side ? [18 * px, 100 * px] : [118 * px, 30 * px], step = view.side ? [0, 32 * px] : [82 * px, 0];
    ctx.fillStyle = "#e0a21f"; kit.circle(ix + 9 * px, iy, 10 * px); ctx.fill(); ctx.fillStyle = "#ffd95e"; kit.circle(ix + 9 * px, iy, 7 * px); ctx.fill();
    cabbage(ctx, ix + 9 * px + step[0], iy + step[1], 11 * px);
    ctx.fillStyle = "#2c4a1e"; ctx.fillText(String(coins), ix + 26 * px, iy + px); ctx.fillText(String(cabbages), ix + 26 * px + step[0], iy + step[1] + px);

    buttons().forEach((b, i) => {
      const p = PLANTS[i], can = coins >= p.cost;
      ctx.fillStyle = i === chosen ? "#ffd95e" : "#2c4a1ecc"; ctx.beginPath(); ctx.roundRect(b.x - 3 * px, b.y - 3 * px, b.s + 6 * px, b.s + 6 * px, 14 * px); ctx.fill();
      ctx.fillStyle = "#f3ffe0"; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.s, b.s, 11 * px); ctx.fill();
      ctx.globalAlpha = can ? 1 : 0.4;
      plant(ctx, b.x + b.s / 2, b.y + b.s * 0.38, b.s * 0.66, i, 1, -0.6, 0);
      ctx.fillStyle = "#2c4a1e"; ctx.font = font(15); ctx.textAlign = "center"; ctx.fillText(String(p.cost), b.x + b.s / 2, b.y + b.s * 0.86);
      ctx.globalAlpha = 1;
    });
    if (open) {
      const [x, y] = menuAt(open), cost = growCost(open), max = open.level >= 4;
      ctx.fillStyle = "#2c4a1e"; ctx.beginPath(); ctx.roundRect(x - 76 * px, y - 22 * px, 152 * px, 44 * px, 12 * px); ctx.fill();
      ctx.font = font(15); ctx.textAlign = "center";
      ctx.fillStyle = max ? "#ffffff88" : coins >= cost ? "#ffd95e" : "#ffffff88"; ctx.fillText(max ? "Full size" : `Grow ${cost}`, x - 28 * px, y);
      ctx.fillStyle = "#ffffff33"; ctx.fillRect(x + 20 * px, y - 14 * px, 1.5 * px, 28 * px);
      ctx.fillStyle = "#ffb4a2"; ctx.fillText(`Dig +${Math.floor(open.spent * 0.6)}`.replace("Dig ", ""), x + 49 * px, y + 8 * px); ctx.font = font(12); ctx.fillText("Dig up", x + 49 * px, y - 8 * px);
    }
    if (state === "play" && !wave) { ctx.fillStyle = "#2c4a1e"; ctx.font = font(16); ctx.textAlign = "center"; ctx.fillText(`The pests come in ${Math.ceil(pause)}`, view.x + (view.side ? V : U) * c / 2, view.y + 14 * px); }
    ctx.textBaseline = "alphabetic";
  }

  start();
  state = "ready";
  kit.show("Cabbage Patrol", "Plant pea pods, mushrooms, ferns and sunflowers beside the path. Stop the pests before they eat your cabbages.", "Tap to start");
  kit.start();
})();
