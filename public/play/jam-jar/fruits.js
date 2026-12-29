// How each fruit and the jar look. Used by the game and by its cover picture.
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  // From small to big. Every step has its own colour, so two fruits are never mixed up.
  const KINDS = [
    { name: "Blueberry", color: "#5b74dd", dark: "#3b4fae" },
    { name: "Cherry", color: "#dd2f4c", dark: "#a81b37" },
    { name: "Lime", color: "#9bd13d", dark: "#6c9f1f" },
    { name: "Orange", color: "#ff9a2e", dark: "#db7410" },
    { name: "Plum", color: "#9a59c6", dark: "#71369b" },
    { name: "Apple", color: "#ee4d3f", dark: "#b92e25" },
    { name: "Lemon", color: "#ffdb45", dark: "#dcae12" },
    { name: "Peach", color: "#ffb199", dark: "#ea7f68" },
    { name: "Dragon fruit", color: "#f0569b", dark: "#bd2c70" },
    { name: "Watermelon", color: "#48b566", dark: "#1f7a40" },
  ];

  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const leaf = (c, x, y, turn, size, color) => {
    c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(size * 0.5, -size * 0.45, size, 0); c.quadraticCurveTo(size * 0.5, size * 0.45, 0, 0); c.fill();
    c.restore();
  };

  // mood: 0 happy, 1 worried, 2 just joined
  function draw(c, kind, x, y, r, turn = 0, mood = 0) {
    const { color, dark } = KINDS[kind];
    c.save(); c.translate(x, y); c.scale(r, r); c.rotate(turn);
    c.lineCap = "round";
    // Stalks and leaves behind the body
    if ([1, 5, 7].includes(kind)) { c.strokeStyle = "#7a4a2a"; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, -0.85); c.quadraticCurveTo(0.02, -1.1, 0.16, -1.2); c.stroke(); }
    if ([3, 5, 6, 7].includes(kind)) leaf(c, 0.02, -0.96, -0.35, 0.55, "#5fae3c");
    if (kind === 8) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; leaf(c, Math.cos(a) * 0.86, Math.sin(a) * 0.86, a + 0.5, 0.36, "#8fd05a"); }
    c.fillStyle = dark; dot(c, 0, 0, 1);
    c.fillStyle = color; dot(c, 0, -0.03, 0.93);

    c.save(); c.beginPath(); c.arc(0, 0, 0.93, 0, TAU); c.clip();
    c.fillStyle = c.strokeStyle = dark;
    if (kind === 9) {
      c.lineWidth = 0.15;
      for (const q of [-0.92, -0.46, 0, 0.46, 0.92]) { c.beginPath(); c.moveTo(q * 0.3, -1); for (let i = 1; i <= 8; i++) { const t = -1 + i / 4; c.lineTo(q * Math.sqrt(Math.max(0, 1.09 - t * t)) + (i % 2 ? 0.05 : -0.05), t); } c.stroke(); }
    } else if (kind === 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? 0.13 : 0.3; c.lineTo(Math.cos(a) * q, -0.68 + Math.sin(a) * q * 0.6); } c.fill(); }
    else if (kind === 4 || kind === 7) { c.globalAlpha = 0.45; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0, -0.95); c.quadraticCurveTo(-0.62, -0.4, -0.5, 0.5); c.stroke(); }
    else if (kind === 8) { c.globalAlpha = 0.5; for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.42 + (i % 4) * 0.13; leaf(c, Math.cos(a) * q, Math.sin(a) * q, a, 0.17, dark); } }
    else if (kind === 2 || kind === 3 || kind === 6) { c.globalAlpha = 0.4; for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.5 + (i % 4) * 0.11; dot(c, Math.cos(a) * q, Math.sin(a) * q, 0.03); } }
    c.restore();

    // Face
    c.fillStyle = "#3a1c22";
    if (mood === 2) { c.strokeStyle = "#3a1c22"; c.lineWidth = 0.09; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.33, 0.04, 0.13, Math.PI, TAU); c.stroke(); } }
    else for (const s of [-1, 1]) { c.fillStyle = "#3a1c22"; dot(c, s * 0.33, 0, 0.125); c.fillStyle = "#fff"; dot(c, s * 0.33 + 0.04, -0.045, 0.045); }
    c.fillStyle = "#ff6f8455"; dot(c, -0.55, 0.2, 0.12); dot(c, 0.55, 0.2, 0.12);
    c.strokeStyle = "#3a1c22"; c.lineWidth = 0.075; c.beginPath();
    if (mood === 1) c.arc(0, 0.36, 0.13, Math.PI * 1.1, Math.PI * 1.9); else c.arc(0, 0.12, 0.16, 0.25, Math.PI - 0.25);
    c.stroke();
    c.restore();
    // The shine stays at the top left while the fruit rolls
    c.save(); c.translate(x, y); c.rotate(-0.75); c.fillStyle = "#ffffff66"; c.beginPath(); c.ellipse(0, -r * 0.72, r * 0.3, r * 0.11, 0, 0, TAU); c.fill(); c.restore();
  }

  const box = (c, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };

  function room(c, w, h, floor) {
    const wall = c.createLinearGradient(0, 0, 0, floor);
    wall.addColorStop(0, "#ffe9c9"); wall.addColorStop(1, "#ffd0a6");
    c.fillStyle = wall; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff38";
    for (let x = (w / 2) % 48 - 48; x < w; x += 48) c.fillRect(x, 0, 24, floor);
    c.fillStyle = "#c9784a"; c.fillRect(0, floor, w, h - floor);
    c.fillStyle = "#e39a66"; c.fillRect(0, floor, w, 9);
    c.fillStyle = "#a85d36"; for (let y = floor + 30; y < h; y += 26) c.fillRect(0, y, w, 2);
  }
  // x, y is the middle of the jar's floor
  function jarBack(c, x, y, w, h) { c.fillStyle = "#ffffff70"; box(c, x - w / 2 - 5, y - h - 6, w + 10, h + 12, 26); c.fill(); }
  function jarFront(c, x, y, w, h) {
    c.fillStyle = "#ffffff50"; box(c, x - w / 2 + 9, y - h + 34, 9, h * 0.55, 5); c.fill(); box(c, x + w / 2 - 15, y - h * 0.4, 6, h * 0.25, 3); c.fill();
    c.strokeStyle = "#8fc3cf"; c.lineWidth = 8;
    c.beginPath(); c.moveTo(x - w / 2 - 4, y - h); c.lineTo(x - w / 2 - 4, y - 14); c.quadraticCurveTo(x - w / 2 - 4, y + 4, x - w / 2 + 14, y + 4);
    c.lineTo(x + w / 2 - 14, y + 4); c.quadraticCurveTo(x + w / 2 + 4, y + 4, x + w / 2 + 4, y - 14); c.lineTo(x + w / 2 + 4, y - h); c.stroke();
    c.fillStyle = "#8fc3cf"; for (const s of [-1, 1]) { box(c, x + s * (w / 2 + 5) - 9, y - h - 8, 18, 15, 6); c.fill(); }
  }

  globalThis.Fruit = { KINDS, draw, box, room, jarBack, jarFront };
})();
