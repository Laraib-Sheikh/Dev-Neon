// Surface textures for AFTERWORLD, painted in code: colour, bumps, shine and lit windows.
import * as THREE from "three";

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const span = (a, b) => a + rnd() * (b - a);

// Noise that repeats without a seam, from 0 to 1
export function noise(size, cells, octaves = 4) {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: cells * cells }, rnd);
    total += amp;
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells, y0 = fy | 0, y1 = (y0 + 1) % cells; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, x0 = fx | 0, x1 = (x0 + 1) % cells; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
        out[y * size + x] += amp * (a + (b - a) * tx + (c + (d - c) * tx - a - (b - a) * tx) * ty);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
const sheet = (size, fill) => {
  const el = document.createElement("canvas"); el.width = el.height = size;
  const g = el.getContext("2d", { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, size, size);
  return g;
};
const texture = (source, srgb) => {
  const t = new THREE.CanvasTexture(source);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// paint(colour, height, finish, light, size): finish uses green for roughness and blue for metal
function surface(size, paint, { grain = 0.1, cells = 8, bump = 2, rough = 0.9, lit = false, fine = 0.04 } = {}) {
  const c = sheet(size, "#888"), h = sheet(size, "#808080"), f = sheet(size, `rgb(0,${rough * 255},0)`), l = lit ? sheet(size, "#000") : null;
  paint(c, h, f, l, size);
  const n = noise(size, cells, 6), ci = c.getImageData(0, 0, size, size), hd = h.getImageData(0, 0, size, size).data;
  const hs = new Float32Array(size * size);
  for (let i = 0; i < n.length; i++) {
    const v = (n[i] - 0.5) * 2, k = 1 + v * grain + (rnd() - 0.5) * fine;
    ci.data[i * 4] *= k; ci.data[i * 4 + 1] *= k; ci.data[i * 4 + 2] *= k;
    hs[i] = hd[i * 4] / 255 + v * grain * 0.25;
  }
  c.putImageData(ci, 0, 0);
  const ni = new ImageData(size, size), s = bump * (size / 512);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, dx = (hs[y * size + ((x + 1) % size)] - hs[y * size + ((x + size - 1) % size)]) * s;
    const dy = (hs[((y + 1) % size) * size + x] - hs[((y + size - 1) % size) * size + x]) * s, q = 127.5 / Math.hypot(dx, dy, 1);
    ni.data[i * 4] = 127.5 - dx * q; ni.data[i * 4 + 1] = 127.5 + dy * q; ni.data[i * 4 + 2] = 127.5 + q; ni.data[i * 4 + 3] = 255;
  }
  const nc = sheet(size, "#88f"); nc.putImageData(ni, 0, 0);
  const finish = texture(f.canvas);
  return { map: texture(c.canvas, true), normalMap: texture(nc.canvas), roughnessMap: finish, metalnessMap: finish, metalness: 1, roughness: 1, ...(l && { emissiveMap: texture(l.canvas, true) }) };
}

const LAMPS = ["#ffd9a0", "#ffe7c2", "#ffc983", "#fff1dc", "#dfeaff"];
function pane(c, h, f, l, x, y, w, hh, chance = 0.4) { // one window with sky-coloured glass, curtains and perhaps a lamp
  const g = c.createLinearGradient(x, y, x + w * 0.3, y + hh), t = span(-10, 14);
  g.addColorStop(0, `rgb(${134 + t},${156 + t},${170 + t})`); g.addColorStop(1, `rgb(${74 + t},${90 + t},${104 + t})`);
  c.fillStyle = g; c.fillRect(x, y, w, hh);
  if (rnd() < 0.4) { c.fillStyle = `rgba(214,206,190,${span(0.25, 0.6)})`; c.fillRect(x, y, w, hh * span(0.15, 0.6)); }
  h.fillStyle = "#3c3c3c"; h.fillRect(x, y, w, hh);
  f.fillStyle = "rgb(0,26,190)"; f.fillRect(x, y, w, hh);
  if (l && rnd() < chance) {
    l.fillStyle = LAMPS[(rnd() * LAMPS.length) | 0]; l.globalAlpha = span(0.35, 1); l.fillRect(x, y, w, hh);
    l.globalAlpha = 0.5; l.fillStyle = "#000"; l.fillRect(x, y + hh * span(0.6, 0.8), w * span(0.2, 0.9), hh); l.globalAlpha = 1;
  }
}
const frame = (c, h, f, x, y, w, hh, t, colour, up = "#d0d0d0") => {
  c.fillStyle = colour; h.fillStyle = up; f.fillStyle = "rgb(0,120,0)";
  for (const g of [c, h, f]) { g.fillRect(x, y, w, t); g.fillRect(x, y + hh - t, w, t); g.fillRect(x, y, t, hh); g.fillRect(x + w - t, y, t, hh); }
};
const BAYS = 8;
const bays = (S, fn) => { const b = S / BAYS; for (let y = 0; y < BAYS; y++) for (let x = 0; x < BAYS; x++) fn(x * b, y * b, b); };

function bricks(c, h, S, rows, base) {
  const rh = S / rows, bw = rh * 3;
  c.fillStyle = "#a79a8c"; c.fillRect(0, 0, S, S); h.fillStyle = "#777"; h.fillRect(0, 0, S, S); h.fillStyle = "#a0a0a0";
  const cols = Math.round(S / bw), w = S / cols;
  for (let r = 0; r < rows; r++) for (let x = -1; x <= cols; x++) {
    const t = span(-16, 16), px = (x + (r % 2) / 2) * w;
    c.fillStyle = `rgb(${base[0] + t},${base[1] + t * 0.8},${base[2] + t * 0.7})`;
    c.fillRect(px + 0.6, r * rh + 0.6, w - 1.2, rh - 1.2); h.fillRect(px + 0.6, r * rh + 0.6, w - 1.2, rh - 1.2);
  }
}

export function makeTextures(big) {
  const F = big ? 1024 : 512, M = 512, out = {};
  const jobs = {
    brick: () => surface(F, (c, h, f, l, S) => {
      bricks(c, h, S, 128, [139, 84, 64]);
      bays(S, (x, y, b) => {
        const w = b * 0.44, hh = b * 0.6, px = x + (b - w) / 2, py = y + b * 0.18;
        c.fillStyle = "#cfc6b6"; c.fillRect(px - b * 0.06, py - b * 0.08, w + b * 0.12, b * 0.08); c.fillRect(px - b * 0.07, py + hh, w + b * 0.14, b * 0.055);
        h.fillStyle = "#eee"; h.fillRect(px - b * 0.06, py - b * 0.08, w + b * 0.12, b * 0.08); h.fillRect(px - b * 0.07, py + hh, w + b * 0.14, b * 0.055);
        pane(c, h, f, l, px, py, w, hh);
        frame(c, h, f, px, py, w, hh, b * 0.03, "#ece8df", "#777"); frame(c, h, f, px + w / 2 - b * 0.012, py, b * 0.024, hh, b * 0.012, "#ece8df", "#777");
        c.fillStyle = "rgba(20,12,8,.22)"; c.fillRect(px, py + hh + b * 0.055, w, b * 0.09);
      });
    }, { grain: 0.12, bump: 2.4, lit: true }),
    render: () => surface(F, (c, h, f, l, S) => { // smooth painted walls with French windows
      c.fillStyle = "#d9d2c5"; c.fillRect(0, 0, S, S); h.fillStyle = "#a0a0a0"; h.fillRect(0, 0, S, S);
      bays(S, (x, y, b) => {
        c.fillStyle = "#c3baab"; c.fillRect(x, y + b * 0.95, b, b * 0.05); h.fillStyle = "#ddd"; h.fillRect(x, y + b * 0.95, b, b * 0.05);
        const w = b * 0.56, hh = b * 0.7, px = x + (b - w) / 2, py = y + b * 0.2;
        pane(c, h, f, l, px, py, w, hh); frame(c, h, f, px, py, w, hh, b * 0.035, "#4a4e52", "#666");
        frame(c, h, f, px + w / 2 - b * 0.015, py, b * 0.03, hh, b * 0.015, "#4a4e52", "#666");
      });
    }, { grain: 0.09, bump: 2.2, rough: 0.86, lit: true }),
    office: () => surface(F, (c, h, f, l, S) => { // concrete bands and long windows
      c.fillStyle = "#b9b6af"; c.fillRect(0, 0, S, S); h.fillStyle = "#b0b0b0"; h.fillRect(0, 0, S, S);
      bays(S, (x, y, b) => {
        for (let n = 0; n < 2; n++) pane(c, h, f, l, x + (n * b) / 2 + b * 0.02, y + b * 0.26, b * 0.46, b * 0.56, 0.5);
        c.fillStyle = "#5b6064"; for (let n = 0; n < 2; n++) c.fillRect(x + (n * b) / 2 - b * 0.02, y + b * 0.24, b * 0.04, b * 0.6);
        c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x, y + b * 0.24, b, b * 0.035); c.fillRect(x - 0.7, y + b * 0.84, 1.4, b * 0.4);
        h.fillStyle = "#777"; h.fillRect(x - 1, y + b * 0.84, 2, b * 0.4);
      });
    }, { grain: 0.1, bump: 2, rough: 0.8, lit: true }),
    glass: () => surface(F, (c, h, f, l, S) => { // curtain wall
      c.fillStyle = "#2f3b45"; c.fillRect(0, 0, S, S); h.fillStyle = "#808080"; h.fillRect(0, 0, S, S); f.fillStyle = "rgb(0,60,200)"; f.fillRect(0, 0, S, S);
      bays(S, (x, y, b) => {
        for (let n = 0; n < 2; n++) {
          const px = x + (n * b) / 2, t = span(-9, 9);
          c.fillStyle = `rgb(${128 + t},${158 + t},${172 + t})`; c.fillRect(px, y, b / 2, b * 0.78); f.fillStyle = `rgb(0,${span(12, 30)},225)`; f.fillRect(px, y, b / 2, b * 0.78);
          c.fillStyle = `rgb(${84 + t},${104 + t},${116 + t})`; c.fillRect(px, y + b * 0.78, b / 2, b * 0.22);
          const s = span(110, 146) | 0; h.fillStyle = `rgb(${s},${s},${s})`; h.fillRect(px, y, b / 2, b); // panes are never perfectly level
          if (rnd() < 0.5) { l.fillStyle = LAMPS[(rnd() * 5) | 0]; l.globalAlpha = span(0.25, 0.85); l.fillRect(px, y + b * 0.04, b / 2, b * 0.72); l.globalAlpha = 1; }
        }
        for (const [g, col] of [[c, "#9fa8ad"], [h, "#c8c8c8"], [f, "rgb(0,90,220)"], [l, "#000"]]) {
          g.fillStyle = col; g.fillRect(x - b * 0.012, y, b * 0.024, b); g.fillRect(x + b * 0.488, y, b * 0.024, b); g.fillRect(x, y + b * 0.77, b, b * 0.025); g.fillRect(x, y - b * 0.012, b, b * 0.025);
        }
      });
    }, { grain: 0.03, bump: 0.7, fine: 0.01, lit: true }),
    plaster: () => surface(M, (c, h, f, l, S) => { c.fillStyle = "#e4ddd0"; c.fillRect(0, 0, S, S); }, { grain: 0.12, bump: 5, cells: 6 }),
    concrete: () => surface(M, (c, h, f, l, S) => {
      c.fillStyle = "#a9a7a1"; c.fillRect(0, 0, S, S); c.strokeStyle = "rgba(50,50,48,.45)"; h.strokeStyle = "#444"; c.lineWidth = h.lineWidth = 2;
      for (const g of [c, h]) { g.strokeRect(0, 0, S / 2, S / 2); g.strokeRect(S / 2, S / 2, S / 2, S / 2); g.strokeRect(0, 0, S, S); }
    }, { grain: 0.2, bump: 3, cells: 5 }),
    metal: () => surface(M, (c, h, f, l, S) => {
      c.fillStyle = "#b4b9bb"; c.fillRect(0, 0, S, S); f.fillStyle = "rgb(0,120,130)"; f.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += S / 32) { const g = h.createLinearGradient(x, 0, x + S / 32, 0); g.addColorStop(0, "#333"); g.addColorStop(0.5, "#ddd"); g.addColorStop(1, "#333"); h.fillStyle = g; h.fillRect(x, 0, S / 32, S); }
      for (let n = 0; n < 26; n++) { c.fillStyle = `rgba(120,72,40,${span(0.04, 0.16)})`; c.fillRect(span(0, S), 0, span(3, 14), S); }
    }, { grain: 0.12, bump: 3 }),
    tiles: () => surface(M, (c, h, f, l, S) => {
      const n = 12, b = S / n;
      for (let y = 0; y < n; y++) for (let x = -1; x <= n; x++) {
        const px = (x + (y % 2) / 2) * b, t = span(-20, 20), g = h.createLinearGradient(0, y * b, 0, y * b + b);
        c.fillStyle = `rgb(${196 + t},${188 + t},${180 + t})`; c.fillRect(px, y * b, b, b); c.fillStyle = "rgba(20,12,10,.4)"; c.fillRect(px, y * b + b * 0.9, b, b * 0.1); c.fillRect(px, y * b, b * 0.05, b);
        g.addColorStop(0, "#404040"); g.addColorStop(0.9, "#e8e8e8"); g.addColorStop(1, "#202020"); h.fillStyle = g; h.fillRect(px, y * b, b - 2, b);
      }
    }, { grain: 0.18, bump: 3, rough: 0.8 }),
    asphalt: () => surface(M, (c, h, f, l, S) => {
      c.fillStyle = "#4b4c4e"; c.fillRect(0, 0, S, S); c.strokeStyle = "rgba(24,24,26,.6)"; c.lineWidth = 2;
      for (let n = 0; n < 7; n++) { c.beginPath(); let x = span(0, S), y = span(0, S); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo((x += span(-30, 30)), (y += span(-8, 34))); c.stroke(); }
      for (let n = 0; n < 5; n++) { c.fillStyle = "rgba(30,30,32,.3)"; c.fillRect(span(0, S), span(0, S), span(40, 110), span(30, 80)); }
    }, { grain: 0.2, bump: 2, fine: 0.2, cells: 5 }),
    paving: () => surface(M, (c, h, f, l, S) => {
      const n = 8, b = S / n; c.fillStyle = "#77746e"; c.fillRect(0, 0, S, S); h.fillStyle = "#444"; h.fillRect(0, 0, S, S); h.fillStyle = "#bbb";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = span(-13, 13); c.fillStyle = `rgb(${166 + t},${161 + t},${152 + t})`; for (const g of [c, h]) g.fillRect(x * b + 1.5, y * b + 1.5, b - 3, b - 3); }
    }, { grain: 0.14, bump: 2 }),
    grass: () => surface(big ? 1024 : 512, (c, h, f, l, S) => {
      c.fillStyle = "#4d5c2b"; c.fillRect(0, 0, S, S); h.fillStyle = "#555"; h.fillRect(0, 0, S, S);
      for (let n = 0; n < S * 34; n++) {
        const x = span(0, S), y = span(0, S), a = span(0, 6.3), r = span(4, 10), v = rnd(), k = 0.6 + v * 0.65;
        c.strokeStyle = `rgba(${(86 + rnd() * 34) * k},${(104 + rnd() * 18) * k},${44 * k},.75)`; const q = (90 + v * 160) | 0; h.strokeStyle = `rgb(${q},${q},${q})`;
        for (const g of [c, h]) { g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
      }
    }, { grain: 0.25, bump: 1.6, cells: 4 }),
    soil: () => surface(M, (c, h, f, l, S) => {
      const n = 8, b = S / n;
      for (let x = 0; x < n; x++) for (const [g, a, z] of [[c, "#4a3524", "#7a5b3e"], [h, "#222", "#ddd"]]) { const q = g.createLinearGradient(x * b, 0, x * b + b, 0); q.addColorStop(0, a); q.addColorStop(0.5, z); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(x * b, 0, b + 1, S); }
    }, { grain: 0.4, bump: 4, fine: 0.2 }),
    rock: () => surface(M, (c, h, f, l, S) => {
      c.fillStyle = "#85807a"; c.fillRect(0, 0, S, S);
      for (let n = 0; n < 260; n++) { const y = span(0, S), t = span(60, 150) | 0; c.fillStyle = `rgba(${t},${t - 5},${t - 12},.3)`; h.fillStyle = `rgba(${t * 1.5},${t * 1.5},${t * 1.5},.5)`; const x = span(-60, S), w = span(40, 260), k = span(2, 13); c.fillRect(x, y, w, k); h.fillRect(x, y, w, k); }
    }, { grain: 0.5, bump: 6, cells: 5 }),
    waves: () => surface(M, (c, h) => { h.fillStyle = "#808080"; h.fillRect(0, 0, M, M); }, { grain: 2.4, bump: 5, cells: 6, fine: 0 }),
  };
  return { out, jobs };
}

// A spray of leaves on a clear background, used many times to build each tree
export function leafTexture(needles) {
  const S = 256, el = document.createElement("canvas"); el.width = el.height = S;
  const c = el.getContext("2d");
  for (let n = 0; n < (needles ? 900 : 230); n++) {
    const r = Math.sqrt(rnd()) * S * 0.44, a = rnd() * 6.283, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * (needles ? 0.6 : 1), k = span(0.55, 1.1);
    c.save(); c.translate(x, y); c.rotate(needles ? span(0.9, 2.2) : span(0, 6.3));
    c.fillStyle = needles ? `rgb(${72 * k},${92 * k},${62 * k})` : `rgb(${104 * k},${124 * k},${56 * k})`;
    c.beginPath(); needles ? c.ellipse(0, 0, 15, 2, 0, 0, 7) : c.ellipse(0, 0, 11, 5.5, 0, 0, 7); c.fill(); c.restore();
  }
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function softDot() {
  const el = document.createElement("canvas"); el.width = el.height = 64;
  const c = el.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(el);
}
