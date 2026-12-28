// Shapes, materials, the tiger, the townsfolk and every vehicle in Baagh Boss.
import * as THREE from "../shared/three-hd/three.module.min.js";
import { TAU, clamp } from "./land.js";

/* ---------- shapes ---------- */
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const tube = (top, bottom, h, sides = 16) => new THREE.CylinderGeometry(top, bottom, h, sides);
export const cone = (r, h, sides = 12) => new THREE.ConeGeometry(r, h, sides);
export const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
export const pill = (r, len, sides = 12) => new THREE.CapsuleGeometry(r, len, 5, sides);
export const ring = (r, thick, around = 24) => new THREE.TorusGeometry(r, thick, 8, around);

// Joins coloured shapes [geometry, colour, position, rotation, size] into one.
export function bake(parts) {
  const pos = [], nor = [], col = [], uv = [], c = new THREE.Color();
  for (const [geometry, color = "#ffffff", at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]] of parts) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    c.set(color);
    const n = g.attributes.position.count;
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < n; i++) { col.push(c.r, c.g, c.b); uv.push(g.attributes.uv?.getX(i) ?? 0, g.attributes.uv?.getY(i) ?? 0); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// A smooth hull through cross-sections along z. Each one: [z, half width, bottom, top, squareness].
export function loft(sections, around = 28, steps = 5) {
  const spline = (k, t) => {
    const i = Math.floor(t), f = t - i, at = (n) => sections[clamp(n, 0, sections.length - 1)][k] ?? 3.2;
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  const rows = (sections.length - 1) * steps + 1, pos = [], index = [];
  for (let r = 0; r < rows; r++) {
    const t = Math.min(r / steps, sections.length - 1.0001), [z, w, lo, hi, n] = [0, 1, 2, 3, 4].map((k) => spline(k, t));
    for (let i = 0; i < around; i++) {
      const a = (i / around) * TAU, c = Math.cos(a), s = Math.sin(a), p = 2 / n;
      pos.push(Math.sign(c) * Math.abs(c) ** p * w, (lo + hi) / 2 + (Math.sign(s) * Math.abs(s) ** p * (hi - lo)) / 2, z);
      if (r) { const j = (i + 1) % around, A = (r - 1) * around; index.push(A + i, A + j, r * around + i, A + j, r * around + j, r * around + i); }
    }
  }
  for (const [r, flip] of [[0, true], [rows - 1, false]]) {
    const first = pos.length / 3;
    let y = 0;
    for (let i = 0; i < around; i++) { const o = (r * around + i) * 3; y += pos[o + 1] / around; pos.push(pos[o], pos[o + 1], pos[o + 2]); }
    pos.push(0, y, pos[r * around * 3 + 2]);
    for (let i = 0; i < around; i++) { const a = first + i, b = first + ((i + 1) % around), m = first + around; if (flip) index.push(m, b, a); else index.push(m, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ---------- materials ---------- */
const std = (more) => new THREE.MeshStandardMaterial(more);
export const painted = std({ vertexColors: true, roughness: 0.78 });
export const shiny = std({ vertexColors: true, roughness: 0.32, metalness: 0.55 });
export const gold = std({ color: "#f0b63c", roughness: 0.24, metalness: 1 });
export const glass = std({ color: "#0d1418", roughness: 0.06, metalness: 0.5 });
export const headLamp = std({ color: "#f4f6ff", emissive: "#fff3d6", emissiveIntensity: 0.4, roughness: 0.2 });
export const tailLamp = std({ color: "#7d0d10", emissive: "#ff1d1d", emissiveIntensity: 0.5, roughness: 0.3 });
export const carPaint = (color, more) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, ...more });

export function mesh(geometry, material = painted, shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
export function canvasTexture(w, h, draw, more) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return Object.assign(t, more);
}
// A flat sign with words on it.
export function sign(text, w, h, back = "#0d3b2e", ink = "#ffd982", glow = 0) {
  const map = canvasTexture(512, Math.round((512 * h) / w), (x, W, H) => {
    x.fillStyle = back; x.fillRect(0, 0, W, H);
    x.strokeStyle = ink; x.lineWidth = 6; x.strokeRect(9, 9, W - 18, H - 18);
    x.fillStyle = ink; x.textAlign = "center"; x.textBaseline = "middle";
    let size = H * 0.56;
    do x.font = `700 ${size}px Georgia, serif`; while (x.measureText(text).width > W * 0.88 && (size -= 3) > 8);
    x.fillText(text, W / 2, H / 2 + size * 0.05);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map, roughness: 0.6, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: glow || 0.12 }));
}

/* ---------- the tiger ---------- */
export const SUITS = {
  emerald: { name: "Emerald velvet", cloth: "#0b6b4c", legs: "#14211d", trim: "#f0b63c" },
  maroon: { name: "Maroon sherwani", cloth: "#7a1430", legs: "#efe4cd", trim: "#f0b63c", price: 2000 },
  midnight: { name: "Midnight black", cloth: "#15171f", legs: "#15171f", trim: "#c9d0dc", price: 4000 },
  marigold: { name: "Marigold silk", cloth: "#dd8a10", legs: "#fff3dc", trim: "#fff0c9", price: 8000 },
};
export const SPECS = { none: { name: "No glasses" }, aviator: { name: "Aviators", price: 500 }, round: { name: "Ruby rounds", price: 1500 } };
export const HATS = { none: { name: "No hat" }, pagri: { name: "Pagri", price: 1200 }, cap: { name: "Cap", price: 600 }, crown: { name: "Crown", price: 12000 } };

const FUR = "#e8862a", WHITE = "#fbf1e1", INK = "#1c130f";
const faceMap = () => canvasTexture(1024, 512, (x) => {
  x.fillStyle = FUR; x.fillRect(0, 0, 1024, 512);
  // The middle of the face sits at 256 across. Everything is drawn once per side.
  const both = (draw) => { for (const s of [-1, 1]) { x.save(); x.translate(256, 0); x.scale(s, 1); draw(); x.restore(); } };
  x.fillStyle = WHITE;
  both(() => {
    x.beginPath(); x.ellipse(62, 205, 40, 25, -0.35, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(0, 300); x.quadraticCurveTo(120, 268, 178, 262); x.quadraticCurveTo(190, 370, 150, 512); x.lineTo(0, 512); x.fill();
  });
  x.strokeStyle = INK; x.lineCap = "round";
  const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
  both(() => {
    line(13, 0, 88, 34, 96, 58, 76); line(12, 0, 122, 44, 134, 74, 104); line(10, 6, 154, 40, 164, 66, 142);
    line(12, 88, 150, 112, 130, 124, 96); line(13, 128, 190, 158, 176, 172, 130);
    line(14, 116, 250, 160, 246, 190, 210); line(14, 122, 292, 164, 296, 198, 262); line(12, 114, 332, 154, 344, 188, 320);
  });
  for (let i = 0; i < 9; i++) line(17, 500 + i * 58, 70 + (i % 2) * 24, 516 + i * 58, 190, 500 + i * 58, 330);
});
const stripes = () => canvasTexture(128, 128, (x) => {
  x.fillStyle = FUR; x.fillRect(0, 0, 128, 128);
  x.fillStyle = INK;
  for (const y of [14, 56, 98]) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(64, y + 26, 128, y); x.lineTo(128, y + 13); x.quadraticCurveTo(64, y + 40, 0, y + 15); x.fill(); }
});

export function makeBoss() {
  const cloth = std({ color: "#0b6b4c", roughness: 0.62 }), slacks = std({ color: "#14211d", roughness: 0.75 }), satin = std({ color: "#0b0d0c", roughness: 0.3 }), trim = gold.clone(), fur = std({ map: stripes(), roughness: 0.85 });
  const face = std({ map: faceMap(), roughness: 0.85 }), dark = std({ color: "#101014", roughness: 0.3 });
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const add = (to, geometry, material, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]) => {
    const m = mesh(geometry, material);
    m.position.set(...at); m.rotation.set(...turn); m.scale.set(...size);
    to.add(m);
    return m;
  };
  const joint = (to, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };

  // Jacket, turned on a lathe and flattened front to back.
  const chest = joint(body, 0, 0.98, 0);
  add(chest, new THREE.LatheGeometry([[0, -0.2], [0.3, -0.2], [0.29, -0.02], [0.265, 0.12], [0.3, 0.34], [0.335, 0.5], [0.29, 0.6], [0.14, 0.66], [0, 0.67]].map(([a, b]) => new THREE.Vector2(a, b)), 28), cloth, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);
  const shirt = std({ color: "#fff8ec", roughness: 0.7 });
  add(chest, cone(0.13, 0.42, 24), shirt, [0, 0.42, 0.135], [Math.PI - 0.1, 0, 0], [1, 1, 0.75]);
  for (const s of [-1, 1]) {
    add(chest, cone(0.062, 0.44, 3), satin, [s * 0.1, 0.4, 0.2], [Math.PI - 0.08, s * 0.3, s * 0.29], [1, 1, 0.42]);
    add(chest, box(0.1, 0.014, 0.012), trim, [s * 0.17, 0.03, 0.17], [0, s * 0.5, 0]);
    add(chest, ball(0.115), cloth, [s * 0.315, 0.51, 0], [0, 0, 0], [1, 0.85, 1]);
    add(chest, ring(0.1, 0.014), trim, [s * 0.32, 0.575, 0], [1.57, s * 0.35, 0]);
  }
  for (const y of [0, 0.11]) add(chest, ball(0.018, 10, 8), trim, [0, y, 0.195]);
  add(chest, ring(0.135, 0.016, 28), gold, [0, 0.45, 0.175], [-0.35, 0, 0], [0.9, 1.25, 1]);
  add(chest, tube(0.05, 0.05, 0.018, 24), gold, [0, 0.28, 0.24], [1.45, 0, 0]);
  add(chest, new THREE.LatheGeometry([[0.303, -0.21], [0.312, -0.2], [0.303, -0.17]].map(([a, b]) => new THREE.Vector2(a, b)), 28), trim, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);

  const head = joint(chest, 0, 0.83, 0.02);
  add(head, tube(0.12, 0.15, 0.2), fur, [0, -0.17, -0.01]);
  add(head, ball(0.215, 36, 26), face, [0, 0.02, 0], [0, 0, 0], [1.04, 1, 0.96]);
  const white = std({ color: WHITE, roughness: 0.9 }), pink = std({ color: "#d9736a", roughness: 0.45 }), ink = std({ color: INK, roughness: 0.6 });
  for (const s of [-1, 1]) {
    add(head, ball(0.078), white, [s * 0.052, -0.062, 0.185], [0, 0, 0], [1, 0.8, 0.92]);
    add(head, ball(0.04, 16, 12), std({ color: "#ffc234", roughness: 0.1, emissive: "#7a4a00", emissiveIntensity: 0.35 }), [s * 0.084, 0.048, 0.178], [0, s * 0.3, 0], [1, 0.82, 0.62]);
    add(head, ball(0.017, 10, 8), std({ color: "#050505", roughness: 0.05 }), [s * 0.088, 0.048, 0.2], [0, 0, 0], [0.8, 1.2, 0.5]);
    add(head, ball(0.05, 14, 8), ink, [s * 0.086, 0.083, 0.17], [0.15, s * 0.35, s * 0.3], [1, 0.26, 0.7]);
    add(head, ball(0.075, 16, 12), ink, [s * 0.158, 0.205, -0.02], [0, s * 0.35, s * -0.35], [1, 1.05, 0.45]);
    add(head, ball(0.058, 16, 12), white, [s * 0.158, 0.203, 0.004], [0, s * 0.35, s * -0.35], [0.9, 0.95, 0.42]);
    for (const y of [-0.05, -0.075]) add(head, box(0.16, 0.003, 0.003), white, [s * 0.18, y, 0.2], [0, s * 0.35, s * (y + 0.06) * 6]);
  }
  add(head, ball(0.03, 14, 10), pink, [0, -0.018, 0.25], [0, 0, 0], [1.25, 0.75, 0.7]);
  add(head, ball(0.05, 14, 10), white, [0, -0.125, 0.155], [0, 0, 0], [1.2, 0.75, 0.9]);
  // A ruff of fur around the cheeks and jaw.
  const tufts = [];
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i <= 26; i++) {
    const a = -0.35 + (i / 26) * (Math.PI + 0.7) + layer * 0.06, r = 0.19 - layer * 0.012, long = 0.13 + ((i * 7) % 5) * 0.011;
    tufts.push([cone(0.036, long, 6), (i + layer) % 5 === 0 ? INK : layer === 1 ? WHITE : FUR, [Math.cos(a) * (r + 0.035), -Math.sin(a) * (r + 0.02) + 0.01, 0.055 - layer * 0.065], [-0.35, 0, -a - Math.PI / 2]]);
  }
  add(head, bake(tufts), painted);

  const limb = (parent, x, y, upper, lower, r1, r2, sleeve) => { // sleeve is the cloth
    const a = joint(parent, x, y, 0), b = joint(a, 0, -upper, 0);
    add(a, pill(r1, upper - r1 * 0.6), sleeve, [0, -upper / 2, 0]);
    add(b, pill(r2, lower - r2 * 0.8), sleeve, [0, -lower / 2, 0]);
    return [a, b];
  };
  const arms = [-1, 1].map((s) => {
    const [a, b] = limb(chest, s * 0.36, 0.51, 0.29, 0.26, 0.082, 0.07, cloth);
    add(b, tube(0.077, 0.077, 0.03), trim, [0, -0.25, 0]);
    add(b, ball(0.075, 16, 12), fur, [0, -0.33, 0.01], [0, 0, 0], [0.85, 1.1, 1]);
    if (s === 1) add(b, tube(0.08, 0.08, 0.035), gold, [0, -0.275, 0]);
    return [a, b];
  });
  const legs = [-1, 1].map((s) => {
    const [a, b] = limb(body, s * 0.13, 0.9, 0.42, 0.4, 0.108, 0.08, slacks);
    add(b, loft([[-0.11, 0.05, -0.47, -0.38, 2.4], [-0.05, 0.075, -0.48, -0.34, 2.6], [0.06, 0.078, -0.48, -0.38, 2.6], [0.17, 0.07, -0.48, -0.41, 2.4], [0.23, 0.03, -0.475, -0.44, 2.2]], 16, 3), dark);
    return [a, b];
  });
  const tail = [];
  let last = joint(body, 0, 0.92, -0.17);
  for (let i = 0; i < 7; i++) { add(last, pill(0.036 - i * 0.002, 0.11, 10), i === 6 ? ink : fur, [0, 0, -0.07], [1.57, 0, 0]); tail.push(last); last = joint(last, 0, 0, -0.13); }

  // Things to wear.
  const specs = { none: new THREE.Group(), aviator: new THREE.Group(), round: new THREE.Group() }, hats = { none: new THREE.Group(), pagri: new THREE.Group(), cap: new THREE.Group(), crown: new THREE.Group() };
  for (const [kind, lens, wide] of [["aviator", "#141a1f", 1.15], ["round", "#a5122c", 1]]) {
    for (const s of [-1, 1]) {
      add(specs[kind], tube(0.053, 0.053, 0.01, 24), std({ color: lens, roughness: 0.05, metalness: 0.6 }), [s * 0.084, 0.045, 0.228], [1.57, 0, s * -0.25], [wide, 1, 0.95]);
      add(specs[kind], ring(0.053, 0.007), gold, [s * 0.084, 0.045, 0.231], [0, s * 0.25, 0], [wide, 0.95, 1]);
      add(specs[kind], box(0.007, 0.01, 0.22), gold, [s * 0.185, 0.055, 0.11], [0, s * 0.33, 0]);
    }
    add(specs[kind], box(0.06, 0.008, 0.008), gold, [0, 0.06, 0.24]);
  }
  const wrap = std({ color: "#d3264e", roughness: 0.7 });
  for (let i = 0; i < 5; i++) add(hats.pagri, ring(0.185 - i * 0.021, 0.05, 30), wrap, [0, 0.155 + i * 0.036, -0.02], [1.57 - 0.12 * (i % 2 ? 1 : -1), 0.1 * (i % 2 ? 1 : -1), 0], [1.03, 1, 1]);
  add(hats.pagri, cone(0.1, 0.24, 14), gold, [0, 0.4, 0.05], [0.12, 0, 0], [1, 1, 0.14]);
  add(hats.pagri, ball(0.028, 12, 10), std({ color: "#12a06b", roughness: 0.1 }), [0, 0.27, 0.2]);
  add(hats.cap, new THREE.SphereGeometry(0.235, 28, 12, 0, TAU, 0, 1.35), dark, [0, 0.055, -0.01], [-0.1, 0, 0], [1.02, 1, 1]);
  add(hats.cap, tube(0.16, 0.16, 0.018, 28), dark, [0, 0.12, 0.2], [0.14, 0, 0], [1, 1, 0.95]);
  add(hats.cap, tube(0.04, 0.04, 0.012, 20), gold, [0, 0.19, 0.205], [1.2, 0, 0]);
  add(hats.crown, new THREE.CylinderGeometry(0.185, 0.165, 0.08, 28, 1, true), Object.assign(gold.clone(), { side: THREE.DoubleSide }), [0, 0.225, -0.02]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; add(hats.crown, cone(0.04, 0.12, 4), gold, [Math.sin(a) * 0.18, 0.31, Math.cos(a) * 0.18 - 0.02], [0, a, 0], [1, 1, 0.35]); add(hats.crown, ball(0.018, 10, 8), wrap, [Math.sin(a) * 0.187, 0.23, Math.cos(a) * 0.187 - 0.02]); }
  for (const group of [specs, hats]) for (const g of Object.values(group)) { g.visible = false; head.add(g); }

  const boss = {
    root, body, head,
    wear({ suit, spec, hat }) {
      cloth.color.set(SUITS[suit].cloth); slacks.color.set(SUITS[suit].legs); trim.color.set(SUITS[suit].trim);
      for (const k in specs) specs[k].visible = k === spec;
      for (const k in hats) hats[k].visible = k === hat;
    },
    // pose: "walk", "sit", "ride", "swim", "fall" or "cheer". swing is the step, pace is 0 (still) to 1 (running).
    pose(pose, t, swing = 0, pace = 0, k = 1) {
      const s = Math.sin(swing), set = (o, x, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; };
      const breathe = Math.sin(t * 2) * 0.012;
      let lean = 0, up = 0;
      if (pose === "walk") {
        const w = Math.min(pace * 1.6, 1), stride = 0.35 + pace * 0.55;
        legs.forEach(([a, b], i) => { const d = i ? s : -s, c = Math.cos(swing) * (i ? 1 : -1); set(a, -d * stride * w); set(b, Math.max(0, -c) * (0.5 + pace) * w + 0.04); });
        arms.forEach(([a, b], i) => { const d = i ? -s : s; set(a, -d * stride * 0.85 * w, (i ? 1 : -1) * (0.13 + (1 - w) * 0.05)); set(b, -(0.18 + pace * 1.25 * w)); });
        lean = pace * 0.16; up = Math.abs(Math.cos(swing)) * 0.045 * w * (0.5 + pace) - 0.02 * w;
      } else if (pose === "sit") {
        legs.forEach(([a, b], i) => { set(a, -1.45, (i ? 1 : -1) * 0.12); set(b, 1.25); });
        arms.forEach(([a, b], i) => { set(a, -1, (i ? 1 : -1) * 0.1); set(b, -0.55); });
      } else if (pose === "ride") {
        legs.forEach(([a, b], i) => { set(a, -1.2, (i ? 1 : -1) * 0.3); set(b, 1.6); });
        arms.forEach(([a, b], i) => { set(a, -1.25, (i ? 1 : -1) * 0.12); set(b, -0.3); });
        lean = 0.42;
      } else if (pose === "swim") {
        legs.forEach(([a, b], i) => { set(a, Math.sin(t * 7 + i * Math.PI) * 0.4); set(b, 0.3); });
        arms.forEach(([a, b], i) => { set(a, -1.6 + Math.sin(t * 5 + i * Math.PI) * 1.1, (i ? 1 : -1) * 0.3); set(b, -0.4); });
        lean = 1.05;
      } else if (pose === "fall") {
        legs.forEach(([a, b], i) => { set(a, i ? -0.7 : 0.2); set(b, 0.8); });
        arms.forEach(([a, b], i) => { set(a, -0.6, (i ? 1 : -1) * 1.1); set(b, -0.5); });
      } else {
        legs.forEach(([a, b], i) => { set(a, 0, (i ? 1 : -1) * 0.12); set(b, 0.04); });
        set(arms[0][0], -2.5 + Math.sin(t * 9) * 0.25, -0.35); set(arms[0][1], -0.45);
        set(arms[1][0], -0.25, 0.75); set(arms[1][1], -1.5);
        up = Math.abs(Math.sin(t * 4.5)) * 0.03;
      }
      set(chest, lean + breathe);
      head.rotation.x = -lean * 0.8;
      body.position.y += (up - body.position.y) * k;
      tail.forEach((b, i) => { b.rotation.x = (i ? 0.3 : -0.9) + Math.sin(t * 2 - i * 0.6) * 0.06; b.rotation.y = Math.sin(t * 1.7 - i * 0.55) * (0.12 + pace * 0.1); });
    },
  };
  boss.wear({ suit: "emerald", spec: "none", hat: "none" });
  return boss;
}

/* ---------- townsfolk ---------- */
const folk = [
  { fur: "#9a6b45", ear: "round", cloth: "#2f6fb0", legs: "#2b2f3a" }, { fur: "#d9d3c7", ear: "long", cloth: "#d14c74", legs: "#5a3047" },
  { fur: "#8b8f96", ear: "wide", cloth: "#e2a22b", legs: "#38414f" }, { fur: "#c2643a", ear: "point", cloth: "#38906c", legs: "#3a342e" },
  { fur: "#e6c79a", ear: "point", cloth: "#7a57b3", legs: "#2f3038" }, { fur: "#5f4a3d", ear: "round", cloth: "#f0ead8", legs: "#6a5a44" },
];
const folkShapes = folk.map((f) => {
  const ears = { round: [ball(0.075, 10, 8), 0.14, 0.17], long: [pill(0.045, 0.2, 8), 0.075, 0.27], wide: [ball(0.14, 12, 8), 0.24, 0.06], point: [cone(0.07, 0.14, 8), 0.12, 0.2] }[f.ear], parts = [
    [new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.25, 0.2], [0.27, 0.48], [0.13, 0.62], [0, 0.63]].map(([a, b]) => new THREE.Vector2(a, b)), 16), f.cloth, [0, 0.78, 0], [0, 0, 0], [1, 1, 0.72]],
    [ball(0.2, 16, 12), f.fur, [0, 1.58, 0]], [ball(0.095, 12, 8), f.fur, [0, 1.53, 0.16]], [ball(0.03, 8, 6), "#201510", [0, 1.555, 0.25]],
  ];
  for (const s of [-1, 1]) parts.push([ears[0], f.fur, [s * ears[1], 1.58 + ears[2], 0], [0, 0, s * -0.25], [1, 1, 0.5]], [ball(0.024, 8, 6), "#120d0a", [s * 0.075, 1.63, 0.175]], [pill(0.062, 0.36, 8), f.cloth, [s * 0.29, 1.12, 0], [0, 0, s * 0.16]], [ball(0.065, 8, 6), f.fur, [s * 0.33, 0.87, 0]]);
  return { body: bake(parts), leg: bake([[pill(0.085, 0.58, 8), f.legs, [0, -0.38, 0]], [box(0.14, 0.08, 0.25), "#2a2320", [0, -0.74, 0.04]]]) };
});
export function makePerson(i) {
  const f = folkShapes[i % folk.length], root = new THREE.Group(), legs = [-1, 1].map((s) => { const l = mesh(f.leg, painted, false); l.position.set(s * 0.11, 0.8, 0); return l; });
  const body = mesh(f.body);
  root.add(body, ...legs);
  return { root, body, legs };
}

/* ---------- vehicles ---------- */
// top is metres a second. half is half the length, used for bumping.
export const VEHICLES = {
  bee: { name: "City Bee", kind: "car", type: "Hatchback", price: 0, top: 30, acc: 9, half: 1.9, color: "#f2b21c" },
  rickshaw: { name: "Golden Rickshaw", kind: "car", type: "Three-wheeler", price: 2500, top: 22, acc: 8, half: 1.4, color: "#f0b63c", seat: [0, -0.16, 0.12], pose: "sit" },
  claw: { name: "Night Claw", kind: "bike", type: "Superbike", price: 7000, top: 50, acc: 17, half: 1.05, color: "#16181d", seat: [0, 0.02, -0.28], pose: "ride" },
  haveli: { name: "Grand Haveli", kind: "car", type: "Luxury SUV", price: 16000, top: 38, acc: 11, half: 2.45, color: "#f3efe6" },
  comet: { name: "Monsoon GT", kind: "car", type: "Sports car", price: 26000, top: 48, acc: 15, half: 2.2, color: "#1f5fc4" },
  fang: { name: "Emerald Fang", kind: "car", type: "Hypercar", price: 65000, top: 64, acc: 21, half: 2.25, color: "#04613f" },
  formula: { name: "F-Stripe", kind: "car", type: "Racing car", price: 95000, top: 74, acc: 27, half: 2.5, color: "#e8731c", seat: [0, -0.62, -0.25], pose: "sit" },
  marigold: { name: "Marigold", kind: "plane", type: "Propeller plane", price: 0, top: 46, acc: 9, stall: 19, half: 3.2, color: "#e98a12" },
  palki: { name: "Sky Palki", kind: "heli", type: "Helicopter", price: 45000, top: 42, acc: 14, half: 2.4, color: "#0d4d3a" },
  thunder: { name: "Thunder Stripe", kind: "plane", type: "Jet", price: 140000, top: 105, acc: 26, stall: 30, half: 5, color: "#2b323c" },
};

const RUBBER = "#141414", STEEL = "#c4c9ce", COAL = "#1b1d20";
function wheelShape(r, w, spokes = 10, rim = STEEL) {
  const parts = [[new THREE.LatheGeometry([[r * 0.66, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.33], [r, w * 0.33], [r * 0.93, w / 2], [r * 0.66, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 26), RUBBER], [tube(r * 0.68, r * 0.68, w * 0.5, 20), "#2a2c2f"], [ring(r * 0.66, r * 0.05, 24), rim, [0, w / 2, 0], [1.57, 0, 0]], [ring(r * 0.66, r * 0.05, 24), rim, [0, -w / 2, 0], [1.57, 0, 0]], [tube(r * 0.15, r * 0.15, w * 1.02, 12), rim]];
  for (const s of [-1, 1]) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; parts.push([box(r * 0.62, w * 0.1, r * 0.09), rim, [Math.cos(a) * r * 0.36, s * w * 0.42, Math.sin(a) * r * 0.36], [0, -a, 0]]); }
  return bake(parts).rotateZ(Math.PI / 2);
}
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

// Bodies are hulls: [z, half width, bottom, top, squareness].
const CARS = {
  bee: { wheel: 0.33, base: [-1.2, 1.22], track: 0.76, body: [[-1.88, 0.72, 0.42, 0.86, 4], [-1.72, 0.82, 0.3, 1.0, 4], [-0.9, 0.86, 0.25, 1.0, 4.4], [0.4, 0.86, 0.25, 0.96, 4.4], [1.3, 0.84, 0.25, 0.86, 4], [1.75, 0.78, 0.3, 0.72, 3.6], [1.92, 0.62, 0.38, 0.6, 3.4]], cabin: [[-1.78, 0.62, 0.8, 0.98, 3.6], [-1.5, 0.7, 0.85, 1.42, 3.8], [-0.6, 0.72, 0.85, 1.52, 4], [0.25, 0.71, 0.85, 1.46, 3.8], [0.7, 0.7, 0.8, 1.14, 3.4], [1.02, 0.66, 0.78, 0.86, 3.2]], roof: [-1.52, 0.28, 0.67, 1.535] },
  haveli: { wheel: 0.44, base: [-1.5, 1.52], track: 0.9, body: [[-2.42, 0.86, 0.55, 1.1, 5], [-2.28, 0.96, 0.42, 1.2, 5], [-1, 1.0, 0.38, 1.2, 5.4], [0.8, 1.0, 0.38, 1.18, 5.4], [1.9, 0.98, 0.4, 1.14, 5], [2.34, 0.93, 0.46, 1.06, 5], [2.46, 0.84, 0.55, 0.96, 4.6]], cabin: [[-2.3, 0.8, 1.0, 1.2, 4.4], [-2.1, 0.85, 1.05, 1.86, 5], [-0.8, 0.87, 1.05, 1.95, 5], [0.45, 0.86, 1.05, 1.9, 5], [0.9, 0.84, 1.0, 1.5, 4], [1.25, 0.8, 1.0, 1.14, 4]], roof: [-2.12, 0.5, 0.82, 1.965] },
  comet: { wheel: 0.36, base: [-1.3, 1.36], track: 0.88, body: [[-2.18, 0.78, 0.46, 0.84, 3.6], [-1.95, 0.92, 0.3, 0.95, 3.6], [-1.2, 0.98, 0.2, 0.97, 3.6], [0, 0.94, 0.18, 0.88, 3.8], [1.2, 0.95, 0.18, 0.84, 3.4], [1.9, 0.86, 0.22, 0.66, 3], [2.24, 0.62, 0.3, 0.5, 3]], cabin: [[-1.7, 0.5, 0.75, 0.92, 3], [-1.0, 0.68, 0.78, 1.24, 3.2], [-0.3, 0.72, 0.75, 1.32, 3.4], [0.3, 0.7, 0.72, 1.2, 3.2], [1.1, 0.62, 0.68, 0.82, 3]], roof: [-1.0, 0.1, 0.62, 1.335] },
  fang: { wheel: 0.37, base: [-1.32, 1.42], track: 0.94, body: [[-2.24, 0.86, 0.5, 0.82, 3.4], [-2.05, 0.98, 0.32, 0.94, 3.2], [-1.3, 1.04, 0.17, 0.95, 3], [-0.2, 0.93, 0.15, 0.76, 3.4], [0.9, 0.95, 0.15, 0.7, 2.8], [1.5, 0.98, 0.16, 0.66, 2.8], [2.05, 0.86, 0.18, 0.46, 2.8], [2.36, 0.5, 0.22, 0.34, 2.6]], cabin: [[-1.75, 0.42, 0.72, 0.9, 2.8], [-0.95, 0.62, 0.7, 1.1, 3], [-0.25, 0.7, 0.64, 1.17, 3.2], [0.4, 0.68, 0.58, 1.02, 3], [1.35, 0.55, 0.55, 0.64, 2.8]], roof: [-0.95, -0.02, 0.58, 1.18] },
};
CARS.police = CARS.haveli;

function addCar(root, id, paint) {
  const c = CARS[id], z0 = c.body[0][0], z1 = c.body.at(-1)[0], fast = id === "fang" || id === "comet";
  const shapes = once(`car:${id}`, () => {
    const [ra, rb, rw, ry] = c.roof, tail = c.body[1], nose = c.body.at(-2), w = nose[1], parts = [], trims = [];
    for (const s of [-1, 1]) {
      for (const z of c.base) parts.push([tube(c.wheel * 1.2, c.wheel * 1.2, 0.1, 28), COAL, [s * (c.track + 0.065), c.wheel, z], [0, 0, 1.57]]);
      parts.push([box(0.05, 0.1, c.base[1] - c.base[0] - c.wheel * 2.3), COAL, [s * (c.body[3][1] - 0.01), c.body[3][2] + 0.09, 0.05]]);
      parts.push([box(0.012, 0.36, 0.012), "#0b0b0c", [s * (c.body[3][1] + 0.002), 0.66, 0.35]]);
      trims.push([box(0.03, 0.03, 0.18), STEEL, [s * (c.body[3][1] + 0.01), c.body[3][3] - 0.16, -0.32]]);
    }
    parts.push([box(w * 1.3, (nose[3] - nose[2]) * 0.42, 0.1), "#0b0c0d", [0, nose[2] + (nose[3] - nose[2]) * 0.4, z1 - (fast ? 0.12 : 0.04)]]);
    parts.push([box(tail[1] * 1.6, 0.16, 0.08), COAL, [0, tail[2] + 0.12, z0 + 0.02]]);
    for (const s of [-1, 1]) trims.push([tube(0.055, 0.055, 0.12, 12), STEEL, [s * tail[1] * 0.6, tail[2] + 0.1, z0 - 0.02], [1.57, 0, 0]]);
    const paints = [[loft(c.body)], [loft([[ra - 0.12, rw * 0.8, ry - 0.09, ry - 0.05, 4], [ra + 0.06, rw, ry - 0.08, ry - 0.005, 4], [(ra + rb) / 2, rw, ry - 0.08, ry + 0.02, 4], [rb - 0.05, rw * 0.97, ry - 0.1, ry - 0.02, 4], [rb + 0.1, rw * 0.88, ry - 0.13, ry - 0.09, 4]], 20, 3)]];
    for (const s of [-1, 1]) {
      const cw = c.cabin.at(-3)[1];
      paints.push([loft([[-0.07, 0.05, 0, 0.09, 2.4], [0, 0.11, -0.01, 0.12, 2.6], [0.07, 0.08, 0.01, 0.09, 2.4]], 12, 3), "#fff", [s * (cw + 0.22), c.body[3][3] + 0.03, c.roof[1] + 0.42]]);
    }
    if (id === "fang") { trims.push([box(1.75, 0.035, 0.3), "#101214", [0, 1.13, -2.05], [0.1, 0, 0]]); for (const s of [-1, 1]) trims.push([box(0.04, 0.24, 0.16), "#101214", [s * 0.6, 1.0, -2.02]], [box(0.05, 0.2, 0.7), "#0c0d0e", [s * 0.97, 0.5, -0.62], [0, s * -0.18, 0]]); }
    if (id === "haveli") { for (let i = 0; i < 7; i++) trims.push([box(0.05, 0.34, 0.05), STEEL, [-0.36 + i * 0.12, 0.8, z1 + 0.01]]); trims.push([box(0.95, 0.05, 0.06), STEEL, [0, 0.99, z1 + 0.01]]); for (const s of [-1, 1]) trims.push([box(0.05, 0.05, 2.2), STEEL, [s * 0.74, 1.99, -0.8]]); }
    const lampY = nose[2] + (nose[3] - nose[2]) * (fast ? 0.86 : 0.76), lampZ = c.body.at(-2)[0];
    return {
      paint: bake(paints), glass: loft(c.cabin), trim: bake(parts), steel: bake(trims), wheel: wheelShape(c.wheel, 0.25, fast ? 7 : 10, id === "fang" ? "#d9a43a" : STEEL),
      head: bake([-1, 1].map((s) => [ball(0.1, 14, 10), "#fff", [s * w * 0.8, lampY, lampZ + (fast ? 0.02 : 0.08)], [0, s * 0.35, 0], [fast ? 1.9 : 1.5, fast ? 0.42 : 0.85, 0.9]])),
      tail: bake([-1, 1].map((s) => [box(tail[1] * 0.5, fast ? 0.06 : 0.14, 0.05), "#fff", [s * tail[1] * 0.62, tail[3] - 0.17, z0 + 0.02], [0, s * 0.16, 0]])),
    };
  });
  root.add(mesh(shapes.paint, paint), mesh(shapes.glass, glass, false), mesh(shapes.trim, painted, false), mesh(shapes.steel, shiny, false), mesh(shapes.head, headLamp, false), mesh(shapes.tail, tailLamp, false));
  return c.base.flatMap((z, i) => [-1, 1].map((s) => { const m = mesh(shapes.wheel, shiny, false); m.position.set(s * (c.track + 0.055), c.wheel, z); m.userData.front = i === 1; root.add(m); return m; }));
}

export function makeVehicle(id, color) {
  const spec = VEHICLES[id] ?? VEHICLES.bee, root = new THREE.Group(), tilt = new THREE.Group(), paint = carPaint(color ?? spec.color);
  tilt.rotation.order = "YXZ";
  root.add(tilt);
  const v = { id, spec, root, tilt, wheels: [], spin: [], paint };
  const wheel = (r, w, x, y, z, front, spokes = 8) => { const m = mesh(wheelShape(r, w, spokes), shiny); m.position.set(x, y, z); m.userData.front = front; tilt.add(m); v.wheels.push(m); };
  const add = (parts, material = painted) => tilt.add(mesh(bake(parts), material));

  if (CARS[id]) v.wheels = addCar(tilt, id, paint);
  if (id === "police") {
    add([[box(1.1, 0.06, 0.3), COAL, [0, 2, -0.3]], [box(0.025, 0.5, 2.1), "#17408f", [1.005, 0.85, 0]], [box(0.025, 0.5, 2.1), "#17408f", [-1.005, 0.85, 0]]]);
    v.lights = [["#ff2020", 0.33], ["#2060ff", -0.33]].map(([c, x]) => { const m = mesh(box(0.42, 0.14, 0.24), std({ color: c, emissive: c, emissiveIntensity: 0.3 }), false); m.position.set(x, 2.09, -0.3); tilt.add(m); return m; });
  } else if (id === "rickshaw") {
    add([[loft([[-1.35, 0.6, 0.35, 0.95, 4], [-1.1, 0.68, 0.3, 1.0, 4], [-0.3, 0.68, 0.28, 0.6, 4], [0.45, 0.62, 0.28, 0.55, 4], [1.0, 0.42, 0.34, 1.0, 3], [1.32, 0.22, 0.5, 0.9, 3]])], [loft([[-1.32, 0.6, 1.66, 1.74, 4], [-1, 0.72, 1.62, 1.84, 4], [0.3, 0.7, 1.64, 1.86, 4], [0.95, 0.55, 1.62, 1.74, 4]])]], paint);
    const posts = [[box(1.1, 0.16, 0.5), "#7a1430", [0, 0.72, -0.85]], [box(1.1, 0.6, 0.14), "#7a1430", [0, 1.05, -1.12]], [box(0.6, 0.1, 0.4), "#7a1430", [0, 0.72, 0.1]], [tube(0.02, 0.02, 0.7, 8), STEEL, [0, 0.98, 0.72], [0.4, 0, 0]], [box(0.62, 0.035, 0.035), COAL, [0, 1.22, 0.62]]];
    for (const s of [-1, 1]) posts.push([tube(0.022, 0.022, 0.95, 8), STEEL, [s * 0.6, 1.28, -1.1]], [tube(0.022, 0.022, 1.0, 8), STEEL, [s * 0.46, 1.3, 0.82], [0.16, 0, 0]]);
    for (let i = 0; i < 9; i++) posts.push([ball(0.05, 8, 6), i % 2 ? "#e4572e" : "#ffc21a", [-0.56 + i * 0.14, 1.6 - Math.sin((i / 8) * Math.PI) * 0.08, 0.93]]);
    add(posts);
    tilt.add(mesh(bake([[ball(0.11, 14, 10), "#fff", [0, 0.82, 1.3]]]), headLamp, false));
    wheel(0.24, 0.14, 0, 0.24, 1.05, true); wheel(0.24, 0.14, -0.6, 0.24, -0.8); wheel(0.24, 0.14, 0.6, 0.24, -0.8);
  } else if (id === "claw") {
    add([[loft([[-0.95, 0.06, 0.88, 0.98, 2.6], [-0.6, 0.13, 0.78, 0.92, 2.8], [-0.2, 0.15, 0.62, 0.86, 2.8], [0.2, 0.19, 0.5, 1.04, 2.8], [0.55, 0.2, 0.42, 1.0, 2.6], [0.85, 0.09, 0.72, 0.98, 2.4]], 20)]], paint);
    const bits = [[box(0.26, 0.34, 0.5), COAL, [0, 0.42, 0]], [box(0.2, 0.07, 0.6), "#0c0c0d", [0, 0.92, -0.45]], [box(0.62, 0.03, 0.03), COAL, [0, 1.06, 0.45]], [tube(0.05, 0.06, 0.6, 10), STEEL, [0.17, 0.46, -0.6], [1.35, 0, 0]], [box(0.05, 0.07, 0.62), STEEL, [0.11, 0.36, -0.42]], [box(0.05, 0.07, 0.62), STEEL, [-0.11, 0.36, -0.42]]];
    for (const s of [-1, 1]) bits.push([tube(0.025, 0.025, 0.72, 8), "#d9a43a", [s * 0.11, 0.68, 0.6], [-0.4, 0, 0]]);
    add(bits, shiny);
    tilt.add(mesh(bake([[ball(0.09, 14, 10), "#fff", [0, 0.86, 0.84], [0, 0, 0], [1.3, 0.6, 0.6]]]), headLamp, false), mesh(bake([[box(0.12, 0.04, 0.04), "#fff", [0, 0.92, -0.97]]]), tailLamp, false));
    wheel(0.33, 0.13, 0, 0.33, 0.74, true, 6); wheel(0.34, 0.18, 0, 0.34, -0.7, false, 6);
  } else if (id === "formula") {
    add([[loft([[-2.2, 0.16, 0.3, 0.62, 3], [-1.4, 0.3, 0.16, 0.95, 2.6], [-0.7, 0.4, 0.14, 0.86, 3], [-0.1, 0.4, 0.14, 0.62, 3.4], [0.7, 0.3, 0.16, 0.58, 3], [1.8, 0.16, 0.2, 0.42, 2.8], [2.45, 0.1, 0.2, 0.3, 2.6]])], ...[-1, 1].map((s) => [loft([[-1.3, 0.1, 0.16, 0.4, 3], [-0.6, 0.27, 0.14, 0.56, 3.4], [0.3, 0.26, 0.14, 0.54, 3.4], [0.5, 0.2, 0.2, 0.46, 3]], 16, 3), "#fff", [s * 0.58, 0, 0]])], paint);
    const bits = [[box(1.9, 0.03, 0.42), COAL, [0, 0.16, 2.4]], [box(1.5, 0.04, 0.32), COAL, [0, 0.98, -2.25], [-0.15, 0, 0]], [box(1.9, 0.03, 3), COAL, [0, 0.12, -0.5]], [box(0.52, 0.05, 0.75), "#0b0b0c", [0, 0.6, -0.12]], [ring(0.3, 0.025, 20), COAL, [0, 0.86, 0.02], [1.45, 0, 0]], [tube(0.02, 0.02, 0.34, 8), COAL, [0, 0.72, 0.36], [0.3, 0, 0]]];
    for (const s of [-1, 1]) { bits.push([box(0.03, 0.42, 0.42), COAL, [s * 0.75, 0.84, -2.25]], [box(0.03, 0.18, 0.46), COAL, [s * 0.95, 0.24, 2.4]]); for (const z of [-1.55, 1.5]) for (const y of [0.3, 0.44]) bits.push([box(0.75, 0.025, 0.05), STEEL, [s * 0.5, y, z], [0, 0, 0]]); }
    add(bits, shiny);
    tilt.add(mesh(bake([[box(0.14, 0.1, 0.04), "#fff", [0, 0.36, -2.24]]]), tailLamp, false));
    for (const s of [-1, 1]) { wheel(0.36, 0.34, s * 0.84, 0.36, 1.5, true, 5); wheel(0.38, 0.42, s * 0.82, 0.38, -1.55, false, 5); }
  } else if (id === "palki") {
    add([[loft([[-5.2, 0.1, 1.72, 1.98, 2.2], [-3, 0.2, 1.5, 1.98, 2.2], [-1.6, 0.62, 0.95, 2.1, 2.4], [-0.4, 0.95, 0.55, 2.25, 2.6], [0.8, 0.9, 0.52, 2.1, 2.5], [1.6, 0.6, 0.62, 1.5, 2.4], [2.1, 0.2, 0.8, 1.05, 2.2]])], [box(0.07, 1.1, 0.6), "#fff", [0, 2.3, -5.05], [-0.4, 0, 0]], [box(1.5, 0.05, 0.4), "#fff", [0, 1.8, -4.3]]], paint);
    tilt.add(mesh(loft([[0.1, 0.9, 1.3, 2.1, 2.6], [0.8, 0.915, 1.15, 2.13, 2.5], [1.45, 0.72, 1.0, 1.78, 2.4], [1.85, 0.42, 0.98, 1.32, 2.2]]), glass, false));
    const skid = [[tube(0.07, 0.09, 0.4, 10), STEEL, [0, 2.4, -0.3]]];
    for (const s of [-1, 1]) skid.push([tube(0.045, 0.045, 3, 8), STEEL, [s * 0.95, 0.06, 0], [1.57, 0, 0]], ...[-0.8, 0.8].map((z) => [tube(0.035, 0.035, 0.75, 8), STEEL, [s * 0.75, 0.38, z], [0, 0, s * 0.55]]));
    add(skid, shiny);
    add([[loft([[-1.2, 0.965, 1.1, 1.2, 3], [-0.4, 0.97, 1.12, 1.22, 3], [0.1, 0.96, 1.12, 1.22, 3]], 20, 3)]], gold);
    const top = mesh(bake([0, 1].map((i) => [box(9.2, 0.03, 0.26), COAL, [0, 0, 0], [0, i * 1.57, 0]])), painted), side = mesh(bake([0, 1].map((i) => [box(0.03, 1.5, 0.12), STEEL, [0, 0, 0], [i * 1.57, 0, 0]])), painted, false);
    top.position.set(0, 2.62, -0.3); side.position.set(0.12, 2.1, -5.15);
    tilt.add(top, side);
    v.spin = [[top, "y"], [side, "x"]];
  } else if (id === "marigold") {
    const wing = (x, w, y, z, l) => loft([[-l * 0.5, w * 0.94, y, y + 0.02, 8], [-l * 0.1, w, y - 0.05, y + 0.09, 8], [l * 0.35, w * 0.99, y - 0.05, y + 0.1, 8], [l * 0.5, w * 0.95, y, y + 0.03, 8]], 20, 3).translate(x, 0, z);
    add([[loft([[-3.6, 0.07, 1.0, 1.25, 2.4], [-2, 0.24, 0.85, 1.4, 2.6], [-0.4, 0.5, 0.66, 1.62, 3], [0.8, 0.52, 0.62, 1.5, 3], [1.8, 0.45, 0.68, 1.36, 2.6], [2.2, 0.26, 0.82, 1.22, 2.4]])], [wing(0, 5, 2.02, 0.45, 1.35)], [wing(0, 1.6, 1.16, -3.15, 0.8)], [box(0.07, 1.05, 0.75), "#fff", [0, 1.72, -3.3], [-0.3, 0, 0]]], paint);
    tilt.add(mesh(loft([[-0.7, 0.4, 1.4, 1.62, 2.8], [-0.2, 0.47, 1.35, 2.02, 3], [0.6, 0.47, 1.3, 2.02, 3], [1.2, 0.4, 1.3, 1.46, 2.8]]), glass, false));
    const bits = [[ball(0.17, 14, 10), "#7a1430", [0, 1.03, 2.28], [0, 0, 0], [1, 1, 1.5]]];
    for (const s of [-1, 1]) bits.push([tube(0.035, 0.035, 2.05, 8), STEEL, [s * 1.25, 1.42, 0.45], [0, 0, s * -1.02]], [tube(0.04, 0.04, 0.75, 8), STEEL, [s * 0.55, 0.52, 0.6], [0, 0, s * 0.65]], [box(1.5, 0.015, 1.2), "#7a1430", [s * 4, 2.125, 0.42]]);
    add(bits, shiny);
    wheel(0.27, 0.15, -0.78, 0.27, 0.6, false, 5); wheel(0.27, 0.15, 0.78, 0.27, 0.6, false, 5); wheel(0.2, 0.12, 0, 0.2, 1.75, true, 5);
    const prop = mesh(bake([[box(2, 0.16, 0.03), COAL, [0, 0, 0], [0.4, 0, 0]]]), painted, false);
    prop.position.set(0, 1.03, 2.4);
    tilt.add(prop);
    v.spin = [[prop, "z"]];
  } else if (id === "thunder") {
    // Swept wings, cut from flat shapes.
    const fin = (pts, thick) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }); };
    const wing = fin([[0.4, 1.6], [3.9, -1.9], [3.9, -2.6], [0.4, -2.7]], 0.08), aft = fin([[0.4, -3.3], [2, -4.5], [2, -5], [0.4, -4.9]], 0.06), up = fin([[-2.6, 0], [-4.4, 1.9], [-5, 1.9], [-4.7, 0]], 0.07), parts = [[loft([[-4.9, 0.55, 0.95, 1.75, 2.6], [-3.4, 0.78, 0.82, 1.9, 2.8], [-1, 0.85, 0.8, 1.95, 3], [1.2, 0.66, 0.85, 1.85, 2.8], [3, 0.42, 1.0, 1.65, 2.4], [4.6, 0.16, 1.15, 1.4, 2.2], [5.2, 0.03, 1.24, 1.3, 2]])]];
    for (const s of [-1, 1]) parts.push([wing, "#fff", [0, 1.35, 0], [Math.PI / 2, 0, 0], [s, 1, 1]], [aft, "#fff", [0, 1.35, 0], [Math.PI / 2, 0, 0], [s, 1, 1]], [up, "#fff", [s * 0.5, 1.75, 0], [0, -Math.PI / 2, s * -0.25]]);
    paint.side = THREE.DoubleSide;
    add(parts, paint);
    tilt.add(mesh(loft([[0.3, 0.3, 1.7, 1.88, 2.4], [1.1, 0.42, 1.65, 2.25, 2.4], [2, 0.38, 1.55, 2.12, 2.4], [2.9, 0.2, 1.5, 1.66, 2.4]]), glass, false));
    const bits = [];
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) bits.push([box(0.9, 0.012, 0.2), "#e8731c", [s * (1.5 + i * 0.7), 1.37, -1.3 - i * 0.45], [0, s * 0.78, 0]]); bits.push([tube(0.05, 0.05, 0.6, 8), STEEL, [s * 0.9, 0.6, -1.2]], [tube(0.34, 0.4, 0.5, 20), COAL, [s * 0.34, 1.34, -5.05], [1.57, 0, 0]]); }
    bits.push([tube(0.05, 0.05, 0.6, 8), STEEL, [0, 0.62, 2.9]]);
    add(bits, shiny);
    const fire = mesh(bake([-1, 1].map((s) => [cone(0.27, 1.6, 16), "#fff", [s * 0.34, 1.34, -6], [-1.57, 0, 0]])), new THREE.MeshBasicMaterial({ color: "#ffa14a", transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), false);
    tilt.add(fire);
    v.fire = fire;
    wheel(0.3, 0.2, -0.9, 0.3, -1.2, false, 5); wheel(0.3, 0.2, 0.9, 0.3, -1.2, false, 5); wheel(0.26, 0.18, 0, 0.26, 2.9, true, 5);
  }
  for (const w of v.wheels) w.rotation.order = "YXZ";
  return v;
}
