// The pictures of Arrow Unwind, drawn in a 100 x 100 box and then cut into cells of any size.
(() => {
  "use strict";
  const o = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${r * 2} 0a${r} ${q} 0 1 0 ${-r * 2} 0Z`;
  const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  const poly = (...p) => `M${p.map((q) => q.join(" ")).join("L")}Z`;
  const ring = (n, a, b, turn = 0) => poly(...Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, t = turn - Math.PI / 2 + (i * Math.PI) / n; return [50 + r * Math.cos(t), 50 + r * Math.sin(t)]; }));

  // name, smallest size in cells, parts, holes
  const SHAPES = [
    ["Square", 6, [box(0, 0, 100, 100)]],
    ["Heart", 8, ["M50 98C-14 54 -6 4 26 4C40 4 48 14 50 22C52 14 60 4 74 4C106 4 114 54 50 98Z"]],
    ["Circle", 7, [o(50, 50, 50)]],
    ["Diamond", 8, [poly([50, -4], [104, 50], [50, 104], [-4, 50])]],
    ["House", 8, [poly([50, 0], [102, 46], [-2, 46]), box(12, 44, 76, 56)], [box(40, 68, 20, 34)]],
    ["Tree", 9, [poly([50, 0], [80, 34], [20, 34]), poly([50, 16], [92, 60], [8, 60]), poly([50, 36], [100, 84], [0, 84]), box(40, 82, 20, 20)]],
    ["Star", 11, [ring(5, 56, 26)]],
    ["Plus", 7, [box(32, 0, 36, 100), box(0, 32, 100, 36)]],
    ["Fish", 10, [o(42, 50, 42, 32), poly([70, 50], [100, 16], [100, 84])], [o(24, 42, 5)]],
    ["Mushroom", 9, ["M0 56C0 -18 100 -18 100 56Z", box(32, 54, 36, 46)]],
    ["Cat", 11, [o(50, 58, 48, 41), poly([4, 50], [6, 0], [46, 26]), poly([96, 50], [94, 0], [54, 26])], [o(31, 54, 6), o(69, 54, 6)]],
    ["Donut", 9, [o(50, 50, 50)], [o(50, 50, 17)]],
    ["Apple", 9, [o(32, 62, 32, 38), o(68, 62, 32, 38), poly([50, 30], [56, 4], [84, 0], [76, 18])]],
    ["Rocket", 11, ["M50 -4C80 22 76 56 72 82H28C24 56 20 22 50 -4Z", poly([27, 50], [4, 92], [30, 82]), poly([73, 50], [96, 92], [70, 82]), box(40, 80, 20, 20)], [o(50, 36, 9)]],
    ["Boat", 10, [poly([0, 66], [100, 66], [80, 100], [20, 100]), poly([46, 0], [46, 58], [4, 58]), poly([54, 10], [54, 58], [92, 58]), box(46, 0, 8, 68)]],
    ["Flower", 11, [0, 1, 2, 3, 4].map((i) => o(50 + 34 * Math.sin(i * 1.2566), 50 - 34 * Math.cos(i * 1.2566), 18)).concat(o(50, 50, 26)), [o(50, 50, 9)]],
    ["Crown", 10, [poly([0, 14], [28, 46], [50, 4], [72, 46], [100, 14], [92, 92], [8, 92])]],
    ["Moon", 10, ["M66 0A50 50 0 1 0 100 74A42 42 0 0 1 66 0Z"]],
    ["Cup", 10, [box(4, 14, 68, 74), "M70 26h12a18 24 0 0 1 0 48h-12Z", box(0, 88, 80, 12)], ["M72 40h6a7 11 0 0 1 0 22h-6Z"]],
    ["Ghost", 10, ["M6 100V48C6 -16 94 -16 94 48V100L78 86L64 100L50 86L36 100L22 86Z"], [o(34, 44, 7), o(66, 44, 7)]],
    ["Butterfly", 12, [poly([0, 0], [30, 4], [48, 40], [48, 54], [12, 54], [0, 34]), poly([100, 0], [70, 4], [52, 40], [52, 54], [88, 54], [100, 34]), o(27, 74, 19, 24), o(73, 74, 19, 24), box(43, 26, 14, 58)]],
    ["Whale", 12, ["M0 62C0 22 56 20 72 52L82 44L74 18L88 26L100 14L98 48C96 84 70 94 40 94C14 94 0 84 0 62Z"], [o(20, 60, 5)]],
    ["Leaf", 9, ["M4 96C-8 30 40 -2 100 2C104 62 68 108 4 96Z"]],
    ["Bell", 10, ["M50 0C82 2 80 40 84 60L98 82H2L16 60C20 40 18 2 50 0Z", o(50, 88, 14, 12)]],
    ["Car", 12, ["M0 46H16L30 18H70L84 46H100V78H0Z", o(24, 78, 14), o(76, 78, 14)], [poly([34, 28], [47, 28], [47, 44], [27, 44]), poly([54, 28], [66, 28], [74, 44], [54, 44])]],
    ["Cactus", 11, [box(36, 0, 28, 100), box(2, 24, 18, 40), box(2, 48, 40, 18), box(80, 12, 18, 40), box(58, 36, 40, 18)]],
    ["Hexagon", 8, [poly([25, 4], [75, 4], [102, 50], [75, 96], [25, 96], [-2, 50])]],
    ["Bird", 12, [o(40, 60, 36, 32), o(66, 30, 22), poly([82, 22], [104, 34], [82, 42]), poly([12, 56], [-6, 24], [34, 40])], [o(70, 26, 5)]],
    ["Key", 11, [o(28, 28, 28), poly([38, 50], [50, 38], [102, 90], [90, 102]), poly([64, 88], [76, 76], [62, 62], [50, 74]), poly([90, 66], [100, 76], [86, 90], [76, 80])], [o(28, 28, 10)]],
    ["Umbrella", 11, ["M0 52C0 -16 100 -16 100 52Z", box(45, 50, 11, 40), "M45 84H56V88A14 13 0 0 1 24 88V82H35V88H45Z"]],
  ];

  const ctx = document.createElement("canvas").getContext("2d");
  const inside = (path, x, y) => ctx.isPointInPath(path, x, y);
  function cut([, , parts, holes = []], n) {
    const P = parts.map((d) => new Path2D(d)), Q = holes.map((d) => new Path2D(d));
    return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
      let hit = 0;
      for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) {
        const u = ((x + a) / n) * 100, v = ((y + b) / n) * 100;
        if (P.some((p) => inside(p, u, v)) && !Q.some((p) => inside(p, u, v))) hit++;
      }
      return hit >= 2 ? 1 : 0;
    }));
  }

  // Letters, words up to four signs, or an emoji
  function split(text) {
    const t = text.trim();
    return (Intl.Segmenter ? [...new Intl.Segmenter().segment(t)].map((s) => s.segment) : [...t]).filter((s) => s.trim()).slice(0, 4);
  }
  function write(text, n) {
    const signs = split(text);
    if (!signs.length) return null;
    const S = 160, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    c.width = c.height = S * 2;
    const mask = Array.from({ length: n }, () => Array(n).fill(0));
    const cols = signs.length > 1 ? 2 : 1, rows = signs.length > 2 ? 2 : 1, gap = cols > 1 ? 1 : 0;
    signs.forEach((sign, i) => {
      g.clearRect(0, 0, S * 2, S * 2);
      g.font = `900 ${S}px "Arial Black", "Trebuchet MS", system-ui, sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(sign.toUpperCase(), S, S);
      const px = g.getImageData(0, 0, S * 2, S * 2).data, lum = (k) => px[k] * 0.3 + px[k + 1] * 0.6 + px[k + 2] * 0.1;
      // Dark parts of a bright emoji, such as eyes, become holes
      let sum = 0, all = 1;
      for (let k = 0; k < px.length; k += 16) if (px[k + 3] > 110) { sum += lum(k); all++; }
      const dark = sum / all * 0.62, on = (x, y) => { const k = (y * S * 2 + x) * 4; return px[k + 3] > 110 && lum(k) >= dark; };
      let l = S * 2, r = 0, t = S * 2, b = 0;
      for (let y = 0; y < S * 2; y++) for (let x = 0; x < S * 2; x++) if (on(x, y)) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
      if (r <= l) return;
      const w = Math.floor((n - gap) / cols), h = rows > 1 ? Math.floor((n - gap) / 2) : n;
      const k = Math.max((r - l + 1) / w, (b - t + 1) / h), last = i === 2 && signs.length === 3;
      const ox = last ? Math.floor((n - w) / 2) : (i % 2) * (w + gap) + (n - gap - w * cols >> 1), oy = i > 1 ? h + gap : 0;
      const mx = (l + r + 1) / 2, my = (t + b + 1) / 2;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let hit = 0;
        for (const a of [0.2, 0.5, 0.8]) for (const e of [0.2, 0.5, 0.8]) {
          const u = Math.floor(mx + (x + a - w / 2) * k), v = Math.floor(my + (y + e - h / 2) * k);
          if (u >= 0 && v >= 0 && u < S * 2 && v < S * 2 && on(u, v)) hit++;
        }
        if (hit >= 5) mask[oy + y][ox + x] = 1;
      }
    });
    return mask;
  }

  globalThis.Shapes = { list: SHAPES, cut, write };
})();
