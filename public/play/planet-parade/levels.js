// Endless levels. The number of a level decides its shape, planets, obstacles and goals, so everybody
// gets the same level 57. A bot then plays each one a few times, and that sets how many moves you get.
(() => {
  "use strict";
  const { N, SIZE, xOf, yOf, random, create, settle } = Sky;
  const PER_GALAXY = 12, CAP = 50, RUNS = 9, LONGEST = 34;
  const FIRST = { dust: 4, ice: 8, rock: 13, probe: 18 }; // the level where each one appears

  // Board shapes. u and v run from -3.5 to 3.5, from the middle.
  const SHAPES = [
    () => true,
    (u, v) => Math.abs(u) + Math.abs(v) < 6.5,
    (u, v) => Math.abs(u) + Math.abs(v) < 5.5,
    (u, v) => Math.abs(u) > 1 || Math.abs(v) > 1,
    (u, v) => Math.abs(u) < 2 || Math.abs(v) < 2,
    (u, v) => Math.abs(u) < 3 || Math.abs(v) > 1,
    (u, v) => Math.abs(v) < 3 || Math.abs(u) > 1,
    (u, v) => Math.hypot(u, v) < 4.4,
    (u, v) => Math.abs(u) !== 0.5 || Math.abs(v) < 2,
    (u, v) => !(Math.abs(u) === 1.5 && Math.abs(v) === 1.5),
    (u, v) => Math.abs(u) + (v > 0 ? v : 0) < 5.5,
    (u, v) => !(Math.abs(u) === 3.5 && Math.abs(v) < 1) && !(Math.abs(v) === 3.5 && Math.abs(u) < 1),
  ];
  // Where obstacles go: lower numbers first
  const PATTERNS = [
    (u, v) => Math.hypot(u, v),
    (u, v) => -Math.max(Math.abs(u), Math.abs(v)),
    (u, v) => -v,
    (u, v) => Math.abs(Math.abs(u) - Math.abs(v)),
    (u, v) => Math.abs(v),
    (u, v) => Math.abs(u),
    (u, v) => (Math.abs(u) + Math.abs(v)) % 2,
    (u, v) => Math.abs(Math.hypot(u, v) - 2.6),
  ];
  const mixed = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function sketch(n, attempt) {
    const rnd = random(n * 7919 + attempt * 104729 + 5), pick = (l) => l[Math.floor(rnd() * l.length)];
    const hard = n > 5 && n % 5 === 0, grow = Math.min(1, n / 120);
    const news = Object.keys(FIRST).find((k) => FIRST[k] === n), known = Object.keys(FIRST).filter((k) => FIRST[k] < n);
    const features = news ? [news] : mixed(known, rnd).slice(0, n < 4 ? 0 : hard ? 3 : 1 + (rnd() < 0.45 ? 1 : 0));
    const long = features.includes("probe"); // probes take time, so those levels ask for less besides
    if (long) features.length = Math.min(2, features.length);
    const count = n < 3 ? 4 : n > 14 && !long && (hard || rnd() < 0.3) ? 6 : 5;
    const kinds = mixed([0, 1, 2, 3, 4, 5], rnd).slice(0, count);
    const shape = n < 4 || (news && n < 8) ? SHAPES[n === 1 ? 7 : 0] : pick(SHAPES);
    const mask = Array.from({ length: SIZE }, (_, i) => shape(xOf(i) - 3.5, yOf(i) - 3.5));
    const level = { n, hard, kinds, mask, rock: Array(SIZE).fill(0), dust: Array(SIZE).fill(0), ice: Array(SIZE).fill(0), goals: [], news };

    const used = new Set();
    const place = (list, amount, strong, share) => {
      const order = pick(PATTERNS), wild = rnd() * 0.9;
      const noise = Array.from({ length: SIZE }, rnd), side = (i) => noise[Math.min(i, yOf(i) * N + N - 1 - xOf(i))]; // the same left and right
      const cells = mask.map((m, i) => i).filter((i) => mask[i] && (share || !used.has(i)));
      cells.sort((a, b) => order(xOf(a) - 3.5, yOf(a) - 3.5) + side(a) * wild * 3 - order(xOf(b) - 3.5, yOf(b) - 3.5) - side(b) * wild * 3 || side(a) - side(b));
      let total = 0;
      for (const i of cells.slice(0, amount)) { list[i] = strong && side(i) < strong ? 2 : 1; total += list[i]; if (!share) used.add(i); }
      return total;
    };
    const easier = 1 - attempt * 0.12, even = (v) => Math.max(4, Math.round((v * easier) / 2) * 2);
    if (features.includes("rock")) { place(level.rock, even(6 + grow * 6 + rnd() * 4), n > 24 ? 0.25 + grow * 0.3 : 0); level.goals.push({ type: "rock", n: level.rock.filter(Boolean).length }); }
    if (features.includes("ice")) { place(level.ice, even(6 + grow * 6 + rnd() * 4), n > 30 ? 0.2 + grow * 0.3 : 0); level.goals.push({ type: "ice", n: level.ice.filter(Boolean).length }); }
    if (features.includes("dust")) {
      place(level.dust, even(12 + grow * 14 + rnd() * 8), n > 20 ? 0.2 + grow * 0.4 : 0, true);
      level.rock.forEach((r, i) => { if (r) level.dust[i] = 0; }); // nothing hides under a rock
      const total = level.dust.reduce((a, b) => a + b, 0);
      if (total) level.goals.push({ type: "dust", n: total });
    }
    if (features.includes("probe")) level.goals.push({ type: "probe", n: attempt > 1 ? 2 : 2 + Math.floor(grow + rnd() * 0.9) });
    const extra = news ? 0 : level.goals.length > 1 ? 0 : level.goals.length ? 1 : n === 1 ? 1 : 2;
    for (const kind of kinds.slice(0, extra)) level.goals.push({ type: "planet", kind, n: Math.round((n === 1 ? 12 : 16 + grow * 16 + rnd() * 10) * (count === 4 ? 1.1 : count === 6 ? 0.85 : 1)) });
    return level;
  }

  // The bot takes the best looking move most of the time, like a person who does not see everything.
  function play(level, seed, limit = CAP) {
    const rnd = random(seed), board = create(level, rnd);
    let used = 0;
    while (used < limit && !board.done()) {
      let list = board.moves();
      if (!list.length) { if (!board.shuffle()) return { used: limit, score: board.score, won: false }; list = board.moves(); }
      const m = rnd() < 0.7 ? list[0] : list[Math.floor(rnd() * Math.min(5, list.length))];
      settle(board, board.swap(m.a, m.b));
      used++;
    }
    return { used, score: board.score, won: board.done() };
  }

  const made = new Map();
  function get(n) {
    if (made.has(n)) return made.get(n);
    let level, runs;
    for (let attempt = 0; attempt < 6; attempt++) {
      level = sketch(n, attempt);
      runs = Array.from({ length: RUNS }, (_, k) => play(level, n * 31 + k * 977 + attempt)).sort((a, b) => a.used - b.used);
      if (runs[RUNS - 2].won && runs[RUNS >> 1].used <= LONGEST) break;
    }
    const middle = runs[RUNS >> 1], ease = (n < 6 ? 1.6 : 1.4 - 0.22 * Math.min(1, n / 100)) - (level.hard ? 0.12 : 0);
    // Enough for an unlucky run as well, so no level depends on luck alone
    level.moves = Math.max(10, Math.ceil(Math.max(middle.used * ease, runs[RUNS - 3].used * (level.hard ? 1 : 1.05))));
    const score = runs.reduce((s, r) => s + r.score, 0) / RUNS;
    level.stars = [0, 1.15, 1.6].map((f) => Math.round((score * f) / 100) * 100);
    if (made.size > 40) made.clear();
    made.set(n, level);
    return level;
  }

  const WORDS = ["Marmalade", "Velvet", "Lantern", "Whisper", "Copper", "Thimble", "Juniper", "Saffron", "Pebble", "Harbour", "Clover", "Tinsel", "Biscuit"];
  const PLACES = ["Drift", "Hollow", "Reach", "Garden", "Spiral", "Shoals", "Meadow"];
  const galaxyOf = (n) => Math.floor((n - 1) / PER_GALAXY);
  const nameOf = (g) => `${WORDS[g % WORDS.length]} ${PLACES[g % PLACES.length]}`; // 91 names before one comes back

  globalThis.Levels = { PER_GALAXY, FIRST, get, play, galaxyOf, nameOf };
})();
