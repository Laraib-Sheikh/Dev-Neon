// Drum Road — hit the drums as the notes roll in. By Dev Neon.
import { THREE, createGame, box, tube, ball, shape, mesh, scatter, plain, clamp, mix, ease, between, pick, TAU } from "../shared/kit3d.js";

const LANE = 3.3, ROLL = 15, GOOD = 0.15, PERFECT = 0.065, LIVES = 6;
const COLORS = ["#ff4f7b", "#ffc83a", "#3fd0ff"];
const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]]; // Am F C G
const EASY = ["1000100010001000", "1000100010101000"], MEDIUM = ["1010100010101000", "1000101010001010", "1010001010100010"], HARD = ["1010101010101010", "1011101010111010", "1010101110101011", "1101101011011010"];
const s = { notes: [], steps: [], time: 0, bar: 0, end: 0, bpm: 92, row: 0, lives: LIVES, drums: [], lane: 1, hits: 0 };

const drum = (c) => shape([tube(1.35, 1.2, 1.3, 16), c, [0, 0.65, 0]], [tube(1.42, 1.42, 0.16, 16), "#fff6e0", [0, 1.32, 0]], [tube(1.44, 1.44, 0.14, 16), "#3a2350", [0, 1.18, 0]], [tube(1.3, 1.3, 0.14, 16), "#3a2350", [0, 0.1, 0]],
  ...Array.from({ length: 8 }, (_, i) => [box(0.09, 1, 0.09), "#fff6e0", [Math.cos((i / 8) * TAU) * 1.31, 0.65, Math.sin((i / 8) * TAU) * 1.31]]));
const drums = COLORS.map(drum);
const note = COLORS.map((c) => shape([tube(1, 1, 0.42, 14), c, [0, 0, 0]], [tube(0.62, 0.62, 0.46, 12), "#ffffff", [0, 0.02, 0]], [tube(0.34, 0.34, 0.5, 10), c, [0, 0.03, 0]]));
const stick = shape([tube(0.09, 0.13, 3, 6), "#e8bd84", [0, 1.5, 0]], [ball(0.24), "#fff6e0", [0, 0, 0]]);
const lampPost = shape([tube(0.12, 0.16, 5, 6), "#4a2f6b", [0, 2.5, 0]], [ball(0.6), "#ffe08a", [0, 5.3, 0]]);
const parts = {};

const g = createGame({
  id: "drum-road", title: "Drum Road", state: s,
  text: "Notes roll towards three drums. Hit each drum the moment its note arrives, and keep the song going as it speeds up.",
  controls: ["Left, down and right arrows, or A, S and D. You can also click a drum.", "Tap a drum when its note reaches it."],
  accent: "#ffc83a", ink: "#25123f", sky: ["#2a1557", "#e0608a"], fog: [34, 92], fov: 48, wide: 42, shadow: 16, sun: [-8, 22, 14],

  start() {
    Object.assign(s, { notes: [], steps: [], time: 0, bar: 0, end: 3.4, bpm: 92, row: 0, lives: LIVES, drums: [], lane: 1, hits: 0 });
    g.add(shape([box(200, 1, 220), "#5a2d72", [0, -0.62, -60]], [box(LANE * 3 + 1, 1, 200), "#3a1d58", [0, -0.5, -60]], ...[-1.5, -0.5, 0.5, 1.5].map((x) => [box(0.12, 0.1, 200), "#f7a6c4", [x * LANE, 0.02, -60]]), [box(LANE * 3 + 1, 0.06, 0.5), "#fff6e0", [0, 0.02, 0]]));
    parts.bars = scatter(shape([box(LANE * 3, 0.04, 0.14), "#7a4a9c"]), 14, () => [0, 0.03, 0]);
    g.world.add(parts.bars);
    parts.lamps = scatter(lampPost, 22, () => [0, 0, 0]);
    g.world.add(parts.lamps);
    parts.blocks = Array.from({ length: 26 }, (_, i) => {
      const m = g.add(box(1, 1, 1), (i % 2 ? 1 : -1) * between(11, 26), 0, -i * 3.4, plain(pick(["#8a3f8f", "#6a3a96", "#a84a86", "#c95a80"])));
      m.wide = between(2.5, 5); m.high = between(3, 11);
      return m;
    });
    s.drums = drums.map((d, i) => { const m = g.add(d, (i - 1) * LANE, 0, 0); m.kick = 0; return m; });
    parts.sticks = [-1, 1].map((x) => { const m = g.add(stick, x * 1.5, 3, 1.5); m.home = x; m.hit = 0; m.lane = x + 1; return m; });
    g.lives(LIVES, LIVES);
  },

  update(dt, playing) {
    if (s.lives > 0) s.time += dt;
    while (s.end < s.time + 7) addBar();
    for (const q of s.steps) if (!q.played && q.time < s.time + 0.1) { q.played = true; if (g.playing) backing(q); }
    s.steps = s.steps.filter((q) => !q.played);
    for (const n of s.notes) {
      const left = n.time - s.time;
      n.body.position.set((n.lane - 1) * LANE, 1.05 + (left > 0 ? 0.35 : 0), -left * ROLL);
      n.body.rotation.y += dt * 2;
      if (!playing && !n.hit && left <= 0) strike(n.lane, true);
      if (!n.hit && left < -GOOD && playing) { n.hit = true; n.body.visible = false; miss("Missed"); }
    }
    s.notes = s.notes.filter((n) => { if (!n.hit) return true; g.world.remove(n.body); return false; });
    const beat = 60 / s.bpm, pulse = 1 - ((s.time / beat) % 1);
    s.drums.forEach((d) => { d.kick = Math.max(0, d.kick - dt * 6); d.scale.set(1 + d.kick * 0.12, 1 - d.kick * 0.22, 1 + d.kick * 0.12); });
    parts.sticks.forEach((m) => {
      m.hit = Math.max(0, m.hit - dt * 5);
      m.position.x += ((m.lane - 1) * LANE + m.home * 0.4 - m.position.x) * ease(22, dt);
      m.position.y = 1.5 + (1 - m.hit) * 1.5;
      m.position.z = 0.4 + (1 - m.hit) * 1.2;
      m.rotation.set(1.0 - m.hit * 0.35, 0, -m.home * 0.3);
    });
    const far = s.time * ROLL;
    for (let i = 0; i < 14; i++) parts.bars.put(i, [0, 0.03, 10 - (((i * 9 - far) % 126) + 126) % 126]);
    for (let i = 0; i < 22; i++) parts.lamps.put(i, [(i % 2 ? 1 : -1) * 7, -0.1, 10 - (((Math.floor(i / 2) * 11 - far) % 121) + 121) % 121]);
    parts.blocks.forEach((m, i) => { const h = m.high * (0.75 + 0.35 * pulse * (i % 3 === s.bar % 3 ? 1 : 0.4)); m.scale.set(m.wide, h, m.wide); m.position.y = h / 2 - 0.2; m.position.z = 8 - (((i * 3.8 - far * 0.6) % 99) + 99) % 99; });
    if (g.playing) g.look(0, 9.4, 9.8, 0, 0.6, -5.5);
    else g.look(Math.sin(g.clock * 0.25) * 6, 6.5, 9, 0, 0.8, -5);
    g.focus.set(0, 0, -6);
  },

  press(p) {
    if (p.key || p.button) return;
    const x = g.pick(p, "z", 0).x;
    strike(clamp(Math.round(x / LANE) + 1, 0, 2));
  },
  key(code) {
    const lane = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 1, Space: 1, ArrowRight: 2, KeyD: 2 }[code];
    if (lane !== undefined) strike(lane);
  },
});

function addBar() {
  const n = s.bar++, sixteenth = 60 / s.bpm / 4, list = n < 4 ? EASY : n < 12 ? (n % 2 ? MEDIUM : EASY) : n < 24 ? MEDIUM : (n % 2 ? HARD : MEDIUM);
  const pattern = pick(list), chord = CHORDS[Math.floor(n / 1) % 4];
  for (let i = 0; i < 16; i++) {
    const time = s.end + i * sixteenth;
    s.steps.push({ time, i, chord, bar: n });
    if (pattern[i] !== "1") continue;
    s.lane = clamp(s.lane + pick([-1, 0, 1, 1, -1]), 0, 2);
    s.notes.push({ time, lane: s.lane, chord, body: g.add(note[s.lane], 0, 0, -99) });
  }
  s.end += 16 * sixteenth;
  if (n % 4 === 3) s.bpm = Math.min(s.bpm + 5, 150);
}
// The band: kick, hats and bass, planned slightly ahead so the timing is exact.
function backing({ time, i, chord, bar }) {
  const d = time - s.time;
  if (i % 8 === 0) g.tone(120, 0.18, "sine", 0.3, 42, d);
  if (i % 8 === 4 && bar > 1) g.tone(190, 0.1, "triangle", 0.12, 110, d);
  if (i % 4 === 2 && bar > 0) g.tone(6200, 0.03, "square", 0.012, 5200, d);
  if (i % 16 === 0 || i % 16 === 6 || i % 16 === 10) g.tone(chord[0] / 2, 0.26, "sawtooth", 0.045, chord[0] / 2, d);
}
function strike(lane, auto) {
  const d = s.drums[lane], m = parts.sticks[lane === 0 ? 0 : lane === 2 ? 1 : (s.hits % 2)];
  d.kick = 1; m.lane = lane; m.hit = 1;
  let n = null;
  for (const q of s.notes) if (!q.hit && q.lane === lane && Math.abs(q.time - s.time) <= GOOD && (!n || q.time < n.time)) n = q;
  if (!n) { if (!auto) g.tone(110, 0.08, "triangle", 0.07, 80); return; } // a free hit costs nothing
  n.hit = true; n.body.visible = false;
  s.hits++;
  if (auto) return;
  const exact = Math.abs(n.time - s.time) <= PERFECT;
  s.row++;
  g.points(exact ? 2 : 1);
  g.tone(n.chord[lane] * 2, 0.35, "triangle", 0.14);
  g.tone(n.chord[lane] * 4, 0.15, "sine", 0.05);
  g.burst((lane - 1) * LANE, 1.8, 0, exact ? [COLORS[lane], "#ffffff"] : [COLORS[lane]], { count: exact ? 12 : 6 });
  if (s.row % 20 === 0) {
    g.points(10);
    if (s.lives < LIVES) { s.lives++; g.lives(s.lives, LIVES); g.pop(`${s.row} in a row, a life back`); } else g.pop(`${s.row} in a row +10`);
  } else if (exact && s.row % 5 === 0) g.pop("Perfect");
}
function miss(text) {
  s.row = 0;
  s.lives--;
  g.lives(s.lives, LIVES);
  g.pop(text);
  g.shake(0.5);
  g.tone(140, 0.2, "sawtooth", 0.07, 70);
  if (s.lives <= 0) g.end(`You hit ${s.hits} notes and the song reached ${s.bpm} beats a minute.`);
}
g.run();
