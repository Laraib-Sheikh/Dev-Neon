// Shared drawing and swipe helpers for the bright, simple games. Loads after kit.js.
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const Toon = {
    box(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    },
    dot(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); },
    // A face that fits a body of radius r. mood: 0 happy, 1 worried, 2 delighted
    face(c, x, y, r, mood = 0) {
      c.save(); c.translate(x, y); c.scale(r, r); c.lineCap = "round"; c.strokeStyle = "#3a1c22";
      if (mood === 2) { c.lineWidth = 0.1; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.34, 0.03, 0.14, Math.PI, TAU); c.stroke(); } }
      else for (const s of [-1, 1]) { c.fillStyle = "#3a1c22"; Toon.dot(c, s * 0.34, 0, 0.14); c.fillStyle = "#fff"; Toon.dot(c, s * 0.34 + 0.045, -0.05, 0.05); }
      c.fillStyle = "#ff6f8455"; Toon.dot(c, -0.58, 0.22, 0.13); Toon.dot(c, 0.58, 0.22, 0.13);
      c.lineWidth = 0.085; c.beginPath();
      if (mood === 1) c.arc(0, 0.4, 0.14, Math.PI * 1.1, Math.PI * 1.9); else c.arc(0, 0.13, 0.18, 0.25, Math.PI - 0.25);
      c.stroke(); c.restore();
    },
    heart(c, x, y, s, color = "#ff4f6d") {
      c.fillStyle = color; c.beginPath(); c.moveTo(x, y + s * 0.85);
      c.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
      c.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.2, x, y + s * 0.85); c.fill();
    },
    // Lives in the middle of the top edge
    hearts(c, kit, left, most) {
      for (let i = 0; i < most; i++) Toon.heart(c, kit.W / 2 + (i - (most - 1) / 2) * 27 * kit.px, 32 * kit.px, 10 * kit.px, i < left ? "#ff4f6d" : "#00000030");
    },
    cloud(c, x, y, s, color = "#fff") {
      c.fillStyle = color; Toon.dot(c, x - s * 0.55, y, s * 0.34); Toon.dot(c, x - s * 0.12, y - s * 0.2, s * 0.45); Toon.dot(c, x + s * 0.42, y - s * 0.04, s * 0.38);
      Toon.box(c, x - s * 0.88, y - s * 0.02, s * 1.68, s * 0.36, s * 0.18); c.fill();
    },
    sky(c, w, h, top, bottom) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, w, h);
    },
    // Rolling hills along the bottom. shift moves them sideways.
    hills(c, w, h, base, tall, color, shift = 0) {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, base - (Math.sin((x + shift) / 97) * 0.6 + Math.sin((x + shift) / 41) * 0.25 + 0.6) * tall);
      c.lineTo(w + 12, h); c.fill();
    },
    text(c, words, x, y, size, color, align = "center") {
      c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.font = `700 ${size}px "Trebuchet MS", system-ui, sans-serif`; c.fillText(words, x, y);
    },
    // Turns a finger or mouse drag into arrow directions. With `many`, one drag can hold several turns.
    swipe(kit, act, many) {
      let from = null;
      return {
        down(x, y) { from = x === undefined ? null : [x, y]; },
        move(x, y, held) {
          if (!from || !held) return;
          const dx = x - from[0], dy = y - from[1];
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 22 * kit.px) return;
          from = many ? [x, y] : null;
          act(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
        },
      };
    },
    ARROWS: { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] },
  };
  globalThis.Toon = Toon;
})();
