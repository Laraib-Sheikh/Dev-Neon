// The AFTERWORLD landscape: sky, light, sea, hills, forest, streets, traffic and the camera.
import * as THREE from "three";
import { EffectComposer } from "../shared/three-hd/postprocessing/EffectComposer.js";
import { RenderPass } from "../shared/three-hd/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../shared/three-hd/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../shared/three-hd/postprocessing/OutputPass.js";
import { GTAOPass } from "../shared/three-hd/postprocessing/GTAOPass.js";
import { makeTextures, leafTexture, softDot, noise } from "./textures.js";
import { Model, geometry, makeBuilding } from "./buildings.js";
import { hash, owns, canClaim, REACH } from "./sim.js";

const clamp = (v, a, b) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const PITCH = 36, GROUND = 6; // a district is 24 m of lots and 12 m of street
const EDGE = (REACH + 0.5) * PITCH;
export const lotSpot = (i, j, k) => [i * PITCH + (k & 1 ? 6 : -6), j * PITCH + (k & 2 ? 6 : -6)];

/* ---------- land shape ---------- */
const lattice = (x, z) => hash(x, z, 91);
function field(x, z) { const a = Math.floor(x), b = Math.floor(z); let u = x - a, v = z - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(lattice(a, b), lattice(a + 1, b), u), mix(lattice(a, b + 1), lattice(a + 1, b + 1), u), v); }
const fbm = (x, z, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * field(x, z); x = x * 2.03 + 17; z = z * 2.03 - 9; a *= 0.5; } return s; };
const ridge = (x, z) => { let s = 0, a = 0.55, w = 1; for (let i = 0; i < 6; i++) { let r = 1 - Math.abs(field(x, z) * 2 - 1); r *= r * w; w = clamp(r * 1.6, 0, 1); s += r * a; x = x * 2.07 + 31; z = z * 2.07 + 7; a *= 0.5; } return s; };
export function heightAt(x, z) {
  const d = Math.max(Math.abs(x), Math.abs(z)), off = smooth(EDGE + 8, EDGE + 130, d);
  const coast = 212 + (fbm(x / 130, 3.3, 4) - 0.5) * 150 + Math.abs(x) * 0.05, sea = smooth(coast - 50, coast + 75, z);
  const hills = GROUND + (fbm(x / 170, z / 170) - 0.36) * 74 * off;
  const far = smooth(250, 850, Math.hypot(x, Math.min(0, z)) * (z < 0 ? 1 : 0.86)) * (1 - smooth(-150, 260, z));
  const h = Math.max(hills, GROUND - 3 * off) + ridge(x / 420, z / 420) * 330 * far;
  return mix(h, -20 - 20 * smooth(coast, coast + 500, z), sea);
}

/* ---------- light through the day: sun height, sky top, horizon, sunlight, strength ---------- */
const KEYS = [
  [-0.35, "#0a1630", "#1c3050", "#9db6ea", 1.5], [-0.1, "#13244c", "#4a4a68", "#a3b4dc", 1.1], [-0.01, "#2a4478", "#eba070", "#ffb380", 1.0],
  [0.12, "#3a68a8", "#f3c49a", "#ffc48c", 3.6], [0.35, "#2a62a8", "#b9cfdd", "#ffe2bd", 4.6], [1, "#1f58a6", "#a9c8e2", "#fff3e0", 5.0],
].map(([e, a, b, c, s]) => [e, new THREE.Color(a), new THREE.Color(b), new THREE.Color(c), s]);

const SKY = /* glsl */`
  varying vec3 vDir;
  uniform vec3 uSun, uTop, uLow, uGlow, uLand; uniform float uTime, uNight, uDisc;
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir); float y = max(d.y, 0.), s = max(dot(d, uSun), 0.);
    vec3 c = mix(uLow, uTop, 1. - exp(-y * 4.2));
    c += uGlow * (pow(s, 6.) * .16 + pow(s, 90.) * .35) * (1. - uNight);
    if (uNight > .01 && uDisc > .5) { vec2 q = d.xz / (abs(d.y) + .4) * 190.; float r = h2(floor(q)); vec2 o = fract(q) - .5; c += step(.988, r) * smoothstep(.22, .0, length(o)) * (r - .985) * 190. * uNight * smoothstep(.03, .3, y); }
    if (d.y > .015) {
      vec2 q = d.xz / (d.y + .13) * 1.05 + uTime * .0035; float n = fb(q + fb(q * .5) * .8), m = smoothstep(.47, .78, n) * smoothstep(.015, .2, d.y);
      float shade = clamp((fb(q + uSun.xz * .16) - n) * 3.2 + .62, 0., 1.);
      vec3 lit = mix(uLow * .62 + uTop * .25, uGlow * .34 + uLow * .5, shade) + uGlow * pow(s, 12.) * .35 * (1. - m);
      c = mix(c, lit * mix(1., .5, uNight), m * .88);
    }
    c += uGlow * uDisc * smoothstep(.99955, .99985, dot(d, uSun)) * mix(22., 3., uNight);
    c = mix(c, uDisc > .5 ? uLow : uLand, smoothstep(.0, -.06, d.y));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export async function makeWorld(canvas, { touch, progress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: /[?&]shot/.test(location.search) });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.8;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 2, 5200);
  scene.fog = new THREE.FogExp2("#a9c8e2", 0.00052);
  const time = { value: 0 }, night = { value: 0 };

  /* textures and materials */
  const { out: tex, jobs } = makeTextures(!touch), names = Object.keys(jobs);
  for (let n = 0; n < names.length; n++) { progress((n / names.length) * 0.7); await new Promise((r) => setTimeout(r)); tex[names[n]] = jobs[names[n]](); }
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const flat = (color, roughness, metalness = 0, o) => std({ color, roughness, metalness, ...o });
  const M = {};
  for (const n of ["brick", "render", "office", "glass"]) M[n] = std({ ...tex[n], emissive: "#ffffff", emissiveIntensity: 0, envMapIntensity: n === "glass" ? 1.9 : 1.25 });
  for (const n of ["plaster", "concrete", "metal", "tiles", "asphalt", "paving", "grass", "soil", "rock"]) M[n] = std(tex[n]);
  M.plaster.side = THREE.DoubleSide;
  Object.assign(M, {
    wood: flat("#ffffff", 0.75), white: flat("#eef0ee", 0.4), rail: flat("#4a4f52", 0.45, 0.6), pane: flat("#3b4c58", 0.06, 0.85), copper: flat("#6fa08e", 0.55, 0.3), gold: flat("#e2b04a", 0.25, 1),
    lit: flat("#4a5a64", 0.08, 0.7, { emissive: "#ffcf90", emissiveIntensity: 0 }), glow: flat("#dff6f2", 0.3, 0, { emissive: "#7fe9dc", emissiveIntensity: 0.4 }), beacon: flat("#a02018", 0.4, 0, { emissive: "#ff2a1a", emissiveIntensity: 1 }),
    hedge: std({ ...tex.grass, color: "#7f9a62" }), crop: flat("#ffffff", 0.9, 0, { side: THREE.DoubleSide }), cloth: flat("#ffffff", 0.9, 0, { side: THREE.DoubleSide }), solar: flat("#16284a", 0.12, 0.6),
    clear: flat("#cfe6e6", 0.05, 0.1, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), pool: flat("#1d5a66", 0.05, 0.1),
  });

  /* sky */
  const U = { uSun: { value: new THREE.Vector3() }, uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uLand: { value: new THREE.Color() }, uTime: time, uNight: night, uDisc: { value: 1 } };
  const vert = "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
  const skyMat = (disc) => new THREE.ShaderMaterial({ uniforms: { ...U, uDisc: { value: disc } }, vertexShader: vert, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4600, 40, 24), skyMat(1)); dome.renderOrder = -5; dome.frustumCulled = false; dome.userData.noAO = true; scene.add(dome);
  const skyScene = new THREE.Scene(); skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat(0)));
  const pmrem = new THREE.PMREMGenerator(renderer); let env = null;
  const sun = new THREE.DirectionalLight("#fff", 4); sun.castShadow = true; sun.shadow.normalBias = 0.35; sun.shadow.bias = -0.0002; scene.add(sun, sun.target);

  /* hills */
  progress(0.72); await new Promise((r) => setTimeout(r));
  const seg = touch ? 170 : 300, SIZE = 2600, land = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg).rotateX(-Math.PI / 2), lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) { // finer squares near the city
    const far = (v) => { const t = v / (SIZE / 2); return (t * 0.45 + t * t * t * 0.55) * (SIZE / 2) * 1.35; };
    const x = far(lp.getX(i)), z = far(lp.getZ(i)); lp.setXYZ(i, x, heightAt(x, z) - (Math.max(Math.abs(x), Math.abs(z)) < EDGE + 4 ? 0.05 : 0), z);
  }
  land.computeVertexNormals();
  const cloudNoise = (() => { const n = noise(256, 4, 6), d = new Uint8Array(256 * 256 * 4); n.forEach((v, i) => d.set([v * 255, v * 255, v * 255, 255], i * 4)); const t = new THREE.DataTexture(d, 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const ground = new THREE.MeshStandardMaterial({ map: tex.grass.map, normalMap: tex.grass.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.95 });
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRock: { value: tex.rock.map }, uNoise: { value: cloudNoise } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position; vN = normal;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = position.xz / 11.; vNormalMapUv = vMapUv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vN; uniform sampler2D uRock, uNoise;").replace("#include <map_fragment>", `
      vec3 n0 = normalize(vN); vec2 w = vW.xz;
      float a = texture2D(uNoise, w / 310.).r, b = texture2D(uNoise, w / 61.).r, slope = 1. - n0.y;
      vec3 g = mix(texture2D(map, w / 11.).rgb, texture2D(map, w.yx / 37.).rgb, .45); g *= mix(vec3(.78,.92,.72), vec3(1.42,1.2,.82), smoothstep(.3,.7,a)) * (.95 + b * .8);
      vec3 k = abs(n0) + .001; k = pow(k, vec3(4.)); k /= k.x + k.y + k.z;
      vec3 r = texture2D(uRock, vW.zy / 34.).rgb * k.x + texture2D(uRock, vW.xz / 34.).rgb * k.y + texture2D(uRock, vW.xy / 34.).rgb * k.z; r *= .5 + b * .75;
      float hi = vW.y + (b - .5) * 34.;
      vec3 c = mix(g, r, max(smoothstep(.16, .32, slope + (b - .5) * .12), smoothstep(85., 130., hi)));
      c = mix(c, vec3(.55,.46,.32) * (.75 + b * .5), smoothstep(3.6, 1.6, vW.y + (b - .5) * 2.));
      c = mix(c, vec3(.86,.9,.95), smoothstep(150., 185., hi) * smoothstep(.62, .38, slope));
      diffuseColor.rgb *= c;`);
  };
  const hills = new THREE.Mesh(land, ground); hills.receiveShadow = true; scene.add(hills);

  /* sea, with the depth of the bottom baked in so the shallows look clear */
  const DN = 256, DW = 1800, depth = new Uint8Array(DN * DN * 4);
  for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) depth.set([clamp((heightAt(((x + 0.5) / DN - 0.5) * DW, ((y + 0.5) / DN - 0.5) * DW) + 24) * 8, 0, 255), 0, 0, 255], (y * DN + x) * 4);
  const depthMap = new THREE.DataTexture(depth, DN, DN); depthMap.magFilter = depthMap.minFilter = THREE.LinearFilter; depthMap.needsUpdate = true;
  const seaMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.3 });
  seaMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDepth: { value: depthMap }, uWave: { value: tex.waves.normalMap }, uNoise: { value: cloudNoise }, uTime: time });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform sampler2D uDepth, uWave, uNoise; uniform float uTime;").replace("#include <map_fragment>", `
      vec2 du = vW.xz / ${DW.toFixed(1)} + .5; float dep = (du.x > 0. && du.x < 1. && du.y > 0. && du.y < 1.) ? 24. - texture2D(uDepth, du).r * 31.875 : 24.;
      float fz = texture2D(uNoise, vW.xz / 24. + uTime * .006).r;
      float foam = smoothstep(1.5, .1, dep + sin(uTime * .7 + dep * 3.) * .35 - (fz - .5) * 3.2);
      diffuseColor.rgb = mix(mix(vec3(.10,.30,.29), vec3(.012,.062,.092), 1. - exp(-max(dep, 0.) * .19)), vec3(.85), foam * .75);
      diffuseColor.a = clamp(.22 + dep * .13 + foam, 0., 1.);`).replace("#include <normal_fragment_maps>", `
      vec2 p = vW.xz; vec3 w1 = texture2D(uWave, p / 27. + uTime * vec2(.011,.007)).xyz + texture2D(uWave, p.yx / 71. - uTime * vec2(.004,.006)).xyz + texture2D(uWave, p / 9. - uTime * vec2(.02,.013)).xyz - 1.5;
      float calm = .34 * exp(-length(vViewPosition) * .0011);
      normal = normalize((viewMatrix * vec4(normalize(vec3(w1.x * calm, 1., w1.y * calm)), 0.)).xyz);`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), seaMat); sea.position.y = 0; sea.receiveShadow = true; sea.userData.noAO = true; scene.add(sea);

  /* trees: a trunk and many sprays of leaves, bent by the wind */
  progress(0.84); await new Promise((r) => setTimeout(r));
  const makeTree = (kind, many, big) => {
    const g = new Model(), cards = { p: [], n: [], u: [], c: [] };
    g.tube("bark", 0, -0.4, 0, kind ? 0.24 : 0.3, kind ? 0.05 : 0.14, kind ? 9 : 4.6, { n: 7, c: "#5b4734", cap: false });
    if (!kind) for (let b = 0; b < 4; b++) { const a = b * 1.7; g.quad("bark", [0, 2.6, 0], [0.16, 2.5, 0], [Math.cos(a) * 1.9, 4.8, Math.sin(a) * 1.9], [Math.cos(a) * 1.9, 4.9, Math.sin(a) * 1.9], [[0, 0], [1, 0], [1, 1], [0, 1]], "#5b4734"); }
    const add = (x, y, z, s, ry, rx, shade, cy) => {
      const e = new THREE.Euler(rx, ry, 0, "YXZ"), c = [[-big, -big], [big, -big], [big, big], [-big, big]].map(([a, b]) => new THREE.Vector3(a * s, b * s * (kind ? 0.6 : 1), 0).applyEuler(e).add(new THREE.Vector3(x, y, z)));
      for (const [k, u, v] of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [0, 0, 0], [2, 1, 1], [3, 0, 1]]) { const p = c[k], n = new THREE.Vector3(p.x, (p.y - cy) * 0.9 + 0.6, p.z).normalize(); cards.p.push(p.x, p.y, p.z); cards.n.push(n.x, n.y, n.z); cards.u.push(u, v); cards.c.push(shade, shade, shade); }
    };
    for (let n = 0; n < many; n++) {
      const r = (k) => hash(n, k, kind + 3);
      if (kind) { const t = n / many, y = 1.6 + t * 8.2, R = 2.5 * (1 - t) ** 0.85 + 0.15, a = n * 2.4; add(Math.cos(a) * R * 0.55, y, Math.sin(a) * R * 0.55, R * 0.62 + 0.35, -a + 1.57, -1.05, 0.55 + t * 0.5, y - 1); }
      else { const a = r(1) * 6.28, u = r(2) * 2 - 0.85, q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.55 + r(3) * 0.5, x = Math.cos(a) * q * 2.6 * k, y = 5.5 + u * 2.1 * k, z = Math.sin(a) * q * 2.6 * k; add(x, y, z, 1.05 + r(4) * 0.5, r(5) * 6.28, (r(6) - 0.5) * 1.4, 0.55 + 0.45 * smooth(3.4, 7, y) + k * 0.12, 5); }
    }
    return [geometry(g.parts.bark), geometry(cards)];
  };
  const near = [0, 1].map((k) => makeTree(k, touch ? 26 : 44, 1)), distant = [0, 1].map((k) => makeTree(k, 13, 1.75));
  const leafMat = [0, 1].map((k) => {
    const m = new THREE.MeshStandardMaterial({ map: leafTexture(!!k), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17; transformed.xz += (sin(uTime * 1.3 + ph) + .5 * sin(uTime * 3.1 + ph * 2. + position.y)) * .02 * position.y;\n#endif");
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"); // leaves light up as one round crown
    };
    return m;
  });
  const bark = std({ roughness: 0.95 }), wild = [];
  const want = touch ? 1500 : 4200;
  for (let n = 0; wild.length < want && n < want * 9; n++) {
    const a = hash(n, 1) * 6.283, d = Math.sqrt(hash(n, 2)) * 760, x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z), inCity = Math.max(Math.abs(x), Math.abs(z)) < EDGE + 2;
    if (y < 3.4 || y > 105 || fbm(x / 75 + 40, z / 75, 3) < (inCity ? 0.47 : 0.4)) continue;
    if (Math.abs(heightAt(x + 3, z) - y) + Math.abs(heightAt(x, z + 3) - y) > 2.6) continue;
    wild.push([x, y - 0.1, z, 0.75 + hash(n, 4) * 0.75, hash(n, 5) < smooth(10, 60, y) * 0.85 + 0.12 ? 1 : 0]);
  }
  const spot = new THREE.Object3D(), tint = new THREE.Color();
  // The forest is split into squares so that only the part in view is drawn. Far squares use simpler trees.
  const groves = new Map(), CELL = 180;
  function grove(key, detailed) {
    if (!groves.has(key)) groves.set(key, { meshes: [], detailed, list: [] });
    return groves.get(key);
  }
  function fill(g) {
    for (const m of g.meshes) { scene.remove(m); m.dispose(); }
    g.meshes = [];
    for (const k of [0, 1]) {
      const list = g.list.filter((t) => t[4] === k); if (!list.length) continue;
      (g.detailed ? near : distant)[k].forEach((geo, part) => {
        const m = new THREE.InstancedMesh(geo, part ? leafMat[k] : bark, list.length); m.castShadow = g.detailed; m.receiveShadow = !!part && g.detailed; m.userData.noAO = !!part;
        list.forEach(([x, y, z, s], n) => {
          const r = hash(x * 13, z * 13); spot.position.set(x, y, z); spot.rotation.set(0, r * 6.28, 0); spot.scale.set(s, s * (0.9 + r * 0.25), s); spot.updateMatrix(); m.setMatrixAt(n, spot.matrix);
          m.setColorAt(n, tint.setRGB(0.85 + hash(x * 7, z) * 0.45, 0.88 + r * 0.25, 0.7 + r * 0.3));
        });
        m.computeBoundingSphere(); scene.add(m); g.meshes.push(m);
      });
    }
  }
  function plant(cityTrees, inside) {
    for (const g of groves.values()) { g.was = g.list.length; g.list = []; }
    for (const t of wild) if (!inside(t[0], t[2])) { const a = Math.floor(t[0] / CELL + 0.5), b = Math.floor(t[2] / CELL + 0.5); grove(`${a},${b}`, Math.hypot(a, b) < 1.8).list.push(t); }
    grove("city", true).list = cityTrees;
    for (const [key, g] of groves) if (key === "city" || g.was !== g.list.length) fill(g);
  }

  /* the city: every building and street, joined by material */
  progress(0.92); await new Promise((r) => setTimeout(r));
  const city = new THREE.Group(); scene.add(city);
  const cache = new Map(), rising = [];
  let edges = [], rotors = [], smokes = [], lamps = [];
  const topOf = (g) => (g.top ??= Math.max(3, ...Object.values(g.parts).map((a) => { let t = 0; for (let n = 1; n < a.p.length; n += 3) t = Math.max(t, a.p[n]); return t; })));
  const model = (b) => { const key = `${b.kind}${b.level}-${b.seed}`; if (!cache.has(key)) cache.set(key, makeBuilding(b.kind, b.level, b.seed)); return cache.get(key); };
  function dress(parts, group) {
    for (const [m, part] of Object.entries(parts)) { const o = new THREE.Mesh(geometry(part), M[m]); o.castShadow = !["asphalt", "paving", "grass", "clear", "pool", "soil"].includes(m); o.receiveShadow = true; o.userData.noAO = m === "clear"; group.add(o); }
  }
  const wipe = (group) => { for (const o of [...group.children]) { o.geometry.dispose(); group.remove(o); } };
  function streets(c, g) {
    const seen = new Set(); edges = [];
    const nodes = new Set();
    for (const [i, j] of c.land) for (const [x, z, along] of [[i, j - 0.5, 0], [i, j + 0.5, 0], [i - 0.5, j, 1], [i + 0.5, j, 1]]) {
      const key = `${x},${z}`; if (seen.has(key)) continue; seen.add(key);
      const X = x * PITCH, Z = z * PITCH, y = GROUND + 0.02, L = 24, put = (m, a, b, w, d, h = 0.05, up = 0, o) => (along ? g.box(m, X + b, y + up, Z + a, d, h, w, o) : g.box(m, X + a, y + up, Z + b, w, h, d, o));
      const A = along ? [x, z - 0.5] : [x - 0.5, z], B = along ? [x, z + 0.5] : [x + 0.5, z]; edges.push([A, B]); nodes.add(A.join()); nodes.add(B.join());
      put("asphalt", 0, 0, L, 7.6);
      for (const s of [1, -1]) { put("paving", 0, s * 4.95, L, 2.1, 0.2); put("concrete", 0, s * 3.85, L, 0.22, 0.17, 0, { c: "#dcd8cf" }); }
      for (let n = -9; n <= 9; n += 3.6) put("wood", n, 0, 1.7, 0.14, 0.012, 0.05, { c: "#d9d6cc" });
      for (const s of [1, -1]) for (let n = -3; n <= 3; n += 1) put("wood", s * 10.8, n, 1.9, 0.5, 0.012, 0.05, { c: "#d9d6cc" });
      for (const [a, s] of [[-7, 1], [7, -1]]) { // street lamps
        const px = along ? X + s * 4.3 : X + a, pz = along ? Z + a : Z + s * 4.3; g.tube("rail", px, y, pz, 0.09, 0.06, 5.6, { n: 7 });
        const hx = along ? px - s * 0.7 : px, hz = along ? pz : pz - s * 0.7; g.box("rail", (px + hx) / 2, y + 5.55, (pz + hz) / 2, along ? 1.6 : 0.09, 0.09, along ? 0.09 : 1.6); g.box("lamp", hx - (along ? s * 0.4 : 0), y + 5.45, hz - (along ? 0 : s * 0.4), 0.4, 0.09, 0.4); lamps.push([hx, y + 0.24, hz]);
      }
      for (const [a, s] of [[5, 1], [-5, -1], [0.5, 1], [-0.5, -1]]) if (hash(x * 2, z * 2, a * 2) < 0.75) g.trees.push([along ? X + s * 5.3 : X + a, GROUND + 0.1, along ? Z + a : Z + s * 5.3, 0.46 + hash(x * 2, z * 2, a) * 0.14, 0]);
    }
    for (const n of nodes) { const [x, z] = n.split(",").map(Number); g.box("asphalt", x * PITCH, GROUND + 0.02, z * PITCH, 12, 0.05, 12); for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.box("paving", x * PITCH + s * 4.95, GROUND + 0.02, z * PITCH + t * 4.95, 2.1, 0.2, 2.1); }
  }
  M.lamp = flat("#e9e6da", 0.4, 0, { emissive: "#ffd6a0", emissiveIntensity: 0 });
  let owner = null;
  function rebuild(c) {
    owner = c; const g = new Model(); lamps = [];
    streets(c, g);
    const busy = new Set(rising.map((r) => r.lot));
    for (const b of c.lots) if (!busy.has(b)) { const [x, z] = lotSpot(b.i, b.j, b.k); g.add(model(b), x, GROUND, z, !(b.k & 2)); }
    wipe(city); dress(g.parts, city);
    rotors = g.rotors; smokes = g.smoke;
    const inside = (x, z) => c.land.some(([i, j]) => Math.abs(x - i * PITCH) < 19.5 && Math.abs(z - j * PITCH) < 19.5);
    plant(g.trees, inside);
    spin.count = Math.min(rotors.length, 200); glow.count = Math.min(lamps.length, 400);
    lamps.slice(0, 400).forEach((l, n) => { spot.position.set(...l); spot.rotation.set(-Math.PI / 2, 0, 0); spot.scale.setScalar(1); spot.updateMatrix(); glow.setMatrixAt(n, spot.matrix); }); glow.instanceMatrix.needsUpdate = true;
    for (const w of movers) w.reset();
  }
  function raise(c, b) { // new buildings grow out of the ground before joining the rest
    const group = new THREE.Group(), [x, z] = lotSpot(b.i, b.j, b.k), g = new Model().add(model(b), 0, 0, 0, !(b.k & 2));
    dress(g.parts, group); group.position.set(x, GROUND, z); scene.add(group); rising.push({ lot: b, group, t: 0 });
    puff(x, z, 26); rebuild(c);
  }

  /* turbine blades, lamp light, smoke */
  const blade = new Model(); for (let n = 0; n < 3; n++) { const a = n * 2.0944, C = Math.cos(a), S = Math.sin(a), at = (r, w, d) => [C * r - S * w, S * r + C * w, d]; blade.quad("w", at(0.03, 0.05, 0.03), at(0.25, 0.075, 0.05), at(1, 0.012, 0), at(1, -0.012, 0), [[0, 0], [1, 0], [1, 1], [0, 1]]); blade.quad("w", at(0.03, 0.05, 0.03), at(1, -0.012, 0), at(0.25, -0.04, -0.01), at(0.03, -0.05, 0.03), [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  const spin = new THREE.InstancedMesh(geometry(blade.parts.w), flat("#f1f2f0", 0.4, 0, { side: THREE.DoubleSide }), 200); spin.castShadow = true; spin.frustumCulled = false; scene.add(spin);
  const glowMat = new THREE.MeshBasicMaterial({ map: softDot(), color: "#ffcb94", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(21, 21), glowMat, 400); glow.frustumCulled = false; glow.userData.noAO = true; scene.add(glow);
  const MAXP = 260, puffs = [], pg = new THREE.BufferGeometry(); for (const [n, k] of [["position", 3], ["look", 4]]) pg.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAXP * k), k));
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: softDot() }, uScale: { value: 1 }, uLit: { value: 1 } }, vertexShader: "attribute vec4 look; varying vec4 vL; uniform float uScale; void main(){ vL = look; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * uScale / -p.z; }", fragmentShader: "varying vec4 vL; uniform sampler2D uMap; uniform float uLit; void main(){ gl_FragColor = vec4(mix(vec3(.62,.63,.65), vec3(.6,.5,.38), vL.z) * uLit, texture2D(uMap, gl_PointCoord).a * vL.y);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const smoke = new THREE.Points(pg, smokeMat); smoke.frustumCulled = false; scene.add(smoke);
  const puff = (x, z, n) => { for (let i = 0; i < n; i++) puffs.push({ x: x + (Math.random() - 0.5) * 11, y: GROUND + 0.6, z: z + (Math.random() - 0.5) * 11, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, vz: (Math.random() - 0.5) * 3, s: 2 + Math.random() * 3, g: 3, a: 0.4, t: 0, life: 1.2 + Math.random(), dust: 1 }); };

  /* cars and people follow the streets */
  const carBody = new Model(), carRest = new Model(), carLight = new Model();
  const hull = (m, pts, w, c) => { for (let n = 0; n < pts.length; n++) { const a = pts[n], b = pts[(n + 1) % pts.length]; m.quad("w", [w, a[1], a[0]], [-w, a[1], a[0]], [-w, b[1], b[0]], [w, b[1], b[0]], [[0, 0], [1, 0], [1, 1], [0, 1]], c); } for (const s of [1, -1]) for (let n = 1; n < pts.length - 1; n++) { const t = [[s * w, pts[0][1], pts[0][0]], [s * w, pts[n][1], pts[n][0]], [s * w, pts[n + 1][1], pts[n + 1][0]]]; if (s < 0) t.reverse(); m.quad("w", t[0], t[1], t[2], t[2], [[0, 0], [1, 0], [1, 1], [1, 1]], c); } };
  hull(carBody, [[-2.1, 0.32], [-2.15, 0.85], [-1.7, 1], [1.05, 0.98], [2.05, 0.78], [2.1, 0.32]].reverse(), 0.88, "#fff"); hull(carBody, [[-1.15, 1.44], [0.2, 1.44], [0.25, 1.4], [-1.2, 1.4]].reverse(), 0.7, "#fff");
  hull(carRest, [[-1.75, 0.98], [-1.2, 1.42], [0.25, 1.42], [1.05, 0.97]].reverse(), 0.74, "#10161b");
  for (const x of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) carRest.box("w", x, 0.02, z, 0.22, 0.6, 0.46, { c: "#0c0c0d" }).box("w", x, 0.11, z, 0.2, 0.42, 0.62, { c: "#0c0c0d" });
  for (const x of [-0.6, 0.6]) { carLight.box("w", x, 0.62, 2.04, 0.32, 0.14, 0.1, { c: "#fff3d8" }); carLight.box("w", x, 0.7, -2.12, 0.34, 0.12, 0.08, { c: "#c01008" }); }
  const who = new Model(); who.tube("w", 0, 0, 0, 0.14, 0.2, 0.85, { n: 7, c: "#2c3140" }).tube("w", 0, 0.8, 0, 0.2, 0.24, 0.65, { n: 8 }).tube("w", 0, 1.48, 0, 0.12, 0.13, 0.28, { n: 8, c: "#a87a5c" });
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true }), flock = (list, n) => list.map(([g, m]) => { const o = new THREE.InstancedMesh(geometry(g.parts.w), m, n); o.castShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; });
  const PAINT = ["#e8e8e6", "#1d2226", "#8d2320", "#24466b", "#9aa3a8", "#c8862a", "#3d5a4a", "#e8e8e6", "#565b60"], CLOTHES = ["#b5473c", "#e3dccb", "#3c6e71", "#d9a441", "#51557e", "#f0f0ee", "#2d3436"];
  function mover(parts, max, offset, speed, colours, need) {
    const list = [];
    const meshes = flock(parts, max), next = (a, from) => { const o = []; for (const [p, q] of edges) { if (p.join() === a.join()) o.push(q); if (q.join() === a.join()) o.push(p); } const turn = o.filter((n) => !from || n.join() !== from.join()); return (turn.length ? turn : o)[(Math.random() * (turn.length || o.length)) | 0]; };
    const place = (w) => { const dx = Math.sign(w.b[0] - w.a[0]), dz = Math.sign(w.b[1] - w.a[1]); return [mix(w.a[0], w.b[0], w.t) * PITCH - dz * offset * w.side, mix(w.a[1], w.b[1], w.t) * PITCH + dx * offset * w.side, dx, dz]; };
    return {
      reset() { list.length = Math.min(list.length, max); for (const w of list) if (!edges.some(([p, q]) => (p.join() === w.a.join() && q.join() === w.b.join()) || (q.join() === w.a.join() && p.join() === w.b.join()))) { const e = edges[0]; w.a = e[0]; w.b = e[1]; } },
      update(dt, people) {
        const n = Math.min(max, need(people));
        while (list.length < n && edges.length) { const e = edges[(Math.random() * edges.length) | 0], f = Math.random() < 0.5, w = { a: e[f ? 0 : 1], b: e[f ? 1 : 0], t: Math.random(), v: speed * (0.75 + Math.random() * 0.5), side: offset > 4 && Math.random() < 0.5 ? -1 : 1, c: colours[(Math.random() * colours.length) | 0] }; [w.x, w.z, w.dx, w.dz] = place(w); list.push(w); }
        list.length = n;
        list.forEach((w, k) => {
          w.t += (w.v * dt) / PITCH; if (w.t >= 1) { const b = w.b; w.b = next(b, w.a); w.a = b; w.t -= 1; }
          const [x, z, dx, dz] = place(w), e = 1 - Math.exp(-dt * 3.4); w.x += (x - w.x) * e; w.z += (z - w.z) * e; w.dx += (dx - w.dx) * e; w.dz += (dz - w.dz) * e;
          spot.position.set(w.x, GROUND + (offset > 4 ? 0.22 : 0.07), w.z); spot.rotation.set(0, Math.atan2(w.dx, w.dz), 0); spot.scale.setScalar(1); spot.updateMatrix();
          for (const m of meshes) m.setMatrixAt(k, spot.matrix); meshes[0].setColorAt(k, tint.set(w.c));
        });
        for (const m of meshes) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (meshes[0].instanceColor) meshes[0].instanceColor.needsUpdate = true;
      },
    };
  }
  const movers = [
    mover([[carBody, flat("#ffffff", 0.25, 0.45)], [carRest, flat("#ffffff", 0.25, 0.3)], [carLight, lightMat]], touch ? 40 : 90, 1.9, 8, PAINT, (p) => (3 + p / 14) | 0),
    mover([[who, flat("#ffffff", 0.9)]], touch ? 50 : 160, 5, 1.4, CLOTHES, (p) => (4 + p / 5) | 0),
  ];

  /* markers */
  const edgeBox = (w) => { const m = new Model(), t = 0.35; for (const s of [1, -1]) { m.box("w", 0, 0, s * (w / 2 - t / 2), w, 0.12, t); m.box("w", s * (w / 2 - t / 2), 0, 0, t, 0.12, w); } return geometry(m.parts.w); };
  const marker = (w, colour, opacity) => { const o = new THREE.Mesh(edgeBox(w), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, toneMapped: false })), f = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })); o.add(f); o.visible = false; o.userData.noAO = f.userData.noAO = true; scene.add(o); return o; };
  const pickLot = marker(12, "#ffe9b0", 0.95), pickLand = marker(35, "#ffe9b0", 0.95);
  const empty = new THREE.InstancedMesh(edgeBox(11), new THREE.MeshBasicMaterial({ color: "#c9f3dc", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), 200); empty.count = 0; empty.frustumCulled = false; empty.userData.noAO = true; scene.add(empty);

  /* camera */
  const view = { x: 0, z: 0, yaw: 0.62, pitch: 0.52, far: 125 }, now = { ...view };
  const limit = () => { view.x = clamp(view.x, -EDGE - 20, EDGE + 20); view.z = clamp(view.z, -EDGE - 20, EDGE + 60); view.pitch = clamp(view.pitch, 0.16, 1.35); view.far = clamp(view.far, 28, 340); };
  const ray = new THREE.Raycaster(), flatPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND), hit = new THREE.Vector3();
  function pointAt(px, py) { ray.setFromCamera({ x: (px / innerWidth) * 2 - 1, y: 1 - (py / innerHeight) * 2 }, camera); return ray.ray.intersectPlane(flatPlane, hit) ? { x: hit.x, z: hit.z } : null; }
  // Tall buildings hide the ground behind them, so a tap also checks the front of each building.
  function lotUnder(px, py, c) {
    const p = pointAt(px, py), box = new THREE.Box3(), at = new THREE.Vector3(); let best = null, near = p ? ray.ray.origin.distanceTo(hit) : 1e9;
    for (const b of c.lots) { const [x, z] = lotSpot(b.i, b.j, b.k), h = topOf(model(b)); box.min.set(x - 5, GROUND, z - 5); box.max.set(x + 5, GROUND + h * 0.96, z + 5); if (ray.ray.intersectBox(box, at)) { const d = ray.ray.origin.distanceTo(at); if (d < near) { near = d; best = b; } } }
    if (best) return { i: best.i, j: best.j, k: best.k, lot: best };
    if (!p) return null;
    const i = Math.round(p.x / PITCH), j = Math.round(p.z / PITCH); if (Math.abs(i) > REACH || Math.abs(j) > REACH) return null;
    const k = (p.x > i * PITCH ? 1 : 0) + (p.z > j * PITCH ? 2 : 0), onLot = Math.max(Math.abs(p.x - i * PITCH), Math.abs(p.z - j * PITCH)) < 12.4;
    return { i, j, k, onLot, lot: c.lots.find((b) => b.i === i && b.j === j && b.k === k) };
  }

  /* picture quality: 0 fast, 1 high, 2 ultra */
  let level = 1, trim = 1, composer = null, ao = null, bloom = null;
  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), full = Math.max(devicePixelRatio, 1080 / h); // at least Full HD lines on high and ultra
    renderer.setPixelRatio(level === 2 ? Math.min(2, full) : level === 1 ? Math.min(touch ? 1.6 : 1.75, full) * trim : Math.min(1, devicePixelRatio)); renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio()); composer?.setSize(w, h);
    camera.aspect = w / h; camera.fov = w < h ? 50 : 36; camera.updateProjectionMatrix();
    smokeMat.uniforms.uScale.value = (h * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  function quality(n) {
    level = n; composer?.dispose(); ao?.dispose(); bloom?.dispose(); composer = ao = bloom = null;
    const size = [1024, 2048, 4096][n]; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (n) {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: n === 2 ? 4 : 2 })); composer.addPass(new RenderPass(scene, camera));
      if (n === 2) {
        ao = new GTAOPass(scene, camera, 4, 4); ao.updateGtaoMaterial({ radius: 2.6, distanceExponent: 1.4, thickness: 2, scale: 1.15, samples: 12 }); ao.blendIntensity = 0.85;
        const hide = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { hide(); scene.traverse((o) => { if (o.userData.noAO) o.visible = false; }); };
        composer.addPass(ao);
      }
      composer.addPass((bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.22, 0.5, 1.05))); composer.addPass(new OutputPass());
    }
    resize();
  }

  /* the day */
  let hour = 9.2, envAt = -99, clock = 0;
  const dir = new THREE.Vector3();
  function light(force) {
    const a = ((hour - 6) / 24) * 6.28319, up = Math.sin(a) * 0.86; // sun height from -0.86 to 0.86
    const e = clamp(up, -0.35, 1); let n = 0; while (n < KEYS.length - 2 && e > KEYS[n + 1][0]) n++;
    const A = KEYS[n], B = KEYS[n + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1);
    U.uTop.value.lerpColors(A[1], B[1], t); U.uLow.value.lerpColors(A[2], B[2], t); U.uGlow.value.lerpColors(A[3], B[3], t);
    night.value = smooth(0.06, -0.12, up);
    dir.set(-Math.cos(a) * 0.8, up, 0.52).normalize(); if (up < -0.03) dir.set(Math.cos(a) * 0.8, Math.max(0.24, -up), 0.45).normalize(); // the moon takes over
    U.uSun.value.copy(dir); sun.color.copy(U.uGlow.value);
    sun.intensity = mix(A[4], B[4], t) * (up < 0 ? smooth(0, -0.08, Math.min(0, up + 0.0)) * 0.9 + 0.1 : smooth(-0.01, 0.08, up) * 0.95 + 0.05);
    scene.fog.color.copy(U.uLow.value).lerp(U.uTop.value, 0.12); U.uLand.value.copy(U.uLow.value).multiplyScalar(0.22);
    const k = night.value; for (const m of ["brick", "render", "office", "glass"]) M[m].emissiveIntensity = k * 1.15; M.lit.emissiveIntensity = 0.12 + k * 2; M.lamp.emissiveIntensity = k * 9; glowMat.opacity = k * 0.2; M.beacon.emissiveIntensity = 0.6 + k * 5; M.glow.emissiveIntensity = 0.5 + k * 2.2;
    lightMat.color.setScalar(0.5 + k * 3.4); smokeMat.uniforms.uLit.value = 0.16 + (1 - k) * 0.85;
    renderer.toneMappingExposure = mix(1.06, 1.3, k);
    if (force || clock - envAt > 4) { envAt = clock; const old = env; env = pmrem.fromScene(skyScene, 0, 0.1, 100); scene.environment = env.texture; scene.environmentIntensity = 1.15 + night.value * 0.9; old?.dispose(); }
  }

  renderer.shadowMap.autoUpdate = false;
  let climb = 0, shadowTurn = 0, slow = 0, lastFrame = 0, frames = 0, since = 0, auto = true, onLevel = () => {};
  const api = {
    renderer, scene, camera, view, raise, rebuild, pointAt, lotUnder, resize, quality, puff,
    get level() { return level; }, get auto() { return auto; }, set auto(v) { auto = v; slow = 0; trim = 1; }, set trim(v) { trim = v; resize(); }, set onLevel(f) { onLevel = f; },
    get hour() { return hour; }, setHour(h) { hour = ((h % 24) + 24) % 24; light(true); },
    snap() { limit(); Object.assign(now, view); },
    mark(spotAt, landAt) { pickLot.visible = !!spotAt; if (spotAt) { const [x, z] = lotSpot(...spotAt); pickLot.position.set(x, GROUND + 0.3, z); } pickLand.visible = !!landAt; if (landAt) pickLand.position.set(landAt[0] * PITCH, GROUND + 0.4, landAt[1] * PITCH); },
    showEmpty(c, on) { let n = 0; if (on) for (const [i, j] of c.land) for (let k = 0; k < 4; k++) if (!c.lots.some((b) => b.i === i && b.j === j && b.k === k)) { const [x, z] = lotSpot(i, j, k); spot.position.set(x, GROUND + 0.15, z); spot.rotation.set(0, 0, 0); spot.scale.setScalar(1); spot.updateMatrix(); empty.setMatrixAt(n++, spot.matrix); } empty.count = n; empty.instanceMatrix.needsUpdate = true; },
    claimable: (c, i, j) => !owns(c, i, j) && canClaim(c, i, j),
    frame(dt, people, wind = 1) {
      clock += dt; time.value += dt;
      hour = (hour + (dt * 24) / 600 * (hour > 20.5 || hour < 4.5 ? 2 : 1)) % 24; // ten-minute days with short nights
      light();
      limit(); const e = 1 - Math.exp(-dt * 9); for (const k in view) now[k] += (view[k] - now[k]) * e;
      const cp = Math.cos(now.pitch) * now.far; camera.position.set(now.x + Math.sin(now.yaw) * cp, GROUND + 2 + Math.sin(now.pitch) * now.far, now.z + Math.cos(now.yaw) * cp);
      camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 4, 3); let lift = 0; for (const b of owner?.lots ?? []) { // never let the camera end up inside a building
        const [x, z] = lotSpot(b.i, b.j, b.k), g = cache.get(`${b.kind}${b.level}-${b.seed}`);
        const inside = 11 - Math.max(Math.abs(camera.position.x - x), Math.abs(camera.position.z - z)); if (inside > 0 && g) lift = Math.max(lift, (GROUND + topOf(g) + 4) * smooth(0, 4, inside));
      }
      climb += (Math.max(0, lift - camera.position.y) - climb) * (1 - Math.exp(-dt * 6)); camera.position.y += climb;
      camera.lookAt(now.x, GROUND + 3, now.z); dome.position.copy(camera.position);
      const R = clamp(now.far * 1.15, 60, 260), T = (R * 2) / sun.shadow.mapSize.x, sc = sun.shadow.camera; // shadows follow the view in whole texels, so they do not shimmer
      if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 10; sc.far = 1100; sc.updateProjectionMatrix(); }
      sun.target.position.set(Math.round(now.x / T / 8) * T * 8, GROUND, Math.round(now.z / T / 8) * T * 8); sun.position.copy(sun.target.position).addScaledVector(dir, 520);
      for (let n = rising.length - 1; n >= 0; n--) { const r = rising[n]; r.t += dt / 1.5; const s = 1 - (1 - Math.min(1, r.t)) ** 3; r.group.scale.set(1, Math.max(0.01, s), 1); if (r.t >= 1) { scene.remove(r.group); wipe(r.group); rising.splice(n, 1); rebuild(owner); } }
      rotors.slice(0, 200).forEach(([x, y, z, r, turn], n) => { spot.position.set(x, y, z); spot.rotation.set(0, turn ? Math.PI : 0, clock * wind * (9 / r + 0.4) + n * 1.7); spot.scale.setScalar(r); spot.updateMatrix(); spin.setMatrixAt(n, spot.matrix); }); spin.instanceMatrix.needsUpdate = true;
      for (const [x, y, z] of smokes) if (puffs.length < MAXP - 40 && Math.random() < dt * 2.2) puffs.push({ x, y, z, vx: 1.1, vy: 2.3, vz: 0.5, s: 1.5, g: 1.6, a: 0.3, t: 0, life: 5, dust: 0 });
      const P = pg.attributes.position.array, L = pg.attributes.look.array; let n = 0;
      for (let q = puffs.length - 1; q >= 0; q--) { const p = puffs[q]; p.t += dt; if (p.t > p.life) { puffs.splice(q, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (n < MAXP) { P.set([p.x, p.y, p.z], n * 3); L.set([p.s + p.g * p.t, p.a * (1 - p.t / p.life) * Math.min(1, p.t * 4), p.dust, 0], n++ * 4); } }
      pg.setDrawRange(0, n); pg.attributes.position.needsUpdate = pg.attributes.look.needsUpdate = true;
      for (const m of movers) m.update(dt, people);
      renderer.shadowMap.needsUpdate = ++shadowTurn % (3 - level) === 0; // slower machines refresh shadows less often
      composer ? composer.render(dt) : renderer.render(scene, camera);
      const t = performance.now(), gap = (t - lastFrame) / 1000; lastFrame = t; // real time; longer gaps mean the browser paused the page
      if (gap < 0.45) { frames++; since += gap; } if (since > 2) { const fps = frames / since; frames = since = 0; slow = fps < (level === 2 ? 38 : 24) ? slow + 1 : 0; if (auto && level && slow && !document.hidden) { slow = 0; if (level === 1 && trim === 1) { trim = 0.72; resize(); } else { quality(level - 1); onLevel(level); } } /* first fewer pixels, then simpler effects */ }
    },
  };
  const card = (() => { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; })();
  api.best = !touch && /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M/i.test(card) ? 2 : 1; // graphics cards start on ultra
  light(true); quality(api.best); progress(1);
  return api;
}
