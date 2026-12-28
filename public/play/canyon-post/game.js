// Canyon Post — a 3D mail plane game by Dev Neon.
// Fly down an endless canyon and drop parcels on the docks. Uses three.js (MIT licence).
//
// Everything is placed by three numbers: s = distance along the canyon,
// u = metres left or right of its middle, y = height above the river.
import * as THREE from "../shared/three.min.js";

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const TOUCH = matchMedia("(pointer: coarse)").matches;
const CALM = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ---------- saving ---------- */
const BEST_KEY = "canyon-post:best", MUTE_KEY = "devneon-games:muted";
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* play on without saving */ } };
let best = Number(read(BEST_KEY)) || 0, muted = read(MUTE_KEY) === "1";

/* ---------- canyon shape ---------- */
let bend = 0; // changes every run, so every canyon is different
const CEILING = 23, FLOOR = 1.7;
const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + bend * 17.3) * 43758.5453; return n - Math.floor(n); };
const noise = (v, row) => { const i = Math.floor(v); return mix(hash(i, row), hash(i + 1, row), smooth(0, 1, v - i)); };
const middle = (s) => 22 * Math.sin(s * 0.011 + bend) + 13 * Math.sin(s * 0.023 + bend * 2.1);
const slope = (s) => 0.242 * Math.cos(s * 0.011 + bend) + 0.299 * Math.cos(s * 0.023 + bend * 2.1);
const width = (s) => mix(18, 14.5, smooth(0, 3500, s)) + 2 * Math.sin(s * 0.017 + bend); // river middle to bank
const speedAt = (s) => 28 + 25 * (1 - Math.exp(-s / 2600));

// Wall outline from the river outwards: [distance from the bank, height, colour above it]
const WALL = [
  [0, -2, "#8fa353"], [2.2, 1, "#a8452f"], [2.8, 4, "#cf6a3e"], [3.9, 6.5, "#b9502f"], [4.2, 9.5, "#e39a5f"], [5.2, 12.5, "#c9a75c"],
  [9.5, 13.4, "#b34a30"], [10, 16.5, "#d9774a"], [11.1, 19, "#eeb67c"], [11.4, 22, "#bf5535"], [12.6, 25, "#cfae64"],
  [17, 26.2, "#c65f3a"], [17.5, 30, "#e79c62"], [18.8, 33, "#b34b31"], [19.1, 37, "#d8b470"], [32, 39, "#d0a864"], [60, 42, "#c89a5c"], [100, 38],
];
function wallPoint(s, side, j) {
  const [d, h] = WALL[j];
  const out = width(s) + d + noise(s * 0.055, side * 50) * 6 + (j > 1 ? noise(s * 0.13, side * 9 + j) * 1.3 : 0);
  return [middle(s) + side * out, h + (j > 1 ? noise(s * 0.09, side * 70 + j) * 1.4 - 0.7 : 0)];
}

/* ---------- scene ---------- */
const canvas = $("view");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (error) {
  $("menuText").textContent = "This game needs 3D graphics (WebGL), which are turned off or not supported in this browser.";
  $("play").hidden = true;
  throw error;
}
let pixelRatio = Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#ffffff", 70, 290);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 700);
const hemi = new THREE.HemisphereLight("#ffffff", "#c07850", 1.5);
const sun = new THREE.DirectionalLight("#ffffff", 3);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 75, bottom: -75, near: 1, far: 220 });
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.12;
scene.add(hemi, sun, sun.target);

// The light changes as you fly: morning, noon, sunset, night and round again.
const TIMES = [
  { top: "#3f8fc4", low: "#ffe2b8", glow: "#fff2cf", sun: "#ffe0b0", power: 3.1, fill: 1.7, water: "#2aa79b" },
  { top: "#2f86d6", low: "#cfeaf0", glow: "#ffffff", sun: "#fff4dd", power: 3.5, fill: 1.9, water: "#1fa3ad" },
  { top: "#5a3f86", low: "#ff9d62", glow: "#ffe08a", sun: "#ffab6b", power: 3.1, fill: 1.5, water: "#3a7f8f" },
  { top: "#0d1640", low: "#47508c", glow: "#c9d4ff", sun: "#a9b8ff", power: 1.9, fill: 1.5, water: "#1d4c78" },
].map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === "string" ? new THREE.Color(v) : v])));
const TIME_LENGTH = 900;

const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, stars: { value: 0 } },
  vertexShader: "varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform vec3 top, low, glow; uniform float stars; varying vec3 dir;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
    void main() {
      vec3 d = normalize(dir);
      vec3 c = mix(low, top, smoothstep(0.02, 0.62, d.y));
      float sun = dot(d, normalize(vec3(-0.16, 0.34, -1.0)));
      c = mix(c, glow, smoothstep(0.9965, 0.9972, sun) + 0.45 * pow(max(sun, 0.0), 40.0));
      vec3 cell = floor(d * 110.0);
      float star = step(0.9965, hash(cell)) * smoothstep(0.42, 0.1, length(fract(d * 110.0) - 0.5));
      gl_FragColor = vec4(c + star * stars, 1.0);
    }`,
}));
sky.renderOrder = -1;
sky.frustumCulled = false;
scene.add(sky);

/* ---------- models ---------- */
// Joins coloured shapes into one flat-shaded shape, so each object is a single draw.
const paint = new THREE.Color();
function shape(...parts) {
  const spots = [], colors = [];
  for (const [geometry, color, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]] of parts) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    paint.set(color);
    for (const v of g.attributes.position.array) spots.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) colors.push(paint.r, paint.g, paint.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  out.computeVertexNormals();
  return out;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const tube = (top, bottom, height, sides = 8) => new THREE.CylinderGeometry(top, bottom, height, sides);
const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
function torus(radius, thick, around = 28, sides = 6) {
  const spots = [];
  const at = (i, j) => {
    const a = (i / around) * TAU, b = (j / sides) * TAU, r = radius + thick * Math.cos(b);
    return [r * Math.cos(a), r * Math.sin(a), thick * Math.sin(b)];
  };
  for (let i = 0; i < around; i++) for (let j = 0; j < sides; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    spots.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  return g;
}

const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
const bright = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#ff9d1c", emissiveIntensity: 0.55 });
const mesh = (geometry, material = solid) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const CREAM = "#fff3dc", TEAL = "#12907f", RED = "#e2473a", WOOD = "#8a5a37", DARK = "#33262b";
const plane = new THREE.Group();
const craft = mesh(shape(
  [tube(0.62, 0.5, 1.5, 8), TEAL, [0, 0, -1.1], [Math.PI / 2, 0, 0]],
  [tube(0.5, 0.2, 2.6, 8), TEAL, [0, 0.05, 0.93], [Math.PI / 2, 0, 0], [1, 1, 1]],
  [tube(0.36, 0.63, 0.4, 8), CREAM, [0, 0, -2.02], [-Math.PI / 2, 0, 0]],
  [box(5.4, 0.12, 1.15), CREAM, [0, 1.0, -0.85]],
  [box(4.8, 0.12, 1.05), CREAM, [0, -0.35, -0.75]],
  [box(0.7, 0.13, 1.16), RED, [2.0, 1.0, -0.85]], [box(0.7, 0.13, 1.16), RED, [-2.0, 1.0, -0.85]],
  ...[-1.75, 1.75].flatMap((x) => [[box(0.08, 1.3, 0.1), WOOD, [x, 0.33, -1.2]], [box(0.08, 1.3, 0.1), WOOD, [x, 0.33, -0.45]]]),
  [box(0.08, 0.6, 0.08), WOOD, [0.35, 0.72, -1.1]], [box(0.08, 0.6, 0.08), WOOD, [-0.35, 0.72, -1.1]],
  [box(2.1, 0.1, 0.7), CREAM, [0, 0.15, 2.0]],
  [box(0.1, 0.95, 0.75), RED, [0, 0.6, 2.05]],
  [box(0.3, 0.16, 2.5), CREAM, [0.8, -1.15, -0.8]], [box(0.3, 0.16, 2.5), CREAM, [-0.8, -1.15, -0.8]],
  [box(0.08, 0.8, 0.08), WOOD, [0.7, -0.75, -0.8]], [box(0.08, 0.8, 0.08), WOOD, [-0.7, -0.75, -0.8]],
  [ball(0.3), "#c98a5e", [0, 0.72, 0.1]], [ball(0.32), DARK, [0, 0.82, 0.15]],
  [box(0.62, 0.45, 0.6), "#c79a5b", [0, 0.5, 0.85]],
));
const prop = mesh(shape([box(2.1, 0.17, 0.06), DARK], [box(0.17, 2.1, 0.06), DARK], [ball(0.17, 0), RED]));
prop.position.z = -2.28;
const scarf = mesh(shape([box(0.16, 0.1, 1.2), RED, [0, 0, 0.6]]));
scarf.position.set(0.12, 0.6, 0.3);
plane.add(craft, prop, scarf);
plane.rotation.order = "YXZ";
scene.add(plane);

const parts = {
  ring: shape([torus(3.5, 0.3), "#ffd04a"]),
  parcel: shape([box(1.1, 0.8, 0.9), "#d6a566"], [box(1.13, 0.82, 0.18), RED], [box(0.18, 0.82, 0.93), RED]),
  dock: shape(
    [tube(6, 6, 0.5, 14), WOOD, [0, 0.3, 0]], [tube(5.3, 5.3, 0.1, 20), CREAM, [0, 0.6, 0]],
    [tube(3.8, 3.8, 0.1, 20), RED, [0, 0.65, 0]], [tube(2.2, 2.2, 0.1, 16), CREAM, [0, 0.7, 0]], [tube(0.9, 0.9, 0.1, 12), RED, [0, 0.75, 0]],
    [box(2.8, 0.5, 5), WOOD, [7.4, 0.3, 0]], [box(2.3, 2.3, 2.6), "#fff0d0", [7.5, 1.7, -0.6]],
    [new THREE.ConeGeometry(2.4, 1.5, 4), TEAL, [7.5, 3.6, -0.6], [0, Math.PI / 4, 0]], [box(0.7, 1.3, 0.1), DARK, [7.5, 1.3, 0.75]],
    [tube(0.09, 0.09, 6, 5), CREAM, [7.4, 3, 2]],
  ),
  flag: shape([box(1.9, 1.1, 0.08), "#37d6b0", [1, 0, 0]]),
  bridge: shape(
    ...Array.from({ length: 48 }, (_, i) => [box(1.25, 0.24, 2.6), i % 3 ? "#9a6a42" : "#7c5030", [(i - 23.5) * 1.5, 0, 0]]),
    ...Array.from({ length: 13 }, (_, i) => [-1.25, 1.25].map((z) => [box(0.2, 1.7, 0.2), DARK, [(i - 6) * 6, 0.75, z]])).flat(),
    ...[-1.25, 1.25].flatMap((z) => [[box(73, 0.12, 0.12), "#f0dcb0", [0, 1.45, z]], [box(73, 0.12, 0.12), "#f0dcb0", [0, 0.8, z]]]),
  ),
  cactus: shape([tube(0.42, 0.5, 3.4, 6), "#4f8a4c", [0, 1.5, 0]], [tube(0.28, 0.28, 1.1, 5), "#5b9a55", [0.7, 1.5, 0], [0, 0, 1.4]], [tube(0.24, 0.3, 1.5, 5), "#5b9a55", [1.15, 2.2, 0]],
    [tube(0.26, 0.26, 0.9, 5), "#5b9a55", [-0.6, 2, 0], [0, 0, 1.6]], [tube(0.22, 0.27, 1.1, 5), "#5b9a55", [-1, 2.5, 0]]),
  bush: shape([ball(1, 0), "#6f9148", [0, 0.6, 0]], [ball(0.75, 0), "#89a855", [0.9, 0.45, 0.3]], [ball(0.6, 0), "#5e8040", [-0.8, 0.4, -0.2]]),
  cloud: shape([ball(7), "#ffffff"], [ball(5), "#ffffff", [8, -1, 1]], [ball(4.5), "#ffffff", [-8, -1.5, 0]], [ball(3), "#ffffff", [13.5, -2, 0]]),
};
const rocks = [36, 15].map((height) => {
  const tones = ["#a8452f", "#cf6a3e", "#b9502f", "#e39a5f"], layers = [];
  for (let y = -2, i = 0; y < height; i++) {
    const h = Math.min(2.4 + (i % 3) * 0.7, height - y), r = 2.7 - (y / height) * 0.5 + (i % 2) * 0.35;
    layers.push([tube(r, r + 0.15, h, 7), tones[i % 4], [0, y + h / 2, 0], [0, i * 0.5, 0]]);
    y += h;
  }
  return { height, geometry: shape(...layers, [tube(4, 4.6, 1.4, 7), "#a8452f", [0, 0, 0]]) };
});
const balloons = [[RED, CREAM], [TEAL, "#ffd04a"], ["#e98a2f", CREAM]].map(([a, b]) => {
  const skin = [], g = new THREE.SphereGeometry(4, 12, 9).toNonIndexed(), p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 9) {
    const angle = Math.atan2(p[i + 2] + p[i + 5] + p[i + 8], p[i] + p[i + 3] + p[i + 6]);
    const piece = new THREE.BufferGeometry();
    piece.setAttribute("position", new THREE.Float32BufferAttribute(p.slice(i, i + 9), 3));
    skin.push([piece, Math.floor((angle + Math.PI) / (TAU / 12)) % 2 ? a : b]);
  }
  return shape(...skin, [tube(1.9, 0.9, 1.6, 8), a, [0, -4.1, 0]], [box(1.5, 1.2, 1.5), WOOD, [0, -6.6, 0]],
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [box(0.07, 1.5, 0.07), DARK, [x * 0.65, -5.4, z * 0.65]]));
});

/* ---------- river, drop marker, shadow ---------- */
const ripple = { value: 0 };
const waterMaterial = new THREE.MeshLambertMaterial({ color: "#2aa79b" });
waterMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.ripple = ripple;
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 spot;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = (modelMatrix * vec4(position, 1.0)).xz;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
    varying vec2 spot; uniform float ripple;
    float dice(vec2 p) { p = mod(p, 512.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); }
    float waves(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y);
    }`).replace("#include <color_fragment>", `#include <color_fragment>
    float w = waves(vec2(spot.x * 0.42 + waves(spot * 0.1) * 3.0, spot.y * 0.1 - ripple * 0.7));
    diffuseColor.rgb *= 0.82 + 0.3 * smoothstep(0.42, 0.5, w);
    diffuseColor.rgb += 0.3 * smoothstep(0.8, 0.84, w);`);
};
const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 460), waterMaterial);
water.rotation.x = -Math.PI / 2;
water.receiveShadow = true;
scene.add(water);

const flat = (inner, outer, color, opacity) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2;
  scene.add(m);
  return m;
};
const marker = flat(1.5, 2.1, "#ffffff", 0.95);
const markerDot = flat(0, 0.5, "#ffffff", 0.95);
for (const m of [marker, markerDot]) { m.material.depthTest = m.material.toneMapped = false; m.renderOrder = 2; } // seen through the plane
const shade = flat(0, 1.7, "#0b2a33", 0.35);

/* ---------- canyon walls ---------- */
const PIECE = 40, ROWS = 8, AHEAD = 8, SEGMENTS = WALL.length - 1;
const wallColors = WALL.slice(0, -1).map((w) => new THREE.Color(w[2]));
const pose = new THREE.Matrix4(), spin = new THREE.Quaternion(), upright = new THREE.Vector3(0, 1, 0), spotV = new THREE.Vector3(), sizeV = new THREE.Vector3();
const pieces = Array.from({ length: AHEAD + 2 }, () => {
  const g = new THREE.BufferGeometry(), size = ROWS * SEGMENTS * 2 * 6 * 3;
  for (const name of ["position", "normal", "color"]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(size), 3));
  const piece = { index: -1, walls: mesh(g), cactus: new THREE.InstancedMesh(parts.cactus, solid, 12), bush: new THREE.InstancedMesh(parts.bush, solid, 30) };
  for (const m of [piece.walls, piece.cactus, piece.bush]) { m.frustumCulled = false; m.castShadow = true; scene.add(m); }
  return piece;
});

function buildPiece(piece, index) {
  piece.index = index;
  const { position, normal, color } = piece.walls.geometry.attributes, start = index * PIECE, step = PIECE / ROWS;
  let n = 0;
  for (const side of [-1, 1]) {
    const grid = Array.from({ length: ROWS + 1 }, (_, i) => WALL.map((_, j) => [...wallPoint(start + i * step, side, j), -(start + i * step)]));
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < SEGMENTS; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j], d = grid[i + 1][j + 1];
      const tone = 0.88 + hash(index * ROWS + i, j * side + 0.5) * 0.2;
      for (const v of side > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) {
        position.setXYZ(n, v[0], v[1], v[2]);
        color.setXYZ(n++, wallColors[j].r * tone, wallColors[j].g * tone, wallColors[j].b * tone);
      }
    }
  }
  piece.walls.geometry.computeVertexNormals();
  position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;

  for (const plants of [piece.cactus, piece.bush]) {
    for (let i = 0; i < plants.count; i++) {
      const s = start + Math.random() * PIECE, side = pick([-1, 1]), size = between(0.6, 1.25);
      // Bushes also grow by the river; cacti only on the dry ledges.
      const j = pick(plants === piece.bush ? [0, 0, 5, 10, 14] : [5, 5, 10, 14]), f = j ? between(0.25, 0.8) : 0.93;
      const p = wallPoint(s, side, j), q = wallPoint(s, side, j + 1);
      pose.compose(spotV.set(mix(p[0], q[0], f), mix(p[1], q[1], f) - 0.25, -s), spin.setFromAxisAngle(upright, Math.random() * TAU), sizeV.setScalar(j ? size : size * 0.7));
      plants.setMatrixAt(i, pose);
    }
    plants.instanceMatrix.needsUpdate = true;
  }
}
function updateWalls(all) {
  const first = Math.max(Math.floor((run.s - 30) / PIECE), -1);
  for (let index = first; index < first + pieces.length; index++) {
    const piece = pieces[(index + pieces.length) % pieces.length];
    if (all || piece.index !== index) buildPiece(piece, index);
  }
}

const clouds = Array.from({ length: 7 }, (_, i) => {
  const c = new THREE.Mesh(parts.cloud, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, fog: false }));
  c.userData = { x: between(-130, 130), y: between(75, 125), z: i * 60, size: between(0.7, 1.5) };
  c.scale.set(c.userData.size * 1.3, c.userData.size * 0.5, c.userData.size);
  scene.add(c);
  return c;
});

/* ---------- small flying bits ---------- */
const BITS = 170;
const bitMesh = new THREE.InstancedMesh(box(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: "#ffffff" }), BITS);
bitMesh.frustumCulled = false;
scene.add(bitMesh);
const bits = Array.from({ length: BITS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, fall: 0 }));
for (let i = 0; i < BITS; i++) bitMesh.setColorAt(i, paint.set("#ffffff"));
let nextBit = 0;
function puff(count, x, y, z, colors, { force = 8, up = 4, size = 1, fall = 14, forward = 0, life = 1 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU, f = Math.random() * force;
    Object.assign(bits[nextBit], { life: life * between(0.6, 1), x, y, z, vx: Math.cos(a) * f, vz: Math.sin(a) * f - forward, vy: between(0.2, 1) * up, size: size * between(0.6, 1.3), fall });
    bitMesh.setColorAt(nextBit, paint.set(pick(colors)));
    nextBit = (nextBit + 1) % BITS;
  }
  bitMesh.instanceColor.needsUpdate = true;
}
function moveBits(dt) {
  bits.forEach((b, i) => {
    if (b.life > 0) {
      b.life -= dt;
      b.vy -= b.fall * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    }
    pose.compose(spotV.set(b.x, b.y, b.z), spin.setFromAxisAngle(upright, b.life * 5), sizeV.setScalar(b.life > 0 ? b.size * Math.min(1, b.life * 3) : 0));
    bitMesh.setMatrixAt(i, pose);
  });
  bitMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- sound ---------- */
let audio, master, engine;
function startAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    audio = new Audio();
    master = audio.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(audio.destination);
    const gain = audio.createGain(), filter = audio.createBiquadFilter(), low = audio.createOscillator(), high = audio.createOscillator();
    filter.type = "lowpass"; filter.frequency.value = 340;
    low.type = "sawtooth"; high.type = "triangle";
    gain.gain.value = 0;
    low.connect(filter); high.connect(filter);
    filter.connect(gain).connect(master);
    low.start(); high.start();
    engine = { low, high, gain };
  }
  if (audio.state === "suspended") audio.resume();
}
function tone(freq, length, type = "sine", volume = 0.12, slideTo = freq, delay = 0) {
  if (!audio || muted) return;
  const t = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length);
}
function setMuted(value) {
  muted = value;
  window.GameAds?.sound(!muted);
  write(MUTE_KEY, muted ? "1" : "0");
  if (master) master.gain.value = muted ? 0 : 1;
  $("mute").textContent = muted ? "Sound off" : "Sound on";
  $("mute").setAttribute("aria-pressed", String(muted));
}
function engineSound() {
  if (!engine) return;
  const on = state === "play", pitch = 46 + run.speed * 0.9 + run.vy * 0.7;
  engine.low.frequency.setTargetAtTime(pitch, audio.currentTime, 0.1);
  engine.high.frequency.setTargetAtTime(pitch * 2.01, audio.currentTime, 0.1);
  engine.gain.gain.setTargetAtTime(on ? 0.05 : 0, audio.currentTime, 0.15);
}

/* ---------- a run ---------- */
const LIVES = 3, STREAK = 3, DOCK = 6.4, CENTRE = 2.4, GRAVITY = 26;
let state = "title"; // title, play, falling, over
let run, things = [], parcels = [], clock = 0;

function newRun() {
  for (const t of [...things, ...parcels]) scene.remove(t.body);
  things = [];
  parcels = [];
  bend = Math.random() * TAU;
  run = {
    s: 0, u: 0, y: 9, vu: 0, vy: 0, aimU: 0, aimY: 9, speed: 28, score: 0, lives: LIVES, streak: 0, safe: 0, wait: 0, shake: 0,
    delivered: 0, docks: 0, rings: 0, ringRow: 0, next: 75, end: 0, shown: false,
    plan: ["rings", "dock", "rock", "rings", "dock", "bridge", "dock", "balloon"],
  };
  updateWalls(true);
  refill();
  hud();
}

function add(type, geometry, s, u, y, more = {}, material = solid) {
  const body = new THREE.Group();
  body.add(mesh(geometry, material));
  body.position.set(middle(s) + u, y, -s);
  scene.add(body);
  const thing = { type, body, s, u, y, ...more };
  things.push(thing);
  return thing;
}
function addRing(s, u, y) {
  add("ring", parts.ring, s, u, y, { got: 0 }, bright).body.rotation.y = -Math.atan(slope(s)) * 0.7;
}

// Each obstacle comes with a ring in the open space, so there is always a safe way through.
const patterns = {
  rings(s) {
    const room = width(s) - 5, u = between(-0.6, 0.6) * room, turn = pick([-1, 1]) * 5, y = between(6, 16), climb = between(-3, 3), gap = speedAt(s) * 0.45;
    for (let i = 0; i < 3; i++) addRing(s + i * gap, clamp(u + (i - 1) * turn, -room, room), y + (i - 1) * climb);
    return gap * 2;
  },
  dock(s) {
    const u = between(-0.5, 0.5) * width(s);
    const dock = add("dock", parts.dock, s, u, 0);
    dock.body.rotation.y = u > 0 ? 0 : Math.PI; // hut on the side nearest the bank
    dock.flag = mesh(parts.flag);
    dock.flag.position.set(7.4, 2.6, 2);
    dock.beam = new THREE.Mesh(beamShape, beamMaterial);
    dock.beam.position.y = 15;
    dock.body.add(dock.flag, dock.beam);
    return 0;
  },
  rock(s) {
    const far = width(s) - 4, tall = Math.random() < 0.6 ? 0 : 1, y = between(5, 13);
    const one = (u) => { const r = rocks[tall]; add("rock", r.geometry, s, u, 0, { top: r.height, r: 3.3 }).body.rotation.y = Math.random() * TAU; };
    if (s > 1500 && Math.random() < 0.6) { // two rocks with a gap between them
      const gap = between(-0.3, 0.3) * far;
      one(gap - 9.5); one(gap + 9.5);
      addRing(s, gap, y);
    } else {
      const side = pick([-1, 1]), u = side * between(0, 0.35) * far;
      one(u);
      addRing(s, clamp(u - side * between(9, 12), -far, far), y);
    }
    return 0;
  },
  bridge(s) {
    const y = between(7.5, 10.5), under = Math.random() < 0.55;
    add("bridge", parts.bridge, s, 0, y);
    addRing(s, between(-0.6, 0.6) * (width(s) - 5), under ? y - 4.6 : y + 6);
    return 0;
  },
  balloon(s) {
    const far = width(s) - 4, side = pick([-1, 1]), u = side * between(0.1, 0.5) * far;
    const sway = s > 1800 ? 3 : 0;
    add("balloon", pick(balloons), s, u, 14, { home: 14, sway: Math.random() * TAU, reach: sway, home2: u });
    addRing(s, clamp(u - side * between(11, 13), -far, far), between(6, 15));
    return 0;
  },
};
const beamShape = new THREE.CylinderGeometry(1.1, 5.4, 30, 16, 1, true);
const beamMaterial = new THREE.MeshBasicMaterial({ color: "#7dffdf", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

function refill() {
  while (run.next < run.s + 300) {
    if (!run.plan.length) {
      // Two docks in every set of seven; shuffled, with a dock never right after a dock.
      const set = ["rings", "rock", "bridge", "balloon", pick(["rock", "bridge", "balloon"])].sort(() => Math.random() - 0.5);
      set.splice(2, 0, "dock");
      set.push("dock");
      run.plan = set;
    }
    run.next += patterns[run.plan.shift()](run.next);
    run.next += speedAt(run.next) * mix(1.6, 1.15, smooth(0, 4000, run.next));
  }
}

/* ---------- mail ---------- */
// Where a parcel dropped now would land.
function landing() {
  const time = (Math.sqrt(4 + 2 * GRAVITY * Math.max(run.y - 1.6, 0.05)) - 2) / GRAVITY;
  return { time, s: run.s + run.speed * 0.8 * time, u: clamp(run.u, -width(run.s) + 1, width(run.s) - 1) };
}
const dockAt = (s, u) => things.find((t) => t.type === "dock" && !t.done && Math.hypot(t.s - s, t.u - u) < DOCK);

function drop() {
  if (run.wait > 0) return;
  run.wait = 0.45;
  const spot = landing(), body = new THREE.Group();
  body.add(mesh(parts.parcel));
  scene.add(body);
  parcels.push({ body, s: run.s, u: spot.u, y: run.y - 1, vs: run.speed * 0.8, vy: -2, left: spot.time, spot });
  tone(720, 0.35, "sine", 0.05, 260);
}
function land(p) {
  const x = middle(p.spot.s) + p.spot.u, z = -p.spot.s, dock = dockAt(p.spot.s, p.spot.u);
  scene.remove(p.body);
  if (!dock) {
    puff(14, x, 0.3, z, ["#ffffff", "#c9f4ee"], { force: 5, up: 9 });
    tone(190, 0.18, "triangle", 0.09, 80);
    return;
  }
  dock.done = true;
  dock.beam.visible = false;
  p.body.position.set(x, 1.15, z); // the parcel stays on the dock
  dock.body.attach(p.body);
  puff(34, x, 2, z, ["#37d6b0", "#ffd04a", "#ffffff", RED], { force: 11, up: 15, size: 1.3, forward: run.speed * 0.4, life: 1.3 });
  if (state !== "play") return;
  const centre = Math.hypot(dock.s - p.spot.s, dock.u - p.spot.u) < CENTRE, points = centre ? 5 : 3;
  run.delivered++;
  run.score += points;
  run.streak++;
  let text = centre ? `Bullseye +${points}` : `Delivered +${points}`;
  if (run.streak === STREAK) {
    run.streak = 0;
    if (run.lives < LIVES) { run.lives++; text += ", plane repaired"; }
    else { run.score += 5; text += ", streak +5"; }
    tone(1046, 0.5, "triangle", 0.1, 1046, 0.3);
  }
  [523, 659, 784].forEach((f, i) => tone(f, 0.3, "triangle", 0.11, f, i * 0.08));
  pop(text);
  hud();
}

/* ---------- each frame ---------- */
const input = { keys: new Set(), finger: null };
const LEFT = ["KeyA", "ArrowLeft"], RIGHT = ["KeyD", "ArrowRight"], UP = ["KeyW", "ArrowUp"], DOWN = ["KeyS", "ArrowDown"];
const held = (codes) => codes.some((c) => input.keys.has(c));

// The title screen flies itself: head for the next ring or dock.
function autopilot() {
  const goal = things.find((t) => (t.type === "ring" || (t.type === "dock" && !t.done)) && t.s > run.s + 1);
  if (goal) { run.aimU = goal.u; run.aimY = goal.type === "ring" ? goal.y : 10; }
  const spot = landing(), dock = dockAt(spot.s, spot.u);
  if (dock && spot.s > dock.s - 1.5 && !parcels.length) drop();
}

function fly(dt) {
  if (state === "title") autopilot();
  const side = held(RIGHT) - held(LEFT), lift = held(UP) - held(DOWN);
  if (side || input.side) run.aimU = side ? run.u + side * 7 : run.u;
  if (lift || input.lift) run.aimY = lift ? run.y + lift * 6 : run.y;
  input.side = side; input.lift = lift;
  const far = width(run.s) - 2.4;
  run.aimU = clamp(run.aimU, -far, far);
  run.aimY = clamp(run.aimY, FLOOR, CEILING);

  const quick = 25 + (run.speed - 28) * 0.4, ease = 1 - Math.exp(-dt * 11);
  run.vu += (clamp((run.aimU - run.u) * 5.5, -quick, quick) - run.vu) * ease;
  run.vy += (clamp((run.aimY - run.y) * 5.5, -quick * 0.8, quick * 0.8) - run.vy) * ease;
  run.u = clamp(run.u + run.vu * dt, -far, far);
  run.y = clamp(run.y + run.vy * dt, FLOOR, CEILING);
  run.speed = speedAt(run.s);
  const before = run.s;
  run.s += run.speed * dt;
  run.wait -= dt;
  run.safe -= dt;
  if (run.y < 2.6 && Math.random() < dt * 40) puff(1, middle(run.s) + run.u + pick([-0.8, 0.8]), 0.2, -run.s + 1, ["#ffffff"], { force: 2, up: 5, forward: run.speed * 0.5, life: 0.6 });

  for (const t of things) {
    const ds = t.s - run.s, du = t.u - run.u, dy = t.y - run.y;
    if (t.type === "ring") {
      if (t.s > before && t.s <= run.s) {
        if (Math.hypot(du, dy) < 3.9) ringHit(t);
        else run.ringRow = 0;
      }
    } else if (t.type === "dock") {
      if (state === "play" && !t.seen && ds < 80) {
        t.seen = true;
        if (run.docks++ < 2) toast(TOUCH ? "Tap Drop when the white circle is on the dock" : "Press Space or click when the white circle is on the dock", 3);
      }
      if (!t.done && !t.missed && ds < -4 && state === "play" && !parcels.some((p) => dockAt(p.spot.s, p.spot.u) === t)) {
        t.missed = true;
        if (run.streak) { run.streak = 0; hud(); }
      }
    } else if (state === "play" && run.safe <= 0 && (
      (t.type === "rock" && Math.hypot(ds, du) < t.r + 0.9 && run.y < t.top + 0.5) ||
      (t.type === "bridge" && Math.abs(ds) < 1.8 && dy < 1.1 && dy > -2) ||
      (t.type === "balloon" && (Math.hypot(ds, du, dy) < 4.8 || (Math.hypot(ds, du) < 1.7 && dy > 4 && dy < 7.8))))) crash();
    if (state !== "play" && state !== "title") return;
  }
}

function ringHit(t) {
  t.got = 0.001;
  if (state !== "play") return;
  run.rings++;
  run.score++;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16];
  tone(440 * 2 ** (scale[Math.min(run.ringRow++, 7)] / 12), 0.25, "triangle", 0.12);
  puff(10, t.body.position.x, t.y, -t.s, ["#ffd04a", "#fff3c4"], { force: 7, up: 6, forward: run.speed * 0.8, life: 0.7 });
  hud();
}

function crash() {
  run.lives--;
  run.safe = 2.2;
  run.streak = 0;
  run.shake = CALM.matches ? 0 : 1;
  tone(150, 0.4, "sawtooth", 0.14, 45);
  puff(26, middle(run.s) + run.u, run.y, -run.s, ["#5b4a4a", "#e2814a", CREAM], { force: 9, up: 8, forward: run.speed * 0.7 });
  hud();
  if (run.lives > 0) return pop(run.lives === 1 ? "Last life" : "Watch out");
  state = "falling";
  tone(420, 1.1, "sine", 0.07, 90);
}

function fall(dt) {
  run.vy -= 22 * dt;
  run.speed *= Math.exp(-dt * 0.8);
  run.s += run.speed * dt;
  run.y += run.vy * dt;
  run.end += dt;
  if (Math.random() < dt * 45) puff(1, middle(run.s) + run.u, run.y + 0.5, -run.s, ["#5b4a4a", "#7c6a68"], { force: 1, up: 3, size: 2.4, fall: -2 });
  if (run.y < 0 && !run.shown) {
    run.shown = true;
    run.speed *= 0.3;
    puff(50, middle(run.s) + run.u, 0.4, -run.s, ["#ffffff", "#c9f4ee"], { force: 9, up: 16, size: 1.6 });
    tone(120, 0.5, "triangle", 0.2, 40);
  }
  if (run.end > 2) finish();
}
function finish() {
  state = "over";
  const record = run.score > best;
  if (record) { best = run.score; write(BEST_KEY, best); }
  parent.postMessage({ type: "devneon:score", score: run.score }, location.origin); // for the high score board
  const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  openMenu(record ? `New best: ${run.score}` : `Score: ${run.score}`,
    `You flew ${(run.s / 1000).toFixed(1)} km, delivered ${count(run.delivered, "parcel")} and went through ${count(run.rings, "ring")}.${record ? "" : ` Your best score is ${best}.`}`, "Fly again");
}

function animate(dt) {
  const s = run.s, x = middle(s) + run.u;
  plane.position.set(x, run.y, -s);
  const down = state === "falling" || state === "over";
  plane.rotation.set(clamp(run.vy * 0.022, -0.8, 0.5), -Math.atan(slope(s)) * 0.8 - run.vu * 0.008, down ? run.end * 5 : -run.vu * 0.032 + Math.sin(clock * 2) * 0.03);
  plane.visible = !(run.shown && down) && !(run.safe > 0 && state === "play" && Math.floor(clock * 12) % 2);
  prop.rotation.z += dt * 32;
  scarf.rotation.set(Math.sin(clock * 11) * 0.2, Math.sin(clock * 14) * 0.35, 0);

  const spot = landing(), ready = Boolean(dockAt(spot.s, spot.u)), color = ready ? "#00b884" : "#ffffff";
  const on = things.some((t) => t.type === "dock" && !t.done && Math.abs(t.s - spot.s) < DOCK + 3);
  for (const m of [marker, markerDot]) {
    m.visible = state === "play";
    m.position.set(middle(spot.s) + spot.u, on ? 1.05 : 0.2, -spot.s);
    m.material.color.set(color);
    m.scale.setScalar(ready ? 1.35 : 1);
  }
  shade.visible = plane.visible && !down;
  shade.position.set(x, 0.12, -s);
  shade.scale.setScalar(0.85 - run.y * 0.02);

  for (const p of parcels) {
    p.left -= dt;
    p.s += p.vs * dt;
    p.y += p.vy * dt - 0.5 * GRAVITY * dt * dt;
    p.vy -= GRAVITY * dt;
    p.body.position.set(middle(p.s) + p.u, Math.max(p.y, 0.8), -p.s);
    p.body.rotation.x -= dt * 4;
    if (p.left <= 0) land(p);
  }
  parcels = parcels.filter((p) => p.left > 0);

  for (const t of things) {
    if (t.type === "ring") {
      if (t.got) { t.got += dt * 4; t.body.scale.setScalar(1 + t.got * 0.7); t.body.visible = t.got < 1; }
      else t.body.children[0].rotation.z += dt * 0.8;
    } else if (t.type === "balloon") {
      t.y = t.home + Math.sin(clock * 0.9 + t.sway) * 3;
      t.u = t.home2 + Math.sin(clock * 0.7 + t.sway) * t.reach;
      t.body.position.set(middle(t.s) + t.u, t.y, -t.s);
    } else if (t.type === "dock") {
      t.body.position.y = Math.sin(clock * 1.5 + t.s) * 0.08;
      t.flag.position.y += ((t.done ? 5.4 : 2.6) - t.flag.position.y) * Math.min(1, dt * 5);
      t.flag.rotation.y = Math.sin(clock * 5 + t.s) * 0.25;
    }
  }
  // Hide what has just been passed, so it never blocks the camera.
  for (const t of things) if (t.type !== "dock" && t.s < s - 4.5) t.body.visible = false;
  things = things.filter((t) => { if (t.s > s - 25) return true; scene.remove(t.body); return false; });
  for (const c of clouds) {
    const d = c.userData, gap = ((d.z - s * 0.4) % 420 + 420) % 420;
    c.position.set(x * 0.8 + d.x, d.y, -s - gap - 60);
  }
  moveBits(dt);
}

const tint = new THREE.Color(), sunset = new THREE.Color();
function lighting() {
  const t = run.s / TIME_LENGTH, a = TIMES[Math.floor(t) % 4], b = TIMES[(Math.floor(t) + 1) % 4], f = smooth(0.55, 1, t % 1);
  const night = (a === TIMES[3] ? 1 - f : 0) + (b === TIMES[3] ? f : 0);
  // The sky and fog are drawn straight to the screen, so their colours are used as written.
  for (const k of ["top", "low", "glow"]) sky.material.uniforms[k].value.lerpColors(a[k], b[k], f).convertLinearToSRGB();
  sky.material.uniforms.stars.value = night;
  scene.fog.color.lerpColors(a.low, b.low, f);
  sun.color.lerpColors(a.sun, b.sun, f);
  sun.intensity = mix(a.power, b.power, f);
  hemi.intensity = mix(a.fill, b.fill, f);
  hemi.color.lerpColors(a.top, b.top, f).lerp(tint.set("#ffffff"), 0.55);
  hemi.groundColor.set("#b8765a").lerp(sunset.set("#4a4f8c"), night * 0.7);
  waterMaterial.color.lerpColors(a.water, b.water, f);
  bright.emissiveIntensity = 0.5 + night * 0.4;
  for (const c of clouds) c.material.color.lerpColors(a.glow, b.glow, f).lerp(scene.fog.color, 0.35 + night * 0.4);
  const z = -Math.round((run.s + 45) / 4) * 4, x = Math.round(middle(run.s + 45) / 4) * 4;
  sun.position.set(x - 45, 95, z + 42);
  sun.target.position.set(x, 0, z);
}

const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeGoal = new THREE.Vector3();
function moveCamera(dt) {
  const tall = innerHeight > innerWidth, back = tall ? 15 : 11.5, s = run.s;
  if (state === "title") { // slow swing beside the plane
    const a = Math.sin(clock * 0.25) * 0.5 + 0.55, cs = s - Math.cos(a) * 11, limit = width(cs) - 1.5;
    eyeGoal.set(middle(cs) + clamp(run.u + Math.sin(a) * (tall ? 4 : 9), -limit, limit), clamp(run.y + 2.2, 3, 30), -cs);
    look.set(middle(s + 9) + run.u * 0.8, run.y - (tall ? 3 : 1.6), -s - 9);
  } else {
    const y = Math.max(run.y, 1);
    eyeGoal.set(middle(s - back) + run.u * 0.84, y * 0.82 + 4.9, -s + back);
    look.set(mix(middle(s), middle(s + 26), 0.8) + run.u * 0.7, y * 0.72 + 0.6, -s - 26);
  }
  eye.copy(eyeGoal);
  if (run.shake > 0) {
    run.shake -= dt * 1.8;
    eye.x += Math.sin(clock * 71) * run.shake * 0.7;
    eye.y += Math.sin(clock * 83) * run.shake * 0.5;
  }
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.rotateZ(state === "play" && !CALM.matches ? -run.vu * 0.004 : 0);
  sky.position.copy(eye);
  water.position.set(eye.x, 0, eye.z - 190);
}

function tick(dt) {
  clock += dt;
  ripple.value = clock;
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $("toast").classList.remove("on");
  if (state === "falling") fall(dt);
  else if (state !== "over") fly(dt);
  updateWalls(false);
  refill();
  animate(dt);
  lighting();
  moveCamera(dt);
  engineSound();
}

let last = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(now - last, 0) / 1000;
  last = now;
  if (window.GameAds?.waiting) return; // paused during an ad
  tick(Math.min(real, 0.05));
  renderer.render(scene, camera);

  // Slow device: lower the resolution first, then turn shadows off.
  if (document.hidden || real > 0.5) return;
  slow += real;
  if (++frames < 70) return;
  if (slow / frames > 0.03) {
    if (pixelRatio > 0.8) { pixelRatio = Math.max(0.75, pixelRatio - 0.3); resize(); }
    else if (sun.castShadow) sun.castShadow = false;
  }
  slow = frames = 0;
}
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 74 : 60;
  camera.updateProjectionMatrix();
}

/* ---------- text on screen ---------- */
let toastLeft = 0;
function toast(text, seconds) { $("toast").textContent = text; $("toast").classList.add("on"); toastLeft = seconds; }
function pop(text) {
  const p = $("pop");
  p.textContent = text;
  p.classList.remove("on");
  void p.offsetWidth; // restarts the animation
  p.classList.add("on");
}
const pips = (total, full, on, off) => Array.from({ length: total }, (_, i) => `<i class="${i < full ? on : off}"></i>`).join("");
function hud() {
  $("score").textContent = run.score;
  $("best").textContent = `Best ${best}`;
  $("lives").innerHTML = pips(LIVES, run.lives, "", "gone");
  $("lives").setAttribute("aria-label", `${run.lives} of ${LIVES} lives`);
  $("streak").innerHTML = pips(STREAK, run.streak, "on", "");
  $("streak").setAttribute("aria-label", `${run.streak} of ${STREAK} deliveries in a row`);
}

function openMenu(title, text, button) {
  $("menuTitle").textContent = title;
  $("menuText").textContent = text;
  $("play").textContent = button;
  $("menu").hidden = false;
  $("hud").hidden = $("drop").hidden = true;
  openedAt = performance.now();
}
let openedAt = -1000;
function begin() {
  if (performance.now() - openedAt < 450 || window.GameAds?.waiting) return; // a late tap does not skip the result
  startAudio();
  const go = () => {
    newRun();
    state = "play";
    input.keys.clear();
    input.finger = null;
    toastLeft = 0;
    $("toast").classList.remove("on");
    $("menu").hidden = true;
    $("hud").hidden = false;
    $("drop").hidden = !TOUCH;
    toast(TOUCH ? "Drag to steer through the rings" : "Steer through the rings with the mouse or arrow keys", 3);
  };
  // After a finished run is a natural break for an ad. Never on the first start.
  if (state === "over" && window.GameAds) window.GameAds.between("canyon-post", go);
  else go();
}
$("play").addEventListener("click", () => { $("play").blur(); begin(); });
$("mute").addEventListener("click", () => { setMuted(!muted); $("mute").blur(); });

/* ---------- controls ---------- */
const STEER = [...LEFT, ...RIGHT, ...UP, ...DOWN];
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
  if (e.target instanceof HTMLButtonElement && (e.code === "Space" || e.code === "Enter")) return; // let the button work
  if (STEER.includes(e.code)) { e.preventDefault(); input.keys.add(e.code); }
  else if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault();
    if (e.repeat) return;
    if (state === "play") drop();
    else if (!$("menu").hidden) begin();
  }
});
addEventListener("keyup", (e) => input.keys.delete(e.code));
addEventListener("blur", () => { input.keys.clear(); input.finger = null; });
addEventListener("resize", resize);
addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerdown", (e) => {
  window.focus();
  if (state !== "play") return;
  if (e.pointerType === "mouse") return drop();
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  if (!input.finger) input.finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
canvas.addEventListener("pointermove", (e) => {
  if (state !== "play") return;
  if (e.pointerType === "mouse") { // the plane flies to the pointer
    run.aimU = ((e.clientX / innerWidth) * 2 - 1) * 1.35 * width(run.s);
    run.aimY = mix(CEILING + 2, FLOOR - 2, clamp((e.clientY / innerHeight - 0.12) / 0.76, 0, 1));
  } else if (input.finger?.id === e.pointerId) { // the plane follows how far the finger moves
    const f = input.finger, scale = 46 / Math.min(innerWidth, 480);
    run.aimU += (e.clientX - f.x) * scale;
    run.aimY -= (e.clientY - f.y) * scale;
    f.x = e.clientX; f.y = e.clientY;
  }
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => { if (input.finger?.id === e.pointerId) input.finger = null; });
$("drop").addEventListener("pointerdown", (e) => { e.preventDefault(); $("drop").classList.add("down"); if (state === "play") drop(); });
for (const type of ["pointerup", "pointercancel", "pointerleave"]) $("drop").addEventListener(type, () => $("drop").classList.remove("down"));

/* ---------- start ---------- */
$("controls").textContent = TOUCH ? "Drag anywhere to steer. Tap Drop to deliver." : "Steer: mouse, arrows or W A S D. Drop mail: Space or click.";
setMuted(muted);
resize();
newRun();
$("play").disabled = false;
$("play").textContent = "Play";
requestAnimationFrame((t) => { last = t; frame(t); });
