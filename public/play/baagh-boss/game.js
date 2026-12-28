// Baagh Boss — a 3D open world life game by Dev Neon.
// The tiger, the island and everything on it are our own. Uses three.js (MIT licence).
import * as THREE from "../shared/three-hd/three.module.min.js";
import { TAU, clamp, mix, smooth, ease, turnTo, PLACES, ISLET, roads, heightAt, nearestRoad, floorAt, pushOut, blocked } from "./land.js";
import { VEHICLES, SUITS, SPECS, HATS, makeBoss, makePerson, makeVehicle, mesh, bake, box, ball, ring, tube, gold, painted } from "./models.js";
import { buildWorld } from "./world.js";
import { sound } from "./sound.js";

const $ = (id) => document.getElementById(id), canvas = $("view");
const TOUCH = matchMedia("(pointer: coarse)").matches;
const money = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const any = (list) => list[Math.floor(Math.random() * list.length)];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- saving ---------- */
const SAVE = "baagh-boss:save";
const data = { cash: 5000, fame: 0, owned: ["bee", "marigold"], shops: [], closet: ["emerald", "none"], wear: { suit: "emerald", spec: "none", hat: "none" }, did: {}, goal: 0, shots: [], idols: [], race: 0, hour: 9.5, weather: "auto" };
try { Object.assign(data, JSON.parse(localStorage.getItem(SAVE)) ?? {}); } catch { /* start fresh */ }
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch { /* play on without saving */ } };

/* ---------- renderer ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch (error) {
  $("menuText").textContent = "This game needs 3D graphics (WebGL), which your browser has turned off or does not support.";
  $("play").hidden = true;
  throw error;
}
let pixelRatio = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.25, 2600);
const world = buildWorld(scene, renderer, TOUCH);
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1;
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w > h ? 58 : 72; camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

/* ---------- small helpers ---------- */
let toastLeft = 0;
function toast(text, seconds = 3) { $("toast").textContent = text; $("toast").classList.add("on"); toastLeft = seconds; }
function earn(n, why) { data.cash += n; if (why) toast(`${n >= 0 ? "+" : "−"}${money(Math.abs(n))}  ${why}`); if (n > 0) sound.chime(660, 880, 1175); showMoney(); store(); }
function showMoney() { $("cash").textContent = money(data.cash); $("fame").textContent = `${data.fame.toLocaleString("en-IN")} fame`; }
function fame(n) { data.fame += n; showMoney(); }
const fade = (then) => { $("fade").classList.add("on"); setTimeout(() => { then(); $("fade").classList.remove("on"); }, 260); };

/* flying bits and banknotes */
const pose = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), tint = new THREE.Color();
function flock(count, geometry, material) {
  const m = new THREE.InstancedMesh(geometry, material, count), list = Array.from({ length: count }, () => ({ life: 0 }));
  m.frustumCulled = false; list.forEach((_, i) => m.setColorAt(i, tint.set("#fff"))); scene.add(m);
  let next = 0;
  return {
    add(o, color) { if (color) { m.setColorAt(next, tint.set(color)); m.instanceColor.needsUpdate = true; } Object.assign(list[next], { spin: Math.random() * 9, size: 1, fall: 14, drag: 0, ...o, all: o.life }); next = (next + 1) % count; },
    update(dt) {
      list.forEach((b, i) => {
        if (b.life > 0) { b.life -= dt; b.vy -= b.fall * dt; const d = Math.exp(-b.drag * dt); b.vx *= d; b.vz *= d; if (b.drag) b.vy = Math.max(b.vy, -1.6); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.floor) { b.y = b.floor; b.vx = b.vz = b.vy = 0; } else b.spin += dt * 5; }
        const s = b.life > 0 ? b.size * Math.min(1, b.life * 3) * (b.grow ? 1 + b.grow * (1 - b.life / b.all) : 1) : 0;
        m.setMatrixAt(i, pose.compose(v1.set(b.x || 0, b.y || 0, b.z || 0), q.setFromEuler(e3.set(b.spin, b.spin * 0.7, b.spin * 0.4)), v2.setScalar(s)));
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
const notes = flock(150, box(0.3, 0.008, 0.15), new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.8 }));
const sparks = flock(120, box(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: "#fff" }));
const smoke = flock(70, ball(0.4, 8, 6), new THREE.MeshStandardMaterial({ color: "#fff", transparent: true, opacity: 0.32, depthWrite: false, roughness: 1 }));
const burst = (x, y, z, colors, n = 14, force = 6) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, f = Math.random() * force; sparks.add({ life: 0.5 + Math.random() * 0.5, x, y, z, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: 2 + Math.random() * 5, floor: heightAt(x, z) }, any(colors)); } };

/* ---------- input ---------- */
const keys = new Set(), stick = { x: 0, y: 0 }, tap = {};
let state = "title", phone = false, photo = false, yaw = Math.PI, tilt = 0.2, lookAge = 9;
const busy = () => state !== "play" || phone;
const on = (...codes) => (codes.some((c) => keys.has(c)) ? 1 : 0);
function held() {
  if (busy()) return { x: 0, y: 0, up: 0, down: 0 };
  let x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"), y = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown");
  if (!x && !y) ({ x, y } = stick);
  return { x, y, up: on("Space") || tap.up || 0, down: on("ShiftLeft", "ShiftRight") || tap.down || 0 };
}

/* ---------- the boss ---------- */
const boss = makeBoss(), me = { x: world.home.x, y: 19.5, z: world.home.z + 3, vy: 0, turn: 0, swing: 0, pace: 0, ride: null, cheer: 0, chai: 0, air: false };
scene.add(boss.root);
boss.wear(data.wear);
const here = () => me.ride ?? me;

function walk(dt) {
  const h = held(), size = Math.min(Math.hypot(h.x, h.y), 1), wet = heightAt(me.x, me.z) < -1.05 && me.y < -0.6;
  const top = wet ? 2.6 : (h.down || (TOUCH && size > 0.95) ? 8.2 : 3.6) * (me.chai > 0 ? 1.45 : 1), want = photo ? 0 : size * top;
  me.speed = mix(me.speed ?? 0, want, ease(want > (me.speed ?? 0) ? 7 : 12, dt));
  if (size > 0.05 && !photo) { const fx = Math.sin(yaw), fz = Math.cos(yaw), to = Math.atan2(fx * h.y - fz * h.x, fz * h.y + fx * h.x); me.turn += turnTo(me.turn, to) * ease(11, dt); me.cheer = 0; }
  me.x += Math.sin(me.turn) * me.speed * dt; me.z += Math.cos(me.turn) * me.speed * dt;
  const from = Math.hypot(me.x, me.z); if (from > 440) { me.x *= 440 / from; me.z *= 440 / from; }
  pushOut(me, 0.38, me.y, 1.9);
  for (const c of cars()) { const d = flat(me, c); if (d < (c.spec.half ?? 2) && Math.abs(c.y - me.y) < 1.6) { me.x += ((me.x - c.x) / (d || 1)) * (c.spec.half - d) * 0.5; me.z += ((me.z - c.z) / (d || 1)) * (c.spec.half - d) * 0.5; } }
  const floor = Math.max(floorAt(me.x, me.z, me.y), wet ? -1.15 : -9);
  if (h.up && !me.air && !wet && !photo) { me.vy = 6.4; me.air = true; sound.tone(260, 0.15, "sine", 0.06, 420); }
  me.vy -= 18 * dt; me.y += me.vy * dt;
  if (me.y <= floor || (!me.air && me.y - floor < 0.65)) { me.y = me.y < floor ? mix(me.y, floor, floor - me.y > 0.7 ? 1 : ease(22, dt)) : floor; if (me.y > floor - 0.02) me.y = floor; me.vy = 0; me.air = false; } else if (me.vy < -3) me.air = true;
  me.pace = clamp(me.speed / 8.2, 0, 1); me.swing += (me.speed * dt * TAU) / (1.7 + me.pace * 1.9); me.chai -= dt; me.cheer -= dt;
  boss.root.position.set(me.x, me.y, me.z); boss.root.rotation.set(0, me.turn, 0); boss.root.scale.setScalar(1);
  boss.pose(wet ? "swim" : me.air ? "fall" : me.cheer > 0 ? "cheer" : "walk", clock, me.swing, me.pace, ease(16, dt));
}

/* ---------- driving and flying ---------- */
const fleet = []; // the player's vehicles that are out on the island
const cars = () => [...fleet, ...traffic, ...patrol.filter((p) => p.on)];
function place(v, x, z, turn, y = floorAt(x, z, 99, 0)) { Object.assign(v, { x, z, turn, y, vx: 0, vz: 0, vy: 0, pitch: 0, roll: 0, steer: 0, air: false, power: 0, lastFloor: y }); show(v, 0); }
function show(v, dt) {
  v.root.position.set(v.x, v.y, v.z); v.root.rotation.y = v.turn; v.tilt.rotation.x = v.pitch; v.tilt.rotation.z = v.roll;
  const f = v.vx * Math.sin(v.turn) + v.vz * Math.cos(v.turn);
  for (const w of v.wheels) { w.rotation.x += (f * dt) / Math.max(w.position.y, 0.2); if (w.userData.front) w.rotation.y = v.steer * 0.45; }
  for (const [m, axis] of v.spin) m.rotation[axis] += dt * (v.power ?? 0) * 34;
  if (v.fire) v.fire.scale.z = Math.max(0.01, (v.power ?? 0) * (0.85 + Math.sin(clock * 60) * 0.15));
}
function settle(v, dt, floor) { // lean with the ground
  const l = v.spec.half * 0.75, s = Math.sin(v.turn), c = Math.cos(v.turn), y = (f, r) => floorAt(v.x + s * f + c * r, v.z + c * f - s * r, v.y, 0.7);
  const nose = y(l, 0), back = y(-l, 0), left = y(0, 0.8), right = y(0, -0.8);
  v.pitch += (clamp(Math.atan2(back - nose, l * 2), -0.6, 0.6) - v.pitch) * ease(12, dt);
  v.roll += (clamp(Math.atan2(left - right, 1.6), -0.4, 0.4) + (v.lean ?? 0) - v.roll) * ease(10, dt);
}
function bump(v, before) {
  let hit = null;
  const s = Math.sin(v.turn), c = Math.cos(v.turn), l = v.spec.half * 0.55, r = v.spec.kind === "bike" ? 0.45 : v.spec.kind === "plane" ? 1.3 : 1;
  for (const o of [l, -l]) { const p = { x: v.x + s * o, z: v.z + c * o }, was = { ...p }, n = pushOut(p, r, v.y, 1.7, 0.45); if (n) { v.x += p.x - was.x; v.z += p.z - was.z; hit = n; } }
  if (!hit) return 0;
  const into = v.vx * hit.x + v.vz * hit.z;
  if (into >= 0) return 0;
  v.vx -= hit.x * into * 1.25; v.vz -= hit.z * into * 1.25;
  if (-into > 6 && v === me.ride) { sound.thud(clamp(-into / 25, 0.3, 1)); shake = clamp(-into / 40, 0.1, 0.6); burst(v.x - hit.x * 2, v.y + 0.7, v.z - hit.z * 2, ["#ffd27a", "#fff", "#ff9b3d"], 10); }
  return -into;
}
function drive(v, h, dt) {
  const s = Math.sin(v.turn), c = Math.cos(v.turn), spec = v.spec, bike = spec.kind === "bike";
  let f = v.vx * s + v.vz * c, side = v.vx * c - v.vz * s;
  const speed = Math.abs(f), hand = h.up && !v.air;
  v.steer += (-h.x - v.steer) * ease(7, dt);
  if (!v.air) {
    if (h.y > 0.05) f += (f < 0 ? 26 : spec.acc * h.y * (1 - (f / spec.top) ** 2)) * dt;
    else if (h.y < -0.05) f += (f > 0.5 ? -30 : -9 * (f > -11 ? 1 : 0)) * dt * -h.y;
    else f -= clamp(f, -1, 1) * 3.2 * dt;
    if (hand) f -= clamp(f, -1, 1) * 9 * dt;
    if (heightAt(v.x, v.z) < 0.2) f *= Math.exp(-2.2 * dt);
    f -= Math.sin(-v.pitch) * 7 * dt;
    side *= Math.exp(-(hand ? 1.6 : 8.5) * dt);
    v.turn += v.steer * dt * clamp(f / 7, -1, 1) * (hand ? 2.6 : 2.15) / (1 + speed / 34);
  }
  const S = Math.sin(v.turn), C = Math.cos(v.turn), k = v.air ? 0 : hand ? 0.35 : 1, keep = { x: v.vx, z: v.vz };
  v.vx = s * f + c * side; v.vz = c * f - s * side;
  // Tyres pull the car round into the way it points; with the handbrake they mostly slide.
  if (!v.air) { v.vx = mix(v.vx, S * f + C * side, k); v.vz = mix(v.vz, C * f - S * side, k); } else { v.vx = keep.x; v.vz = keep.z; }
  v.power = clamp(speed / spec.top, 0, 1) * 0.85 + (h.y > 0 ? 0.15 : 0);
  v.lean = bike ? -v.steer * clamp(speed / 16, 0, 1) * -0.55 : v.steer * clamp(speed / 30, 0, 1) * -0.045;
  v.x += v.vx * dt; v.z += v.vz * dt;
  const hit = bump(v);
  const floor = floorAt(v.x, v.z, v.y, 0.6), climb = (floor - v.lastFloor) / dt;
  v.lastFloor = floor;
  v.vy -= 20 * dt; v.y += v.vy * dt;
  if (v.y <= floor + 0.03 || (!v.air && v.y - floor < 0.3 && climb > -14)) { if (v.air && v.vy < -7 && v === me.ride) { shake = 0.25; sound.thud(0.5); } if (v.air && v.airTime > 0.9 && v === me.ride) { const n = Math.round(v.airTime * 100); fame(n); toast(`Big jump! +${n} fame`, 2); } v.y = floor; v.vy = clamp(climb, -8, 11); v.air = false; v.airTime = 0; settle(v, dt); }
  else { v.air = true; v.airTime = (v.airTime ?? 0) + dt; v.pitch += (clamp(-v.vy * 0.03, -0.25, 0.4) - v.pitch) * ease(2, dt); }
  if (hand && speed > 9 && Math.random() < dt * 40) smoke.add({ life: 0.8, x: v.x - S * 1.4, y: v.y + 0.3, z: v.z - C * 1.4, vx: 0, vz: 0, vy: 0.8, fall: 0, size: 0.7, grow: 2, floor: -9 }, "#e8e8e8");
  if (heightAt(v.x, v.z) < -1.4 && v.y < -1 && v === me.ride) splash(v);
  return hit;
}
function splash(v) {
  toast("That was the sea. Your car is back on the road.");
  fade(() => { const p = nearestRoad(v.x, v.z); place(v, p.x, p.z, p.turn); });
  v.y = v.lastFloor = 0; v.vx = v.vz = 0;
}
function fly(v, h, dt) {
  const spec = v.spec, floor = Math.max(floorAt(v.x, v.z, v.y, 0.6), -0.2), low = v.y - floor < 0.06, heli = spec.kind === "heli";
  const out = Math.hypot(v.x, v.z);
  if (heli) {
    v.power += ((v === me.ride ? 1 : 0) - v.power) * ease(0.9, dt);
    const s = Math.sin(v.turn), c = Math.cos(v.turn);
    v.steer += (-h.x - v.steer) * ease(5, dt); v.turn += v.steer * 1.5 * dt * (low ? 0 : 1);
    const go = low ? 0 : h.y * spec.top;
    v.vx += (s * go - v.vx) * ease(0.9, dt); v.vz += (c * go - v.vz) * ease(0.9, dt);
    v.vy += (((h.up - h.down) * 11 + (v === me.ride ? 0 : -6)) * (v.power > 0.55 ? 1 : v === me.ride ? 0 : 1) - v.vy) * ease(2.2, dt);
    v.pitch += ((low ? 0 : h.y * 0.24) - v.pitch) * ease(2.5, dt); v.roll += ((low ? 0 : -v.steer * 0.24 * Math.min(1, Math.hypot(v.vx, v.vz) / 15)) - v.roll) * ease(2.5, dt);
  } else {
    let f = v.air ? v.speed : v.vx * Math.sin(v.turn) + v.vz * Math.cos(v.turn);
    if (h.y > 0.05) f += spec.acc * h.y * (1 - f / spec.top) * 1.35 * dt;
    else if (h.y < -0.05) f -= (low ? 16 : spec.acc) * dt * -h.y;
    else if (low) f -= Math.min(Math.abs(f), 2 * dt) * Math.sign(f);
    f = clamp(f, v.air ? spec.stall * 0.8 : -4, spec.top); if (v.air && v === me.ride) f = Math.max(f, spec.stall * 0.8);
    v.power += ((v === me.ride ? 0.45 + 0.55 * clamp(f / spec.top + (h.y > 0 ? 0.3 : 0), 0, 1) : 0) - v.power) * ease(2, dt);
    v.steer += (-h.x - v.steer) * ease(3, dt);
    const lift = f > spec.stall;
    const want = low ? (lift && h.up ? 0.3 : 0) : (h.up - h.down) * 0.5 - (lift ? 0 : 0.14);
    v.climb = mix(v.climb ?? 0, want, ease(2.4, dt)); if (low && !h.up) v.climb = 0;
    v.turn += v.steer * dt * (low ? clamp(f / 8, -1, 1) * 0.9 : 0.85);
    v.vy = f * Math.sin(v.climb); const flatF = f * Math.cos(v.climb);
    v.vx = Math.sin(v.turn) * flatF; v.vz = Math.cos(v.turn) * flatF; v.speed = f;
    v.pitch += ((low ? 0 : -v.climb) - v.pitch) * ease(5, dt); v.roll += ((low ? 0 : -v.steer * 0.75) - v.roll) * ease(3, dt);
  }
  if (out > 760) { const a = Math.atan2(-v.x, -v.z); v.turn += turnTo(v.turn, a) * dt * 1.2; }
  if (v.y > 210) v.vy = Math.min(v.vy, 0);
  v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
  const hit = bump(v);
  if (hit > 4) { v.speed = Math.max(4, (v.speed ?? 0) * 0.3); if (v.air && !heli) { fade(() => { place(v, 268, -112, 0); }); toast("Crash! The ground crew rolled you back to the runway."); v.speed = 0; } }
  const now = Math.max(floorAt(v.x, v.z, v.y, 0.6), -0.2);
  if (v.y <= now + 0.02) { if (v.air && v.vy < -5) { shake = 0.4; sound.thud(0.7); } if (v.air && v === me.ride) { v.air = false; if (!heli) { v.vx = Math.sin(v.turn) * v.speed; v.vz = Math.cos(v.turn) * v.speed; } } v.y = now; v.vy = Math.max(v.vy, 0); if (heli) { v.vx *= Math.exp(-6 * dt); v.vz *= Math.exp(-6 * dt); } else settle(v, dt); }
  else if (v.y > now + 0.6) { if (!v.air && v === me.ride) { v.air = true; done("fly"); } }
  if (now < -0.1 && v.y < 0.1 && !heli && v === me.ride) { toast("Splash! The ground crew fished you out."); fade(() => place(v, 268, -112, 0)); v.y = 3; v.speed = spec.stall; }
}

function call(id) {
  const spec = VEHICLES[id];
  let v = fleet.find((f) => f.id === id);
  if (v && v === me.ride) return toast(`You are already in the ${spec.name}.`);
  if (!v) {
    v = makeVehicle(id); scene.add(v.root); fleet.push(v);
    const extra = fleet.length > 4 && fleet.find((f) => f !== me.ride && f !== v);
    if (extra) { scene.remove(extra.root); fleet.splice(fleet.indexOf(extra), 1); }
  }
  if (spec.kind === "plane") { place(v, 268, id === "thunder" ? -100 : -116, 0); pin = { x: 268, z: -112, text: spec.name }; toast(`${spec.name} is waiting on the runway. Follow the pin.`, 4); }
  else if (Math.hypot(me.x - world.home.x, me.z - world.home.z) < 26 && me.y > 15) { place(v, world.home.x + 5, world.home.z + 1, 0.15); toast(`${spec.name} is at the front door.`); }
  else {
    const at = here(), p = nearestRoad(at.x, at.z, 5);
    if (spec.kind === "heli" && p.d < 200) { const a = yaw; let x = at.x + Math.sin(a) * 9, z = at.z + Math.cos(a) * 9; if (pushOut({ x, z }, 3, heightAt(x, z), 3) || heightAt(x, z) < 0.6) ({ x, z } = p); place(v, x, z, a); }
    else if (spec.kind === "heli") place(v, at.x + 6, at.z, yaw);
    else { const s = p.road.w / 4; place(v, p.x + Math.cos(p.turn) * s, p.z - Math.sin(p.turn) * s, p.turn); }
    toast(`${spec.name} is here.`);
  }
  v.root.visible = true; sound.chime(523, 784); done("call");
}
function getIn(v) {
  me.ride = v; me.speed = 0; lookAge = 9; done("ride");
  const seat = v.spec.seat; boss.root.visible = !!seat;
  if (seat) v.tilt.add(boss.root); sound.tone(180, 0.12, "square", 0.05, 90);
  if (v.spec.kind === "plane") toast(TOUCH ? "Push up to speed up, then hold Climb." : "Hold W to speed up, then hold Space to climb.", 5);
  if (v.spec.kind === "heli") toast(TOUCH ? "Hold Climb to take off." : "Hold Space to go up, Shift to come down.", 5);
}
function getOut(force) {
  const v = me.ride;
  if (!force && v.y - Math.max(floorAt(v.x, v.z, v.y), -0.2) > 2) return toast("Land first.");
  if (!force && Math.hypot(v.vx, v.vz) > 9) return toast("Slow down first.");
  const p = { x: v.x + Math.cos(v.turn) * 2.1, z: v.z - Math.sin(v.turn) * 2.1 }; pushOut(p, 0.4, v.y);
  v.vx = v.vz = 0; v.speed = 0; v.air = false; v.power = 0; me.ride = null;
  scene.add(boss.root); boss.root.visible = true;
  Object.assign(me, { x: p.x, z: p.z, y: floorAt(p.x, p.z, v.y + 1), vy: 0, turn: v.turn, speed: 0, air: false });
}

/* ---------- traffic, townsfolk and police ---------- */
const traffic = [], people = [], patrol = [];
const paints = ["#c8372d", "#e9e6de", "#2f6fb0", "#3b3f45", "#d8a322", "#5f8f63", "#8c96a0", "#7c3f6d"], kinds = ["bee", "haveli", "comet", "bee", "rickshaw", "bee"];
for (let i = 0; i < (TOUCH ? 8 : 13); i++) {
  const v = makeVehicle(kinds[i % kinds.length], kinds[i % kinds.length] === "rickshaw" ? "#1f8a52" : paints[i % paints.length]), road = roads[i % 3 === 2 ? "square" : "ring"], way = i % 2 ? 1 : -1;
  Object.assign(v, { road, way, at: (i * 0.137 * road.pts.length) % road.pts.length, go: 9, hurt: 0, cruise: 9 + (i % 4) * 1.4 });
  scene.add(v.root); place(v, 0, 0, 0); traffic.push(v);
}
function runTraffic(dt) {
  const at = here(), n = (r) => r.pts.length;
  for (const v of traffic) {
    if (v.hurt > 0) {
      v.hurt -= dt; v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= Math.exp(-1.7 * dt); v.vz *= Math.exp(-1.7 * dt); v.turn += v.spinning * dt; v.spinning *= Math.exp(-1.6 * dt);
      pushOut(v, 1.2, v.y); v.y = Math.max(heightAt(v.x, v.z), -1); v.go = 0; v.back = 1; show(v, dt); continue;
    }
    const ahead = (o, reach) => { const dx = o.x - v.x, dz = o.z - v.z, f = dx * Math.sin(v.turn) + dz * Math.cos(v.turn), s = Math.abs(dx * Math.cos(v.turn) - dz * Math.sin(v.turn)); return f > 0 && f < reach && s < 1.9; };
    const wait = (Math.abs(at.y - v.y) < 3 && ahead(at, 13)) || traffic.some((o) => o !== v && ahead(o, 9)) || patrol.some((o) => o.on && ahead(o, 9));
    if (wait && v.go < 1 && Math.random() < dt * 0.35 && flat(v, at) < 30) { sound.tone(430, 0.22, "square", 0.035); sound.tone(540, 0.22, "square", 0.03); }
    v.go += ((wait ? 0 : v.cruise) - v.go) * ease(wait ? 4 : 0.9, dt);
    v.at = (v.at + (v.way * v.go * dt) / v.road.step + n(v.road)) % n(v.road);
    const i = Math.floor(v.at), a = v.road.at(i), b = v.road.at(i + 1), f = v.at - i, side = (v.road.w / 4) * v.way, turn = a.turn + turnTo(a.turn, b.turn) * f;
    const x = mix(a.x, b.x, f) + Math.cos(turn) * side, z = mix(a.z, b.z, f) - Math.sin(turn) * side, k = v.back > 0 ? ease(2.2, dt) : 1;
    v.back = Math.max(0, (v.back ?? 0) - dt * 0.5);
    v.x += (x - v.x) * k; v.z += (z - v.z) * k; v.turn += turnTo(v.turn, v.way > 0 ? turn : turn + Math.PI) * (k < 1 ? k : ease(9, dt));
    v.y = v.lastFloor = floorAt(v.x, v.z, 4, 0); v.vx = Math.sin(v.turn) * v.go; v.vz = Math.cos(v.turn) * v.go; settle(v, dt); show(v, dt);
  }
}
const walks = ["square", "avenue", "cross", "square", "square", "avenue"];
for (let i = 0; i < (TOUCH ? 14 : 24); i++) {
  const p = makePerson(i), road = roads[walks[i % 6]]; scene.add(p.root);
  people.push({ ...p, road, at: (i * 47) % road.pts.length, way: i % 2 ? 1 : -1, side: i % 4 < 2 ? 1 : -1, x: 0, z: 0, off: { x: 0, z: 0 }, mood: "walk", left: 0, step: i, pace: 1.2 + (i % 5) * 0.14, y: 3 });
}
function runPeople(dt) {
  const at = here(), quick = me.ride ? Math.hypot(me.ride.vx, me.ride.vz) : 0;
  for (const p of people) {
    let speed = p.pace, turn = p.turn ?? 0, jump = 0;
    p.left -= dt;
    if (p.mood !== "walk" && p.left <= 0) p.mood = "walk";
    const r = p.road.at(Math.floor(p.at)), o = p.side * (p.road.w / 2 + 1.5), hx = r.x + Math.cos(r.turn) * o, hz = r.z - Math.sin(r.turn) * o, gap = Math.hypot(at.x - p.x, at.z - p.z);
    if (quick > 7 && gap < 13 && Math.abs(at.y - p.y) < 4) { p.mood = "flee"; p.left = 1.6; if (gap < 4) { p.off.x += ((p.x - at.x) / gap) * dt * 26; p.off.z += ((p.z - at.z) / gap) * dt * 26; } }
    if (p.mood === "walk") {
      const n = p.road.pts.length, next = p.at + (p.way * p.pace * dt) / p.road.step;
      if (!p.road.closed && (next < 90 || next > n - 60)) p.way = next < 90 ? 1 : -1;
      p.at = p.road.closed ? (next + n) % n : clamp(next, 0, n - 1);
      p.off.x *= Math.exp(-0.9 * dt); p.off.z *= Math.exp(-0.9 * dt); turn = p.way > 0 ? r.turn : r.turn + Math.PI;
    } else if (p.mood === "cheer") {
      const to = p.goal; const d = Math.hypot(to.x - p.x, to.z - p.z); turn = Math.atan2(to.x - p.x, to.z - p.z); speed = d > 2.2 ? 5 : 0; jump = d <= 2.6 ? Math.abs(Math.sin(clock * 8 + p.step)) * 0.4 : 0;
      p.off.x += Math.sin(turn) * speed * dt; p.off.z += Math.cos(turn) * speed * dt;
    } else { turn = Math.atan2(p.x - at.x, p.z - at.z); speed = 6; p.off.x += Math.sin(turn) * speed * dt; p.off.z += Math.cos(turn) * speed * dt; }
    const spot = { x: hx + p.off.x, z: hz + p.off.z }, was = { ...spot }; pushOut(spot, 0.35, p.y); p.off.x += spot.x - was.x; p.off.z += spot.z - was.z;
    p.x = spot.x; p.z = spot.z; p.y = heightAt(p.x, p.z); p.turn = (p.turn ?? turn) + turnTo(p.turn ?? turn, turn) * ease(8, dt); p.step += dt * speed * 3.6;
    p.root.visible = gap < 230; if (!p.root.visible) continue;
    p.root.position.set(p.x, p.y + jump + (speed ? Math.abs(Math.cos(p.step)) * 0.04 : 0), p.z); p.root.rotation.y = p.turn;
    p.legs.forEach((l, i) => { l.rotation.x = speed ? Math.sin(p.step + i * Math.PI) * (0.4 + speed * 0.05) : 0; });
  }
}
let heat = 0, cool = 0, caught = 0;
for (let i = 0; i < 3; i++) { const v = makeVehicle("police", "#f4f6f8"); v.spec = { ...VEHICLES.haveli, top: 40 + i * 3, half: 2.45 }; v.on = false; v.root.visible = false; scene.add(v.root); patrol.push(v); place(v, 0, 0, 0); v.root.visible = false; }
function trouble(n) { const was = Math.ceil(heat); heat = clamp(heat + n, 0, 3); cool = 9; if (Math.ceil(heat) > was) { toast(was ? "More police are coming!" : "The police are after you. Lose them!"); } }
function sendPolice(v) {
  const at = here(), spots = Object.values(roads).filter((r) => !r.runway).flatMap((r) => r.pts.filter((_, i) => i % 9 === 0)).filter((p) => { const d = flat(p, at); return d > 55 && d < 110; });
  if (!spots.length) return;
  const p = any(spots); place(v, p.x, p.z, Math.atan2(at.x - p.x, at.z - p.z)); v.on = true; v.root.visible = true; v.stuck = 0;
}
function runPolice(dt) {
  const at = here(), up = at.y - heightAt(at.x, at.z) > 12; let closest = 999;
  patrol.forEach((v, i) => {
    const want = heat > i + 0.01 && !up;
    if (want && !v.on) sendPolice(v);
    if (!v.on) return;
    const d = flat(v, at);
    if (!want && (d > 60 || heat <= 0)) { v.on = false; v.root.visible = false; return; }
    closest = Math.min(closest, d);
    const lead = clamp(d / 40, 0, 1.2), off = (i - 1) * 3, to = Math.atan2(at.x + (at.vx ?? 0) * lead + off - v.x, at.z + (at.vz ?? 0) * lead - v.z), miss = turnTo(v.turn, to), speed = Math.hypot(v.vx, v.vz);
    v.back = (v.back ?? 0) - dt;
    drive(v, v.back > 0 ? { x: miss > 0 ? 1 : -1, y: -1, up: 0 } : { x: clamp(-miss * 2, -1, 1), y: d < 9 ? 0 : Math.abs(miss) > 1.1 && speed > 13 ? -0.4 : 1, up: 0 }, dt);
    v.stuck = speed < 2.5 && d > 11 ? v.stuck + dt : Math.max(0, v.stuck - dt * 2);
    if (v.stuck > 1.3 && v.back < -2) { v.back = 1; } if (v.stuck > 4 || d > 230 || heightAt(v.x, v.z) < -0.9) sendPolice(v);
    v.lights.forEach((l, k) => { l.material.emissiveIntensity = Math.sin(clock * 12 + k * Math.PI) > 0 ? 5 : 0.1; }); show(v, dt);
  });
  if (heat > 0) {
    if (closest > 75 || up) { cool -= dt; if (cool <= 0) { heat = Math.max(0, Math.ceil(heat) - 1); cool = 6; if (!heat) { toast("You lost them. Nice driving, boss. +50 fame"); fame(50); done("escape"); } } } else cool = Math.max(cool, 6);
    caught = closest < 7.5 && Math.hypot(at.vx ?? 0, at.vz ?? 0) < 2.5 && (me.ride || (me.speed ?? 0) < 6) ? caught + dt : Math.max(0, caught - dt);
    if (caught > 2.4) {
      const fine = Math.min(Math.round(data.cash * 0.1), 5000); caught = 0; heat = 0; job?.fail("The job is off."); 
      fade(() => { if (me.ride) getOut(true); Object.assign(me, { x: world.jail.x, z: world.jail.z, y: 3, turn: 0 }); yaw = Math.PI; for (const v of patrol) { v.on = false; v.root.visible = false; } });
      data.cash -= fine; showMoney(); store(); toast(`Busted! You paid a fine of ${money(fine)}.`, 4); sound.tone(300, 0.6, "sawtooth", 0.08, 90);
    }
  }
  $("heat").hidden = heat <= 0; if (heat > 0) $("heat").textContent = caught > 0.3 ? "Keep moving!" : `Police ${"★".repeat(Math.ceil(heat))}`;
  return closest;
}
// The player's car against everybody else's.
function crashes() {
  const v = me.ride; if (!v) return;
  for (const o of cars()) {
    if (o === v || Math.abs(o.y - v.y) > 1.8) continue;
    const reach = (v.spec.half + o.spec.half) * 0.74, dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz) || 1;
    if (d > reach) continue;
    const nx = dx / d, nz = dz / d, into = (v.vx - (o.vx ?? 0)) * nx + (v.vz - (o.vz ?? 0)) * nz;
    o.x += nx * (reach - d) * 0.6; o.z += nz * (reach - d) * 0.6; v.x -= nx * (reach - d) * 0.4; v.z -= nz * (reach - d) * 0.4;
    if (into < 1) continue;
    v.vx -= nx * into * 0.55; v.vz -= nz * into * 0.55; if (v.speed) v.speed *= 0.5;
    o.vx = (o.vx ?? 0) + nx * into * 0.85; o.vz = (o.vz ?? 0) + nz * into * 0.85;
    if (traffic.includes(o)) { o.hurt = 3.2; o.spinning = (Math.random() - 0.5) * into * 0.35; if (into > 7) trouble(into > 20 ? 1 : 0.5); }
    if (into > 4) { sound.thud(clamp(into / 22, 0.3, 1)); shake = clamp(into / 40, 0.1, 0.6); burst(v.x + nx * 2, v.y + 0.8, v.z + nz * 2, ["#ffd27a", "#fff", "#ff9b3d"], 14); }
  }
}

/* ---------- jobs ---------- */
let job = null, pin = null, jobsDone = 0;
const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 30, 28, 1, true), new THREE.MeshBasicMaterial({ color: "#ffc64a", transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
const hoop = mesh(ring(7, 0.45, 40), new THREE.MeshStandardMaterial({ color: "#ffc64a", emissive: "#ff9d1c", emissiveIntensity: 1.1, roughness: 0.3 }), false), nextHoop = mesh(ring(7, 0.3, 32), new THREE.MeshStandardMaterial({ color: "#fff", transparent: true, opacity: 0.45 }), false);
const guest = makePerson(1);
for (const m of [beam, hoop, nextHoop, guest.root]) { m.visible = false; scene.add(m); }
const near = () => { const at = here(), spots = Object.values(roads).filter((r) => !r.runway && r.id !== "hill").flatMap((r) => r.pts.filter((_, i) => i % 12 === 0)); return (lo, hi, from = at) => { const ok = spots.filter((p) => { const d = flat(p, from); return d > lo && d < hi; }); return any(ok.length ? ok : spots); }; };
const kerb = (p) => ({ x: p.x + Math.cos(p.turn) * 7, z: p.z - Math.sin(p.turn) * 7, road: p });
function win(pay, glory, text) { jobsDone++; earn(pay, text); fame(glory); burst(here().x, here().y + 2, here().z, ["#ffc64a", "#fff", "#0d8a63"], 30, 9); endJob(); }
function endJob() { job = null; beam.visible = hoop.visible = nextHoop.visible = guest.root.visible = false; store(); }
const JOBS = {
  vip: { name: "VIP ride", color: "#d14c74", text: "Pick up a guest and beat the clock.", start() {
    const find = near(), a = find(40, 150), b = find(150, 340, a), spot = kerb(a); let step = 0, left = 0;
    const pay = Math.round((900 + flat(a, b) * 6) / 50) * 50;
    guest.root.visible = true; guest.root.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
    return { at: a, name: "Pick up the VIP", update(dt) {
      const v = me.ride, there = v && flat(v, this.at) < 7.5 && Math.hypot(v.vx, v.vz) < 4;
      if (!step) { this.hint = v ? "Stop in the light" : "You need a vehicle for this"; guest.root.rotation.y = Math.atan2(here().x - spot.x, here().z - spot.z); if (there) { step = 1; this.at = b; left = 22 + flat(a, b) / 7.5; this.name = "Drive the VIP"; guest.root.visible = false; sound.chime(523, 659); toast("“Take the fast way, boss!”"); } return; }
      left -= dt; this.hint = `${Math.ceil(left)} seconds left · ${money(pay)}`;
      if (there) { const tip = Math.round(left) * 20; win(pay + tip, 60, "The VIP loved it."); done("vip"); } else if (left <= 0) this.fail("Too slow. The VIP took a rickshaw.");
    } };
  } },
  race: { name: "Ring road race", color: "#c0392b", text: "One lap of the island against the clock.", start() {
    const r = roads.ring, n = r.pts.length, v = me.ride; if (!v || v.spec.kind === "plane" || v.spec.kind === "heli") return toast("Get in a car or on a bike first.");
    let i0 = 0, best = 1e9; r.pts.forEach((p, i) => { const d = flat(p, v); if (d < best) { best = d; i0 = i; } });
    const gates = Array.from({ length: 12 }, (_, i) => r.pts[(i0 + Math.round(((i + 1) * n) / 12)) % n]); let k = 0, time = 0; const limit = 66;
    return { at: gates[0], name: "Ring road race", update(dt) {
      time += dt; this.hint = `Gate ${k + 1} of 12 · ${Math.max(0, limit - time).toFixed(1)} s`;
      if (flat(here(), this.at) < 11) { k++; sound.tone(700 + k * 40, 0.2, "triangle", 0.1); if (k === 12) { const first = !data.race || time < data.race; if (first) data.race = Math.round(time * 10) / 10; win(3500 + Math.round((limit - time) * 40), 120, `${time.toFixed(1)} s${first ? ", a new best!" : "."}`); return done("race"); } this.at = gates[k]; }
      if (time > limit) this.fail("Out of time. A faster car would help.");
    } };
  } },
  rings: { name: "Sky rings", color: "#2f6fb0", text: "Fly through nine golden rings.", start() {
    if (!me.ride || !["plane", "heli"].includes(me.ride.spec.kind)) return toast("Get in a plane or helicopter first. Your Marigold is at the airport.");
    const gates = [[268, 26, 240], [150, 42, 330], [0, 50, 330], [-160, 55, 250], [-290, 48, 90], [-280, 60, -110], [-120, 72, -260], [60, 74, -330], [230, 55, -270]]; let k = 0, left = 150;
    return { at: {}, name: "Sky rings", update(dt) {
      const [x, y, z] = gates[k], b = gates[k + 1], a = gates[k - 1] ?? [268, 10, 100], v = here(); this.at = { x, y, z, sky: true }; left -= dt; this.hint = `Ring ${k + 1} of 9 · ${Math.ceil(left)} s`;
      hoop.visible = true; hoop.position.set(x, y, z); hoop.lookAt((b ?? a)[0], (b ?? a)[1], (b ?? a)[2]); nextHoop.visible = !!b; if (b) { nextHoop.position.set(...b); nextHoop.lookAt(x, y, z); }
      if (Math.hypot(v.x - x, v.y + 1 - y, v.z - z) < 9.5) { k++; sound.chime(700 + k * 50, 1000 + k * 50); burst(x, y, z, ["#ffc64a", "#fff"], 20, 10); if (k === 9) { win(5000 + Math.round(left) * 25, 150, "Every ring!"); return done("rings"); } }
      if (left <= 0) this.fail("Out of time. Try again, captain.");
    } };
  } },
};
function startJob(id) {
  openPhone(false);
  const go = () => { if (job) endJob(); pin = null; const j = JOBS[id].start(); if (!j) return; job = j; job.fail = (text) => { toast(text, 4); sound.tone(300, 0.5, "triangle", 0.1, 120); endJob(); }; sound.chime(440, 554, 659); };
  // Between two jobs is a natural break for an ad. Never before the first one.
  if (jobsDone && window.GameAds) window.GameAds.between("baagh-boss", go); else go();
}

/* ---------- goals ---------- */
const GOALS = [
  ["call", "Call a car", "Open your phone, then Vehicles", 500], ["ride", "Get in", "Walk up to your car", 500, () => fleet[0]], ["vip", "Do a VIP ride", "Phone, then Jobs", 1500],
  ["dress", "Try a new look", "The wardrobe is in your haveli", 1000, () => world.spots.wardrobe], ["cash", "Make it rain", "Throw cash near people in the city", 1000, () => ({ x: 0, z: 38 })],
  ["shop", "Buy a business", "Phone, then Business", 2000], ["fly", "Take off", "Marigold is on the runway", 3000, () => ({ x: 268, z: -112 })], ["photo:statue", "Photograph the Golden Tiger", "Use the phone camera at the lookout", 3000, () => PLACES.statue],
  ["race", "Win the ring road race", "Phone, then Jobs", 5000], ["rings", "Fly the sky rings", "Phone, then Jobs", 5000], ["car", "Buy a sports car or faster", "Phone, then Vehicles", 5000], ["idols", "Find all 12 golden idols", "They glow and hum when you are close", 25000], ["empire", "Own every business", "Phone, then Business", 50000],
];
function done(id) { if (!data.did[id]) { data.did[id] = 1; store(); } checkGoal(); }
let celebrating = 0;
function checkGoal() {
  const g = GOALS[data.goal]; if (!g || !data.did[g[0]] || state !== "play" || celebrating > 0) return;
  data.goal++; celebrating = 2.6; $("goal").classList.remove("done"); void $("goal").offsetWidth; $("goal").classList.add("done");
  $("goalName").textContent = `Done: ${g[1]}`; $("goalHint").textContent = `+${money(g[3])}`; data.cash += g[3]; fame(40); sound.chime(523, 659, 784, 1047); showMoney(); store();
}
function showGoal(dt) {
  if (celebrating > 0) { celebrating -= dt; if (celebrating <= 0) checkGoal(); return; }
  const g = GOALS[data.goal], name = job ? job.name : g ? g[1] : "The island is yours", hint = job ? job.hint ?? "" : g ? (g[0] === "idols" ? `${data.idols.length} of 12 found. They glow when you are close` : g[2]) : "Take jobs, fly and explore";
  if ($("goalName").textContent !== name) $("goalName").textContent = name; if ($("goalHint").textContent !== hint) $("goalHint").textContent = hint;
}
const target = () => { if (job) return job.at; if (pin) return pin; const g = GOALS[data.goal]; if (!g?.[4]) return null; const t = g[4](); return t ? { ...t, text: "" } : null; };

/* golden idols hidden around the island */
const idolSpots = [[ISLET.x, ISLET.z], [0, 368], [-200, -190], [208, -240], [-255, 100], [31, -244], [45, -89], [-132, 64], [300, 160], [-120, 275], [140, 285], [-90, -290]];
const idolShape = bake([[ball(0.32, 16, 12), "#fff", [0, 0.55, 0]], [ball(0.26, 16, 12), "#fff", [0, 1.0, 0.1]], [ball(0.1, 10, 8), "#fff", [0.17, 1.22, 0.08]], [ball(0.1, 10, 8), "#fff", [-0.17, 1.22, 0.08]], [tube(0.3, 0.36, 0.18, 20), "#fff", [0, 0.12, 0]]]);
const idolGold = gold.clone(); idolGold.emissive.set("#8a5200"); idolGold.emissiveIntensity = 0.5;
const idols = idolSpots.map(([x, z], i) => { const m = mesh(idolShape, idolGold); m.position.set(x, floorAt(x, z, 20, 0), z); m.visible = !data.idols.includes(i); scene.add(m); return m; });
function runIdols(dt) {
  const at = here();
  idols.forEach((m, i) => { if (!m.visible) return; m.rotation.y += dt * 1.5; const d = flat(at, m.position); if (d < 40 && Math.random() < dt * 1.5) sound.tone(1200 + Math.random() * 500, 0.4, "sine", 0.02 * (1 - d / 40));
    if (d < 2.6 && Math.abs(at.y - m.position.y) < 4) { m.visible = false; data.idols.push(i); burst(m.position.x, m.position.y + 1, m.position.z, ["#ffc64a", "#fff"], 24); earn(2000, `Golden idol ${data.idols.length} of 12`); fame(50); if (data.idols.length === 12) done("idols"); } });
}

/* ---------- things to do ---------- */
const SHOPS = {
  chai: { name: "Chai stall", price: 3000, pay: 400 }, cinema: { name: "Stripe Talkies", price: 18000, pay: 1800 }, showroom: { name: "Luxe Motors", price: 38000, pay: 3300 },
  stadium: { name: "Stripes Stadium", price: 70000, pay: 5600 }, airport: { name: "Baagh International", price: 130000, pay: 10000 },
};
const income = () => data.shops.reduce((n, s) => n + SHOPS[s].pay, 0);
let payTimer = 0, goldAt = 0;
function throwCash() {
  if (busy()) return;
  if (data.cash < 500) return toast("You need ₹500 for that. Take a job.");
  data.cash -= 500; const at = here(), y = at.y + (me.ride ? 2.2 : 1.9); me.cheer = 2.2; me.speed = 0;
  for (let i = 0; i < 28; i++) { const a = Math.random() * TAU, f = 1 + Math.random() * 5; notes.add({ life: 4 + Math.random() * 3, x: at.x, y, z: at.z, vx: (at.vx ?? 0) * 0.6 + Math.cos(a) * f, vz: (at.vz ?? 0) * 0.6 + Math.sin(a) * f, vy: 4 + Math.random() * 4, fall: 7, drag: 0.9, floor: floorAt(at.x, at.z, at.y) + 0.04 }, any(["#8fcf9a", "#e7a3c0", "#a9c9ee", "#f0d68a"])); }
  let fans = 0; for (const p of people) if (flat(p, at) < 60 && Math.abs(p.y - at.y) < 6) { fans++; const a = Math.random() * TAU, r = 2 + Math.random() * 2.5; Object.assign(p, { mood: "cheer", left: 6 + Math.random() * 2, goal: { x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r } }); }
  fame(5 + fans * 10); sound.chime(784, 988, 1319); if (fans) { toast(`${fans} ${fans === 1 ? "fan" : "fans"}! +${5 + fans * 10} fame`, 2); done("cash"); } store();
}
const uses = {
  wardrobe: () => openPhone("style"), showroom: () => openPhone("vehicles"),
  gold() { const wait = Math.ceil((goldAt - clock) / 60); if (goldAt > clock) return toast(`The vault refills in ${wait} min.`); goldAt = clock + 180; earn(1000, "Pocket money"); burst(world.spots.gold.x - 2, me.y + 1.5, world.spots.gold.z - 2, ["#ffc64a"], 20); },
  chai() { if (data.cash < 20) return toast("Chai costs ₹20."); data.cash -= 20; me.chai = 90; showMoney(); toast("Strong chai! You run faster for a while."); sound.chime(392, 494, 587); },
};
function useWhat() {
  if (photo || phone) return null;
  if (me.ride) { const v = me.ride; return Math.hypot(v.vx, v.vz) < 9 && v.y - floorAt(v.x, v.z, v.y) < 2 ? { text: "Get out", run: () => getOut() } : null; }
  for (const [k, s] of Object.entries(world.spots)) { if (flat(me, s) > s.r || Math.abs(me.y - s.y) > 2) continue; if (uses[k]) return { text: s.text, run: uses[k] }; if (!data.shops.includes(k)) return { text: `Buy ${s.text}`, run: () => openPhone("shops") }; }
  const v = fleet.filter((f) => flat(me, f) < f.spec.half + 2.2 && Math.abs(f.y - me.y) < 3).sort((a, b) => flat(me, a) - flat(me, b))[0];
  return v ? { text: `Get in ${v.spec.name}`, run: () => getIn(v) } : null;
}

/* ---------- phone ---------- */
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const APPS = [
  ["vehicles", "Vehicles", "#c0392b", "<path d='M3 16v-3.5l2.4-5.2A2 2 0 0 1 7.200 6h9.600a2 2 0 0 1 1.800 1.300L21 12.500V16Z'/><path d='M3.500 12.500h17'/><circle cx='7.500' cy='17' r='1.800'/><circle cx='16.500' cy='17' r='1.800'/>"],
  ["jobs", "Jobs", "#0d7a58", "<rect x='3' y='8' width='18' height='12' rx='2'/><path d='M9 8V5h6v3M3 13h18'/>"], ["shops", "Business", "#b8741a", "<path d='M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z'/>"],
  ["map", "Places", "#2f6fb0", "<path d='M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12Z'/><circle cx='12' cy='9' r='2.500'/>"], ["camera", "Camera", "#7a4fa3", "<path d='M3 8h4l2-3h6l2 3h4v11H3Z'/><circle cx='12' cy='13' r='3.500'/>"], ["settings", "Settings", "#55665e", "<path d='M4 7h10M18 7h2M4 17h2M10 17h10'/><circle cx='16' cy='7' r='2'/><circle cx='8' cy='17' r='2'/>"],
];
const row = (title, small, button, color) => `<div class="row">${color ? `<i style="--c:${color}"></i>` : ""}<div><b>${title}</b><small>${small}</small></div>${button}</div>`;
const btn = (act, text, buy, off) => `<button type="button" data-act="${act}"${buy ? ' class="buy"' : ""}${off ? " disabled" : ""}>${text}</button>`;
const chips = (kind, list, now) => `<div class="chips">${list.map(([k, t]) => `<button type="button" data-act="${kind}:${k}" aria-pressed="${k === now}">${t}</button>`).join("")}</div>`;
const pages = {
  home: () => `<p class="big">${money(data.cash)}</p><p class="bal" style="margin-top:0">${income() ? `Businesses earn ${money(income())} a minute` : "Buy a business to earn while you play"}</p><div class="apps">${APPS.map(([k, t, c, d]) => `<button type="button" data-act="open:${k}" style="--c:${c}">${icon(d)}${t}</button>`).join("")}</div>`,
  vehicles: () => Object.entries(VEHICLES).map(([k, v]) => row(v.name, `${v.type}, ${Math.round(v.top * 3.6)} km/h`, data.owned.includes(k) ? btn(`call:${k}`, "Call") : btn(`buycar:${k}`, money(v.price), true, data.cash < v.price), v.color)).join(""),
  jobs: () => Object.entries(JOBS).map(([k, j]) => row(j.name, j.text + (k === "race" && data.race ? ` Best: ${data.race} s.` : ""), btn(`job:${k}`, "Start"), j.color)).join("") + (job ? row("Current job", job.name, btn("quit", "Quit")) : ""),
  shops: () => Object.entries(SHOPS).map(([k, s]) => row(s.name, `Earns ${money(s.pay)} a minute`, data.shops.includes(k) ? btn("", "Yours", false, true) : btn(`buyshop:${k}`, money(s.price), true, data.cash < s.price))).join(""),
  map: () => row("Go home", "Back to your haveli at once", btn("gohome", "Go")) + Object.entries(PLACES).map(([k, p]) => row(p.name, `${Math.round(flat(here(), p))} m away${data.shots.includes(k) ? ", photographed" : ""}`, btn(`pin:${k}`, "Pin"))).join(""),
  settings: () => `<h3>Weather</h3>${chips("weather", [["auto", "Changing"], ["clear", "Clear"], ["rain", "Rain"]], data.weather)}<h3>Time of day</h3>${chips("hour", [["7", "Morning"], ["12", "Noon"], ["17.6", "Sunset"], ["22", "Night"]])}<h3>Start over</h3><div class="chips"><button type="button" data-act="reset">${resetSure ? "Tap again to erase everything" : "Erase my progress"}</button></div>`,
  style: () => [["suit", "Suit", SUITS], ["spec", "Glasses", SPECS], ["hat", "On your head", HATS]].map(([kind, title, list]) => `<h3>${title}</h3>${Object.entries(list).map(([k, o]) => { const mine = !o.price || data.closet.includes(k); return row(o.name, data.wear[kind] === k ? "Wearing it" : mine ? "In your wardrobe" : "New", data.wear[kind] === k ? btn("", "On", false, true) : btn(`wear:${kind}:${k}`, mine ? "Wear" : money(o.price), !mine, !mine && data.cash < o.price), o.cloth); }).join("")}`).join(""),
  shot: () => `<img alt="Your photo" src="${lastShot}"><p style="margin-top:10px">${shotText}</p><a href="${lastShot}" download="baagh-boss.jpg">Save photo</a>`,
};
let page = "home", resetSure = false, lastShot = "", shotText = "";
function draw(keep) {
  const top = keep ? $("screen").scrollTop : 0, title = page === "home" ? "Hello, boss" : page === "style" ? "Wardrobe" : page === "shot" ? "Photo" : APPS.find((a) => a[0] === page)[1];
  $("screen").innerHTML = `<header><h2>${title}</h2><button type="button" class="back" data-act="${page === "home" || page === "style" ? "close" : "open:home"}">${page === "home" || page === "style" ? "Close" : "Back"}</button></header>${page === "home" || page === "shot" ? "" : `<p class="bal">You have ${money(data.cash)}</p>`}${pages[page]()}`;
  $("screen").scrollTop = top;
}
function openPhone(to) {
  if (state !== "play" || photo) return;
  if (to === "camera") { openPhone(false); return openCamera(true); }
  phone = !!to; $("phone").hidden = !phone; resetSure = false; keys.clear();
  if (phone) { page = to; draw(); sound.tone(900, 0.08, "sine", 0.05); if (to === "style") { yaw = me.turn + Math.PI; tilt = 0.08; } } else { document.activeElement?.blur(); }
}
$("screen").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act; if (!act) return;
  const [what, a, b] = act.split(":");
  if (what === "open") openPhone(a);
  else if (what === "close") openPhone(false);
  else if (what === "call") { openPhone(false); call(a); }
  else if (what === "buycar" && data.cash >= VEHICLES[a].price) { data.owned.push(a); earn(-VEHICLES[a].price, `${VEHICLES[a].name} is yours`); fame(100); sound.chime(523, 659, 784, 1047); if (["comet", "fang", "formula"].includes(a)) done("car"); draw(true); }
  else if (what === "job") startJob(a);
  else if (what === "quit") { job.fail("Job cancelled."); draw(); }
  else if (what === "buyshop" && data.cash >= SHOPS[a].price) { data.shops.push(a); earn(-SHOPS[a].price, `${SHOPS[a].name} is yours`); fame(150); sound.chime(523, 659, 784, 1047); done("shop"); if (data.shops.length === Object.keys(SHOPS).length) done("empire"); draw(true); }
  else if (what === "pin") { pin = { x: PLACES[a].x, z: PLACES[a].z, text: PLACES[a].name }; openPhone(false); toast(`Pin set: ${PLACES[a].name}`); }
  else if (what === "gohome") { if (heat > 0) return toast("Lose the police first."); openPhone(false); fade(() => { if (me.ride) getOut(true); Object.assign(me, { x: world.home.x, z: world.home.z, y: 19, turn: Math.PI, speed: 0 }); yaw = Math.PI; }); }
  else if (what === "weather") { data.weather = a; draw(true); store(); }
  else if (what === "hour") { data.hour = +a; store(); }
  else if (what === "reset") { if (!resetSure) { resetSure = true; return draw(true); } try { localStorage.removeItem(SAVE); } catch { /* nothing saved */ } location.reload(); }
  else if (what === "wear") {
    const o = { suit: SUITS, spec: SPECS, hat: HATS }[a][b];
    if (o.price && !data.closet.includes(b)) { if (data.cash < o.price) return; data.closet.push(b); data.cash -= o.price; showMoney(); }
    data.wear[a] = b; boss.wear(data.wear); me.cheer = 1.5; sound.chime(660, 990); done("dress"); store(); draw(true);
  }
});

/* camera app */
let selfie = true;
function openCamera(open) { photo = open; $("shutter").hidden = !open; document.body.classList.toggle("photo", open); keys.clear(); if (open) { selfie = true; yaw = here().turn + Math.PI; tilt = 0.05; me.speed = 0; } else tilt = 0.2; }
function takePhoto() {
  me.cheer = selfie ? 0.1 : 0; renderer.render(scene, camera); lastShot = canvas.toDataURL("image/jpeg", 0.9); sound.tone(1800, 0.05, "square", 0.05); $("flash").classList.remove("on"); void $("flash").offsetWidth; $("flash").classList.add("on");
  const at = here(), found = Object.entries(PLACES).find(([, p]) => { if (Math.hypot(at.x - p.x, at.z - p.z) > p.r + 50) return false; v1.set(p.x, heightAt(p.x, p.z) + 4, p.z).project(camera); return v1.z < 1 && Math.abs(v1.x) < 0.9 && Math.abs(v1.y) < 1.2; });
  let n = 10; shotText = "Nice shot. Photos with a famous place in the frame earn much more fame.";
  if (found) { const [k, p] = found, first = !data.shots.includes(k); n = first ? 200 : 25; shotText = first ? `First photo of ${p.name}! +200 fame and ${money(1000)}.` : `${p.name} again. +25 fame.`; if (first) { data.shots.push(k); data.cash += 1000; } done(`photo:${k}`); }
  fame(n); store(); openCamera(false); openPhone("shot");
}
$("sTake").addEventListener("click", takePhoto); $("sFlip").addEventListener("click", () => { selfie = !selfie; yaw += Math.PI; }); $("sClose").addEventListener("click", () => openCamera(false));

/* ---------- map ---------- */
const chart = document.createElement("canvas"), MAP = 450; chart.width = chart.height = MAP;
{
  const x = chart.getContext("2d"), img = x.createImageData(MAP, MAP);
  for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) { const h = heightAt(i * 2 - 450, j * 2 - 450), c = h < 0 ? [21, 131, 160] : h < 2.2 ? [236, 214, 164] : h > 12 ? [98, 138, 66] : [126, 168, 84]; img.data.set([...c, 255], (j * MAP + i) * 4); }
  x.putImageData(img, 0, 0);
  for (const r of Object.values(roads)) { x.beginPath(); r.pts.forEach((p, i) => x[i ? "lineTo" : "moveTo"]((p.x + 450) / 2, (p.z + 450) / 2)); if (r.closed) x.closePath(); x.lineWidth = r.runway ? 10 : 5; x.strokeStyle = r.dirt ? "#c79f63" : r.runway ? "#5a5d63" : "#fff8e8"; x.stroke(); }
}
const mapView = $("map").getContext("2d");
function drawMap() {
  const x = mapView, R = 140, at = here(), k = me.ride ? 1.25 : 2.1, spin = yaw - Math.PI, c = Math.cos(spin), s = Math.sin(spin);
  x.save(); x.fillStyle = "#1583a0"; x.fillRect(0, 0, 280, 280); x.translate(R, R); x.rotate(spin); x.scale(k * 2 * 0.5, k * 2 * 0.5); x.drawImage(chart, -(at.x + 450) , -(at.z + 450), 900, 900); x.restore();
  const dot = (o, color, r, edge) => { const dx = (o.x - at.x) * k, dz = (o.z - at.z) * k; let X = dx * c - dz * s, Y = dx * s + dz * c; const d = Math.hypot(X, Y), max = 124; if (d > max) { if (!edge) return; X *= max / d; Y *= max / d; } x.fillStyle = color; x.strokeStyle = "#0b221c"; x.lineWidth = 3; x.beginPath(); x.arc(R + X, R + Y, r, 0, TAU); x.fill(); x.stroke(); };
  for (const [p, color] of [["mansion", "#0d7a58"], ["showroom", "#c0392b"], ["chai", "#b8741a"], ["airport", "#2f6fb0"]]) dot(PLACES[p], color, 8);
  for (const v of fleet) if (v !== me.ride) dot(v, "#fff", 7, true);
  for (const v of patrol) if (v.on) dot(v, Math.sin(clock * 10) > 0 ? "#ff3030" : "#3060ff", 8, true);
  const t = target(); if (t) dot(t, "#ffc64a", 10, true);
  x.save(); x.translate(R, R); x.rotate(spin - at.turn + Math.PI); x.fillStyle = "#fff"; x.strokeStyle = "#0b221c"; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.fill(); x.stroke(); x.restore();
}
function drawPin() {
  const t = target(), at = here(); beam.visible = !!t && !t.sky && !photo;
  if (!t) { $("pin").hidden = true; return; }
  const y = t.y ?? Math.max(floorAt(t.x, t.z, 99, 0), 0), d = flat(at, t); if (!t.sky) beam.position.set(t.x, (t.y ?? heightAt(t.x, t.z)) + 15, t.z);
  beam.material.opacity = clamp((d - 3) / 90, 0.03, 0.26); // faint up close, so it never glares
  if (pin && d < 12) { pin = null; return; }
  if (!job && !pin && d < 12) beam.visible = false;
  v1.set(t.x, y + (t.sky ? 0 : 5), t.z).project(camera); const behind = v1.z > 1; let x = v1.x, z = v1.y; if (behind) { x = -x; z = -0.8; if (Math.abs(x) < 0.7) x = x < 0 ? -0.88 : 0.88; }
  x = clamp(x, -0.88, 0.88); z = clamp(z, -0.75, 0.6); $("pin").hidden = false; $("pin").style.transform = `translate(calc(${((x + 1) / 2) * innerWidth}px - 50%), calc(${((1 - z) / 2) * innerHeight}px - 50%))`; $("pin").lastElementChild.textContent = `${t.text ? `${t.text} ` : ""}${Math.round(d)} m`;
}

/* ---------- camera ---------- */
let shake = 0, far = 5;
const eye = new THREE.Vector3(), look = new THREE.Vector3(0, 21, -220);
function moveCamera(dt) {
  const at = here(), v = me.ride, kind = v?.spec.kind; lookAge += dt;
  if (state === "title") { const a = clock * 0.05 + 0.25; camera.position.set(world.home.x + Math.sin(a) * 5.4, 20.6, world.home.z + 3 + Math.cos(a) * 5.4); camera.lookAt(world.home.x - (camera.aspect > 1 ? Math.cos(a) * 1.5 : 0), 20.3, world.home.z + 3 + (camera.aspect > 1 ? Math.sin(a) * 1.5 : 0)); return; }
  if (v && !photo && lookAge > 1.1) { const back = v.vx * Math.sin(v.turn) + v.vz * Math.cos(v.turn) < -3; yaw += turnTo(yaw, v.turn + (back ? Math.PI : 0)) * ease(back ? 1.5 : 3.6, dt); tilt = mix(tilt, kind === "plane" ? 0.16 - (v.climb ?? 0) * 0.5 : 0.21, ease(2, dt)); }
  const speed = v ? Math.hypot(v.vx, v.vz) : 0, high = photo ? 1.55 : !v ? 1.62 : kind === "plane" || kind === "heli" ? 2.6 : 1.5;
  const want = photo ? (selfie ? 2.1 : v ? 7 : 3.4) : phone && page === "style" ? 3 : !v ? 4.6 : (kind === "plane" || kind === "heli" ? v.spec.half * 1.5 + 8 : v.spec.half + 4) + speed * 0.035;
  look.lerp(v2.set(at.x, at.y + high, at.z), v ? 1 : ease(24, dt));
  const cx = Math.cos(tilt), dir = v1.set(-Math.sin(yaw) * cx, Math.sin(tilt), -Math.cos(yaw) * cx); let room = want;
  for (let d = 0.6; d < want; d += 0.3) if (blocked(look.x + dir.x * d, look.y + dir.y * d, look.z + dir.z * d)) { room = Math.max(d - 0.35, 0.5); break; }
  far = room < far ? room : mix(far, room, ease(5, dt));
  eye.copy(look).addScaledVector(dir, far); camera.position.copy(eye);
  if (shake > 0) { shake -= dt; camera.position.x += Math.sin(clock * 71) * shake * 0.4; camera.position.y += Math.sin(clock * 83) * shake * 0.3; }
  camera.lookAt(look); boss.root.visible = v ? !!v.spec.seat : far > 0.9;
  const fov = (camera.aspect > 1 ? 58 : 72) + clamp(speed - 15, 0, 60) * 0.22; if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = mix(camera.fov, fov, ease(3, dt)); camera.updateProjectionMatrix(); }
  world.shadowReach(kind === "plane" || kind === "heli" ? 80 : 38);
}
const beamLight = new THREE.SpotLight("#fff1cf", 0, 70, 0.5, 0.6, 1.3); scene.add(beamLight, beamLight.target);
const stand = makeVehicle("fang", "#d9a43a"); stand.paint.metalness = 1; stand.paint.roughness = 0.25; stand.root.position.set(world.stand.x, world.stand.y, world.stand.z); scene.add(stand.root);

/* ---------- each frame ---------- */
let clock = 0, rain = 0, rainWant = 0, rainTimer = 90, saveTimer = 0, hudTimer = 0;
function tick(dt) {
  clock += dt;
  const live = state === "play";
  if (live) {
    data.hour = (data.hour + dt / 25) % 24;
    if (data.weather === "auto") { rainTimer -= dt; if (rainTimer < 0) { rainWant = rainWant ? 0 : 1; rainTimer = rainWant ? 50 : 170; } } else rainWant = data.weather === "rain" ? 1 : 0;
    rain = mix(rain, rainWant, ease(0.3, dt)); if (rain < 0.01) rain = 0;
    const h = held();
    if (me.ride) {
      const v = me.ride, air = v.spec.kind === "plane" || v.spec.kind === "heli";
      if (photo) { h.x = h.y = h.up = h.down = 0; }
      (air ? fly : drive)(v, h, dt); if (me.ride) { me.x = v.x; me.y = v.y; me.z = v.z; me.turn = v.turn; }
      if (v.spec.seat && me.ride) { boss.root.position.set(...v.spec.seat); boss.root.rotation.set(0, 0, 0); boss.pose(me.cheer > 0 ? "cheer" : v.spec.pose, clock, 0, 0, ease(12, dt)); if (me.cheer > 0) me.cheer -= dt; boss.root.position.y += v.spec.pose === "sit" ? -0.02 : 0; } else me.cheer = 0;
    } else walk(dt);
    crashes();
    for (const v of fleet) { if (v !== me.ride) { if (v.spec.kind === "heli" || v.spec.kind === "plane") { if (v.y > floorAt(v.x, v.z, v.y) + 0.05) fly(v, { x: 0, y: 0, up: 0, down: 0 }, dt); else v.power *= Math.exp(-dt); } else drive(v, { x: 0, y: 0, up: 1, down: 0 }, dt); } show(v, dt); }
    const closest = runPolice(dt); job?.update(dt); runIdols(dt); showGoal(dt);
    payTimer += dt; if (payTimer > 6) { payTimer = 0; if (income()) { data.cash += income() / 10; showMoney(); } }
    saveTimer += dt; if (saveTimer > 5) { saveTimer = 0; store(); }
    const v = me.ride, sp = v ? Math.hypot(v.vx, v.vz) : 0;
    sound.loops(phone ? "" : v?.spec.kind ?? "", v?.power ?? 0, heat > 0 ? clamp(1.2 - closest / 110, 0, 1) : 0, Math.max(rain * 0.6, v && v.y - heightAt(v.x, v.z) > 5 ? 0.5 : 0, clamp(sp / 90, 0, 0.5)), clock);
    if ((hudTimer += dt) > 0.05) {
      hudTimer = 0; drawMap(); const u = useWhat(); prompt = u; $("prompt").hidden = !u || (TOUCH && !!v); if (u) { const t = `<kbd>E</kbd>${u.text}`; if ($("prompt").dataset.t !== t) { $("prompt").dataset.t = t; $("prompt").innerHTML = t; } }
      $("speed").hidden = !v; if (v) { $("speed").firstElementChild.textContent = Math.round(sp * 3.6); $("height").textContent = v.spec.kind === "plane" || v.spec.kind === "heli" ? `${Math.max(0, Math.round(v.y - Math.max(heightAt(v.x, v.z), 0)))} m high` : ""; }
      if (TOUCH) { const f = v && (v.spec.kind === "plane" || v.spec.kind === "heli"); $("tUp").textContent = f ? "Climb" : v ? "Drift" : "Jump"; $("tDown").textContent = f ? "Descend" : "Run"; $("tDown").hidden = v && !f; $("tUse").hidden = !u; $("tUse").textContent = v ? "Get out" : u?.text.startsWith("Get in") ? "Get in" : "Use"; }
    }
    if (v && world.night > 0.3) { beamLight.intensity = 260 * world.night; const s = Math.sin(v.turn), c = Math.cos(v.turn); beamLight.position.set(v.x + s * v.spec.half, v.y + 1, v.z + c * v.spec.half); beamLight.target.position.set(v.x + s * 22, v.y - 0.6, v.z + c * 22); } else beamLight.intensity = 0;
  } else { boss.root.position.set(world.home.x, floorAt(world.home.x, world.home.z + 3, 21), world.home.z + 3); boss.root.rotation.y = 0.25; boss.pose("walk", clock, 0, 0, 1); }
  runTraffic(dt); runPeople(dt);
  world.gate(here(), dt); stand.root.rotation.y += dt * 0.35;
  const f = world.fountain; if (flat(here(), f) < 70 && Math.random() < dt * 40) sparks.add({ life: 0.9, x: f.x, y: f.y, z: f.z, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 4, floor: f.y - 2.6 }, "#d8f3ff");
  notes.update(dt); sparks.update(dt); smoke.update(dt);
  if (toastLeft > 0 && (toastLeft -= dt) <= 0) $("toast").classList.remove("on");
  moveCamera(dt); if (live) drawPin();
  world.sky(dt, data.hour, rain, camera.position, here());
}
let prompt = null, last = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(now - last, 0) / 1000; last = now;
  if (window.GameAds?.waiting || manual) return; // paused during an ad
  tick(Math.min(real, 0.05)); renderer.render(scene, camera);
  // Slow device: lower the resolution first, then the shadows.
  if (document.hidden || real > 0.5) return;
  slow += real; if (++frames < 60) return;
  if (slow / frames > 0.029) { if (pixelRatio > 0.8) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); resize(); } else if (world.sun.castShadow) world.sun.castShadow = false; }
  slow = frames = 0;
}

/* ---------- buttons and keys ---------- */
function begin() {
  if (state === "play") return;
  sound.start(); state = "play"; $("menu").hidden = true; $("hud").hidden = $("tools").hidden = false; $("touch").hidden = !TOUCH; document.body.classList.toggle("touch", TOUCH); me.turn = 0.25; yaw = Math.PI; showMoney(); checkGoal(); $("play").blur(); window.focus();
}
const use = () => { if (!busy()) (useWhat() ?? {}).run?.(); };
const mute = (v) => { sound.setMuted(v); $("bMute").textContent = v ? "Sound off" : "Sound on"; $("bMute").setAttribute("aria-pressed", String(v)); };
$("play").addEventListener("click", begin); $("prompt").addEventListener("click", use);
$("bPhone").addEventListener("click", () => { openPhone(phone ? false : "home"); $("bPhone").blur(); }); $("bCash").addEventListener("click", () => { throwCash(); $("bCash").blur(); }); $("bMute").addEventListener("click", () => { mute(!sound.muted); $("bMute").blur(); });
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement, press = e.code === "Space" || e.code === "Enter";
  if (onButton && press) return; // let the button work
  if (press || (e.code.startsWith("Arrow") && !phone)) e.preventDefault(); // stop the page from scrolling
  if (e.repeat) return;
  if (e.code === "KeyM") return mute(!sound.muted);
  if (state === "title") { if (press && !$("play").disabled) begin(); return; }
  if (photo) { if (press) takePhoto(); else if (e.code === "Escape" || e.code === "KeyP") openCamera(false); else if (e.code === "KeyF") $("sFlip").click(); return; }
  if (e.code === "KeyP" || (e.code === "Escape" && phone)) return openPhone(phone ? false : "home");
  if (phone) return;
  keys.add(e.code); if (e.code === "KeyE" || e.code === "Enter") use(); if (e.code === "KeyG") throwCash();
});
addEventListener("keyup", (e) => keys.delete(e.code));
const letGo = () => { keys.clear(); drags.clear(); stick.x = stick.y = 0; tap.up = tap.down = 0; $("stick").removeAttribute("style"); $("stick").firstElementChild.style.transform = ""; };
addEventListener("blur", letGo); addEventListener("contextmenu", (e) => e.preventDefault());
const drags = new Map();
canvas.addEventListener("pointerdown", (e) => {
  window.focus(); if (phone) openPhone(false); if (state !== "play") return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  const walkSide = e.pointerType !== "mouse" && !photo && e.clientX < innerWidth * 0.45 && ![...drags.values()].some((d) => d.stick);
  drags.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, stick: walkSide });
  if (walkSide) Object.assign($("stick").style, { left: `${e.clientX - 63}px`, top: `${e.clientY - 63}px`, bottom: "auto" });
});
canvas.addEventListener("pointermove", (e) => {
  const d = drags.get(e.pointerId); if (!d) return;
  if (d.stick) { const dx = e.clientX - d.sx, dy = e.clientY - d.sy, l = Math.hypot(dx, dy) || 1, k = Math.min(l, 48); stick.x = ((dx / l) * k) / 48; stick.y = (-(dy / l) * k) / 48; $("stick").firstElementChild.style.transform = `translate(${(dx / l) * k}px, ${(dy / l) * k}px)`; }
  else { yaw -= (e.clientX - d.x) * 0.0052; tilt = clamp(tilt + (e.clientY - d.y) * 0.004, -0.45, 1.25); lookAge = 0; }
  d.x = e.clientX; d.y = e.clientY;
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => { const d = drags.get(e.pointerId); drags.delete(e.pointerId); if (d?.stick) { stick.x = stick.y = 0; $("stick").removeAttribute("style"); $("stick").firstElementChild.style.transform = ""; } });
for (const [id, key] of [["tUp", "up"], ["tDown", "down"]]) { $(id).addEventListener("pointerdown", (e) => { e.preventDefault(); tap[key] = 1; $(id).classList.add("down"); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) $(id).addEventListener(t, () => { tap[key] = 0; $(id).classList.remove("down"); }); }
$("tUse").addEventListener("pointerdown", (e) => { e.preventDefault(); use(); });

let manual = false;
// Only on a developer's own computer: lets a script play the game for tests, covers and videos.
if (["localhost", "127.0.0.1"].includes(location.hostname)) window.baagh = { data, me, world, fleet, patrol, traffic, people, keys, call, getIn, getOut, begin, startJob, openPhone, openCamera, takePhoto, throwCash, trouble, done, place, tick, use, sound, renderer, scene, camera, boss, get job() { return job; }, get heat() { return heat; }, get yaw() { return yaw; }, view(y, t) { yaw = y; tilt = t; lookAge = 0; }, render: () => renderer.render(scene, camera), set manual(v) { manual = v; } };

$("controls").textContent = TOUCH ? "Left thumb: walk and steer. Right thumb: look around. Your phone has everything else." : "WASD or arrows: move. Drag: look. Shift: run. Space: jump or drift. E: get in, use. P: phone. G: throw cash. M: sound.";
mute(sound.muted); showMoney(); resize(); tick(0.016); renderer.compile(scene, camera);
$("play").textContent = data.goal ? "Continue" : "Play"; $("play").disabled = false;
requestAnimationFrame((t) => { last = t; frame(t); });
