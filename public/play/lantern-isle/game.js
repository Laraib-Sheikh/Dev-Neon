// Lantern Isle — a small 3D island adventure by Dev Neon.
// Gather, build bridges, and light the old lighthouse. Uses three.js (MIT licence).
import * as THREE from "../shared/three.min.js";

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const TOUCH = matchMedia("(pointer: coarse)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Same numbers every time, so everyone gets the same (tested) island.
let seed = 20261222;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (a, b) => a + rand() * (b - a);

/* ---------- saving ---------- */
const SAVE_KEY = "lantern-isle:save", MUTE_KEY = "devneon-games:muted";
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* play on without saving */ } };

/* ---------- land ---------- */
const ISLANDS = [{ x: 0, z: 0, r: 30 }, { x: 57, z: 9, r: 18 }, { x: 7, z: -60, r: 18 }];
const HILL = { x: -16, z: -9 };
const WADE = -0.5; // deepest water you can walk in

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(0, 1, x - ix), fz = smooth(0, 1, z - iz);
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), fx), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx), fz);
}
// 1 in the middle of an island, 0 at its shore, negative at sea.
function inland(i, x, z) {
  const o = ISLANDS[i], a = Math.atan2(z - o.z, x - o.x);
  const r = o.r * (1 + 0.1 * Math.sin(3 * a + 1 + i * 2) + 0.05 * Math.sin(5 * a + i));
  return 1 - Math.hypot(x - o.x, z - o.z) / r;
}
function rawHeight(x, z) {
  let h = -5;
  for (let i = 0; i < 3; i++) {
    const e = inland(i, x, z);
    let v = e < 0 ? e * 11 : 0.9 * smooth(0, 0.2, e) + 1.2 * smooth(0.16, 0.34, e);
    if (e > 0.25) v += (noise(x * 0.12, z * 0.12) * 1.5 - 0.4) * smooth(0.25, 0.5, e);
    if (i === 0) v += 5 * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / 70) * smooth(0.1, 0.35, e);
    if (i === 2) v += 3 * smooth(0.35, 0.9, e);
    h = Math.max(h, v);
  }
  return h;
}

// A bridge runs from the main island to island `to`, between the last and first high ground.
function planBridge(to) {
  const b = ISLANDS[to], len = Math.hypot(b.x, b.z), dx = b.x / len, dz = b.z / len;
  let s0 = 0, s1 = len;
  while (rawHeight(dx * s0, dz * s0) > 1.35) s0 += 0.25;
  while (rawHeight(dx * s1, dz * s1) > 1.35) s1 -= 0.25;
  s0 -= 0.5; s1 += 0.5;
  const at = (s) => ({ x: dx * s, z: dz * s });
  return { dx, dz, s0, s1, len: s1 - s0, y0: rawHeight(dx * s0, dz * s0) + 0.08, y1: rawHeight(dx * s1, dz * s1) + 0.08, at, built: false };
}
const BRIDGES = { 1: planBridge(1), 2: planBridge(2) };
const HALF = 1.5; // half a bridge's width

const pads = {
  camp: { x: 5, z: 8, r: 2.2 },
  east: { ...BRIDGES[1].at(BRIDGES[1].s0 - 2.6), r: 2 },
  shop: { x: 9, z: -7, r: 3.2 },
  north: { ...BRIDGES[2].at(BRIDGES[2].s0 - 2.6), r: 2 },
  light: { x: HILL.x, z: HILL.z, r: 3.6 },
};
for (const p of Object.values(pads)) p.y = rawHeight(p.x, p.z);

function height(x, z) {
  let h = rawHeight(x, z);
  for (const p of Object.values(pads)) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 3) h = mix(p.y, h, smooth(p.r, p.r + 3, d));
  }
  return h;
}
const along = (b, x, z) => ({ s: x * b.dx + z * b.dz - b.s0, side: x * -b.dz + z * b.dx });
const deckHeight = (b, s) => mix(b.y0, b.y1, s / b.len) + Math.sin((s / b.len) * Math.PI) * 1.1;
// Only counts when you are up on the bridge. Below it you can walk along the beach,
// except near the ends, where there is no room for your head.
function onDeck(x, z, y = player.y) {
  for (const k of [1, 2]) {
    const b = BRIDGES[k];
    if (!b.built) continue;
    const { s, side } = along(b, x, z);
    if (s <= 0 || s >= b.len || Math.abs(side) >= HALF) continue;
    const top = deckHeight(b, s);
    if (y > top - 0.9 || top - height(x, z) < 2) return { k, y: top };
  }
  return null;
}
const ground = (x, z, y) => Math.max(height(x, z), onDeck(x, z, y)?.y ?? -9);

/* ---------- renderer ---------- */
const canvas = $("view");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (error) {
  $("menuText").textContent = "This game needs 3D graphics (WebGL), which your browser has turned off or does not support.";
  $("play").hidden = true;
  throw error;
}
let pixelRatio = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe3e6, 55, 190);
const camera = new THREE.PerspectiveCamera(55, 1, 0.2, 600);

const hemi = new THREE.HemisphereLight(0xcfeeff, 0x6b7a4a, 1.6);
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.05;
scene.add(hemi, sun, sun.target);

/* ---------- low-poly building blocks ---------- */
const painted = new THREE.MeshLambertMaterial({ vertexColors: true });
const ghost = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false });
const glowing = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1fae8a, emissiveIntensity: 0.55 });

// Joins simple shapes into one flat-shaded mesh. Each part: [geometry, colour, position, rotation, scale].
function merge(parts) {
  const pos = [], col = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(r[0], r[1], r[2], r[3] || "XYZ")), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    g.applyMatrix4(m);
    const a = g.attributes.position.array;
    c.set(color);
    for (let i = 0; i < a.length; i++) pos.push(a[i]);
    for (let i = 0; i < a.length; i += 9) {
      const k = 0.94 + rand() * 0.12; // slight difference per face
      for (let j = 0; j < 3; j++) col.push(c.r * k, c.g * k, c.b * k);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.computeVertexNormals();
  return out;
}
function solid(geo, material = painted) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tube = (top, bottom, h, n = 7) => new THREE.CylinderGeometry(top, bottom, h, n);
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
const rock = (r) => {
  const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position, ox = rand() * 50;
  for (let i = 0; i < a.count; i++) {
    const k = 0.78 + 0.4 * noise(a.getX(i) * 1.7 + ox, a.getY(i) * 1.7 + a.getZ(i) * 2.3);
    a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * 0.85, a.getZ(i) * k);
  }
  return g;
};

/* ---------- terrain ---------- */
const MAP = { x: 20, z: -22, size: 136 };
{
  const n = TOUCH ? 110 : 136, geo = new THREE.PlaneGeometry(MAP.size, MAP.size, n, n).rotateX(-Math.PI / 2).toNonIndexed();
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const jitter = (x, z) => [(hash(x, z) - 0.5) * 0.45, (hash(z, x + 9) - 0.5) * 0.45];
  for (let i = 0; i < p.count; i++) {
    const x0 = p.getX(i), z0 = p.getZ(i), [jx, jz] = jitter(x0, z0), x = x0 + jx + MAP.x, z = z0 + jz + MAP.z;
    p.setXYZ(i, x, height(x, z), z);
  }
  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const v = noise(x * 0.3, z * 0.3), east = inland(1, x, z) > -0.4, north = inland(2, x, z) > -0.4;
    if (y < 1.05 + v * 0.25) c.set(north ? "#b9b2a8" : "#f0d9a0").multiplyScalar(y < 0.1 ? 0.82 : 1);
    else if (normal.getY(i) < 0.8) c.set(north ? "#6f7886" : "#9a8f7c");
    else if (north) c.set("#5d8f7b").lerp(new THREE.Color("#7f8b94"), smooth(3.6, 5, y));
    else c.set(east ? "#a9bb55" : "#6fb04a").lerp(new THREE.Color(east ? "#c4b45a" : "#4f9843"), v);
    c.multiplyScalar(0.95 + hash(x, z) * 0.1);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const land = new THREE.Mesh(geo, painted);
  land.receiveShadow = true;
  scene.add(land);
}

/* ---------- sea ---------- */
const waterUniforms = {
  time: { value: 0 }, depthMap: { value: null }, light: { value: 1 },
  fogColor: { value: scene.fog.color }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() },
  map: { value: new THREE.Vector3(MAP.x, MAP.z, MAP.size) },
};
{
  const n = 256, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const h = height(MAP.x + (i / (n - 1) - 0.5) * MAP.size, MAP.z + (j / (n - 1) - 0.5) * MAP.size);
    data[(j * n + i) * 4] = clamp(((h + 5) / 7) * 255, 0, 255);
    data[(j * n + i) * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  waterUniforms.depthMap.value = tex;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `
      uniform float time, light; uniform sampler2D depthMap; uniform vec3 fogColor, sunDir, sunColor, map; varying vec3 w;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float waves(vec2 p){ return n2(p*0.35 + time*0.35) * 0.6 + n2(p*0.9 - time*0.5) * 0.3 + n2(p*2.3 + time*0.7) * 0.1; }
      void main(){
        vec2 uv = (w.xz - map.xy) / map.z + 0.5;
        float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float bed = mix(-5.0, texture2D(depthMap, clamp(uv, 0.0, 1.0)).r * 7.0 - 5.0, inside), depth = max(-bed, 0.0);
        float a = waves(w.xz), e = 0.25;
        vec3 n = normalize(vec3(a - waves(w.xz + vec2(e, 0.0)), 0.55, a - waves(w.xz + vec2(0.0, e))));
        vec3 view = normalize(cameraPosition - w);
        float dist = length(cameraPosition - w), calm = exp(-dist * 0.012);
        n = normalize(mix(vec3(0,1,0), n, calm));
        vec3 col = mix(vec3(0.10, 0.62, 0.60), vec3(0.015, 0.17, 0.30), smoothstep(0.1, 3.6, depth));
        col += (a - 0.5) * 0.08 * calm;
        float fres = pow(1.0 - max(dot(n, view), 0.0), 4.0);
        col = mix(col * light, fogColor, 0.05 + fres * 0.55);
        col += sunColor * pow(max(dot(n, normalize(sunDir + view)), 0.0), 220.0) * 1.6;
        float shore = depth + (n2(w.xz * 1.3 + time * 0.3) - 0.5) * 0.35 + sin(time * 0.9 + w.x * 0.15 + w.z * 0.1) * 0.12;
        float foam = smoothstep(0.34, 0.2, shore) + smoothstep(0.07, 0.0, abs(shore - 0.75)) * 0.5;
        col = mix(col, vec3(0.95, 1.0, 0.98) * light, clamp(foam, 0.0, 1.0) * 0.85);
        col = mix(col, fogColor, smoothstep(55.0, 190.0, dist));
        gl_FragColor = vec4(col, clamp(mix(0.5, 0.97, smoothstep(0.0, 1.8, depth)) + foam * 0.4, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sea);
}

/* ---------- sky ---------- */
const skyUniforms = { top: { value: new THREE.Color() }, low: { value: scene.fog.color }, sunDir: waterUniforms.sunDir, sunColor: waterUniforms.sunColor, night: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false,
  vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform vec3 top, low, sunDir, sunColor; uniform float night; varying vec3 d;
    float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main(){
      vec3 n = normalize(d);
      vec3 c = mix(low, top, smoothstep(0.0, 0.42, n.y));
      float s = max(dot(n, sunDir), 0.0);
      c += sunColor * (smoothstep(0.9988, 0.9993, s) * 2.0 + pow(s, 60.0) * 0.3);
      vec3 cell = floor(n * 240.0);
      c += step(0.998, h3(cell)) * night * smoothstep(0.05, 0.3, n.y) * h3(cell + 7.0);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.renderOrder = -1;
sky.frustumCulled = false;
scene.add(sky);

const clouds = [];
for (let i = 0; i < 12; i++) {
  const parts = [];
  for (let k = 0; k < 5; k++) parts.push([ball(between(3, 6)), "#ffffff", [k * 5 - 10 + between(-1, 1), between(-0.6, 1.4), between(-3, 3)], [0, 0, 0], [1, 0.55, 0.9]]);
  const cloud = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0xb8cce0, emissiveIntensity: 0.4, transparent: true, opacity: 0.93 }));
  cloud.position.set(between(-170, 190), between(38, 58), between(-190, 150));
  cloud.scale.setScalar(between(0.7, 1.4));
  clouds.push(cloud);
  scene.add(cloud);
}

/* ---------- things to gather ---------- */
const trunk = "#8a5a35";
const shapes = {
  oak: () => merge([
    [tube(0.2, 0.34, 2.2), trunk, [0, 1.1, 0]],
    [ball(1.45), "#4f9a3f", [0, 3, 0], [0, rand() * 6, 0], [1, 0.85, 1]],
    [ball(1), "#63ad46", [0.85, 2.6, 0.35], [1, rand() * 6, 0], [1, 0.8, 1]],
    [ball(0.95), "#458c3b", [-0.75, 2.7, -0.4], [2, rand() * 6, 0], [1, 0.8, 1]],
  ]),
  palm: () => {
    const parts = [], leaf = cone(0.42, 2.5, 4).translate(0, 1.25, 0);
    for (let i = 0; i < 5; i++) parts.push([tube(0.17, 0.23, 0.95, 6), i % 2 ? "#a87b4c" : "#97693c", [0.05 * i * i, 0.45 + i * 0.85, 0], [0, 0, -0.1 * i]]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; parts.push([leaf, i % 2 ? "#5fae47" : "#4c9b41", [0.85, 4.25, 0], [0, a, -Math.PI / 2 - (i % 2 ? 0.55 : 0.2), "YXZ"], [0.2, 1, 1.25]]); }
    for (const [x, z] of [[0.7, 0.2], [1.05, 0.12], [0.85, -0.2]]) parts.push([ball(0.19, 0), "#6b4423", [x, 4.02, z]]);
    return merge(parts);
  },
  pine: () => merge([
    [tube(0.16, 0.28, 1.4), "#6e4a30", [0, 0.7, 0]],
    [cone(1.35, 1.9, 8), "#2f6f5c", [0, 1.9, 0]], [cone(1.05, 1.7, 8), "#377d64", [0, 2.95, 0], [0, 0.4, 0]], [cone(0.7, 1.5, 8), "#438c6d", [0, 3.95, 0], [0, 0.8, 0]],
  ]),
  rock: () => merge([[rock(1.05), "#98a3a8", [0, 0.45, 0]], [rock(0.6), "#aab4b7", [0.9, 0.25, 0.3]], [rock(0.45), "#87939a", [-0.75, 0.2, 0.5]]]),
  crystal: () => merge([
    [rock(0.7), "#5a6472", [0, 0.1, 0], [0, 0, 0], [1.2, 0.5, 1.2]],
    ...[[0, 0, 0, 1.25], [0.45, 0.35, 0.5, 0.8], [-0.4, 0.3, -0.45, 0.85], [0.05, -0.45, 0.15, 0.65]].map(([x, z, tilt, s]) =>
      [new THREE.OctahedronGeometry(0.42), "#59f5cb", [x, 0.75 * s + 0.15, z], [tilt * 0.6, rand() * 3, -tilt], [s, s * 2, s]]),
  ]),
};
const KINDS = {
  oak: { gives: "wood", amount: 3, hits: 3, r: 0.5, verb: "Chop" },
  palm: { gives: "wood", amount: 3, hits: 3, r: 0.45, verb: "Chop" },
  pine: { gives: "wood", amount: 3, hits: 3, r: 0.5, verb: "Chop" },
  rock: { gives: "stone", amount: 3, hits: 4, r: 1.15, verb: "Mine" },
  crystal: { gives: "crystal", amount: 2, hits: 4, r: 0.85, verb: "Mine" },
};
const NAMES = { wood: "Wood", stone: "Stone", crystal: "Crystal" };
const nodes = [];

function clearOf(x, z, room) {
  if (Object.values(pads).some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 1.4 + room)) return false;
  for (const k of [1, 2]) { const b = BRIDGES[k], { s, side } = along(b, x, z); if (s > -9 && s < b.len + 6 && Math.abs(side) < 2.4 + room) return false; }
  return true;
}
function scatter(kind, island, count, low, high) {
  const o = ISLANDS[island], variants = [0, 1, 2].map(() => shapes[kind]());
  for (let k = 0, made = 0; k < 900 && made < count; k++) {
    const a = rand() * TAU, d = Math.sqrt(rand()) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, y = height(x, z);
    if (y < low || y > high || !clearOf(x, z, KINDS[kind].r) || nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.9)) continue;
    if (Math.hypot(x, z - 3) < 3) continue; // starting place
    const mesh = solid(variants[made % 3], kind === "crystal" ? glowing : painted), size = between(0.85, 1.2);
    mesh.position.set(x, y - 0.06, z);
    mesh.rotation.y = rand() * TAU;
    mesh.scale.setScalar(size);
    scene.add(mesh);
    nodes.push({ kind, island, x, z, y, mesh, size, ...KINDS[kind], left: KINDS[kind].hits, alive: true, back: 0, shake: 0, fall: 0, fallDir: 0 });
    made++;
  }
}
scatter("palm", 0, 11, 0.75, 1.5);
scatter("oak", 0, 20, 1.7, 5);
scatter("rock", 0, 3, 1.5, 5);
scatter("rock", 1, 11, 1.2, 4);
scatter("palm", 1, 6, 0.8, 1.8);
scatter("crystal", 2, 9, 1.8, 7);
scatter("pine", 2, 10, 1.4, 6);

/* ---------- grass and flowers ---------- */
const wind = { value: 0 };
function sway(material) {
  material.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader = "uniform float wind;\n" + s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n transformed.x += sin(wind * 2.0 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.4) * position.y * position.y * 0.35;");
  };
  return material;
}
{
  const blades = [];
  for (let i = 0; i < 5; i++) blades.push([cone(0.05, between(0.35, 0.65), 3).translate(0, 0.25, 0), i % 2 ? "#7cc250" : "#5faa45", [between(-0.2, 0.2), 0, between(-0.2, 0.2)], [between(-0.25, 0.25), rand() * 3, between(-0.25, 0.25)]]);
  const flower = merge([[tube(0.02, 0.02, 0.4, 3), "#5faa45", [0, 0.2, 0]], [ball(0.1, 0), "#ffffff", [0, 0.44, 0]]]);
  const place = (geo, count, scale, colors) => {
    const mesh = new THREE.InstancedMesh(geo, sway(new THREE.MeshLambertMaterial({ vertexColors: true })), count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    let made = 0;
    for (let k = 0; k < count * 12 && made < count; k++) {
      const o = ISLANDS[k % 5 < 3 ? 0 : (k % 5) - 2], a = rand() * TAU, d = Math.sqrt(rand()) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, y = height(x, z);
      if (y < 1.45 || noise(x * 0.25 + 30, z * 0.25) < 0.36 || Object.values(pads).some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) continue;
      const s = scale * between(0.7, 1.35);
      mesh.setMatrixAt(made, m.compose(new THREE.Vector3(x, y - 0.03, z), q.setFromAxisAngle(up, rand() * TAU), new THREE.Vector3(s, s, s)));
      if (colors) mesh.setColorAt(made, new THREE.Color(colors[Math.floor(rand() * colors.length)]));
      made++;
    }
    mesh.count = made;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  place(merge(blades), TOUCH ? 1500 : 3200, 1);
  place(flower, TOUCH ? 160 : 320, 1, ["#ffd166", "#ff8fa3", "#ffffff", "#b9a2ff"]);
}

/* ---------- shells ---------- */
const shells = [];
{
  const geo = merge([[cone(0.34, 0.5, 9), "#ffc4d0", [0, 0.14, 0], [Math.PI / 2 - 0.4, 0, 0], [1, 1, 0.5]], [ball(0.12), "#fff6ef", [0, 0.12, 0.22]]]);
  for (const [island, count] of [[0, 5], [1, 3], [2, 2]]) for (let k = 0, made = 0; k < 4000 && made < count; k++) {
    const o = ISLANDS[island], a = rand() * TAU, d = between(0.75, 1.15) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, y = height(x, z);
    if (y < 0.3 || y > 0.85 || shells.some((s) => Math.hypot(s.x - x, s.z - z) < 12) || nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2)) continue;
    const mesh = solid(geo);
    mesh.position.set(x, y + 0.1, z);
    scene.add(mesh);
    shells.push({ x, z, y, mesh, got: false });
    made++;
  }
}

/* ---------- buildings ---------- */
const lampGlass = new THREE.MeshLambertMaterial({ color: 0xffe2a0, emissive: 0xffb640, emissiveIntensity: 0 });
const windowGlass = new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xffa632, emissiveIntensity: 0.2 });
const flameMaterial = new THREE.MeshBasicMaterial({ color: 0xffa02e });
const models = {};
function standing(name, ...meshes) {
  const g = new THREE.Group(), p = pads[name];
  g.add(...meshes);
  g.position.set(p.x, p.y, p.z);
  g.visible = false;
  scene.add(g);
  return (models[name] = g);
}

const flame = new THREE.Mesh(cone(0.34, 1.1, 6), flameMaterial);
flame.position.y = 0.75;
const fireLight = new THREE.PointLight(0xff9a3c, 0, 16, 1.6);
fireLight.position.y = 1.5;
{
  const parts = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; parts.push([rock(0.3), "#8b9498", [Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95]]); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; parts.push([tube(0.1, 0.12, 1.2, 6), "#7a4e2d", [Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.3], [Math.sin(a) * 0.7, 0, -Math.cos(a) * -0.7]]); }
  for (const s of [-1, 1]) parts.push([tube(0.26, 0.26, 2, 7), "#9a683d", [s * 2, 0.24, 0], [Math.PI / 2, 0, s * 0.25]]);
  standing("camp", solid(merge(parts)), flame, fireLight);
}
{
  const wall = "#c08a55", dark = "#8a5a35", roof = "#c4553f", parts = [[box(4.4, 0.3, 3.8), "#8f979a", [0, 0.1, 0]]];
  for (let i = 0; i < 6; i++) {
    const y = 0.45 + i * 0.36, tone = i % 2 ? wall : "#b37e4b";
    parts.push([box(3.9, 0.34, 0.2), tone, [0, y, -1.6]], [box(0.2, 0.34, 3.2), tone, [-1.85, y, 0]], [box(0.2, 0.34, 3.2), tone, [1.85, y, 0]],
      [box(1.2, 0.34, 0.2), tone, [-1.35, y, 1.6]], [box(1.2, 0.34, 0.2), tone, [1.35, y, 1.6]]);
  }
  parts.push([box(1.45, 1.9, 0.12), dark, [0, 1.2, 1.6]], [box(0.12, 0.12, 0.12), "#ffc861", [0.5, 1.15, 1.7]]);
  for (const s of [-1, 1]) parts.push([box(2.9, 0.2, 4.4), roof, [s * 1.12, 3.05, 0], [0, 0, -s * 0.66]]);
  for (const z of [-1.55, 1.55]) parts.push([cone(2.6, 1.5, 4), "#b37e4b", [0, 3.1, z], [0, Math.PI / 4, 0], [1, 1, 0.06]]);
  parts.push([box(0.6, 1.7, 0.6), "#8b9498", [1.2, 3.7, -0.9]], [tube(0.4, 0.46, 0.7, 8), "#7a4e2d", [2.7, 0.35, 1.4]], [box(0.8, 0.22, 0.35), "#59646b", [2.7, 0.82, 1.4]]);
  const glass = new THREE.Mesh(merge([[box(0.1, 0.7, 0.9), "#ffffff", [-1.93, 1.5, 0]], [box(0.1, 0.7, 0.9), "#ffffff", [1.93, 1.5, 0]]]), windowGlass);
  standing("shop", solid(merge(parts)), glass);
  models.shop.rotation.y = 0.6;
}
for (const [name, k] of [["east", 1], ["north", 2]]) {
  const b = BRIDGES[k], parts = [], yaw = Math.atan2(b.dx, b.dz), n = Math.round(b.len / 0.62);
  const spot = (s, side) => [b.dx * (b.s0 + s) - b.dz * side, b.dz * (b.s0 + s) + b.dx * side];
  for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * b.len, [x, z] = spot(s, 0); parts.push([box(HALF * 2 + between(-0.1, 0.25), 0.13, 0.54), i % 3 ? "#b1804d" : "#9d6e40", [x, deckHeight(b, s) - 0.08, z], [0, yaw + between(-0.03, 0.03), 0]]); }
  const posts = Math.round(b.len / 3.4);
  for (let i = 0; i <= posts; i++) for (const side of [-HALF, HALF]) {
    const s = (i / posts) * b.len, [x, z] = spot(s, side), y = deckHeight(b, s);
    parts.push([tube(0.12, 0.14, 5, 6), "#7a4e2d", [x, y - 1.5, z]], [ball(0.17, 0), "#ffc861", [x, y + 1.06, z]]);
    if (i < posts) { const [x2, z2] = spot(s + b.len / posts / 2, side), y2 = deckHeight(b, s + b.len / posts); parts.push([box(0.07, 0.07, b.len / posts), "#e8d6ae", [x2, (y + y2) / 2 + 0.72, z2], [Math.atan2(y - y2, b.len / posts), yaw, 0, "YXZ"]]); }
  }
  const mesh = solid(merge(parts));
  mesh.visible = false;
  scene.add(mesh);
  models[name] = mesh;
}

// The lighthouse: a ruin first, then the finished tower with a turning beam.
const ruin = solid(merge([
  [tube(1.95, 2.3, 2.2, 12), "#cfc8b8", [0, 1, 0]], [box(1.1, 0.9, 0.7), "#d8d1c1", [1.25, 2.4, 0.3], [0, 0.5, 0.2]], [box(0.9, 0.6, 0.7), "#bfb8a8", [-1.2, 2.3, -0.5], [0.1, 1, 0]],
  [box(0.9, 0.7, 0.7), "#cfc8b8", [2.9, 0.3, 1.4], [0.3, 0.6, 0.4]], [box(0.7, 0.5, 0.6), "#c4553f", [-2.6, 0.2, 1.9], [0.2, 0.2, 0.5]], [box(0.8, 0.5, 0.5), "#bfb8a8", [0.6, 0.2, 3.1], [0.5, 1.2, 0.1]],
]));
ruin.position.set(pads.light.x, pads.light.y, pads.light.z);
scene.add(ruin);
const lampY = 11.4, beams = new THREE.Group(), towerLight = new THREE.PointLight(0xffc870, 0, 45, 1.2);
{
  const parts = [[tube(2.5, 2.7, 0.6, 14), "#8f979a", [0, 0.2, 0]]];
  for (let i = 0; i < 5; i++) parts.push([tube(2.1 - (i + 1) * 0.17, 2.1 - i * 0.17, 2, 14), i % 2 ? "#e2603f" : "#f7f0de", [0, 1.4 + i * 2, 0]]);
  parts.push([tube(1.95, 1.6, 0.35, 14), "#59646b", [0, 10.5, 0]], [cone(1.45, 1.4, 14), "#e2603f", [0, 12.9, 0]], [ball(0.2), "#ffc861", [0, 13.7, 0]], [box(1, 1.8, 0.3), "#59402c", [0, 1.3, 2]]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; parts.push([tube(0.05, 0.05, 0.9, 5), "#59646b", [Math.cos(a) * 1.8, 11.1, Math.sin(a) * 1.8]]); if (i % 2) parts.push([tube(0.07, 0.07, 1.5, 5), "#59646b", [Math.cos(a) * 1.02, 11.5, Math.sin(a) * 1.02]]); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; parts.push([box(0.96, 0.07, 0.07), "#59646b", [Math.cos(a) * 1.74, 11.5, Math.sin(a) * 1.74], [0, Math.PI / 2 - a, 0]]); }
  const lamp = new THREE.Mesh(tube(0.9, 0.9, 1.4, 12), lampGlass);
  lamp.position.y = lampY;
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 } },
    vertexShader: "varying float d; void main(){ d = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float power; varying float d; void main(){ gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * power * pow(d, 1.6), 1.0); }",
  });
  for (const s of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 6.5, 70, 20, 1, true).translate(0, -35, 0).rotateZ(s * Math.PI / 2 + s * 0.05), beamMaterial);
    beam.frustumCulled = false;
    beams.add(beam);
  }
  beams.material = beamMaterial;
  beams.position.y = towerLight.position.y = lampY;
  standing("light", solid(merge(parts)), lamp, beams, towerLight);
}

/* ---------- the tasks ---------- */
const TASKS = [
  { pad: "camp", name: "Build a campfire", done: "Campfire built", cost: { wood: 6 } },
  { pad: "east", name: "Build the east bridge", done: "The stone island is open", cost: { wood: 12 } },
  { pad: "shop", name: "Build a workshop", done: "Better tools: gather twice as fast", cost: { wood: 9, stone: 9 } },
  { pad: "north", name: "Build the north bridge", done: "The crystal island is open", cost: { wood: 12, stone: 12 } },
  { pad: "light", name: "Rebuild the lighthouse", done: "The lantern is lit", cost: { wood: 15, stone: 15, crystal: 10 } },
];

/* ---------- player ---------- */
const player = { x: 0, y: 0, z: 3, vx: 0, vy: 0, vz: 0, face: 0, grounded: true, walk: 0, swing: 0, swung: false };
const hero = new THREE.Group(), parts = {};
{
  const skin = "#e2a77c", coat = "#f2b134", pants = "#2f5d6b", hair = "#4a2c1e", teal = "#2fd3a6";
  const limb = (geo, x, y) => { const m = solid(geo); m.position.set(x, y, 0); hero.add(m); return m; };
  parts.legL = limb(merge([[box(0.24, 0.62, 0.28), pants, [0, -0.3, 0]], [box(0.27, 0.2, 0.42), "#5a3a26", [0, -0.62, 0.05]]]), -0.17, 0.72);
  parts.legR = limb(parts.legL.geometry, 0.17, 0.72);
  parts.body = limb(merge([
    [tube(0.3, 0.42, 0.85, 8), coat, [0, 0.4, 0]], [tube(0.36, 0.36, 0.17, 8), teal, [0, 0.83, 0]], [box(0.18, 0.55, 0.08), teal, [-0.16, 0.52, -0.38], [-0.15, 0, 0.12]],
    [box(0.52, 0.55, 0.28), "#8a5a35", [0, 0.42, -0.4]],
  ]), 0, 0.68);
  parts.head = limb(merge([
    [ball(0.4, 2), skin, [0, 0.35, 0]], [ball(0.43, 1), hair, [0, 0.47, -0.08], [0, 0, 0], [1, 0.85, 1]], [cone(0.14, 0.3, 5), hair, [0.1, 0.84, -0.05], [0, 0, -0.5]],
    [box(0.07, 0.11, 0.04), "#22181a", [-0.14, 0.33, 0.385]], [box(0.07, 0.11, 0.04), "#22181a", [0.14, 0.33, 0.385]], [ball(0.06, 0), "#d8916a", [0, 0.25, 0.4]],
  ]), 0, 1.52);
  const arm = merge([[box(0.19, 0.55, 0.22), coat, [0, -0.24, 0]], [ball(0.12), skin, [0, -0.56, 0]]]);
  parts.armL = limb(arm, -0.47, 1.4);
  parts.armR = limb(merge([
    [box(0.19, 0.55, 0.22), coat, [0, -0.24, 0]], [ball(0.12), skin, [0, -0.56, 0]],
    [tube(0.045, 0.05, 1, 5), "#8a5a35", [0, -0.56, 0.3], [Math.PI / 2, 0, 0]], [box(0.09, 0.42, 0.24), "#cfd8dc", [0, -0.6, 0.74]],
  ]), 0.47, 1.4);
  scene.add(hero);
}

/* ---------- effects ---------- */
const P = 260, sparks = { i: 0, life: new Float32Array(P), v: new Float32Array(P * 3), g: new Float32Array(P) };
{
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P * 3).fill(-999), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(P * 3), 3));
  sparks.points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.24, vertexColors: true }));
  sparks.points.frustumCulled = false;
  scene.add(sparks.points);
}
const tint = new THREE.Color();
function burst(x, y, z, color, count, power = 3, gravity = 9) {
  const { position, color: col } = sparks.points.geometry.attributes;
  tint.set(color);
  for (let n = 0; n < count; n++) {
    const i = (sparks.i = (sparks.i + 1) % P), a = Math.random() * TAU, s = Math.random() * power;
    position.setXYZ(i, x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2);
    col.setXYZ(i, tint.r, tint.g, tint.b);
    sparks.v.set([Math.cos(a) * s, power * (0.4 + Math.random() * 0.8), Math.sin(a) * s], i * 3);
    sparks.life[i] = 0.6 + Math.random() * 0.6;
    sparks.g[i] = gravity;
  }
  col.needsUpdate = true;
}

const chips = []; // gathered pieces that fly to the player
const chipGeo = { wood: merge([[tube(0.13, 0.13, 0.5, 6), "#b87a45", [0, 0, 0], [0, 0, 1.57]]]), stone: merge([[rock(0.24), "#aab4b7"]]), crystal: merge([[new THREE.OctahedronGeometry(0.2), "#59f5cb", [0, 0, 0], [0, 0, 0], [1, 1.6, 1]]]) };

const fireflies = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.2, color: 0xb9ff8a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
const flyHome = Array.from({ length: 46 }, () => { const o = ISLANDS[Math.floor(rand() * 3)], a = rand() * TAU, d = rand() * o.r * 0.7; const x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; return [x, height(x, z) + between(0.6, 2.2), z]; });
fireflies.geometry.setAttribute("position", new THREE.Float32BufferAttribute(flyHome.flat(), 3));
fireflies.frustumCulled = false;
scene.add(fireflies);

// Marks where to go: a ring and a light column at the building place, a floating gem over the target.
const ringMark = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc861, transparent: true, opacity: 0.9 }));
const column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 22, 24, 1, true).translate(0, 11, 0), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: "varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying float h; void main(){ gl_FragColor = vec4(vec3(1.0, 0.72, 0.3) * 0.32 * pow(1.0 - h, 2.0), 1.0); }",
}));
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshBasicMaterial({ color: 0xffc861 }));
gem.scale.y = 1.5;
scene.add(ringMark, column, gem);

/* ---------- sound ---------- */
let muted = read(MUTE_KEY) === "1", audio, master, noiseBuffer, nextNote = 0;
function startAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (audio) { if (audio.state === "suspended") audio.resume(); return; }
  audio = new Audio();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(audio.destination);
  noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Waves: soft noise that slowly rises and falls.
  const src = audio.createBufferSource(), low = audio.createBiquadFilter(), g = audio.createGain(), lfo = audio.createOscillator(), depth = audio.createGain();
  src.buffer = noiseBuffer; src.loop = true;
  low.type = "lowpass"; low.frequency.value = 520;
  g.gain.value = 0.05; lfo.frequency.value = 0.13; depth.gain.value = 0.03;
  lfo.connect(depth).connect(g.gain);
  src.connect(low).connect(g).connect(master);
  src.start(); lfo.start();
}
function tone(freq, length, type = "sine", volume = 0.1, to = freq, delay = 0) {
  if (!audio || muted) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + length + 0.02);
}
function thud(freq, length, volume) {
  if (!audio || muted) return;
  const t = audio.currentTime, s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = noiseBuffer;
  f.type = "bandpass"; f.frequency.value = freq;
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random()); s.stop(t + length);
}
const jingle = () => [0, 4, 7, 12, 16].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.5, "triangle", 0.1, undefined, i * 0.09));
// Slow, quiet music made as it plays.
function music(dt) {
  nextNote -= dt;
  if (nextNote > 0 || !audio) return;
  const scale = night > 0.5 ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12], root = night > 0.5 ? 196 : 220;
  tone(root * 2 ** (scale[Math.floor(Math.random() * 6)] / 12), 2.4, "sine", 0.035);
  if (Math.random() < 0.35) tone(root * 2 ** (scale[Math.floor(Math.random() * 6)] / 12 + 1), 1.8, "triangle", 0.014, undefined, 0.3);
  nextNote = 0.6 + Math.floor(Math.random() * 3) * 0.6;
}
function setMuted(value) {
  muted = value;
  window.GameAds?.sound(!muted);
  write(MUTE_KEY, muted ? "1" : "0");
  if (master) master.gain.value = muted ? 0 : 1;
  $("mute").textContent = muted ? "Sound off" : "Sound on";
  $("mute").setAttribute("aria-pressed", String(muted));
}

/* ---------- game state ---------- */
let state = "title", bag, task, time, day = 0.3, clock = 0, night = 0, target = null, toastLeft = 0, winClock = 0, growing = null, saveIn = 5;
const input = { x: 0, y: 0, act: false, jump: 0, keys: new Set(), drag: 0 };
const view = { yaw: 0.5, pitch: 0.4, dist: 11 };

function setBuilt(name) {
  models[name].visible = true;
  if (name === "east") BRIDGES[1].built = true;
  if (name === "north") BRIDGES[2].built = true;
  if (name === "light") ruin.visible = false;
}

function restore(save) {
  bag = { wood: save?.wood || 0, stone: save?.stone || 0, crystal: save?.crystal || 0 };
  task = clamp(save?.task || 0, 0, TASKS.length);
  time = save?.time || 0;
  day = save?.day ?? 0.3;
  for (const b of [1, 2]) BRIDGES[b].built = false;
  for (const m of Object.values(models)) { m.visible = false; m.scale.y = 1; }
  ruin.visible = true;
  TASKS.slice(0, task).forEach((t) => setBuilt(t.pad));
  shells.forEach((s, i) => { s.got = !!save?.shells?.[i]; s.mesh.visible = !s.got; });
  for (const n of nodes) { n.alive = true; n.left = n.hits; n.fall = 0; n.mesh.visible = true; n.mesh.scale.setScalar(n.size); n.mesh.rotation.set(0, n.mesh.rotation.y, 0); }
  Object.assign(player, { x: 0, z: 3, vx: 0, vy: 0, vz: 0, face: 0.4, grounded: true, swing: 0 });
  if (save && Number.isFinite(save.x) && Number.isFinite(save.z) && ground(save.x, save.z, 99) > 0) { player.x = save.x; player.z = save.z; }
  player.y = ground(player.x, player.z, 99);
  growing = null;
  refresh();
}
const store = () => write(SAVE_KEY, JSON.stringify({ ...bag, task, time: Math.round(time), day, x: player.x, z: player.z, shells: shells.map((s) => (s.got ? 1 : 0)) }));
function saved() {
  try { const s = JSON.parse(read(SAVE_KEY)); return s && typeof s === "object" && (s.task > 0 || s.time > 20) ? s : null; } catch { return null; }
}

const missing = () => (task < TASKS.length ? Object.entries(TASKS[task].cost).filter(([k, n]) => bag[k] < n) : []);
const found = () => shells.filter((s) => s.got).length;

function refresh(changed) {
  for (const k of ["wood", "stone", "crystal"]) {
    const need = TASKS[task]?.cost[k];
    $(k).textContent = need ? `${bag[k]}/${need}` : bag[k];
  }
  $("shell").textContent = `${found()}/${shells.length}`;
  if (changed) {
    const li = $(changed).parentElement;
    li.classList.remove("got");
    void li.offsetWidth; // restart the animation
    li.classList.add("got");
  }
  $("goalName").textContent = task < TASKS.length ? TASKS[task].name : found() < shells.length ? "Find the shells" : "Everything is done";
}
function toast(text, seconds = 2.6) { $("toast").textContent = text; $("toast").classList.add("on"); toastLeft = seconds; }

/* ---------- finding the way ---------- */
const islandAt = (x, z) => [0, 1, 2].reduce((best, i) => (inland(i, x, z) > inland(best, x, z) ? i : best), 0);
const reachable = (i) => i === 0 || BRIDGES[i].built;

function findTarget() {
  if (task >= TASKS.length) {
    const s = shells.filter((o) => !o.got).sort((a, b) => dist(a) - dist(b))[0];
    return s && { x: s.x, z: s.z, y: s.y + 1.4, island: islandAt(s.x, s.z), name: "Shell" };
  }
  const [need] = missing(), p = pads[TASKS[task].pad];
  if (!need) return { x: p.x, z: p.z, y: p.y + 3, island: 0, name: "Build here", pad: true };
  let best = null, score = Infinity;
  const here = islandAt(player.x, player.z);
  for (const n of nodes) {
    if (!n.alive || n.gives !== need[0] || !reachable(n.island)) continue;
    const d = dist(n) + (n.island === here ? 0 : 60) - (best === n ? 3 : 0);
    if (d < score) { score = d; best = n; }
  }
  return best && { x: best.x, z: best.z, y: best.y + (best.gives === "wood" ? 5.4 : 2.6), island: best.island, name: NAMES[need[0]], node: best };
}
const dist = (o) => Math.hypot(o.x - player.x, o.z - player.z);

// The next point to walk to. Other islands are reached over their bridge.
function waypoint(t) {
  const deck = onDeck(player.x, player.z);
  if (deck) { const b = BRIDGES[deck.k]; return b.at(t.island === deck.k ? b.s1 + 2.5 : b.s0 - 2.5); }
  const here = islandAt(player.x, player.z);
  if (here === t.island) return t;
  const b = BRIDGES[here || t.island];
  const end = here ? 1 : -1, { s, side } = along(b, player.x, player.z);
  // Line up with the bridge first, then walk onto it.
  const lined = Math.abs(side) < 1.1 && (here ? s < b.len + 4 : s > -4);
  return b.at((here ? b.s1 : b.s0) + end * (lined ? -1.5 : 2.6));
}

/* ---------- playing ---------- */
const solids = () => {
  const list = nodes.filter((n) => n.alive && n.fall === 0);
  if (models.camp.visible) list.push({ ...pads.camp, r: 1.15 });
  if (models.shop.visible) list.push({ ...pads.shop, r: 2.6 });
  list.push({ ...pads.light, r: 2.75 });
  return list;
};

function walkTo(x, z) {
  for (const o of solids()) {
    const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), r = o.r + 0.4;
    if (d < r && d > 0.001) { x = o.x + (dx / d) * r; z = o.z + (dz / d) * r; }
  }
  const ok = (ax, az) => { const g = ground(ax, az); return g > WADE && g - player.y < 0.75; };
  if (ok(x, z)) { player.x = x; player.z = z; }
  else if (ok(x, player.z)) player.x = x;
  else if (ok(player.x, z)) player.z = z;
}

function nearby() {
  if (task < TASKS.length) {
    const p = pads[TASKS[task].pad];
    if (dist(p) < p.r + 2) return { build: true };
  }
  let best = null, d = 2.1;
  for (const n of nodes) if (n.alive && !n.fall) { const k = dist(n) - n.r; if (k < d) { d = k; best = n; } }
  return best;
}

function strike(n) {
  n.left -= models.shop.visible ? 2 : 1;
  n.shake = 1;
  const wood = n.gives === "wood", color = wood ? "#c98f58" : n.gives === "stone" ? "#cfd8dc" : "#7dffd9";
  burst(n.x + (player.x - n.x) * 0.4, n.y + 1, n.z + (player.z - n.z) * 0.4, color, 8);
  if (wood) { thud(420, 0.12, 0.7); tone(170, 0.09, "triangle", 0.16, 110); }
  else { thud(2400, 0.07, 0.4); tone(n.gives === "crystal" ? 1180 : 620, 0.16, "triangle", 0.07); }
  if (n.left > 0) return;
  n.fall = 0.001;
  n.fallDir = Math.atan2(n.x - player.x, n.z - player.z);
  if (wood) thud(180, 0.5, 0.5);
  for (let i = 0; i < n.amount; i++) {
    const mesh = solid(chipGeo[n.gives], n.gives === "crystal" ? glowing : painted), a = Math.random() * TAU;
    mesh.position.set(n.x, n.y + 1, n.z);
    scene.add(mesh);
    chips.push({ mesh, kind: n.gives, t: -0.25 - i * 0.09, vx: Math.cos(a) * 2.4, vz: Math.sin(a) * 2.4, vy: 5 });
  }
}

function build() {
  const t = TASKS[task], lack = missing();
  if (lack.length) {
    toast(`You need ${lack.map(([k, n]) => `${n - bag[k]} more ${k}`).join(" and ")}`, 1.8);
    tone(220, 0.14, "triangle", 0.08, 170);
    return;
  }
  for (const [k, n] of Object.entries(t.cost)) bag[k] -= n;
  task++;
  setBuilt(t.pad);
  growing = { model: models[t.pad], t: 0, pad: pads[t.pad] };
  // Step back if the new building would cover the player.
  const p = pads[t.pad], room = p.r + 1;
  if (!["east", "north"].includes(t.pad) && dist(p) < room) { const a = Math.atan2(player.x - p.x, player.z - p.z); player.x = p.x + Math.sin(a) * room; player.z = p.z + Math.cos(a) * room; }
  toast(t.done, 3.4);
  jingle();
  refresh();
  store();
  if (task === TASKS.length) { state = "win"; document.body.classList.add("ending"); winClock = 0; input.act = false; }
}

function act(dt) {
  const thing = nearby();
  player.near = thing;
  if (player.swing > 0) {
    player.swing -= dt / 0.42;
    if (!player.swung && player.swing < 0.45) {
      player.swung = true;
      if (thing && !thing.build) strike(thing);
    }
    return;
  }
  if (!input.act || !thing) return;
  if (thing.build) { input.act = false; build(); return; }
  player.swing = 1;
  player.swung = false;
}

function move(dt) {
  let ix = input.x, iy = input.y;
  const k = input.keys;
  if (k.has("KeyA") || k.has("ArrowLeft")) ix -= 1;
  if (k.has("KeyD") || k.has("ArrowRight")) ix += 1;
  if (k.has("KeyW") || k.has("ArrowUp")) iy += 1;
  if (k.has("KeyS") || k.has("ArrowDown")) iy -= 1;
  const size = Math.hypot(ix, iy);
  if (size > 1) { ix /= size; iy /= size; }
  const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), speed = ground(player.x, player.z) < 0 ? 4.6 : 7.6;
  const wx = (cos * ix - sin * iy) * speed, wz = (-sin * ix - cos * iy) * speed, ease = 1 - Math.exp(-dt * 12);
  player.vx += (wx - player.vx) * ease;
  player.vz += (wz - player.vz) * ease;
  input.drag = Math.max(0, input.drag - dt);
  if (!input.drag) view.yaw -= ix * dt * 1.1; // the camera follows turns

  walkTo(player.x + player.vx * dt, player.z + player.vz * dt);
  const g = ground(player.x, player.z);
  input.jump = Math.max(0, input.jump - dt);
  if (player.grounded && input.jump > 0) { player.vy = 9; player.grounded = false; input.jump = 0; tone(300, 0.16, "sine", 0.07, 520); }
  if (player.grounded && g > player.y - 0.7) player.y = mix(player.y, g, 1 - Math.exp(-dt * 25));
  else {
    player.grounded = false;
    player.vy -= 25 * dt;
    player.y += player.vy * dt;
    if (player.y <= g && player.vy <= 0) { player.y = g; player.vy = 0; player.grounded = true; if (g < 0) { burst(player.x, 0.1, player.z, "#e9fffb", 12, 3); thud(900, 0.2, 0.3); } else thud(200, 0.08, 0.3); }
  }

  const going = Math.hypot(player.vx, player.vz), near = player.near;
  let want = player.face;
  if (player.swing > 0 && near && !near.build) want = Math.atan2(near.x - player.x, near.z - player.z);
  else if (going > 0.6) want = Math.atan2(player.vx, player.vz);
  const turn = Math.atan2(Math.sin(want - player.face), Math.cos(want - player.face));
  player.face += turn * (1 - Math.exp(-dt * 13));
  const before = Math.floor(player.walk / Math.PI);
  player.walk += going * dt * 1.5;
  player.pace = going / 7.6;
  if (player.grounded && going > 1 && Math.floor(player.walk / Math.PI) !== before) {
    if (g < 0) { burst(player.x, 0.05, player.z, "#e9fffb", 4, 1.6); thud(1100, 0.12, 0.12); }
    else thud(onDeck(player.x, player.z) ? 500 : 260, 0.06, 0.12);
  }

  for (const s of shells) if (!s.got && dist(s) < 1.4) {
    s.got = true;
    s.mesh.visible = false;
    burst(s.x, s.y + 0.4, s.z, "#ffd3dc", 14);
    tone(784, 0.2, "sine", 0.1, 1175);
    toast(found() === shells.length ? "You found every shell" : `Shell ${found()} of ${shells.length}`, 1.6);
    refresh("shell");
    store();
  }
}

/* ---------- things that move by themselves ---------- */
function animate(dt) {
  for (const n of nodes) {
    if (n.shake > 0 && !n.fall) { n.shake = Math.max(0, n.shake - dt * 4); n.mesh.rotation.z = Math.sin(n.shake * 22) * n.shake * 0.05; }
    if (n.fall > 0) {
      n.fall += dt;
      const t = n.fall;
      if (n.gives === "wood") { const a = Math.min(1, t / 0.7) ** 2 * 1.5; n.mesh.rotation.set(0, 0, 0); n.mesh.rotateOnWorldAxis(tilt.set(Math.cos(n.fallDir), 0, -Math.sin(n.fallDir)), a); }
      n.mesh.scale.setScalar(n.size * (1 - smooth(n.gives === "wood" ? 0.75 : 0, n.gives === "wood" ? 1.1 : 0.25, t)) + 0.001);
      if (t > 1.1) { n.fall = 0; n.alive = false; n.back = 45; n.mesh.visible = false; n.mesh.rotation.set(0, Math.random() * TAU, 0); }
    } else if (!n.alive) {
      n.back -= dt;
      if (n.back <= 0 && dist(n) > 4) { n.alive = true; n.left = n.hits; n.grow = 0; n.mesh.visible = true; }
    } else if (n.grow < 1) { n.grow = Math.min(1, n.grow + dt * 1.2); n.mesh.scale.setScalar(n.size * smooth(0, 1, n.grow) + 0.001); }
  }

  for (let i = chips.length - 1; i >= 0; i--) {
    const c = chips[i], p = c.mesh.position;
    c.t += dt;
    c.mesh.rotation.x += dt * 7;
    if (c.t < 0) { p.x += c.vx * dt; p.z += c.vz * dt; p.y += c.vy * dt; c.vy -= 16 * dt; continue; }
    p.lerp(tilt.set(player.x, player.y + 1.1, player.z), Math.min(1, c.t * 2.4));
    if (c.t < 0.38) continue;
    scene.remove(c.mesh);
    chips.splice(i, 1);
    bag[c.kind]++;
    tone(620 + Math.random() * 90, 0.1, "sine", 0.07, 900);
    refresh(c.kind);
  }

  const pos = sparks.points.geometry.attributes.position;
  for (let i = 0; i < P; i++) {
    if (sparks.life[i] <= 0) continue;
    sparks.life[i] -= dt;
    if (sparks.life[i] <= 0) { pos.setY(i, -999); continue; }
    sparks.v[i * 3 + 1] -= sparks.g[i] * dt;
    pos.setXYZ(i, pos.getX(i) + sparks.v[i * 3] * dt, pos.getY(i) + sparks.v[i * 3 + 1] * dt, pos.getZ(i) + sparks.v[i * 3 + 2] * dt);
  }
  pos.needsUpdate = true;

  if (growing) {
    growing.t += dt;
    const t = Math.min(1, growing.t / 1.1), p = growing.pad;
    growing.model.scale.y = Math.max(0.01, 1 - Math.cos(t * 9) * (1 - t) ** 2);
    if (Math.random() < dt * 40) burst(p.x + (Math.random() - 0.5) * p.r * 2, p.y + 0.3, p.z + (Math.random() - 0.5) * p.r * 2, "#efe2c4", 2, 2.4, 3);
    if (t === 1) { growing.model.scale.y = 1; growing = null; }
  }

  if (models.camp.visible) {
    const f = Math.sin(clock * 11) * 0.12 + Math.sin(clock * 17) * 0.08;
    flame.scale.set(1 - f * 0.6, 1 + f, 1 - f * 0.6);
    flame.rotation.y = clock * 2;
    fireLight.intensity = (14 + f * 14) * (0.25 + night);
    if (Math.random() < dt * 5) burst(pads.camp.x, pads.camp.y + 1.2, pads.camp.z, "#ffb04a", 1, 0.9, -1.5);
  }
  if (models.light.visible) beams.rotation.y += dt * 0.55;
  for (const c of clouds) { c.position.x += dt * 0.9; if (c.position.x > 200) c.position.x = -180; }
  shells.forEach((s, i) => { if (!s.got) { s.mesh.rotation.y = clock + i; s.mesh.position.y = s.y + 0.18 + Math.sin(clock * 2 + i) * 0.07; } });
  const fly = fireflies.geometry.attributes.position;
  if (night > 0.05) { flyHome.forEach(([x, y, z], i) => fly.setXYZ(i, x + Math.sin(clock * 0.5 + i) * 1.6, y + Math.sin(clock * 0.9 + i * 2) * 0.5, z + Math.cos(clock * 0.4 + i * 3) * 1.6)); fly.needsUpdate = true; }

  // Player's body
  const swing = Math.sin(player.walk * 1) * Math.min(1, player.pace || 0) * 0.85, air = player.grounded ? 0 : 0.7;
  parts.legL.rotation.x = swing + air * 0.6;
  parts.legR.rotation.x = -swing - air * 0.3;
  parts.armL.rotation.x = -swing * 0.9 - air * 1.4;
  parts.armR.rotation.x = player.swing > 0 ? mix(0.5, -2.3, smooth(0, 0.5, player.swing)) : swing * 0.6 - air;
  parts.armL.rotation.z = -0.12; parts.armR.rotation.z = 0.12;
  const bob = Math.abs(Math.cos(player.walk)) * 0.07 * (player.pace || 0) + Math.sin(clock * 2) * 0.012;
  parts.body.position.y = 0.68 + bob;
  parts.head.position.y = 1.52 + bob * 1.2;
  hero.position.set(player.x, player.y, player.z);
  hero.rotation.y = player.face;
}
const tilt = new THREE.Vector3();

/* ---------- light through the day ---------- */
const C = (hex) => new THREE.Color(hex);
const TONES = { topDay: C("#1668c4"), topNight: C("#0a1636"), lowDay: C("#8fd0ee"), lowNight: C("#1d3a5c"), lowDusk: C("#ff9d62"), sunDay: C("#fff3d6"), sunDusk: C("#ff9a4d"), moon: C("#8fb2ff") };
function lighting(dt) {
  if (state === "win") day += Math.atan2(Math.sin((0.93 - day) * TAU), Math.cos((0.93 - day) * TAU)) / TAU * Math.min(1, dt * 0.9);
  else day = (day + dt / 260) % 1; // one day lasts a little over four minutes
  const a = (day - 0.22) * TAU, up = Math.sin(a), light = smooth(-0.12, 0.28, up), dusk = Math.exp(-((up - 0.06) ** 2) / 0.028);
  night = 1 - smooth(-0.15, 0.12, up);
  const dir = waterUniforms.sunDir.value.set(Math.cos(a) * 0.8, up, 0.45).normalize();
  skyUniforms.top.value.copy(TONES.topNight).lerp(TONES.topDay, light);
  scene.fog.color.copy(TONES.lowNight).lerp(TONES.lowDay, light).lerp(TONES.lowDusk, dusk * 0.62);
  skyUniforms.night.value = night;
  waterUniforms.light.value = 0.24 + light * 0.76;
  const isDay = up > -0.02, strength = isDay ? smooth(-0.02, 0.22, up) : smooth(-0.02, -0.2, up);
  sun.color.copy(isDay ? TONES.sunDay : TONES.moon);
  if (isDay) sun.color.lerp(TONES.sunDusk, dusk * 0.8);
  sun.intensity = strength * (isDay ? 2.9 : 0.95);
  waterUniforms.sunColor.value.copy(sun.color).multiplyScalar(isDay ? strength : 0);
  hemi.intensity = 1.15 + light * 0.65;
  hemi.color.set(isDay ? "#d5efff" : "#7d9be0");
  // Shadows follow the player in whole steps, so their edges do not shimmer.
  const fx = state === "title" ? 0 : Math.round(player.x / 2) * 2, fz = state === "title" ? 0 : Math.round(player.z / 2) * 2;
  sun.target.position.set(fx, 1, fz);
  sun.position.set(dir.x, Math.max(Math.abs(dir.y), 0.18), dir.z).multiplyScalar(isDay ? 1 : -1);
  sun.position.y = Math.abs(sun.position.y);
  sun.position.normalize().multiplyScalar(70).add(sun.target.position);
  windowGlass.emissiveIntensity = 0.15 + night * 1.1;
  glowing.emissiveIntensity = 0.45 + night * 0.7;
  fireflies.material.opacity = night * (0.6 + Math.sin(clock * 2) * 0.25);
  const lit = models.light.visible && !(growing && growing.model === models.light) ? 1 : 0;
  lampGlass.emissiveIntensity = lit * (0.7 + night * 1.6);
  beams.material.uniforms.power.value = lit * (0.05 + night * 0.4);
  towerLight.intensity = lit * night * 60;
}

/* ---------- camera ---------- */
const eye = new THREE.Vector3(), look = new THREE.Vector3(), goalEye = new THREE.Vector3(), goalLook = new THREE.Vector3();
function moveCamera(dt, snap) {
  if (state === "title") {
    const a = clock * 0.05 + 0.7;
    goalEye.set(HILL.x * 0.3 + Math.sin(a) * 45, 17, Math.cos(a) * 45);
    goalLook.set(-2, 4, -2);
  } else if (state === "win") {
    const a = 0.9 + winClock * 0.1;
    goalEye.set(HILL.x + Math.sin(a) * 27, pads.light.y + 9, HILL.z + Math.cos(a) * 27);
    goalLook.set(HILL.x, pads.light.y + 7, HILL.z);
  } else {
    const far = view.dist * (camera.aspect < 0.8 ? 1.2 : 1), c = Math.cos(view.pitch);
    goalLook.set(player.x, player.y + 1.7, player.z);
    goalEye.set(Math.sin(view.yaw) * c * far, Math.sin(view.pitch) * far, Math.cos(view.yaw) * c * far).add(goalLook);
    goalEye.y = Math.max(goalEye.y, ground(goalEye.x, goalEye.z, goalEye.y) + 0.8, 0.8);
  }
  const k = snap ? 1 : 1 - Math.exp(-dt * (state === "play" ? 11 : 1.6));
  eye.lerp(goalEye, k);
  look.lerp(goalLook, k);
  camera.position.copy(eye);
  camera.lookAt(look);
  sky.position.copy(eye);
  // Trees between the camera and the player turn see-through.
  const lx = player.x - eye.x, lz = player.z - eye.z, len = lx * lx + lz * lz || 1;
  for (const n of nodes) if (n.gives === "wood") {
    const t = clamp(((n.x - eye.x) * lx + (n.z - eye.z) * lz) / len, 0, 0.93);
    const hides = state === "play" && !n.fall && Math.hypot(n.x - eye.x - lx * t, n.z - eye.z - lz * t) < 1.7 && dist(n) > 1.2;
    n.mesh.material = hides ? ghost : painted;
  }
}

/* ---------- screen texts ---------- */
let shownPrompt = "";
function guide() {
  target = findTarget();
  const pad = task < TASKS.length ? pads[TASKS[task].pad] : null, show = state === "play";
  ringMark.visible = show && !!pad;
  column.visible = show && !!pad && !!target?.pad;
  if (pad) {
    ringMark.position.set(pad.x, pad.y + 0.09, pad.z);
    ringMark.scale.setScalar(pad.r + Math.sin(clock * 3) * 0.12);
    column.position.set(pad.x, pad.y, pad.z);
    column.scale.set(pad.r, 1, pad.r);
  }
  gem.visible = show && !!target && !player.near;
  if (target) gem.position.set(target.x, target.y + Math.sin(clock * 3) * 0.2, target.z);
  gem.rotation.y = clock * 2;
  if (!show) return;

  $("arrow").style.visibility = target ? "visible" : "hidden";
  if (target) {
    const w = waypoint(target), a = Math.atan2(w.x - player.x, w.z - player.z);
    $("arrow").style.transform = `rotate(${view.yaw + Math.PI - a}rad)`;
    $("goalHint").textContent = `${target.name}, ${Math.round(dist(target))} m`;
  } else $("goalHint").textContent = task < TASKS.length ? "Trees and rocks grow back soon" : "Enjoy the island";

  const n = player.near, lack = n?.build ? missing() : [];
  const text = !n ? "" : n.build ? (lack.length ? `Needs ${lack.map(([k, c]) => `${c - bag[k]} ${k}`).join(", ")}` : "Build") : n.verb;
  if (text === shownPrompt) return;
  shownPrompt = text;
  $("prompt").hidden = !text || (TOUCH && !lack.length);
  $("prompt").replaceChildren();
  if (text && !TOUCH && !lack.length) { const key = document.createElement("kbd"); key.textContent = "E"; $("prompt").append(key); }
  $("prompt").append(text);
  $("act").textContent = !text ? "Gather" : lack.length ? "Build" : text;
}

/* ---------- main loop ---------- */
function tick(dt) {
  clock += dt;
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $("toast").classList.remove("on");
  if (state === "play") {
    time += dt;
    act(dt);
    if (state === "play") move(dt);
    if ((saveIn -= dt) <= 0) { saveIn = 5; store(); }
  } else if (state === "win") {
    player.vx = player.vz = player.pace = 0;
    winClock += dt;
    if (winClock > 6 && $("menu").hidden) openMenu("The lantern is lit", `You did it in ${Math.floor(time / 60)} min ${Math.round(time % 60)} s and found ${found()} of ${shells.length} shells. Ships can find their way home again.`, "Keep exploring");
  }
  animate(dt);
  lighting(dt);
  wind.value = waterUniforms.time.value = clock;
}

let last = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(now - last, 0) / 1000, dt = Math.min(real, 0.05);
  last = now;
  if (window.GameAds?.waiting) return; // paused during an ad
  tick(dt);
  if (state !== "title") music(dt);
  moveCamera(dt);
  guide();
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
  camera.fov = w < h ? 64 : 55;
  camera.updateProjectionMatrix();
}

/* ---------- menu ---------- */
function openMenu(title, text, button) {
  $("menuTitle").textContent = title;
  $("menuText").textContent = text;
  $("play").textContent = button;
  $("again").hidden = state === "title" && !saved();
  $("controls").hidden = state !== "title";
  $("menu").hidden = false;
  $("hud").hidden = $("touch").hidden = true;
}
function begin(fresh) {
  startAudio();
  const go = () => {
    if (fresh) { restore(null); store(); }
    const first = state === "title" || fresh;
    state = "play";
    document.body.classList.remove("ending");
    $("menu").hidden = true;
    $("hud").hidden = false;
    $("touch").hidden = !TOUCH;
    input.keys.clear();
    input.act = false;
    if (first) { view.yaw = 0.5; view.pitch = 0.4; moveCamera(0, true); }
    if (fresh || time < 1) toast("Follow the arrow to the trees", 4);
  };
  // After a finished game is a natural break for an ad. Never on the first start.
  if (state === "win" && window.GameAds) window.GameAds.between("lantern-isle", go);
  else go();
}
$("play").addEventListener("click", () => begin(false));
$("again").addEventListener("click", () => begin(true));
$("mute").addEventListener("click", () => { setMuted(!muted); $("mute").blur(); });

/* ---------- controls ---------- */
const MOVES = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
  if (state !== "play") return; // let Enter and Space press the menu buttons
  if (MOVES.includes(e.code)) { input.keys.add(e.code); e.preventDefault(); }
  else if (e.code === "Space") { e.preventDefault(); if (!e.repeat) input.jump = 0.15; }
  else if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) { e.preventDefault(); input.act = true; }
});
addEventListener("keyup", (e) => { input.keys.delete(e.code); if (e.code === "KeyE" || e.code === "Enter") input.act = false; });
addEventListener("blur", () => { input.keys.clear(); input.act = false; input.x = input.y = 0; });
addEventListener("resize", resize);
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("pagehide", () => { if (state === "play") store(); });

const fingers = new Map();
canvas.addEventListener("pointerdown", (e) => {
  window.focus();
  if (state !== "play") return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  const stick = e.pointerType !== "mouse" && e.clientX < innerWidth * 0.45 && ![...fingers.values()].some((f) => f.stick);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, stick, moved: 0, mouse: e.pointerType === "mouse" });
  if (stick) Object.assign($("stick").style, { left: `${e.clientX - 60}px`, top: `${e.clientY - 60}px`, bottom: "auto" });
});
canvas.addEventListener("pointermove", (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  if (f.stick) {
    const dx = e.clientX - f.sx, dy = e.clientY - f.sy, d = Math.hypot(dx, dy) || 1, k = Math.min(d, 46);
    input.x = (dx / d) * (k / 46);
    input.y = -(dy / d) * (k / 46);
    $("stick").firstElementChild.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`;
    return;
  }
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
  f.moved += Math.abs(dx) + Math.abs(dy);
  view.yaw -= dx * 0.0055;
  view.pitch = clamp(view.pitch + dy * 0.004, 0.08, 1.2);
  input.drag = 2.5;
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  if (f.stick) { input.x = input.y = 0; $("stick").firstElementChild.style.transform = ""; $("stick").removeAttribute("style"); }
  else if (f.mouse && f.moved < 6) { input.act = true; setTimeout(() => { if (!input.keys.has("KeyE")) input.act = false; }, 120); } // a click also gathers
});
canvas.addEventListener("wheel", (e) => { e.preventDefault(); view.dist = clamp(view.dist + Math.sign(e.deltaY) * 0.8, 6, 17); }, { passive: false });
function hold(id, on, off) {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("down"); on(); });
  for (const t of ["pointerup", "pointercancel"]) b.addEventListener(t, () => { b.classList.remove("down"); off?.(); });
}
hold("act", () => { input.act = true; }, () => { input.act = false; });
hold("jump", () => { input.jump = 0.15; });

/* ---------- start ---------- */
document.body.classList.toggle("touch", TOUCH);
$("controls").textContent = TOUCH ? "Left side: move. Right side: look around." : "Move: W A S D or arrows. Look: drag the mouse. Jump: Space. Gather and build: hold E.";
setMuted(muted);
resize();
restore(saved());
$("play").disabled = false;
$("play").textContent = saved() ? "Continue" : "Play";
$("again").hidden = !saved();
moveCamera(0, true);
requestAnimationFrame((t) => { last = t; frame(t); });
