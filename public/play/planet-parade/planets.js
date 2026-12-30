// All the pictures of Planet Parade, drawn in code. Each one is painted once and kept as a small canvas.
(() => {
  "use strict";
  const TAU = Math.PI * 2, INK = "#1d1147";
  const COLORS = ["#ff5a45", "#ffc933", "#4fd36b", "#a566ff", "#35d0f2", "#ff8cc6"];
  const NAMES = ["fire planets", "stars", "garden planets", "ring planets", "ice crystals", "moons"];
  const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  /* ---------- parts. The middle is 0,0 and a cell runs from -1 to 1 ---------- */
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const shade = (c, light, mid, dark, r = 0.8) => { const g = c.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.05, 0, 0, r * 1.15); g.addColorStop(0, light); g.addColorStop(0.5, mid); g.addColorStop(1, dark); return g; };
  const spots = (c, color, list) => { c.fillStyle = color; for (const [x, y, r, q = 0.8] of list) { c.beginPath(); c.ellipse(x, y, r, r * q, -0.3, 0, TAU); c.fill(); } };
  function gloss(c, x = -0.3, y = -0.46, r = 0.24) { c.fillStyle = "#ffffffb8"; c.beginPath(); c.ellipse(x, y, r, r * 0.48, -0.55, 0, TAU); c.fill(); }
  function face(c, x, y, gap, shut) {
    c.lineCap = "round"; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 0.065;
    for (const s of [-1, 1]) {
      const ex = x + s * gap;
      if (shut) { c.beginPath(); c.arc(ex, y - 0.03, 0.09, 0.3, Math.PI - 0.3); c.stroke(); continue; }
      c.fillStyle = INK; c.beginPath(); c.ellipse(ex, y, 0.095, 0.13, 0, 0, TAU); c.fill();
      c.fillStyle = "#fff"; disc(c, ex - 0.03, y - 0.05, 0.042); c.fill();
    }
    c.beginPath(); c.arc(x, y + 0.1, 0.1, 0.35, Math.PI - 0.35); c.stroke();
  }
  function outline(c, points) { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
  const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU, q = typeof r === "function" ? r(i, a) : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

  const DRAW = [
    function fire(c, shut) {
      outline(c, ring(60, (i, a) => 0.76 + 0.055 * Math.abs(Math.sin(a * 4.5)))); c.fillStyle = shade(c, "#ffc08a", "#f9503a", "#941538"); c.fill();
      c.save(); c.clip();
      spots(c, "#a81c3a88", [[-0.5, 0.42, 0.22], [0.5, -0.4, 0.2], [0.12, 0.72, 0.2]]);
      spots(c, "#ffd84d", [[-0.5, 0.43, 0.12], [0.5, -0.38, 0.11], [0.12, 0.73, 0.11]]);
      c.strokeStyle = "#ffd84d"; c.lineWidth = 0.06; c.lineJoin = "round"; c.beginPath(); c.moveTo(0.52, -0.3); c.lineTo(0.62, -0.05); c.lineTo(0.52, 0.12); c.lineTo(0.7, 0.4); c.stroke();
      c.restore(); gloss(c); face(c, -0.04, 0.06, 0.24, shut);
    },
    function star(c, shut) {
      outline(c, ring(10, (i) => (i % 2 ? 0.44 : 0.76), -Math.PI / 2)); c.lineJoin = "round"; c.lineWidth = 0.26;
      c.fillStyle = c.strokeStyle = shade(c, "#fff6b0", "#ffc92e", "#e07a08", 0.85); c.stroke(); c.fill();
      gloss(c, -0.12, -0.52, 0.13); face(c, 0, 0.06, 0.2, shut);
    },
    function garden(c, shut) {
      c.strokeStyle = "#1f7a3f"; c.lineWidth = 0.08; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -0.5); c.quadraticCurveTo(0.02, -0.7, 0, -0.78); c.stroke();
      for (const s of [-1, 1]) { c.fillStyle = s < 0 ? "#b8f26b" : "#8be04f"; c.beginPath(); c.moveTo(0, -0.72); c.quadraticCurveTo(s * 0.16, -1.06, s * 0.5, -0.92); c.quadraticCurveTo(s * 0.36, -0.62, 0, -0.72); c.fill(); }
      disc(c, 0, 0.12, 0.7); c.fillStyle = shade(c, "#c9ffb0", "#43c863", "#0c6a4b", 0.74); c.fill();
      c.save(); c.clip(); spots(c, "#1f9a5588", [[-0.56, 0.36, 0.26], [0.5, -0.22, 0.26], [0.3, 0.74, 0.26]]); c.restore();
      gloss(c, -0.28, -0.3, 0.2); face(c, 0, 0.14, 0.23, shut);
    },
    function ringed(c, shut) {
      const band = (from, to) => { for (const [w, color] of [[0.2, "#ffb43d"], [0.07, "#fff0a8"]]) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0.08, 0.9, 0.27, -0.3, from, to); c.stroke(); } };
      c.lineCap = "butt"; band(Math.PI, TAU);
      disc(c, 0, 0, 0.62); c.fillStyle = shade(c, "#e6c9ff", "#9a55f5", "#3f1a9c", 0.66); c.fill();
      c.save(); c.clip(); c.strokeStyle = "#c79bff77"; c.lineWidth = 0.1; for (const y of [-0.42, 0.62]) { c.beginPath(); c.ellipse(0, y, 0.8, 0.12, -0.3, 0, TAU); c.stroke(); } c.restore();
      band(0, Math.PI); gloss(c, -0.22, -0.4, 0.17); face(c, 0.02, -0.1, 0.2, shut);
    },
    function crystal(c, shut) {
      const out = ring(6, 0.86, Math.PI / 6), inn = ring(6, 0.52, Math.PI / 6), tones = ["#19a5da", "#0d7fc0", "#1690cf", "#5fdcf7", "#c9f8ff", "#8debfb"];
      c.lineJoin = "round";
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; outline(c, [out[i], out[j], inn[j], inn[i]]); c.fillStyle = c.strokeStyle = tones[i]; c.lineWidth = 0.03; c.fill(); c.stroke(); }
      outline(c, inn); c.fillStyle = shade(c, "#e2fcff", "#5bdcf8", "#22b1e2", 0.6); c.fill();
      gloss(c, -0.2, -0.3, 0.12); face(c, 0, 0.02, 0.2, shut);
    },
    function moon(c, shut) {
      c.beginPath(); c.arc(0.04, 0, 0.8, -0.95, 1.05, true); c.arc(0.5, 0.02, 0.62, 1.75, -1.85, false); c.closePath();
      c.lineJoin = "round"; c.lineWidth = 0.1; c.fillStyle = c.strokeStyle = shade(c, "#fff0f7", "#ff86c3", "#c22e86", 0.95); c.fill(); c.stroke();
      spots(c, "#e0559f77", [[-0.42, 0.42, 0.12, 1], [-0.1, 0.62, 0.08, 1], [-0.5, -0.32, 0.07, 1]]);
      gloss(c, -0.24, -0.58, 0.14); face(c, -0.4, 0.02, 0.15, shut);
    },
  ];

  function comet(c, across, kind) {
    c.save(); if (!across) c.rotate(Math.PI / 2);
    for (const s of [-1, 1]) {
      const g = c.createLinearGradient(0, 0, s * 1.05, 0); g.addColorStop(0, "#fff"); g.addColorStop(0.55, COLORS[kind] ?? "#fff"); g.addColorStop(1, "#ffffff00");
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -0.8); c.quadraticCurveTo(s * 0.7, -0.6, s * 1.08, 0); c.quadraticCurveTo(s * 0.7, 0.6, 0, 0.8); c.fill();
    }
    c.restore();
  }
  function arrows(c, across) {
    c.save(); if (!across) c.rotate(Math.PI / 2);
    c.lineJoin = c.lineCap = "round";
    for (const [w, color] of [[0.25, INK], [0.12, "#fff"]]) { c.strokeStyle = color; c.lineWidth = w; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.7, -0.2); c.lineTo(s * 0.9, 0); c.lineTo(s * 0.7, 0.2); c.stroke(); } }
    c.restore();
  }
  function rays(c) {
    const g = c.createRadialGradient(0, 0, 0.3, 0, 0, 1.06); g.addColorStop(0, "#fff"); g.addColorStop(0.65, "#fff2a0"); g.addColorStop(1, "#ff9d2e");
    c.fillStyle = g; c.lineJoin = "round"; outline(c, ring(28, (i) => (i % 2 ? 0.8 : 1.06))); c.fill();
  }
  const THINGS = {
    hole(c) {
      const g = c.createRadialGradient(0, 0, 0.2, 0, 0, 1); g.addColorStop(0, "#ff7bd5"); g.addColorStop(0.5, "#7b5cff"); g.addColorStop(1, "#2fd9ff00"); c.fillStyle = g; disc(c, 0, 0, 1); c.fill();
      c.lineCap = "round";
      for (let arm = 0; arm < 6; arm++) { c.strokeStyle = [...COLORS][arm]; c.lineWidth = 0.13; c.beginPath(); for (let k = 0; k <= 14; k++) { const a = (arm / 6) * TAU + k * 0.12, r = 0.42 + k * 0.034; k ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
      disc(c, 0, 0, 0.42); c.fillStyle = "#0b0420"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 0.06; c.stroke();
    },
    ship(c) {
      c.save(); c.rotate(0.6);
      c.fillStyle = "#ffb02e"; c.beginPath(); c.moveTo(-0.2, 0.55); c.quadraticCurveTo(0, 1.15, 0.2, 0.55); c.fill();
      c.fillStyle = "#ff5a45"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.3, 0.1); c.quadraticCurveTo(s * 0.72, 0.3, s * 0.6, 0.72); c.lineTo(s * 0.24, 0.52); c.fill(); }
      const g = c.createLinearGradient(-0.4, 0, 0.4, 0); g.addColorStop(0, "#fff"); g.addColorStop(0.6, "#dfe6ff"); g.addColorStop(1, "#93a0dd");
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -0.95); c.bezierCurveTo(0.55, -0.45, 0.46, 0.3, 0.28, 0.58); c.lineTo(-0.28, 0.58); c.bezierCurveTo(-0.46, 0.3, -0.55, -0.45, 0, -0.95); c.fill();
      c.save(); c.clip(); c.fillStyle = "#ff5a45"; c.fillRect(-1, -1, 2, 0.5); c.restore();
      disc(c, 0, -0.1, 0.21); c.fillStyle = "#35c6f2"; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.08; c.stroke(); c.fillStyle = "#fffc"; disc(c, -0.07, -0.17, 0.06); c.fill();
      c.restore();
    },
    probe(c) {
      c.strokeStyle = "#cdd5f5"; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.9, 0.05); c.lineTo(0.9, 0.05); c.moveTo(0, -0.5); c.lineTo(0, -0.84); c.stroke();
      for (const s of [-1, 1]) { c.fillStyle = "#2c62e8"; c.fillRect(s * 0.72 - 0.21, -0.28, 0.42, 0.66); c.strokeStyle = "#a9c8ff"; c.lineWidth = 0.045; c.strokeRect(s * 0.72 - 0.21, -0.28, 0.42, 0.66); c.beginPath(); c.moveTo(s * 0.72 - 0.21, 0.05); c.lineTo(s * 0.72 + 0.21, 0.05); c.stroke(); }
      c.fillStyle = "#ff5a45"; disc(c, 0, -0.86, 0.1); c.fill();
      c.beginPath(); c.roundRect(-0.42, -0.55, 0.84, 1.16, 0.3); const g = c.createLinearGradient(-0.4, -0.5, 0.4, 0.6); g.addColorStop(0, "#fff"); g.addColorStop(1, "#f0a94a"); c.fillStyle = g; c.fill();
      c.beginPath(); c.roundRect(-0.31, -0.34, 0.62, 0.52, 0.2); c.fillStyle = "#c9fbff"; c.fill(); face(c, 0, -0.12, 0.14, false);
      c.fillStyle = "#4fd36b"; disc(c, -0.13, 0.38, 0.07); c.fill(); c.fillStyle = "#ff5a45"; disc(c, 0.13, 0.38, 0.07); c.fill();
    },
    rock1(c) { rock(c, false); }, rock2(c) { rock(c, true); },
    ice1(c) { ice(c, false); }, ice2(c) { ice(c, true); },
    dust1(c) { dust(c, false); }, dust2(c) { dust(c, true); },
    mark(c) { star5(c, "#ffd23e", "#a35400"); }, unmark(c) { star5(c, "#ffffff2e", "#ffffff66"); }, blank(c) { star5(c, "#e9dcc6", "#c9b796"); },
  };
  function rock(c, strong) {
    outline(c, ring(11, (i) => 0.84 + [0.04, -0.08, 0.05, -0.02, 0.06, -0.1, 0.02, 0.05, -0.06, 0.04, -0.03][i], 0.2)); c.lineJoin = "round"; c.lineWidth = 0.12;
    c.fillStyle = c.strokeStyle = strong ? shade(c, "#e2e6ff", "#8088b8", "#383a6b", 0.95) : shade(c, "#dcc9b8", "#96796e", "#4b3346", 0.95); c.fill(); c.stroke();
    const dark = strong ? "#4a4c80" : "#5f4650";
    spots(c, dark, [[-0.34, -0.2, 0.23], [0.36, 0.3, 0.27], [0.32, -0.46, 0.14], [-0.3, 0.5, 0.16]]); spots(c, "#0003", [[-0.36, -0.23, 0.16], [0.34, 0.26, 0.19]]);
    if (strong) { c.fillStyle = "#ffd23e"; for (const [x, y] of [[0.02, 0.02], [0.58, -0.1], [-0.6, 0.2]]) { c.save(); c.translate(x, y); c.rotate(0.8); c.fillRect(-0.1, -0.1, 0.2, 0.2); c.restore(); } }
    else { c.strokeStyle = "#2d1c2d"; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.05, -0.8); c.lineTo(0.06, -0.35); c.lineTo(-0.08, 0); c.lineTo(0.06, 0.3); c.lineTo(-0.04, 0.8); c.stroke(); }
  }
  function ice(c, strong) {
    c.beginPath(); c.roundRect(-0.93, -0.93, 1.86, 1.86, 0.3);
    const g = c.createLinearGradient(-1, -1, 1, 1); g.addColorStop(0, strong ? "#f2fdffd9" : "#eefcffa6"); g.addColorStop(0.5, strong ? "#8fdcffa6" : "#9fe4ff52"); g.addColorStop(1, strong ? "#e0f7ffd0" : "#d8f5ff94"); c.fillStyle = g; c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = strong ? 0.13 : 0.08; c.stroke(); c.lineWidth = 0.045; c.beginPath();
    for (const [a, b, d, e] of [[-0.88, -0.3, -0.45, -0.88], [0.4, 0.88, 0.88, 0.36], [-0.88, 0.6, -0.55, 0.88], [0.5, -0.88, 0.88, -0.6]]) { c.moveTo(a, b); c.lineTo(d, e); } c.stroke();
  }
  function dust(c, strong) {
    c.fillStyle = strong ? "#ff5fc4" : "#e58bff"; c.globalAlpha = strong ? 0.78 : 0.5;
    c.beginPath(); c.roundRect(-0.98, -0.98, 1.96, 1.96, 0.36); c.fill(); c.globalAlpha = 1;
    c.fillStyle = "#ffffff6e"; for (const [x, y, r] of [[-0.6, -0.62, 0.22], [0.62, -0.5, 0.17], [0.6, 0.64, 0.24], [-0.62, 0.62, 0.17]]) { disc(c, x, y, r); c.fill(); }
  }
  function star5(c, fill, line) { outline(c, ring(10, (i) => (i % 2 ? 0.42 : 0.82), -Math.PI / 2)); c.lineJoin = "round"; c.lineWidth = 0.16; c.strokeStyle = line; c.stroke(); c.fillStyle = fill; c.fill(); }

  const kept = new Map();
  // name: a kind from 0 to 5, or one of THINGS. The picture is 1.3 cells wide, so parts may stick out.
  function sprite(name, size, power = null, shut = false) {
    const px = Math.max(8, Math.round(size)), key = `${name}|${px}|${power}|${shut}`;
    let s = kept.get(key);
    if (s) return s;
    if (kept.size > 400) kept.clear();
    s = canvasOf(px * 1.3, px * 1.3);
    const c = s.getContext("2d");
    c.setTransform(px / 2, 0, 0, px / 2, s.width / 2, s.height / 2);
    c.scale(0.94, 0.94);
    if (typeof name === "number") {
      const across = power === "row";
      if (power === "nova") rays(c); else if (power) comet(c, across, name);
      c.save(); if (power) c.scale(0.8, 0.8); c.shadowColor = "#0a042888"; c.shadowBlur = px * 0.07; c.shadowOffsetY = px * 0.035;
      const body = canvasOf(s.width, s.height), b = body.getContext("2d"); b.setTransform(px / 2, 0, 0, px / 2, s.width / 2, s.height / 2); DRAW[name](b, shut);
      c.drawImage(body, -1.3, -1.3, 2.6, 2.6); c.restore();
      if (power && power !== "nova") arrows(c, across);
    } else THINGS[name](c);
    kept.set(key, s);
    return s;
  }
  function draw(ctx, name, x, y, size, dpr, { power = null, shut = false, scale = 1, sx = 1, sy = 1, turn = 0 } = {}) {
    const s = sprite(name, size * dpr, power, shut), w = size * 1.3 * scale;
    if (turn || sx !== 1 || sy !== 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(sx, sy); ctx.drawImage(s, -w / 2, -w / 2, w, w); ctx.restore(); }
    else ctx.drawImage(s, x - w / 2, y - w / 2, w, w);
  }
  function icon(name, css, power) { const c = canvasOf(css * 2.6, css * 2.6), s = sprite(name, css * 2, power); c.getContext("2d").drawImage(s, 0, 0, c.width, c.height); c.style.width = c.style.height = `${css * 1.3}px`; c.style.margin = `${-css * 0.15}px`; c.setAttribute("aria-hidden", "true"); return c; }

  /* ---------- skies: a new mood for each galaxy ---------- */
  const SKIES = [
    ["#1c1259", "#6a35b0", "#ff8f9c", "#ff6fc8", "#5b7bff", "#ffb36b"], ["#052b52", "#0f7d92", "#8cf0c4", "#3df0d0", "#2d8cff", "#f7e08a"],
    ["#3a0f4a", "#b0376f", "#ffc073", "#ff7a5c", "#a24dff", "#ffd98a"], ["#0b1450", "#2c57c8", "#9bd8ff", "#6fb1ff", "#9a6bff", "#e8f4ff"],
    ["#07332f", "#26835f", "#f5e08a", "#8cf07a", "#1fb5b5", "#ff9d6e"], ["#2e0f2c", "#9a3a3a", "#ffb65c", "#ff8a4a", "#d14a94", "#ffe6b0"],
  ];
  function sky(galaxy, w, h) {
    const [top, mid, low, glow, haze, land] = SKIES[galaxy % SKIES.length], rnd = Sky.random(galaxy * 613 + 7), s = canvasOf(w, h), c = s.getContext("2d"), big = Math.max(w, h);
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "screen";
    for (let i = 0; i < 16; i++) {
      const x = rnd() * w, y = h * (0.15 + rnd() * 0.6), r = big * (0.08 + rnd() * 0.2);
      g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `${i % 2 ? glow : haze}40`); g.addColorStop(1, `${i % 2 ? glow : haze}00`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 200; i++) { c.globalAlpha = 0.25 + rnd() * 0.7; c.fillStyle = "#fff"; disc(c, rnd() * w, rnd() * h * 0.85, big * (0.0006 + rnd() ** 4 * 0.0022)); c.fill(); }
    c.globalAlpha = 1;
    // A giant world on the horizon
    const x = w * (galaxy % 2 ? 0.16 : 0.84), r = big * 0.3, y = h + r * 0.35;
    g = c.createRadialGradient(x, y, r * 0.95, x, y, r * 1.35); g.addColorStop(0, `${land}88`); g.addColorStop(1, `${land}00`); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(x - r, y - r, x + r, y); g.addColorStop(0, land); g.addColorStop(1, mid); disc(c, x, y, r); c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.lineWidth = r * 0.07; for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? "#ffffff2e" : `${top}30`; c.beginPath(); c.ellipse(x, y - r * (0.85 - i * 0.16), r * 1.1, r * 0.16, -0.12, 0, TAU); c.stroke(); } c.restore();
    c.strokeStyle = "#fff9"; c.lineWidth = r * 0.025; c.beginPath(); c.ellipse(x, y - r * 0.5, r * 1.6, r * 0.3, galaxy % 2 ? 0.22 : -0.22, 0, TAU); c.stroke();
    return s;
  }
  globalThis.Planets = { COLORS, NAMES, INK, draw, icon, sky, disc };
})();
