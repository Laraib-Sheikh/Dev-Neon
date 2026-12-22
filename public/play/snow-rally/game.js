// Snow Rally — overtake seven rivals before the finish. By Dev Neon.
import { THREE, createGame, box, tube, cone, ball, shape, mesh, scatter, solid, clamp, mix, ease, smooth, between, pick, TAU } from "../shared/kit3d.js";

const ROAD = 6.2, BANK = 10.5, LENGTH = 1700, TOP = 45, PRIZES = [0, 10, 6, 4];
let bend = 0;
const start = (s) => smooth(20, 160, s);
const middle = (s) => start(s) * (24 * Math.sin(s * 0.0105 + bend) + 13 * Math.sin(s * 0.024 + bend * 2.3));
const slope = (s) => (middle(s + 1) - middle(s - 1)) / 2;
const turning = (s) => middle(s + 2) - 2 * middle(s) + middle(s - 2); // how sharp the bend is, times four
const s = { s: 0, u: 0, v: 0, lat: 0, hold: 0, stage: 1, rivals: [], done: 0, place: 8, bumped: 0, track: null, slip: 0 };

const DARK = "#262b38";
const car = (a, b, lamp) => shape(
  [box(1.9, 0.55, 3.9), a, [0, 0.72, 0]], [box(1.6, 0.55, 1.8), DARK, [0, 1.25, 0.25]], [box(1.5, 0.14, 1.6), a, [0, 1.58, 0.25]], [box(0.5, 0.05, 3.92), b, [0, 1.0, 0]], [box(0.5, 0.05, 1.62), b, [0, 1.66, 0.25]],
  [box(1.8, 0.1, 0.45), b, [0, 1.62, 1.75]], [box(0.1, 0.5, 0.3), DARK, [-0.7, 1.3, 1.75]], [box(0.1, 0.5, 0.3), DARK, [0.7, 1.3, 1.75]],
  [box(0.42, 0.2, 0.08), lamp, [-0.65, 0.8, 1.97]], [box(0.42, 0.2, 0.08), lamp, [0.65, 0.8, 1.97]], [box(0.42, 0.22, 0.08), "#fffbe0", [-0.65, 0.8, -1.97]], [box(0.42, 0.22, 0.08), "#fffbe0", [0.65, 0.8, -1.97]],
  ...[-1.2, 1.25].flatMap((z) => [-1, 1].map((x) => [tube(0.44, 0.44, 0.34, 10), "#15171f", [x * 0.92, 0.44, z], [0, 0, Math.PI / 2]])));
const cars = [["#2f7de0", "#ffffff"], ["#f2b421", DARK], ["#36a566", "#ffffff"], ["#8b55d6", "#ffd23f"], ["#f07ba8", "#ffffff"], ["#f4f4f8", "#e23d3d"], ["#26b5bd", DARK]].map(([a, b]) => car(a, b, "#ff4a3a"));
const own = car("#e23030", "#ffffff", "#ff4a3a");
const pine = shape([tube(0.35, 0.5, 1.6, 6), "#5b4034", [0, 0.8, 0]], [cone(2.2, 3), "#2d6a5c", [0, 2.8, 0]], [cone(1.7, 1.2), "#f4fbff", [0, 4, 0]], [cone(1.6, 2.6), "#35786a", [0, 4.8, 0]], [cone(1.05, 1.8), "#f4fbff", [0, 6.2, 0]]);
const peak = shape([cone(30, 46, 6), "#7f9cc4", [0, 20, 0]], [cone(13.2, 20, 6), "#ffffff", [0, 33.4, 0]]);
const pole = shape([tube(0.09, 0.09, 1.7, 5), "#f04a32", [0, 0.8, 0]], [tube(0.1, 0.1, 0.35, 5), "#ffffff", [0, 1.4, 0]]);
const gate = shape([box(0.7, 7, 0.7), "#e23030", [-9, 3.5, 0]], [box(0.7, 7, 0.7), "#e23030", [9, 3.5, 0]], ...Array.from({ length: 24 }, (_, i) => [box(0.78, 0.8, 0.5), (i % 12 + (i > 11)) % 2 ? "#ffffff" : "#1d2030", [((i % 12) - 5.5) * 1.5 * 0.52 * 2, 6.2 + (i > 11 ? 0.8 : 0), 0], [0, 0, 0], [2, 1, 1]]));
const parts = {};

const g = createGame({
  id: "snow-rally", title: "Snow Rally", state: s,
  text: "You start last on an icy mountain road. Pass the other cars and finish in the top three to reach the next race.",
  controls: ["Steer: left and right arrows, or hold the mouse on one side. The car speeds up by itself.", "Hold the left or right side to steer. The car speeds up by itself."],
  accent: "#ffcf3a", ink: "#16294a", sky: ["#3c86d8", "#e4f1fb"], fog: [70, 260], fov: 56, wide: 42, shadow: 30, sun: [-20, 30, 10],

  start() { s.stage = 1; newRace(); },

  update(dt, playing) {
    s.hold -= dt;
    const go = s.hold <= 0;
    if (playing && !go && Math.ceil(s.hold) !== s.count) { s.count = Math.ceil(s.hold); g.pop(String(s.count)); g.tone(440, 0.15, "square", 0.06); }
    if (go && s.count) { s.count = 0; g.pop("Go"); g.tone(880, 0.4, "square", 0.06); }

    let turn = 0;
    if (playing) turn = g.held().x || s.side;
    if (!playing || s.done) turn = clamp((-s.u + turning(s.s + 10) * 30) * 0.4, -1, 1); // drives itself
    const off = Math.abs(s.u) > ROAD, ahead = s.rivals.find((r) => r.s - s.s > 3.5 && r.s - s.s < 17 && Math.abs(r.u - s.u) < 1.7);
    s.slip = Math.max(0, ahead && !off ? Math.min(s.slip + dt, 1) : s.slip - dt * 0.8);
    const top = !go ? 0 : s.done ? 24 : off ? 22 : TOP + s.slip * 7;
    s.v += (top - s.v) * ease(s.v > top ? 1.8 : 0.85, dt);
    const grip = Math.min(s.v / 20, 1), want = turn * (7 + s.v * 0.24) * grip - turning(s.s) * 0.25 * s.v * s.v * 0.42;
    s.lat += (want - s.lat) * ease(5, dt);
    s.u += s.lat * dt;
    if (Math.abs(s.u) > BANK) { s.u = Math.sign(s.u) * BANK; s.lat *= -0.3; s.v *= 1 - dt * 1.5; }
    s.s += s.v * dt;
    s.bumped -= dt;

    s.rivals.forEach((r, i) => {
      const gap = r.s - s.s;
      let v = !go ? 0 : r.top * (gap > 70 ? 0.94 : gap < -40 ? 1.05 : 1) * (1 - Math.abs(turning(r.s)) * 0.9);
      const block = s.rivals.find((q) => q !== r && q.s - r.s > 0 && q.s - r.s < 8 && Math.abs(q.u - r.u) < 2.2);
      if (block) r.line = clamp(r.line + (r.u >= block.u ? 1 : -1) * dt * 5, -4.6, 4.6);
      if (r.s > LENGTH + 40) v = 26;
      r.v += (v - r.v) * ease(1, dt);
      r.s += r.v * dt;
      r.u += (r.line + Math.sin(g.clock * 0.5 + i * 2) * 0.8 - r.u) * ease(1.6, dt);
      const du = s.u - r.u, ds = s.s - r.s;
      if (Math.abs(du) < 1.95 && Math.abs(ds) < 3.9) { // contact
        const way = Math.sign(du) || 1;
        s.lat = way * 7; r.u -= way * dt * 14;
        if (Math.abs(ds) > 2.6) { if (ds < 0) { s.v = Math.min(s.v, r.v * 0.82); r.v += 3; } else s.v += 2; }
        if (s.bumped <= 0 && playing) { s.bumped = 0.5; g.shake(0.7); g.tone(130, 0.2, "sawtooth", 0.1, 60); g.burst(middle(s.s) + s.u - du / 2, 0.8, -(s.s + r.s) / 2, ["#ffffff", "#ffcf3a"], { count: 9 }); }
      }
      place(r.body, r.s, r.u, 0);
    });
    const spot = 1 + s.rivals.filter((r) => r.s > s.s).length;
    if (playing && !s.done) {
      if (spot < s.place && go) g.tone(520 + (8 - spot) * 60, 0.16, "triangle", 0.1);
      s.place = spot;
      g.task(["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][spot], `Race ${s.stage}, ${Math.max(0, Math.ceil((LENGTH - s.s) / 10) * 10)} m to go`);
      if (s.s >= LENGTH) finishRace();
    }
    if (s.done && playing && (s.done -= dt) <= 0) g.between(() => { s.stage++; newRace(); });

    place(parts.car, s.s, s.u, s.lat);
    if ((off || Math.abs(s.lat) > 7) && s.v > 10 && Math.random() < dt * 45) g.burst(middle(s.s) + s.u + between(-1, 1), 0.3, -s.s + 1.8, ["#ffffff", "#e3eefa"], { count: 1, force: 2, lift: 4, size: 1.6, life: 0.7 });
    parts.ground.position.set(middle(s.s), -0.12, -s.s - 150);
    parts.peaks.position.set(middle(s.s) * 0.8, -4, -s.s - 215);
    if (g.playing) g.look(middle(s.s - 9.5) + s.u * 0.88, 4.7, -s.s + 9.5, mix(middle(s.s), middle(s.s + 22), 0.75) + s.u * 0.75, 1.1, -s.s - 20);
    else { const a = Math.sin(g.clock * 0.2) * 0.6 + 0.6; g.look(middle(s.s - 6) + s.u + Math.sin(a) * 7, 2.7, -s.s + Math.cos(a) * 8.5, middle(s.s + 3) + s.u, 1.0, -s.s - 4); }
    g.focus.set(middle(s.s), 0, -s.s - 18);
    if (playing && go && (s.hum -= dt) <= 0) { s.hum = 0.09; g.tone(52 + s.v * 1.7, 0.13, "sawtooth", 0.022, 54 + s.v * 1.7); }
  },

  press(p) { if (!p.key) s.side = p.x < innerWidth / 2 ? -1 : 1; },
  move(p) { if (s.side && !p.key) s.side = p.x < innerWidth / 2 ? -1 : 1; },
  release() { s.side = 0; },
});

function place(body, at, u, lat) {
  body.position.set(middle(at) + u, 0, -at);
  body.rotation.set(0, -Math.atan(slope(at)) - lat * 0.028, lat * 0.006);
}

// Road surface: rows of [sideways, height, colour of the strip to its right]
const STRIPS = [[-BANK - 5, 0.9, "#eef5fd"], [-BANK - 0.6, 1.5, "#ffffff"], [-ROAD - 1.4, 0.12, "#dfeaf6"], [-ROAD, 0.03, "#8fa6c4"], [-2.6, 0.03, "#a5b9d2"], [2.6, 0.03, "#8fa6c4"], [ROAD, 0.03, "#dfeaf6"], [ROAD + 1.4, 0.12, "#ffffff"], [BANK + 0.6, 1.5, "#eef5fd"], [BANK + 5, 0.9, "#eef5fd"], [BANK + 16, -0.3, ""]];
function buildTrack() {
  const spots = [], colors = [], tint = new THREE.Color(), rows = [[-BANK - 16, -0.3, "#eef5fd"], ...STRIPS];
  for (let at = -60; at < LENGTH + 260; at += 5) for (let j = 0; j < rows.length - 1; j++) {
    const p = (q, k) => [middle(q) + rows[k][0], rows[k][1], -q], a = p(at, j), b = p(at, j + 1), c = p(at + 5, j), d = p(at + 5, j + 1);
    spots.push(...a, ...b, ...c, ...b, ...d, ...c);
    tint.set(rows[j][2]).multiplyScalar(0.96 + ((at / 5 + j) % 3) * 0.02);
    for (let k = 0; k < 6; k++) colors.push(tint.r, tint.g, tint.b);
  }
  const road = new THREE.BufferGeometry();
  road.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  road.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  road.computeVertexNormals();
  return road;
}
function newRace() {
  bend = Math.random() * TAU;
  g.world.clear();
  s.track?.dispose();
  s.track = buildTrack();
  g.add(s.track).castShadow = false;
  g.world.add(scatter(pine, 420, () => { const at = between(-40, LENGTH + 240), side = pick([-1, 1]); return [middle(at) + side * between(17, 62), -0.4, -at, Math.random() * TAU, between(0.8, 1.9)]; }));
  g.world.add(scatter(pole, 2 * Math.floor(LENGTH / 20), (i) => { const at = Math.floor(i / 2) * 20; return [middle(at) + (i % 2 ? 1 : -1) * (ROAD + 1), 0, -at]; }));
  parts.ground = g.add(shape([box(700, 0.1, 520), "#eef5fd"]));
  parts.ground.castShadow = false;
  parts.peaks = scatter(peak, 9, (i) => [(i - 4) * 48 + between(-8, 8), 0, between(-14, 14), i, between(0.8, 1.5)]);
  parts.peaks.material = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
  parts.peaks.castShadow = false;
  g.world.add(parts.peaks);
  for (const at of [8, LENGTH]) { const arch = g.add(gate, middle(at), 0, -at); arch.rotation.y = -Math.atan(slope(at)); }
  parts.car = g.add(own);
  Object.assign(s, { s: 0, u: 2, v: 0, lat: 0, hold: g.playing ? 2.9 : 0, done: 0, place: 8, bumped: 0, slip: 0, side: 0, count: 0, hum: 0 });
  s.rivals = cars.map((c, i) => ({ body: g.add(c), s: 9 + i * 8, u: i % 2 ? 2.4 : -2.4, line: between(-4, 4), v: 0, top: Math.min(35 + i * 1.3 + s.stage * 0.7, 45.5) }));
}
function finishRace() {
  const won = PRIZES[s.place] ?? 0;
  s.done = 3.2;
  if (won) {
    g.points(won);
    g.pop(`${["", "First", "Second", "Third"][s.place]} place +${won}`);
    g.chime(523, 659, 784, 1046);
    for (const x of [-6, 6]) g.burst(middle(LENGTH) + x, 5, -LENGTH, ["#ffcf3a", "#e23030", "#ffffff", "#2f7de0"], { count: 35, force: 9, lift: 12, life: 1.6 });
  } else {
    g.tone(300, 0.6, "triangle", 0.12, 120);
    g.end(`You came ${s.place}th in race ${s.stage}. You need the top three to go on.`, 1.8);
  }
}
g.run();
