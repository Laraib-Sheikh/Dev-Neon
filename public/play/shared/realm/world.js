// The landscape behind the realistic 3D strategy games: sky, light, ground, water, forest, weather and camera.
// It uses the same look as Afterworld. Each game brings its own land.js and adds its own models.
import * as THREE from "three";
import { EffectComposer } from "../three-hd/postprocessing/EffectComposer.js";
import { RenderPass } from "../three-hd/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../three-hd/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../three-hd/postprocessing/OutputPass.js";
import { GTAOPass } from "../three-hd/postprocessing/GTAOPass.js";
import { surfaceMaps, leafTexture, softDot } from "../../afterworld/textures.js";
import { Model, geometry } from "./model.js";
import { prepare } from "./prepare.js";
import { DEPTH, axis, clamp, field, hash, mix, smooth } from "./shape.js";

// Light through the day: sun height, sky top, horizon, sunlight, strength
export const EARTH = [
  [-0.35, "#0a1630", "#1c3050", "#9db6ea", 1.5], [-0.1, "#13244c", "#4a4a68", "#a3b4dc", 1.1], [-0.01, "#2a4478", "#eba070", "#ffb380", 1.0],
  [0.12, "#3a68a8", "#f3c49a", "#ffc48c", 3.6], [0.35, "#2a62a8", "#b9cfdd", "#ffe2bd", 4.6], [1, "#1f58a6", "#a9c8e2", "#fff3e0", 5.0],
];
const SKY = /* glsl */`
  varying vec3 vDir;
  uniform vec3 uSun, uTop, uLow, uGlow, uLand; uniform float uTime, uNight, uDisc, uCover, uDim;
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir); float y = max(d.y, 0.), s = max(dot(d, uSun), 0.);
    vec3 c = mix(uLow, uTop, 1. - exp(-y * 4.2));
    c += uGlow * (pow(s, 6.) * .16 + pow(s, 90.) * .35) * (1. - uNight) * uDim;
    if (uNight > .01 && uDisc > .5) { vec2 q = d.xz / (abs(d.y) + .4) * 190.; float r = h2(floor(q)); vec2 o = fract(q) - .5; c += step(.988, r) * smoothstep(.22, .0, length(o)) * (r - .985) * 190. * uNight * uDim * smoothstep(.03, .3, y); }
    if (d.y > .015 && uCover > .01) {
      vec2 q = d.xz / (d.y + .13) * 1.05 + uTime * .0035; float n = fb(q + fb(q * .5) * .8), lo = .62 - .3 * uCover, m = smoothstep(lo, lo + .31, n) * smoothstep(.015, .2, d.y) * min(1., uCover * 4.);
      float shade = clamp((fb(q + uSun.xz * .16) - n) * 3.2 + .62, 0., 1.);
      vec3 lit = mix(uLow * .62 + uTop * .25, uGlow * .34 + uLow * .5, shade) * mix(.55, 1., uDim) + uGlow * pow(s, 12.) * .35 * (1. - m) * uDim;
      c = mix(c, lit * mix(1., .5, uNight), m * .88);
    }
    c += uGlow * uDisc * uDim * smoothstep(.99955, .99985, dot(d, uSun)) * mix(22., 3., uNight);
    c = mix(c, uDisc > .5 ? uLow : uLand, smoothstep(.0, -.06, d.y));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// Ground colours: grass on flat land, rock on slopes, sand by the water, snow on top
export const MEADOW = /* glsl */`
  vec3 g = mix(texture2D(map, w / 11.).rgb, texture2D(map, w.yx / 37.).rgb, .45); g *= mix(vec3(.78,.92,.72), vec3(1.42,1.2,.82), smoothstep(.3,.7,a)) * (.95 + b * .8);
  float hi = vW.y + (b - .5) * 34.;
  vec3 c = mix(g, rock, max(smoothstep(.16, .32, slope + (b - .5) * .12), smoothstep(85., 130., hi)));
  c = mix(c, vec3(.55,.46,.32) * (.75 + b * .5), smoothstep(3.6, 1.6, vW.y + (b - .5) * 2.));
  c = mix(c, vec3(.86,.9,.95), smoothstep(150., 185., hi) * smoothstep(.62, .38, slope));`;

/* options: land {url, L}, surfaces, keys, keys2 (second look, mixed by blend), ground (GLSL), groundMap, uniforms,
   seg, trees, limit {x, z, near, far}, day (seconds), fog, cover, shallow and deep water colours */
export async function makeWorld(canvas, { touch, progress, ...o }) {
  const L = o.land.L, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: /[?&]shot/.test(location.search) });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 1, 6200), time = { value: 0 }, night = { value: 0 }, fog = o.fog ?? 0.00052;
  scene.fog = new THREE.FogExp2("#a9c8e2", fog);
  const rest = () => new Promise((r) => setTimeout(r)); // lets the page respond between heavy steps

  /* surfaces and materials */
  const seg = touch ? Math.round(o.seg * 0.6) : o.seg, names = [...new Set([...o.surfaces, "grass", "rock", "waves"])];
  const made = await prepare({ big: !touch, seg, trees: touch ? Math.round(o.trees * 0.4) : o.trees, land: o.land.url, surfaces: names }, (p) => progress(p * 0.75));
  const tex = Object.fromEntries(names.map((n) => [n, surfaceMaps(made.surfaces[n])]));
  for (const maps of Object.values(tex)) for (const t of new Set(Object.values(maps))) if (t.isTexture) { renderer.initTexture(t); await rest(); }
  const std = (p) => new THREE.MeshStandardMaterial({ vertexColors: true, ...p }), flat = (color, roughness, metalness = 0, p) => std({ color, roughness, metalness, ...p }), two = { side: THREE.DoubleSide };
  const WINDOWS = ["brick", "render", "office", "glass"].filter((n) => tex[n]), M = {};
  for (const n of names) if (n !== "waves") M[n] = std(WINDOWS.includes(n) ? { ...tex[n], emissive: "#ffffff", emissiveIntensity: 0, envMapIntensity: n === "glass" ? 1.9 : 1.25 } : tex[n]);
  if (M.plaster) M.plaster.side = THREE.DoubleSide;
  Object.assign(M, {
    wood: flat("#ffffff", 0.75), white: flat("#eef0ee", 0.4), rail: flat("#4a4f52", 0.45, 0.6), pane: flat("#3b4c58", 0.06, 0.85), copper: flat("#6fa08e", 0.55, 0.3), gold: flat("#e2b04a", 0.25, 1), steel: flat("#c4c9cc", 0.28, 0.9),
    paint: flat("#ffffff", 0.35, 0.15), dull: flat("#ffffff", 0.95), lit: flat("#4a5a64", 0.08, 0.7, { emissive: "#ffcf90", emissiveIntensity: 0 }), lamp: flat("#e9e6da", 0.4, 0, { emissive: "#ffd6a0", emissiveIntensity: 0 }),
    glow: flat("#dff6f2", 0.3, 0, { emissive: "#7fe9dc", emissiveIntensity: 0.4 }), beacon: flat("#a02018", 0.4, 0, { emissive: "#ff2a1a", emissiveIntensity: 1 }), hedge: std({ ...tex.grass, color: "#7f9a62" }),
    crop: flat("#ffffff", 0.9, 0, two), cloth: flat("#ffffff", 0.85, 0, two), solar: flat("#16284a", 0.12, 0.6), pool: flat("#1d5a66", 0.05, 0.1), clear: flat("#cfe6e6", 0.05, 0.1, { transparent: true, opacity: 0.28, depthWrite: false, ...two }),
  });

  /* sky */
  const col = () => ({ value: new THREE.Color() }), U = { uSun: { value: new THREE.Vector3() }, uTop: col(), uLow: col(), uGlow: col(), uLand: col(), uTime: time, uNight: night, uCover: { value: o.cover ?? 0.5 }, uDim: { value: 1 } };
  const vert = "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
  const skyMat = (disc) => new THREE.ShaderMaterial({ uniforms: { ...U, uDisc: { value: disc } }, vertexShader: vert, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5600, 40, 24), skyMat(1)); dome.renderOrder = -5; dome.frustumCulled = false; dome.userData.noAO = true; scene.add(dome);
  const skyScene = new THREE.Scene(); skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat(0)));
  const pmrem = new THREE.PMREMGenerator(renderer); let env = null;
  const sun = new THREE.DirectionalLight("#fff", 4); sun.castShadow = true; sun.shadow.normalBias = 0.35; sun.shadow.bias = -0.0002; scene.add(sun, sun.target);

  /* ground */
  progress(0.78); await rest();
  const land = new THREE.PlaneGeometry(L.SIZE, L.SIZE, seg, seg).rotateX(-Math.PI / 2), P = land.attributes.position.array; P.set(made.land); land.computeVertexNormals();
  const lines = Array.from({ length: seg + 1 }, (_, n) => axis(n, seg, L)), cellOf = (v) => { let a = 0, b = seg; while (b - a > 1) { const m = (a + b) >> 1; if (lines[m] <= v) a = m; else b = m; } return a; };
  // The exact height of the ground you see, so that things stand on it and not above or below it
  function ground(x, z) {
    if (Math.abs(x) >= L.SIZE / 2 || Math.abs(z) >= L.SIZE / 2) return L.heightAt(x, z);
    const i = cellOf(x), j = cellOf(z), u = (x - lines[i]) / (lines[i + 1] - lines[i]), v = (z - lines[j]) / (lines[j + 1] - lines[j]), h = (a, b) => P[((j + b) * (seg + 1) + i + a) * 3 + 1];
    return u + v < 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v);
  }
  // Lowers or raises the ground along a railway. points are [x, z, height]; the land around blends in.
  const raw = P.slice();
  function carve(points, flat = 6.5) {
    const near = new Map(), W = seg + 1; P.set(raw);
    for (const [x, z, y] of points) for (let j = Math.max(0, cellOf(z - 26)); j <= seg && lines[j] < z + 26; j++) for (let i = Math.max(0, cellOf(x - 26)); i <= seg && lines[i] < x + 26; i++) { const d = Math.hypot(lines[i] - x, lines[j] - z), n = j * W + i, o = near.get(n); if (d < 26 && (!o || d < o[0])) near.set(n, [d, y]); }
    for (const [n, [d, y]] of near) { const h = raw[n * 3 + 1]; P[n * 3 + 1] = mix(h, y, 1 - smooth(flat, Math.min(26, flat + 6 + Math.abs(h - y) * 1.5), d)); }
    land.attributes.position.needsUpdate = true; land.computeVertexNormals(); shadowTurn = -1;
  }
  const cloudNoise = (() => { const n = made.clouds, d = new Uint8Array(256 * 256 * 4); n.forEach((v, i) => d.set([v * 255, v * 255, v * 255, 255], i * 4)); const t = new THREE.DataTexture(d, 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const gm = tex[o.groundMap ?? "grass"], extra = o.uniforms ?? {}, declare = Object.keys(extra).map((k) => `uniform float ${k};`).join(" ");
  const soil = new THREE.MeshStandardMaterial({ map: gm.map, normalMap: gm.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.95 });
  soil.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, extra, { uRock: { value: tex.rock.map }, uGrass: { value: tex.grass.map }, uNoise: { value: cloudNoise } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position; vN = normal;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = position.xz / 11.; vNormalMapUv = vMapUv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW, vN; uniform sampler2D uRock, uGrass, uNoise; ${declare}`).replace("#include <map_fragment>", `
      vec3 n0 = normalize(vN); vec2 w = vW.xz;
      float a = texture2D(uNoise, w / 310.).r, b = texture2D(uNoise, w / 61.).r, slope = 1. - n0.y;
      vec3 k = abs(n0) + .001; k = pow(k, vec3(4.)); k /= k.x + k.y + k.z;
      vec3 rock = texture2D(uRock, vW.zy / 34.).rgb * k.x + texture2D(uRock, vW.xz / 34.).rgb * k.y + texture2D(uRock, vW.xy / 34.).rgb * k.z; rock *= .5 + b * .75;
      ${o.ground ?? MEADOW}
      diffuseColor.rgb *= c;`);
  };
  const hills = new THREE.Mesh(land, soil); hills.receiveShadow = true; scene.add(hills);

  /* water, with the depth of the bottom baked in so the shallows look clear */
  const depthMap = new THREE.DataTexture(made.depth, DEPTH, DEPTH); depthMap.magFilter = depthMap.minFilter = THREE.LinearFilter; depthMap.needsUpdate = true;
  const level0 = { value: 0 }, swell = { value: 1 }, vec = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(",")})`;
  const seaMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.3 });
  seaMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDepth: { value: depthMap }, uWave: { value: tex.waves.normalMap }, uNoise: { value: cloudNoise }, uTime: time, uLevel: level0, uSwell: swell });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform sampler2D uDepth, uWave, uNoise; uniform float uTime, uLevel, uSwell;").replace("#include <map_fragment>", `
      vec2 du = vW.xz / ${L.DEPTH_WIDTH.toFixed(1)} + .5; float dep = ((du.x > 0. && du.x < 1. && du.y > 0. && du.y < 1.) ? 24. - texture2D(uDepth, du).r * 31.875 : 24.) + uLevel;
      float fz = texture2D(uNoise, vW.xz / 24. + uTime * .006).r;
      float foam = smoothstep(1.5, .1, dep + sin(uTime * .7 + dep * 3.) * .35 - (fz - .5) * 3.2);
      float caps = smoothstep(.62, .8, texture2D(uNoise, vW.xz / 90. + uTime * vec2(.012, .008)).r * .5 + fz * .5) * max(0., uSwell - 1.) * .6;
      diffuseColor.rgb = mix(mix(${vec(o.shallow ?? [0.1, 0.3, 0.29])}, ${vec(o.deep ?? [0.012, 0.062, 0.092])}, 1. - exp(-max(dep, 0.) * .19)), vec3(.85), clamp(foam * .75 + caps, 0., 1.));
      diffuseColor.a = clamp(.22 + dep * .13 + foam, 0., 1.);`).replace("#include <normal_fragment_maps>", `
      vec2 p = vW.xz; vec3 w1 = texture2D(uWave, p / 27. + uTime * vec2(.011,.007)).xyz + texture2D(uWave, p.yx / 71. - uTime * vec2(.004,.006)).xyz + texture2D(uWave, p / 9. - uTime * vec2(.02,.013)).xyz - 1.5;
      float calm = .34 * uSwell * exp(-length(vViewPosition) * .0011);
      normal = normalize((viewMatrix * vec4(normalize(vec3(w1.x * calm, 1., w1.y * calm)), 0.)).xyz);`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(11000, 11000).rotateX(-Math.PI / 2), seaMat); sea.receiveShadow = true; sea.userData.noAO = true; scene.add(sea);

  /* trees: 0 broad, 1 pine, 2 palm. A trunk and many sprays of leaves, bent by the wind */
  progress(0.84); await rest();
  const makeTree = (kind, many, big) => {
    const g = new Model(), cards = { p: [], n: [], u: [], c: [] };
    const corner = (p, u, v, n, shade) => { cards.p.push(p.x, p.y, p.z); cards.n.push(n.x, n.y, n.z); cards.u.push(u, v); cards.c.push(shade, shade, shade); };
    if (kind === 2) {
      const bend = (t) => [Math.sin(t * 1.3) * 1.6, t * 7.4 - 0.4, t * t * 0.5]; for (let i = 0; i < 6; i++) g.pipe("bark", bend(i / 6), bend((i + 1) / 6), 0.24 - i * 0.018, { n: 6, c: "#8a7458" });
      const top = new THREE.Vector3(...bend(1)), fronds = Math.round(many / 3);
      for (let f = 0; f < fronds; f++) { const a = f * 2.4, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-out.z, 0, out.x), lift = 0.95 - (f / fronds) * 0.9, at = (t) => top.clone().addScaledVector(out, t * 3.3).add(new THREE.Vector3(0, lift * t * 2.4 - t * t * 3.1, 0));
        for (let i = 0; i < 4; i++) { const p = at(i / 4), q = at((i + 1) / 4), w = 0.72 * big, n = new THREE.Vector3(out.x * 0.4, 0.9, out.z * 0.4), s = 0.7 + lift * 0.4, c = [p.clone().addScaledVector(side, -w), p.clone().addScaledVector(side, w), q.clone().addScaledVector(side, w), q.clone().addScaledVector(side, -w)]; for (const [k, u, v] of [[0, 0, i / 4], [1, 1, i / 4], [2, 1, (i + 1) / 4], [0, 0, i / 4], [2, 1, (i + 1) / 4], [3, 0, (i + 1) / 4]]) corner(c[k], u, v, n, s); } }
      return [geometry(g.parts.bark), geometry(cards)];
    }
    g.tube("bark", 0, -0.4, 0, kind ? 0.24 : 0.3, kind ? 0.05 : 0.14, kind ? 9 : 4.6, { n: 7, c: "#5b4734", cap: false });
    if (!kind) for (let b = 0; b < 4; b++) { const a = b * 1.7; g.quad("bark", [0, 2.6, 0], [0.16, 2.5, 0], [Math.cos(a) * 1.9, 4.8, Math.sin(a) * 1.9], [Math.cos(a) * 1.9, 4.9, Math.sin(a) * 1.9], [[0, 0], [1, 0], [1, 1], [0, 1]], "#5b4734"); }
    const add = (x, y, z, s, ry, rx, shade, cy) => {
      const e = new THREE.Euler(rx, ry, 0, "YXZ"), c = [[-big, -big], [big, -big], [big, big], [-big, big]].map(([a, b]) => new THREE.Vector3(a * s, b * s * (kind ? 0.6 : 1), 0).applyEuler(e).add(new THREE.Vector3(x, y, z)));
      for (const [k, u, v] of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [0, 0, 0], [2, 1, 1], [3, 0, 1]]) { const p = c[k]; corner(p, u, v, new THREE.Vector3(p.x, (p.y - cy) * 0.9 + 0.6, p.z).normalize(), shade); }
    };
    for (let n = 0; n < many; n++) {
      const r = (k) => hash(n, k, kind + 3);
      if (kind) { const t = n / many, y = 1.6 + t * 8.2, R = 2.5 * (1 - t) ** 0.85 + 0.15, a = n * 2.4; add(Math.cos(a) * R * 0.55, y, Math.sin(a) * R * 0.55, R * 0.62 + 0.35, -a + 1.57, -1.05, 0.55 + t * 0.5, y - 1); }
      else { const a = r(1) * 6.28, u = r(2) * 2 - 0.85, q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.55 + r(3) * 0.5, x = Math.cos(a) * q * 2.6 * k, y = 5.5 + u * 2.1 * k, z = Math.sin(a) * q * 2.6 * k; add(x, y, z, 1.05 + r(4) * 0.5, r(5) * 6.28, (r(6) - 0.5) * 1.4, 0.55 + 0.45 * smooth(3.4, 7, y) + k * 0.12, 5); }
    }
    return [geometry(g.parts.bark), geometry(cards)];
  };
  const palmLeaf = () => { const el = document.createElement("canvas"); el.width = 128; el.height = 256; const c = el.getContext("2d"); for (let y = 4; y < 252; y += 3) for (const s of [-1, 1]) { const k = 0.6 + hash(y, s) * 0.5, l = 60 * Math.sin(Math.min(1, (264 - y) / 200) * 1.57) ** 0.7; c.strokeStyle = `rgb(${104 * k},${128 * k},${52 * k})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(64, y); c.lineTo(64 + s * l, y + 16); c.stroke(); } c.fillStyle = "#8a8a4a"; c.fillRect(62, 0, 4, 256); const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; };
  const kinds = o.treeKinds ?? [0, 1], near = {}, distant = {}, leafMat = {};
  for (const k of kinds) {
    near[k] = makeTree(k, touch ? 26 : 44, 1); distant[k] = makeTree(k, k === 2 ? 21 : 13, k === 2 ? 1.1 : 1.75);
    const m = (leafMat[k] = new THREE.MeshStandardMaterial({ map: k === 2 ? palmLeaf() : leafTexture(!!k), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true }));
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17; transformed.xz += (sin(uTime * 1.3 + ph) + .5 * sin(uTime * 3.1 + ph * 2. + position.y)) * .02 * position.y;\n#endif");
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"); // leaves light up as one round crown
    };
  }
  const bark = std({ roughness: 0.95 }), spot = new THREE.Object3D(), tint = new THREE.Color(); spot.rotation.order = "YXZ";
  const groves = new Map(), CELL = 200, reach = o.detail ?? 1.8; // the forest is split into squares, and only those in view are drawn
  const grove = (key, detailed) => { if (!groves.has(key)) groves.set(key, { key, meshes: [], detailed, list: [], was: -1 }); return groves.get(key); };
  function fill(g) {
    for (const m of g.meshes) { scene.remove(m); m.dispose(); } g.meshes = [];
    for (const k of kinds) {
      const list = g.list.filter((t) => t[4] === k); if (!list.length) continue;
      (g.detailed ? near : distant)[k].forEach((geo, part) => {
        const m = new THREE.InstancedMesh(geo, part ? leafMat[k] : bark, list.length); m.castShadow = g.detailed; m.receiveShadow = !!part && g.detailed; m.userData.noAO = !!part;
        list.forEach(([x, y, z, s], n) => { const r = hash(x * 13, z * 13); spot.position.set(x, g.key === "own" ? y : ground(x, z) - 0.1, z); spot.rotation.set(0, r * 6.28, 0); spot.scale.set(s, s * (0.9 + r * 0.25), s); spot.updateMatrix(); m.setMatrixAt(n, spot.matrix); m.setColorAt(n, tint.setRGB(0.85 + hash(x * 7, z) * 0.45, 0.88 + r * 0.25, 0.7 + r * 0.3)); });
        m.computeBoundingSphere(); scene.add(m); g.meshes.push(m);
      });
    }
  }
  // Shows the wild trees that keep() allows, and any extra ones from the games' own models
  function plant(keep = () => true, extras = []) {
    for (const g of groves.values()) { g.was = g.list.length; g.list = []; }
    for (const t of made.wild) if (keep(t[0], t[2])) { const a = Math.floor(t[0] / CELL + 0.5), b = Math.floor(t[2] / CELL + 0.5); grove(`${a},${b}`, Math.hypot(a, b) < reach).list.push(t); }
    grove("own", true).list = extras.filter((t) => kinds.includes(t[4]));
    for (const [key, g] of groves) if (key === "own" || g.was !== g.list.length) fill(g);
  }

  /* models */
  const NOSHADOW = ["asphalt", "paving", "grass", "clear", "pool", "soil"];
  function mesh(g, shadow = true) {
    const group = new THREE.Group(); for (const [m, part] of Object.entries(g.parts)) { const q = new THREE.Mesh(geometry(part), M[m]); q.castShadow = shadow && !NOSHADOW.includes(m); q.receiveShadow = true; q.userData.noAO = m === "clear"; group.add(q); }
    scene.add(group); return group;
  }
  const remove = (group) => { if (!group) return; group.traverse((q) => q.geometry?.dispose()); scene.remove(group); };
  // Many copies of one moving model. Parts made of "paint" can be given a colour.
  function fleet(g, max) {
    const list = Object.entries(g.parts).map(([m, part]) => { const q = new THREE.InstancedMesh(geometry(part), M[m], max); q.castShadow = m !== "clear"; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.paint = m === "paint"; q.userData.noAO = m === "clear"; scene.add(q); return q; }); let n = 0;
    return {
      begin() { n = 0; },
      add(x, y, z, ry = 0, rx = 0, rz = 0, s = 1, c = null) { if (n >= max) return; spot.position.set(x, y, z); spot.rotation.set(rx, ry, rz); spot.scale.setScalar(s); spot.updateMatrix(); for (const q of list) { q.setMatrixAt(n, spot.matrix); if (q.paint) q.setColorAt(n, tint.set(c ?? "#ffffff")); } n++; },
      end() { for (const q of list) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; } },
    };
  }
  function rocks(list, colour = "#ffffff") { // each is [x, y, z, size]
    const geo = new THREE.SphereGeometry(1, 16, 11), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + field(x * 2.1 + 9, z * 2.1 + y * 2.7) * 0.34 + field(x * 5 + 3, z * 5 + y * 6) * 0.2; p.setXYZ(i, x * k, y * k * 0.7, z * k); } geo.computeVertexNormals(); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
    const m = new THREE.InstancedMesh(geo, std({ ...tex.rock, color: colour, normalScale: new THREE.Vector2(0.5, 0.5) }), list.length); list.forEach(([x, y, z, s], n) => { spot.position.set(x, y, z); spot.rotation.set(hash(n, 1) * 0.5, hash(n, 2) * 6.28, hash(n, 3) * 0.5); spot.scale.set(s * (0.8 + hash(n, 4) * 0.5), s, s); spot.updateMatrix(); m.setMatrixAt(n, spot.matrix); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  }

  /* smoke and dust, lamp light, rain */
  const dot = softDot(), scale = { value: 1 }, MAXP = 520, puffs = [], pg = new THREE.BufferGeometry(); for (const [n, k] of [["position", 3], ["look", 2], ["tone", 3]]) pg.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAXP * k), k));
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: dot }, uScale: scale, uLit: { value: 1 } }, vertexShader: "attribute vec2 look; attribute vec3 tone; varying float vA; varying vec3 vC; uniform float uScale; void main(){ vA = look.y; vC = tone; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * uScale / -p.z; }", fragmentShader: "varying float vA; varying vec3 vC; uniform sampler2D uMap; uniform float uLit; void main(){ gl_FragColor = vec4(vC * uLit, texture2D(uMap, gl_PointCoord).a * vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const smoke = new THREE.Points(pg, smokeMat); smoke.frustumCulled = false; smoke.userData.noAO = true; scene.add(smoke);
  const GREY = [0.62, 0.63, 0.65], DUST = [0.6, 0.5, 0.38];
  const puff = (p) => { if (puffs.length < MAXP) puffs.push({ vx: 0, vy: 1, vz: 0, s: 2, g: 1.5, a: 0.35, life: 3, c: GREY, t: 0, ...p }); };
  const burst = (x, y, z, n = 24, w = 11, c = o.dust ?? DUST) => { for (let i = 0; i < n; i++) puff({ x: x + (Math.random() - 0.5) * w, y: y + 0.6, z: z + (Math.random() - 0.5) * w, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, vz: (Math.random() - 0.5) * 3, s: 2 + Math.random() * 3, g: 3, a: 0.4, life: 1.2 + Math.random(), c }); };
  const lampGeo = new THREE.BufferGeometry(), lampMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uMap: { value: dot }, uScale: scale, uOn: { value: 0 } }, vertexShader: "attribute float size; uniform float uScale; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = size * uScale / -p.z; }", fragmentShader: "uniform sampler2D uMap; uniform float uOn; void main(){ gl_FragColor = vec4(vec3(1., .72, .42) * uOn, texture2D(uMap, gl_PointCoord).a * uOn);\n#include <colorspace_fragment>\n}" });
  const lampPoints = new THREE.Points(lampGeo, lampMat); lampPoints.frustumCulled = false; lampPoints.userData.noAO = true; lampPoints.visible = false; scene.add(lampPoints);
  const lamps = (list) => { lampGeo.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap((l) => l.slice(0, 3)), 3)); lampGeo.setAttribute("size", new THREE.Float32BufferAttribute(list.map((l) => l[3] ?? 9), 1)); lampPoints.visible = list.length > 0; };
  const DROPS = touch ? 1200 : 3200, rainGeo = new THREE.BufferGeometry(); { const p = new Float32Array(DROPS * 6), e = new Float32Array(DROPS * 2); for (let n = 0; n < DROPS; n++) { const q = [Math.random(), Math.random(), Math.random()]; p.set([...q, ...q], n * 6); e[n * 2 + 1] = 1; } rainGeo.setAttribute("position", new THREE.BufferAttribute(p, 3)); rainGeo.setAttribute("end", new THREE.BufferAttribute(e, 1)); }
  const rainMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: time, uEye: { value: new THREE.Vector3() }, uAmount: { value: 0 } }, vertexShader: "attribute float end; uniform float uTime; uniform vec3 uEye; void main(){ vec3 box = vec3(110., 70., 110.), v = vec3(5., -52., 2.); vec3 p = fract(position + (v * uTime - uEye) / box) - .5; gl_Position = projectionMatrix * viewMatrix * vec4(uEye + p * box + v * end * .022, 1.); }", fragmentShader: "uniform float uAmount; void main(){ gl_FragColor = vec4(vec3(.75,.82,.9), uAmount * .3); }" });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; rain.visible = false; rain.userData.noAO = true; scene.add(rain);

  /* camera */
  const view = { x: 0, z: 0, yaw: 0.62, pitch: 0.52, far: 125 }, now = { ...view }, lim = o.limit; let focus = 0, ride = null, climb = 0;
  const limit = () => { view.x = clamp(view.x, -lim.x, lim.x); view.z = clamp(view.z, -lim.z, lim.z); view.pitch = clamp(view.pitch, 0.14, 1.4); view.far = clamp(view.far, lim.near, lim.far); };
  const over = (x, z) => Math.max(ground(x, z), level0.value), ray = new THREE.Raycaster(), hit = new THREE.Vector3();
  function pointAt(px, py) { // walks along the line of sight until it meets the ground or the water
    ray.setFromCamera({ x: (px / innerWidth) * 2 - 1, y: 1 - (py / innerHeight) * 2 }, camera); const { origin: s, direction: d } = ray.ray; let a = 0;
    for (let t = 2; t < 4000;) { hit.copy(d).multiplyScalar(t).add(s); const gap = hit.y - over(hit.x, hit.z); if (gap < 0) { let b = t; for (let n = 0; n < 14; n++) { const m = (a + b) / 2; hit.copy(d).multiplyScalar(m).add(s); if (hit.y < over(hit.x, hit.z)) b = m; else a = m; } return { x: hit.x, z: hit.z, y: hit.y }; } a = t; t += Math.max(1.5, gap * 0.45); }
    return null;
  }
  const onScreen = (x, y, z) => { hit.set(x, y, z).project(camera); return hit.z > 1 ? null : { x: ((hit.x + 1) / 2) * innerWidth, y: ((1 - hit.y) / 2) * innerHeight, d: camera.position.distanceTo(ray.ray.origin.set(x, y, z)) }; };

  /* picture quality: 0 fast, 1 high, 2 ultra */
  let level = 1, trim = 1, composer = null, ao = null, bloom = null, shadowTurn = -1; // -1 draws the shadows on the very next frame
  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), full = Math.max(devicePixelRatio, 1080 / h);
    renderer.setPixelRatio(level === 2 ? Math.min(2, full) : level === 1 ? Math.min(touch ? 1.6 : 1.75, full) * trim : Math.min(1, devicePixelRatio)); renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio()); composer?.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 50 : 36; camera.updateProjectionMatrix();
    scale.value = (h * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  function quality(n) {
    level = n; composer?.dispose(); ao?.dispose(); bloom?.dispose(); composer = ao = bloom = null;
    const size = [1024, 2048, 4096][n]; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; } shadowTurn = -1;
    if (n) {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: n === 2 ? 4 : 2 })); composer.addPass(new RenderPass(scene, camera));
      if (n === 2) {
        ao = new GTAOPass(scene, camera, 4, 4); ao.updateGtaoMaterial({ radius: 2.6, distanceExponent: 1.4, thickness: 2, scale: 1.15, samples: 12 }); ao.blendIntensity = 0.85;
        const hide = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { hide(); scene.traverse((q) => { if (q.userData.noAO) q.visible = false; }); }; composer.addPass(ao);
      }
      composer.addPass((bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.22, 0.5, 1.05))); composer.addPass(new OutputPass());
    }
    resize();
  }

  /* the day and the weather */
  const read = (keys) => keys.map(([e, a, b, c, s]) => [e, new THREE.Color(a), new THREE.Color(b), new THREE.Color(c), s]), K1 = read(o.keys ?? EARTH), K2 = read(o.keys2 ?? o.keys ?? EARTH);
  const weather = { dim: 0, haze: 0, cover: o.cover ?? 0.5, rain: 0, swell: 1 }, sky = { ...weather }, dir = new THREE.Vector3(), tmp = new THREE.Color();
  let hour = 9.2, envAt = -99, clock = 0, blend = 0;
  function light(force) {
    const a = ((hour - 6) / 24) * 6.28319, up = Math.sin(a) * 0.86, e = clamp(up, -0.35, 1);
    const set = (K, w, first) => { let n = 0; while (n < K.length - 2 && e > K[n + 1][0]) n++; const A = K[n], B = K[n + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1); [U.uTop, U.uLow, U.uGlow].forEach((u, i) => { tmp.lerpColors(A[i + 1], B[i + 1], t); first ? u.value.copy(tmp) : u.value.lerp(tmp, w); }); return mix(A[4], B[4], t); };
    let power = set(K1, 1, true); if (blend > 0) power = mix(power, set(K2, blend, false), blend);
    night.value = smooth(0.06, -0.12, up);
    dir.set(-Math.cos(a) * 0.8, up, 0.52).normalize(); if (up < -0.03) dir.set(Math.cos(a) * 0.8, Math.max(0.24, -up), 0.45).normalize(); // the moon takes over
    const dim = 1 - sky.dim; U.uDim.value = dim; U.uCover.value = sky.cover; tmp.copy(U.uLow.value).multiplyScalar(0.62); U.uTop.value.lerp(tmp, sky.dim * 0.8); U.uLow.value.multiplyScalar(1 - sky.dim * 0.32);
    U.uSun.value.copy(dir); sun.color.copy(U.uGlow.value); sun.intensity = power * (up < 0 ? smooth(0, -0.08, up) * 0.9 + 0.1 : smooth(-0.01, 0.08, up) * 0.95 + 0.05) * (1 - sky.dim * 0.85);
    scene.fog.color.copy(U.uLow.value).lerp(U.uTop.value, 0.12); scene.fog.density = fog * (1 + sky.haze * 9); U.uLand.value.copy(U.uLow.value).multiplyScalar(0.22);
    const k = night.value; for (const m of WINDOWS) M[m].emissiveIntensity = k * 1.15; M.lit.emissiveIntensity = 0.12 + k * 2; M.lamp.emissiveIntensity = k * 9; M.beacon.emissiveIntensity = 0.6 + k * 5; M.glow.emissiveIntensity = 0.5 + k * 2.2; lampMat.uniforms.uOn.value = k * 0.5;
    smokeMat.uniforms.uLit.value = (0.16 + (1 - k) * 0.85) * (1 - sky.dim * 0.35); swell.value = sky.swell; rainMat.uniforms.uAmount.value = sky.rain; rain.visible = sky.rain > 0.02;
    renderer.toneMappingExposure = mix(1.06, 1.3, k);
    if (force || clock - envAt > 4) { envAt = clock; const old = env; env = pmrem.fromScene(skyScene, 0, 0.1, 100); scene.environment = env.texture; scene.environmentIntensity = 1.15 + k * 0.9; old?.dispose(); }
  }

  renderer.shadowMap.autoUpdate = false;
  let slow = 0, lastFrame = 0, frames = 0, since = 0, auto = true, onLevel = () => {};
  const api = {
    THREE, renderer, scene, camera, view, M, U, weather, ground, carve, over, pointAt, onScreen, plant, mesh, remove, fleet, rocks, puff, burst, lamps, resize, quality, std, tex, time, night, clock: () => clock,
    get level() { return level; }, get auto() { return auto; }, set auto(v) { auto = v; slow = 0; trim = 1; }, set onLevel(f) { onLevel = f; },
    get hour() { return hour; }, setHour(h) { hour = ((h % 24) + 24) % 24; light(true); shadowTurn = -1; }, get sunUp() { return Math.max(0, Math.sin(((hour - 6) / 24) * 6.28319)); },
    get seaLevel() { return level0.value; }, set seaLevel(v) { level0.value = v; sea.position.y = v; sea.visible = v > -23; }, set blend(v) { blend = clamp(v, 0, 1); },
    get ride() { return ride; }, set ride(f) { ride = f; climb = 0; }, // a function that gives the place and direction to follow
    snap() { limit(); Object.assign(now, view); focus = over(now.x, now.z); Object.assign(sky, weather); light(true); shadowTurn = -1; },
    frame(dt, draw = () => {}) {
      clock += dt; time.value += dt; hour = (hour + (dt * 24) / (o.day ?? 600) * (hour > 20.5 || hour < 4.5 ? 2 : 1)) % 24;
      const w = 1 - Math.exp(-dt * 0.7); for (const k in weather) sky[k] += (weather[k] - sky[k]) * w; light(); draw(dt);
      limit(); const e = 1 - Math.exp(-dt * 9); for (const k in view) now[k] += (view[k] - now[k]) * e; focus += (over(now.x, now.z) - focus) * e;
      let far = now.far, tx = now.x, tz = now.z;
      if (ride) { const r = ride(); camera.position.set(...r.eye); camera.lookAt(...r.look); far = 90; tx = r.look[0]; tz = r.look[2]; }
      else {
        const cp = Math.cos(now.pitch) * far; camera.position.set(now.x + Math.sin(now.yaw) * cp, focus + 2 + Math.sin(now.pitch) * far, now.z + Math.cos(now.yaw) * cp);
        climb += (Math.max(0, over(camera.position.x, camera.position.z) + Math.min(12, far * 0.09) - camera.position.y) - climb) * (1 - Math.exp(-dt * 7)); camera.position.y = Math.max(camera.position.y + climb, over(camera.position.x, camera.position.z) + 2.5); camera.lookAt(now.x, focus + 3, now.z);
      }
      dome.position.copy(camera.position); rainMat.uniforms.uEye.value.copy(camera.position); if (sea.visible) { sea.renderOrder = -1; }
      const R = clamp(far * 1.15, 60, 420), T = (R * 2) / sun.shadow.mapSize.x, sc = sun.shadow.camera; // shadows follow the view in whole texels, so they do not shimmer
      if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 10; sc.far = 1500; sc.updateProjectionMatrix(); sun.shadow.normalBias = clamp(R / 260, 0.25, 1.2); }
      sun.target.position.set(Math.round(tx / T / 8) * T * 8, focus, Math.round(tz / T / 8) * T * 8); sun.position.copy(sun.target.position).addScaledVector(dir, 700);
      const A = pg.attributes, B = [A.position.array, A.look.array, A.tone.array]; let n = 0;
      for (let q = puffs.length - 1; q >= 0; q--) { const p = puffs[q]; p.t += dt; if (p.t > p.life) { puffs.splice(q, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; B[0].set([p.x, p.y, p.z], n * 3); B[1].set([p.s + p.g * p.t, p.a * (1 - p.t / p.life) * Math.min(1, p.t * 4)], n * 2); B[2].set(p.c, n++ * 3); }
      pg.setDrawRange(0, n); smoke.visible = n > 0; A.position.needsUpdate = A.look.needsUpdate = A.tone.needsUpdate = true;
      renderer.shadowMap.needsUpdate = ++shadowTurn % (3 - level) === 0; composer ? composer.render(dt) : renderer.render(scene, camera);
      const t = performance.now(), gap = (t - lastFrame) / 1000; lastFrame = t; // real time; longer gaps mean the browser paused the page
      if (gap < 0.45) { frames++; since += gap; } if (since > 2) { const fps = frames / since; frames = since = 0; slow = fps < (level === 2 ? 38 : 24) ? slow + 1 : 0; if (auto && level && slow && !document.hidden) { slow = 0; if (level === 1 && trim === 1) { trim = 0.72; resize(); } else { quality(level - 1); onLevel(level); } } }
    },
  };
  const card = (() => { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; })();
  api.best = !touch && /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M/i.test(card) ? 2 : 1; // graphics cards start on ultra
  await rest(); light(true); await rest(); quality(api.best); await rest();
  api.warm = async () => { progress(0.95); renderer.setRenderTarget(composer ? composer.renderTarget1 : null); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await ready; progress(1); };
  return api;
}
