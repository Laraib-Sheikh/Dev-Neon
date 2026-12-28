// Shared toolkit for the Dev Neon 3D games: scene, models, input, sound, screen text, saving.
// Uses three.js (MIT licence). A page needs kit3d.css, ads.js and its own game.js.
import * as THREE from "./three.min.js";
export { THREE };

export const TAU = Math.PI * 2;
export const TOUCH = matchMedia("(pointer: coarse)").matches;
export const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const between = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // smooth follow, the same at any frame rate

/* ---------- models ---------- */
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const tube = (top, bottom, height, sides = 8) => new THREE.CylinderGeometry(top, bottom, height, sides);
export const cone = (r, height, sides = 7) => new THREE.ConeGeometry(r, height, sides);
export const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
export function torus(radius, thick, around = 28, sides = 6) {
  const spots = [], at = (i, j) => {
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
// A flat star, pointing up.
export function star(r, depth = 0.4) {
  const rim = Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * r * (i % 2 ? 0.48 : 1), Math.cos((i / 10) * TAU) * r * (i % 2 ? 0.48 : 1), 0]), spots = [];
  rim.forEach((a, i) => { const b = rim[(i + 1) % 10]; spots.push(...b, ...a, 0, 0, depth, ...a, ...b, 0, 0, -depth); });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  return g;
}
// Joins coloured shapes [geometry, colour, position, rotation, size] into one flat-shaded shape.
const paint = new THREE.Color();
export function shape(...parts) {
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
export const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glowing = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#ffb030", emissiveIntensity: 0.4 });
export const plain = (color, more) => new THREE.MeshLambertMaterial({ color, ...more });
export function mesh(geometry, material = solid) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Many copies of one shape in a single draw. place(i) returns [x, y, z, turn, size].
export function scatter(geometry, count, place, material = solid) {
  const m = new THREE.InstancedMesh(geometry, material, count), pose = new THREE.Matrix4(), spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = true;
  m.put = (i, [x, y, z, turn = 0, size = 1]) => {
    m.setMatrixAt(i, pose.compose(new THREE.Vector3(x, y, z), spin.setFromAxisAngle(up, turn), new THREE.Vector3(size, size, size)));
    m.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < count; i++) m.put(i, place(i));
  return m;
}
// A material with text on it, for letter and number blocks.
const labels = new Map();
export function label(text, back = "#fff3dc", ink = "#33262b") {
  const key = `${text}|${back}|${ink}`;
  if (labels.has(key)) return labels.get(key);
  const size = 128, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  c.width = c.height = size;
  x.fillStyle = back; x.fillRect(0, 0, size, size);
  x.strokeStyle = ink; x.globalAlpha = 0.18; x.lineWidth = 10; x.strokeRect(5, 5, size - 10, size - 10); x.globalAlpha = 1;
  x.fillStyle = ink; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `700 ${[0, 88, 72, 52, 40, 32][Math.min(String(text).length, 5)]}px "Trebuchet MS", sans-serif`;
  x.fillText(text, size / 2, size / 2 + 5);
  const from = x.getImageData(0, 0, size, size).data, data = new Uint8Array(from.length), row = size * 4;
  for (let y = 0; y < size; y++) data.set(from.subarray(y * row, (y + 1) * row), (size - 1 - y) * row);
  const map = new THREE.DataTexture(data, size, size);
  map.colorSpace = "srgb";
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const material = new THREE.MeshLambertMaterial({ map });
  labels.set(key, material);
  return material;
}

/* ---------- saving ---------- */
export const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const save = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* play on without saving */ } };
const MUTE_KEY = "devneon-games:muted";

/* ---------- the game ---------- */
// cfg: id, title, text, controls: [computer, touch], accent, ink, sky: [top, bottom], fog: [near, far],
//   fov, wide (smallest sideways view in degrees), shadow (half size of the shadow area), sun: [x, y, z]
// cfg functions: start(), update(dt, playing), press(point), move(point), release(), swipe(direction), key(code)
// cfg.stick turns on a touch stick for g.held(); cfg.button adds a touch button that calls press().
export function createGame(cfg) {
  document.documentElement.style.setProperty("--key", cfg.accent);
  document.documentElement.style.setProperty("--ink", cfg.ink);
  document.body.insertAdjacentHTML("afterbegin", `
    <canvas id="view"></canvas>
    <div id="hud" hidden>
      <div id="stats"><p id="score">0</p><p id="sub"></p><p id="lives" role="img"></p><div id="bar" hidden><i></i></div></div>
      <p id="task"></p><p id="pop" aria-hidden="true"></p><p id="toast" aria-live="polite"></p>
    </div>
    <div id="stick" hidden><i></i></div>
    <button id="button" type="button" hidden></button>
    <button id="mute" type="button"></button>
    <div id="menu"><h1></h1><p></p><button id="play" type="button">Play</button><p id="controls"></p></div>`);
  const $ = (id) => document.getElementById(id), canvas = $("view"), menuTitle = document.querySelector("#menu h1"), menuText = document.querySelector("#menu p");
  canvas.setAttribute("aria-label", `${cfg.title}, a 3D game. ${cfg.controls[0]}`);
  menuTitle.textContent = cfg.title;
  menuText.textContent = cfg.text;
  $("controls").textContent = cfg.controls[TOUCH ? 1 : 0];
  $("button").textContent = cfg.button ?? "";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (error) {
    menuText.textContent = "This game needs 3D graphics (WebGL), which are turned off or not supported in this browser.";
    $("play").hidden = true;
    throw error;
  }
  let pixelRatio = Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(cfg.fov ?? 50, 1, 0.3, 600);
  scene.fog = new THREE.Fog("#ffffff", ...(cfg.fog ?? [60, 200]));
  const hemi = new THREE.HemisphereLight("#ffffff", "#7a7480", 1.35), sun = new THREE.DirectionalLight("#fff2dc", 2.6), reach = cfg.shadow ?? 20;
  const sunAt = new THREE.Vector3(...(cfg.sun ?? [-12, 26, 14]));
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 140 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 20, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
    vertexShader: "varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 top, low; varying vec3 dir; void main() { gl_FragColor = vec4(mix(low, top, smoothstep(-0.05, 0.6, normalize(dir).y)), 1.0); }",
  }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  /* flying bits */
  const BITS = 150, bitMesh = new THREE.InstancedMesh(box(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: "#ffffff" }), BITS);
  const bits = Array.from({ length: BITS }, () => ({ life: 0 })), pose = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), spot = new THREE.Vector3(), size = new THREE.Vector3();
  bitMesh.frustumCulled = false;
  for (let i = 0; i < BITS; i++) bitMesh.setColorAt(i, paint.set("#ffffff"));
  scene.add(bitMesh);
  let nextBit = 0;

  /* sound */
  let audio, master, muted = load(MUTE_KEY) === "1";
  function setMuted(value) {
    muted = value;
    window.GameAds?.sound(!muted);
    save(MUTE_KEY, muted ? "1" : "0");
    if (master) master.gain.value = muted ? 0 : 1;
    $("mute").textContent = muted ? "Sound off" : "Sound on";
    $("mute").setAttribute("aria-pressed", String(muted));
  }
  function startAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) {
      audio = new Audio();
      master = audio.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume();
  }

  let state = "title", score = 0, best = Number(load(`${cfg.id}:best`)) || 0, shake = 0, toastLeft = 0, openedAt = -1000, ending = 0, endText = "";
  const keys = new Set(), stick = { x: 0, y: 0 };
  const g = {
    THREE, scene, camera, sun, hemi, sky, renderer, cfg, clock: 0,
    world: new THREE.Group(), // emptied before every run
    focus: new THREE.Vector3(), // the shadows follow this point
    get playing() { return state === "play" && !ending; },
    get score() { return score; },
    get best() { return best; },
    get tall() { return innerHeight > innerWidth; },

    add(geometry, x = 0, y = 0, z = 0, material) {
      const m = mesh(geometry, material);
      m.position.set(x, y, z);
      g.world.add(m);
      return m;
    },
    colors(top, low) {
      sky.material.uniforms.top.value.set(top).convertLinearToSRGB();
      sky.material.uniforms.low.value.set(low).convertLinearToSRGB();
      scene.fog.color.set(low);
    },
    points(n) { score += n; $("score").textContent = score; },
    sub(text) { $("sub").textContent = text; },
    lives(now, all) {
      $("lives").innerHTML = Array.from({ length: all }, (_, i) => `<i class="${i < now ? "" : "gone"}"></i>`).join("");
      $("lives").setAttribute("aria-label", `${now} of ${all} lives`);
    },
    bar(part) { $("bar").hidden = false; $("bar").firstElementChild.style.transform = `scaleX(${clamp(part, 0, 1)})`; },
    task(text, small = "") { $("task").textContent = text; if (small) $("task").insertAdjacentElement("beforeend", Object.assign(document.createElement("small"), { textContent: small })); },
    toast(text, seconds = 3) { $("toast").textContent = text; $("toast").classList.add("on"); toastLeft = seconds; },
    pop(text) { const p = $("pop"); p.textContent = text; p.classList.remove("on"); void p.offsetWidth; p.classList.add("on"); },
    shake(amount = 1) { if (!calm.matches) shake = amount; },
    // Ends the run after a short pause, so the player sees what happened.
    end(text, wait = 1) { if (!g.playing) return; ending = wait; endText = text; },
    // A natural break between levels, where an ad may show.
    between(next) { if (window.GameAds) window.GameAds.between(cfg.id, next); else next(); },

    tone(freq, length, type = "sine", volume = 0.12, slideTo = freq, delay = 0) {
      if (!audio || muted) return;
      const t = audio.currentTime + Math.max(delay, 0), osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + length);
    },
    chime(...notes) { notes.forEach((n, i) => g.tone(n, 0.3, "triangle", 0.11, n, i * 0.08)); },
    burst(x, y, z, colors, { count = 14, force = 5, lift = 7, size: s = 1, life = 0.9, fall = 16 } = {}) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU, f = Math.random() * force;
        Object.assign(bits[nextBit], { life: life * between(0.6, 1), x, y, z, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: between(0.2, 1) * lift, size: s * between(0.6, 1.3), fall });
        bitMesh.setColorAt(nextBit, paint.set(pick(colors)));
        nextBit = (nextBit + 1) % BITS;
      }
      bitMesh.instanceColor.needsUpdate = true;
    },
    // Direction from held keys or the touch stick, each from -1 to 1. y is up on the screen.
    held() {
      const on = (...codes) => codes.some((c) => keys.has(c)) ? 1 : 0;
      const x = on("ArrowRight", "KeyD") - on("ArrowLeft", "KeyA"), y = on("ArrowUp", "KeyW") - on("ArrowDown", "KeyS"), d = Math.hypot(x, y) || 1;
      return x || y ? { x: x / d, y: y / d } : { ...stick };
    },
    // Where a screen point meets a flat plane, such as g.pick(p, "y", 0) for the ground.
    pick(p, axis = "y", value = 0) {
      camera.updateMatrixWorld();
      const far = new THREE.Vector3((p.x / innerWidth) * 2 - 1, 1 - (p.y / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position);
      return far.multiplyScalar((value - camera.position[axis]) / far[axis]).add(camera.position);
    },
    onScreen(x, y, z) {
      camera.updateMatrixWorld();
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
    },
    look(x, y, z, tx, ty, tz) { camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); },
  };
  scene.add(g.world);
  g.colors(...cfg.sky);

  function fresh() {
    g.world.clear();
    for (const b of bits) b.life = 0;
    score = 0;
    ending = shake = 0;
    $("score").textContent = 0;
    $("task").textContent = $("lives").innerHTML = "";
    $("bar").hidden = true;
    g.sub(`Best ${best}`);
    cfg.start();
  }
  function begin() {
    if (performance.now() - openedAt < 450 || window.GameAds?.waiting) return; // a late tap does not skip the result
    startAudio();
    const go = () => {
      state = "play";
      keys.clear();
      toastLeft = 0;
      $("toast").classList.remove("on");
      $("menu").hidden = true;
      $("hud").hidden = false;
      $("button").hidden = !(TOUCH && cfg.button);
      $("stick").hidden = !(TOUCH && cfg.stick);
      fresh();
    };
    // After a finished run is a natural break for an ad. Never on the first start.
    if (state === "over") g.between(go);
    else go();
  }
  function finish() {
    state = "over";
    ending = 0;
    const record = score > best;
    if (record) { best = score; save(`${cfg.id}:best`, best); }
    parent.postMessage({ type: "devneon:score", score: score }, location.origin); // for the high score board
    menuTitle.textContent = record ? `New best: ${score}` : `Score: ${score}`;
    menuText.textContent = record ? endText : `${endText} Your best score is ${best}.`;
    $("play").textContent = "Play again";
    $("menu").hidden = false;
    $("hud").hidden = $("button").hidden = $("stick").hidden = true;
    openedAt = performance.now();
  }

  /* frames */
  g.tick = (dt) => {
    g.clock += dt;
    if (toastLeft > 0 && (toastLeft -= dt) <= 0) $("toast").classList.remove("on");
    cfg.update(dt, g.playing);
    if (ending && (ending -= dt) <= 0) finish();
    bits.forEach((b, i) => {
      if (b.life > 0) { b.life -= dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
      bitMesh.setMatrixAt(i, pose.compose(spot.set(b.x || 0, b.y || 0, b.z || 0), turn.setFromAxisAngle(up, b.life * 5), size.setScalar(b.life > 0 ? b.size * Math.min(1, b.life * 3) : 0)));
    });
    bitMesh.instanceMatrix.needsUpdate = true;
    if (shake > 0) {
      shake -= dt * 2;
      camera.position.x += Math.sin(g.clock * 71) * Math.max(shake, 0) * 0.35;
      camera.position.y += Math.sin(g.clock * 83) * Math.max(shake, 0) * 0.25;
    }
    sky.position.copy(camera.position);
    const x = Math.round(g.focus.x), z = Math.round(g.focus.z); // whole steps keep the shadows still
    sun.target.position.set(x, g.focus.y, z);
    sun.position.copy(sun.target.position).add(sunAt);
  };
  let last = 0, slow = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const real = Math.max(now - last, 0) / 1000;
    last = now;
    if (window.GameAds?.waiting) return; // paused during an ad
    g.tick(Math.min(real, 0.05));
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
    g.fit(w / h);
  }
  // On narrow screens the view gets taller, so the sides are never cut off.
  g.fit = (aspect) => {
    camera.aspect = aspect;
    const side = Math.tan(((cfg.wide ?? 40) * Math.PI) / 360);
    camera.fov = Math.max(cfg.fov ?? 50, (Math.atan(side / aspect) * 360) / Math.PI);
    camera.updateProjectionMatrix();
  };

  /* input */
  const WAYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
  $("play").addEventListener("click", () => { $("play").blur(); begin(); });
  $("mute").addEventListener("click", () => { setMuted(!muted); $("mute").blur(); });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
    const confirm = e.code === "Space" || e.code === "Enter";
    if (e.target instanceof HTMLButtonElement && confirm) return; // let the button work
    if (confirm || WAYS[e.code]) e.preventDefault(); // stop the page from scrolling
    if (e.repeat) return;
    if (!g.playing) { if (confirm && !$("menu").hidden) begin(); return; }
    keys.add(e.code);
    cfg.key?.(e.code);
    if (confirm) cfg.press?.({ key: true });
    else if (WAYS[e.code]) cfg.swipe?.(WAYS[e.code]);
  });
  addEventListener("keyup", (e) => { keys.delete(e.code); if (e.code === "Space" || e.code === "Enter") cfg.release?.({ key: true }); });
  addEventListener("blur", () => { keys.clear(); letGo(); cfg.release?.({}); });
  addEventListener("resize", resize);
  addEventListener("contextmenu", (e) => e.preventDefault());

  let drag = null;
  const point = (e) => ({ x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse", dx: 0, dy: 0 });
  function letGo() { drag = null; stick.x = stick.y = 0; $("stick").firstElementChild.style.transform = ""; $("stick").removeAttribute("style"); }
  canvas.addEventListener("pointerdown", (e) => {
    window.focus();
    if (!g.playing || drag) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, swiped: false };
    if (cfg.stick && e.pointerType !== "mouse") Object.assign($("stick").style, { left: `${e.clientX - 60}px`, top: `${e.clientY - 60}px`, bottom: "auto" });
    else if (!cfg.tap) cfg.press?.(point(e));
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!g.playing) return;
    const p = point(e);
    if (drag?.id === e.pointerId) {
      p.dx = e.clientX - drag.x; p.dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, d = Math.hypot(dx, dy) || 1;
      if (cfg.stick && p.touch) {
        const k = Math.min(d, 46);
        stick.x = (dx / d) * (k / 46); stick.y = -(dy / d) * (k / 46);
        $("stick").firstElementChild.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`;
        return;
      }
      if (cfg.swipe && d > 26) {
        drag.sx = e.clientX; drag.sy = e.clientY;
        if (!drag.swiped) cfg.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        drag.swiped = true;
      }
    } else if (p.touch) return;
    cfg.move?.(p);
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => {
    if (drag?.id !== e.pointerId) return;
    const swiped = drag.swiped;
    letGo();
    // With cfg.tap, a press counts when the finger lifts, so it is never mixed up with a swipe.
    if (cfg.tap && !swiped && type === "pointerup" && g.playing) cfg.press?.(point(e));
    cfg.release?.(point(e));
  });
  $("button").addEventListener("pointerdown", (e) => { e.preventDefault(); $("button").classList.add("down"); if (g.playing) cfg.press?.({ button: true }); });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) $("button").addEventListener(type, () => $("button").classList.remove("down"));

  /* Call once the game's own code is ready. */
  g.run = () => {
    setMuted(muted);
    resize();
    fresh();
    requestAnimationFrame((t) => { last = t; frame(t); });
  };
  return g;
}
