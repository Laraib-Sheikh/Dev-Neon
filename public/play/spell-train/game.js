// Spell Train — steer the train to the letters that are missing. By Dev Neon.
import { createGame, box, tube, cone, ball, shape, mesh, scatter, label, clamp, mix, ease, between, pick, shuffle, TAU } from "../shared/kit3d.js";

const LANE = 3.6;
const WORDS = {
  Animals: "TIGER HORSE RABBIT MONKEY PARROT TURTLE DOLPHIN GIRAFFE PENGUIN ELEPHANT SPIDER KANGAROO CAMEL ZEBRA SQUIRREL",
  Food: "BREAD CHEESE TOMATO BANANA ORANGE NOODLES SANDWICH PANCAKE HONEY MUSHROOM PEPPER CARROT CHERRY YOGURT BISCUIT",
  Space: "PLANET ROCKET COMET GALAXY SATURN JUPITER ASTRONAUT TELESCOPE ORBIT METEOR ECLIPSE MERCURY",
  Home: "WINDOW KITCHEN PILLOW BLANKET CARPET MIRROR GARDEN CANDLE LADDER CURTAIN DRAWER BATHROOM",
  Weather: "THUNDER RAINBOW STORM CLOUD SUNSHINE BREEZE FROST LIGHTNING HURRICANE SNOWFLAKE",
  Music: "GUITAR VIOLIN TRUMPET PIANO DRUMMER MELODY SINGER CONCERT ORCHESTRA RHYTHM",
  Travel: "AIRPORT TICKET PASSPORT SUITCASE ISLAND MOUNTAIN HARBOUR BICYCLE HOTEL CAMERA TUNNEL",
  Sport: "FOOTBALL TENNIS CRICKET HOCKEY SWIMMING RUNNER TROPHY REFEREE STADIUM GOALKEEPER",
};
const BLOCKS = ["#ffd9a0", "#a8e0ff", "#ffc1d1"];
const s = { lane: 0, x: 0, far: 0, speed: 14, lives: 3, safe: 0, word: "", topic: "", gaps: [], rows: [], wagons: [], woods: [], trail: [], done: 0, used: [] };

const engine = shape(
  [tube(0.95, 0.95, 2.7, 12), "#c93a35", [0, 1.75, -0.5], [Math.PI / 2, 0, 0]], [tube(1.04, 1.04, 0.25, 12), "#ffd23f", [0, 1.75, -1.8], [Math.PI / 2, 0, 0]], [tube(0.7, 0.7, 0.3, 12), "#2c2a3a", [0, 1.75, -1.85], [Math.PI / 2, 0, 0]],
  [box(2, 1.9, 1.5), "#c93a35", [0, 2.1, 1.45]], [box(2.4, 0.25, 1.9), "#2c2a3a", [0, 3.15, 1.45]], [box(2.04, 0.7, 0.8), "#bfe9ff", [0, 2.45, 1.45]],
  [tube(0.42, 0.25, 1, 8), "#2c2a3a", [0, 2.95, -1.2]], [ball(0.32), "#ffd23f", [0, 2.8, -0.1]], [box(2.1, 0.35, 4.4), "#2c2a3a", [0, 0.75, 0.1]], [cone(1.2, 1, 4), "#ffd23f", [0, 0.6, -2.3], [-Math.PI / 2, Math.PI / 4, 0], [1, 1, 0.6]],
  ...[-1.3, 0, 1.3].flatMap((z) => [-1, 1].map((x) => [tube(0.5, 0.5, 0.25, 10), "#ffd23f", [x, 0.5, z], [0, 0, Math.PI / 2]])));
const wagon = shape([box(2, 0.3, 2.6), "#2c2a3a", [0, 0.75, 0]], [box(2, 0.5, 2.6), "#2f7fb8", [0, 1.1, 0]], ...[-0.8, 0.8].flatMap((z) => [-1, 1].map((x) => [tube(0.42, 0.42, 0.22, 10), "#ffd23f", [x, 0.45, z], [0, 0, Math.PI / 2]])));
const tree = shape([tube(0.3, 0.4, 1.6, 6), "#7b4f33", [0, 0.8, 0]], [cone(1.8, 3), "#3c9a6b", [0, 2.8, 0]], [cone(1.3, 2.5), "#4db37f", [0, 4.4, 0]]);
const house = shape([box(3.4, 2.6, 3), "#fff0d6", [0, 1.3, 0]], [cone(3, 2, 4), "#d9634a", [0, 3.6, 0], [0, Math.PI / 4, 0]], [box(0.8, 1.5, 0.1), "#7b4f33", [0, 0.75, 1.52]], [box(0.7, 0.7, 0.1), "#8fd3f0", [-1.05, 1.5, 1.52]], [box(0.7, 0.7, 0.1), "#8fd3f0", [1.05, 1.5, 1.52]]);
const cube = box(2.6, 2.6, 2.6), cargo = box(1.6, 1.6, 1.6);
const parts = {};

const g = createGame({
  id: "spell-train", title: "Spell Train", state: s,
  text: "Every word is missing some letters. Switch tracks to pick up the right ones, in order from left to right.",
  controls: ["Left and right arrows: switch tracks. Or click the side you want.", "Tap or swipe left and right to switch tracks."],
  accent: "#ffd23f", ink: "#17364a", sky: ["#3f9fe0", "#dff5e4"], fog: [60, 150], fov: 52, wide: 38, shadow: 26, tap: true,

  start() {
    Object.assign(s, { lane: 0, x: 0, far: 0, speed: 14, lives: 3, safe: 0, rows: [], wagons: [], woods: [], trail: [], done: 0, used: [] });
    g.add(shape([box(300, 1, 300), "#86cc6a", [0, -0.5, -60]], ...[-1, 0, 1].flatMap((l) => [[box(2.9, 0.12, 300), "#b9a58c", [l * LANE, 0.02, -60]], [box(0.14, 0.2, 300), "#5d6470", [l * LANE - 0.95, 0.2, -60]], [box(0.14, 0.2, 300), "#5d6470", [l * LANE + 0.95, 0.2, -60]]])));
    s.ties = scatter(shape(...[-1, 0, 1].map((l) => [box(2.5, 0.12, 0.45), "#8a6446", [l * LANE, 0.12, 0]])), 80, tieAt);
    g.world.add(s.ties);
    for (let i = 0; i < 44; i++) {
      const t = g.add(i % 9 === 4 ? house : tree, (i % 2 ? 1 : -1) * between(9.5, i % 9 === 4 ? 13 : 30), 0, 10 - i * 3.6);
      if (i % 9 === 4) t.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2; else t.scale.setScalar(between(0.8, 1.5));
      s.woods.push(t);
    }
    parts.engine = g.add(engine);
    for (let i = 0; i < 4; i++) { const w = g.add(wagon); w.load = mesh(cargo, label("?")); w.load.position.y = 2.1; w.load.visible = false; w.add(w.load); s.wagons.push(w); }
    g.lives(3, 3);
    newWord();
  },

  update(dt, playing) {
    s.speed += ((playing ? 17 + Math.min(s.done * 0.75, 15) : s.lives > 0 ? 9 : 0) - s.speed) * ease(2, dt);
    const step = s.speed * dt;
    s.far += step;
    s.safe -= dt;
    s.x += (s.lane * LANE - s.x) * ease(9, dt);
    s.trail.unshift([s.far, s.x]);
    while (s.trail.length > 2 && s.far - s.trail[s.trail.length - 1][0] > 30) s.trail.pop();
    parts.engine.position.set(s.x, Math.sin(s.far * 2) * 0.03, 0);
    parts.engine.rotation.set(0, (s.x - s.lane * LANE) * 0.1, 0);
    s.wagons.forEach((w, i) => {
      const back = 3.9 + i * 3, at = s.trail.find((t) => s.far - t[0] >= back);
      w.position.set(at ? at[1] : s.x, Math.sin(s.far * 2 + i) * 0.03, back);
    });
    if (Math.random() < dt * 9) g.burst(s.x, 3.6, -1.2, ["#ffffff", "#e8eef2"], { count: 1, force: 0.6, lift: 4, size: 3, life: 1, fall: -1 });

    for (const r of s.rows) {
      r.z += step;
      for (const c of r.cubes) { c.body.position.z = r.z; c.body.rotation.y = Math.sin(g.clock * 2 + c.lane) * 0.22; c.body.position.y = 1.9 + Math.sin(g.clock * 3 + c.lane) * 0.12; }
      if (!r.used && r.z > -2.4) { r.used = true; if (playing) take(r); }
    }
    s.rows = s.rows.filter((r) => { if (r.z < 6 && !r.gone) return true; for (const c of r.cubes) g.world.remove(c.body); return false; });
    if (!s.rows.some((r) => !r.used) && s.gaps.length) addRow();
    for (const t of s.woods) { t.position.z += step; if (t.position.z > 16) t.position.z -= 158.4; }
    for (let i = 0; i < 80; i++) s.ties.put(i, tieAt(i));
    if (g.playing) g.look(s.x * 0.35, 10.5, 13.5, s.x * 0.35, 1, -9);
    else g.look(9 + Math.sin(g.clock * 0.25) * 2, 5, -9, 0, 1.2, 2);
    g.focus.set(0, 0, -14);
  },

  press(p) { if (!p.key) steer(p.x < innerWidth / 2 ? -1 : 1); },
  swipe(way) { if (way === "left") steer(-1); else if (way === "right") steer(1); },
});

const tieAt = (i) => [0, 0, 12 - (((i * 1.8 - s.far) % 144) + 144) % 144];
function steer(way) { s.lane = clamp(s.lane + way, -1, 1); g.tone(240, 0.09, "square", 0.03, 300); }
function show() { g.task([...s.word].map((c, i) => (s.gaps.includes(i) ? "_" : c)).join(" "), s.topic); }

function newWord() {
  const topic = pick(Object.keys(WORDS).filter((t) => t !== s.topic)), list = WORDS[topic].split(" ").filter((w) => !s.used.includes(w) && (s.done > 3 || w.length < 8));
  s.word = pick(list.length ? list : WORDS[topic].split(" "));
  s.topic = topic;
  s.used = [...s.used, s.word].slice(-60);
  const count = Math.min(1 + Math.floor((s.done + 1) / 3), 4, s.word.length - 3);
  s.gaps = shuffle([...s.word].map((_, i) => i)).slice(0, count).sort((a, b) => a - b);
  show();
}
// A row has the right letter and two that are not in the gap.
function addRow() {
  const right = s.word[s.gaps[0]], vowel = "AEIOU".includes(right);
  const others = shuffle([...(vowel ? "AEIOU" : "BCDFGHKLMNPRSTWY")].filter((c) => c !== right)).slice(0, 2);
  const z = -Math.max(s.speed * mix(2.6, 1.9, Math.min(s.done / 15, 1)), 26);
  s.rows.push({ z, cubes: shuffle([right, ...others]).map((letter, i) => ({ letter, lane: i - 1, body: g.add(cube, (i - 1) * LANE, 1.9, z, label(letter, BLOCKS[i])) })) });
}
function take(r) {
  const c = r.cubes.find((q) => q.lane === Math.round(s.x / LANE)), right = s.word[s.gaps[0]];
  c.body.visible = false;
  if (c.letter !== right) {
    s.lives--;
    g.lives(s.lives, 3);
    g.shake();
    g.tone(170, 0.35, "sawtooth", 0.1, 70);
    g.burst(s.x, 2, -2.5, ["#7b7f8a", "#c93a35"]);
    if (s.lives <= 0) return g.end(`The word was ${s.word}. You finished ${s.done} ${s.done === 1 ? "word" : "words"}.`, 1.2);
    return g.pop(`Not ${c.letter}`);
  }
  g.points(1);
  s.gaps.shift();
  show();
  for (let i = s.wagons.length - 1; i > 0; i--) { s.wagons[i].load.material = s.wagons[i - 1].load.material; s.wagons[i].load.visible = s.wagons[i - 1].load.visible; }
  s.wagons[0].load.material = c.body.material;
  s.wagons[0].load.visible = true;
  g.burst(s.x, 2, -2.5, ["#ffd23f", "#ffffff", "#7dd3f5"]);
  if (s.gaps.length) return g.chime(523, 659);
  s.done++;
  g.points(2);
  g.pop(`${s.word} +2`);
  g.chime(523, 659, 784, 1046);
  if (s.done % 5 === 0 && s.lives < 3) { s.lives++; g.lives(s.lives, 3); }
  newWord();
}
g.run();
