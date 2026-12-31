// Honey Slide — slide the honey pots, join equal numbers and reach 2048. By Dev Neon.
(() => {
  "use strict";
  const N = 4, SAVE = "honey-slide:board", TIME = 0.11;
  const LOOK = { 2: ["#fff3cf", "#e8cf95", "#8a5a16"], 4: ["#ffe8a3", "#e3bf62", "#8a5a16"], 8: ["#ffcf5c", "#dc9f24", "#6b4210"], 16: ["#ffb23e", "#d9821a", "#fff"], 32: ["#ff9142", "#d3651b", "#fff"], 64: ["#f9704a", "#c84727", "#fff"], 128: ["#f05c86", "#bd3560", "#fff"], 256: ["#c563d6", "#9340a5", "#fff"], 512: ["#7f6be8", "#5846b8", "#fff"], 1024: ["#3f9ee6", "#2374b5", "#fff"], 2048: ["#23b389", "#128364", "#fff"] };
  const lookOf = (v) => LOOK[v] || ["#3a4a63", "#212d40", "#ffe36e"];

  let state = "ready", pots = [], ghosts = [], score = 0, undos = 3, before = null, t = 1, won = false, nudge = [0, 0], nudgeLeft = 0, clock = 0, queued = null;

  const kit = Arcade({
    id: "honey-slide",
    label: "Honey Slide number game. Swipe or use the arrow keys to slide all pots. Equal numbers join.",
    labelColor: "#6b4210", update, draw, press, key,
    move: (x, y, held) => swipe.move(x, y, held),
  });
  const swipe = Toon.swipe(kit, slide);
  const buttons = Cozy.buttons(kit, [
    { icon: "again", run: () => { start(); } },
    { icon: "back", on: () => before && undos > 0 && state === "play", run: undo },
  ], "#6b4210");

  const at = (x, y) => pots.find((p) => p.x === x && p.y === y);
  const pack = () => ({ pots: pots.map((p) => [p.x, p.y, p.v]), score, undos, won });
  function unpack(s) { pots = s.pots.map(([x, y, v]) => ({ x, y, v, fx: x, fy: y, pop: 0 })); ghosts = []; score = s.score; undos = s.undos; won = s.won; }
  const keep = () => kit.save(SAVE, state === "play" ? JSON.stringify(pack()) : "");
  const show = () => kit.hud(score, `Best ${Math.max(kit.best, score)}`);

  function add() {
    const open = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!at(x, y)) open.push([x, y]);
    if (!open.length) return;
    const [x, y] = open[Math.floor(Math.random() * open.length)];
    pots.push({ x, y, fx: x, fy: y, v: Math.random() < 0.9 ? 2 : 4, pop: -1 });
  }
  function start() { pots = []; ghosts = []; score = 0; undos = 3; before = null; won = false; queued = null; t = 1; add(); add(); state = "play"; kit.hide(); show(); keep(); }
  function press(x, y) {
    if (state === "ready") { state = "play"; kit.hide(); show(); swipe.down(x, y); return; }
    if (state !== "play") return start();
    if (!buttons.press(x, y)) swipe.down(x, y);
  }
  function key(code, down) { if (!down || !Toon.ARROWS[code] || state === "over") return; if (state === "ready") press(); slide(Toon.ARROWS[code]); }
  function undo() { if (!before || undos < 1 || state !== "play") return; const n = undos - 1; unpack(before); undos = n; before = null; t = 1; show(); keep(); kit.tone(400, 0.12, "sine", 0.08, 260); }

  function slide(d) {
    if (state !== "play") return;
    if (t < 1) { queued = d; return; }
    const saved = pack(), order = [...pots].sort((a, b) => (b.x - a.x) * d[0] + (b.y - a.y) * d[1]);
    let moved = false, gain = 0, top = 0;
    ghosts = []; for (const p of pots) { p.fx = p.x; p.fy = p.y; p.pop = 0; p.joined = false; }
    for (const p of order) {
      let x = p.x, y = p.y, into = null;
      for (;;) {
        const nx = x + d[0], ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) break;
        const o = at(nx, ny);
        if (o) { if (o.v === p.v && !o.joined) into = o; break; }
        x = nx; y = ny;
      }
      if (into) {
        into.joined = true; into.v *= 2; into.pop = 1; gain += into.v; top = Math.max(top, into.v); moved = true;
        pots.splice(pots.indexOf(p), 1); ghosts.push({ ...p, x: into.x, y: into.y });
      } else if (x !== p.x || y !== p.y) { p.x = x; p.y = y; moved = true; }
    }
    if (!moved) { nudge = d; nudgeLeft = 1; kit.tone(180, 0.07, "sine", 0.06, 150); return; }
    before = saved; score += gain; t = 0; add();
    if (gain) { const n = 260 * 2 ** (Math.log2(top) / 12 * 1.6); kit.tone(n, 0.16, "triangle", 0.12, n * 1.5); } else kit.tone(260, 0.06, "sine", 0.05, 300);
    show();
    if (top >= 2048 && !won) { won = true; const a = area(); kit.label(kit.W / 2, a.y - 14, "2048! You did it. Keep going!"); Cozy.chime(kit, [523, 659, 784, 1046, 1318]); for (let i = 0; i < 6; i++) kit.burst(a.x + a.c * 4 * Math.random(), a.y + a.c * 2, "#ffcf33", 22); }
    if (pots.length === N * N && !pots.some((p) => [[1, 0], [0, 1]].some(([x, y]) => { const o = at(p.x + x, p.y + y); return o && o.v === p.v; }))) {
      state = "over"; keep(); kit.end(score, `No more moves. Your biggest pot was ${Math.max(...pots.map((p) => p.v))}.`);
    } else keep();
  }

  function update(dt) {
    clock += dt; nudgeLeft = Math.max(0, nudgeLeft - dt * 6);
    if (t < 1) { t = Math.min(1, t + dt / TIME); if (t >= 1) { ghosts = []; if (queued) { const q = queued; queued = null; slide(q); } } }
    for (const p of pots) { if (p.pop > 0 && t >= 1) p.pop = Math.max(0, p.pop - dt * 6); if (p.pop < 0 && t >= 0.7) p.pop = Math.min(0, p.pop + dt * 8); }
  }

  const area = () => {
    const top = 118 * kit.px, c = Math.min((kit.W - 36) / N, (kit.H - top - 30) / N, 130);
    return { c, x: (kit.W - N * c) / 2, y: top + Math.max(0, (kit.H - top - 30 - N * c) * 0.3) };
  };
  function pot(ctx, x, y, s, v) {
    const [color, dark, ink] = lookOf(v), k = s / 2;
    ctx.fillStyle = "#6b421026"; Toon.box(ctx, x - k, y - k + s * 0.07, s, s, s * 0.24); ctx.fill();
    ctx.fillStyle = dark; Toon.box(ctx, x - k, y - k, s, s, s * 0.24); ctx.fill();
    ctx.fillStyle = color; Toon.box(ctx, x - k, y - k, s, s * 0.93, s * 0.24); ctx.fill();
    ctx.fillStyle = "#ffffff55"; Toon.box(ctx, x - k * 0.72, y - k * 0.82, s * 0.72, s * 0.09, s * 0.05); ctx.fill();
    const text = String(v); Toon.text(ctx, text, x, y, s * (text.length < 3 ? 0.44 : text.length < 4 ? 0.36 : text.length < 5 ? 0.29 : 0.23), ink);
  }

  function draw(ctx) {
    const a = area(), c = a.c, w = kit.W, h = kit.H, ease = 1 - (1 - t) ** 2;
    Toon.sky(ctx, w, h, "#ffe9a8", "#ffc766");
    ctx.strokeStyle = "#ffffff4d"; ctx.lineWidth = 3;
    for (let row = 0, y = 0; y < h + 60; y += 46, row++) for (let x = row % 2 ? 0 : 27; x < w + 54; x += 54) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = Math.PI / 6 + (i * Math.PI) / 3; ctx.lineTo(x + Math.cos(q) * 29, y + Math.sin(q) * 29); } ctx.closePath(); ctx.stroke(); }
    const s = Math.sin(nudgeLeft * Math.PI) * 5; ctx.translate(nudge[0] * s, nudge[1] * s);
    ctx.fillStyle = "#a8692a"; Toon.box(ctx, a.x - 10, a.y - 10, N * c + 20, N * c + 22, 24); ctx.fill();
    ctx.fillStyle = "#c98a45"; Toon.box(ctx, a.x - 10, a.y - 10, N * c + 20, N * c + 16, 24); ctx.fill();
    ctx.fillStyle = "#b07335"; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { Toon.box(ctx, a.x + x * c + 4, a.y + y * c + 4, c - 8, c - 8, c * 0.22); ctx.fill(); }
    const spot = (p) => [a.x + (p.fx + (p.x - p.fx) * ease + 0.5) * c, a.y + (p.fy + (p.y - p.fy) * ease + 0.5) * c];
    for (const g of ghosts) pot(ctx, ...spot(g), c - 8, g.v);
    for (const p of pots) { if (p.pop < -0.99) continue; const size = p.pop < 0 ? 1 + p.pop : t < 1 ? 1 : 1 + Math.sin(p.pop * Math.PI) * 0.14; pot(ctx, ...spot(p), (c - 8) * size, p.pop > 0 && t < 1 ? p.v / 2 : p.v); }
    ctx.setTransform(ctx.getTransform().translate(-nudge[0] * s, -nudge[1] * s));
    buttons.draw(ctx);
    if (state === "play") Toon.text(ctx, `Undo ${undos}`, w - 82 * kit.px - 30 * kit.px, 84 * kit.px, 13 * kit.px, "#6b4210", "right");
  }

  let saved = null; try { saved = JSON.parse(kit.load(SAVE) || "null"); } catch { /* start fresh */ }
  if (saved && Array.isArray(saved.pots) && saved.pots.length > 1) unpack(saved); else { start(); }
  state = "ready"; show();
  kit.show("Honey Slide", "Swipe to slide all the pots. Two equal numbers join and double. Try to reach 2048.", saved ? "Tap to go on with your game" : "Tap to start");
  kit.start();
})();
