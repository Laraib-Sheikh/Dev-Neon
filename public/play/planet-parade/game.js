// Planet Parade — swap little planets until three line up. Endless levels on a map of the stars. By Dev Neon.
(() => {
  "use strict";
  const { N, SIZE, PROBE, DIRS, at, xOf, yOf, near } = Sky, { COLORS, NAMES } = Planets, TAU = Math.PI * 2;
  const SAVE = "planet-parade:save", BEST = "planet-parade:best", STEP = 84, PULL_NEEDS = 45, PULLS = 3, PARTY = 15;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TOOLS = { meteor: "Tap a square to hit it with a meteor.", trade: "Tap two neighbours to swap them. They do not have to line up.", pull: "Choose a side. Everything is pulled that way." };
  const NEWS = {
    dust: "New: stardust. Clear planets on top of it to sweep it up.",
    ice: "New: frozen planets. They cannot move. Line them up, or hit them with a power, to free them.",
    rock: "New: rocks. Clear planets next to a rock to break it.",
    probe: "New: lost probes. Clear planets below them to bring them down to the arrows.",
  };

  let mode = "map", phase = "idle", level, board, moves = 0, clock = 0, time = 0, length = 0, work = null, swapping = null;
  let picked = -1, cursor = -1, tool = null, first = -1, energy = 0, pulled = 0, idle = 0, hint = null, ending = null, drag = null, shake = 0;
  let scroll = 0, speed = 0, spot = 1, area = { s: 40, x: 0, y: 0 }, dpr = 1, beat = 0, bar = 0, aims = [];
  let dying = [], effects = [], bits = [], words = [], old = new Map();
  const skies = new Map();

  const kit = Arcade({
    id: "planet-parade",
    label: "Planet Parade. Swap two neighbouring planets to line up three. With a keyboard, move with the arrow keys, press Space to pick a planet, then an arrow key to swap it.",
    update, draw, press, move, release, key, resize: layout,
  });
  const $ = (id) => document.getElementById(id);

  /* ---------- saving ---------- */
  const save = { level: 1, stars: "", items: { meteor: 2, trade: 2, stir: 2 } };
  try {
    const s = JSON.parse(kit.load(SAVE) || "{}");
    if (Number.isInteger(s.level) && s.level > 0 && s.level < 1e6) save.level = s.level;
    if (/^[0-3]*$/.test(s.stars)) save.stars = s.stars;
    for (const k in save.items) if (Number.isInteger(s.items?.[k]) && s.items[k] >= 0) save.items[k] = s.items[k];
  } catch { /* start fresh */ }
  const keep = () => kit.save(SAVE, JSON.stringify(save));
  const starsOf = (n) => Number(save.stars[n - 1] || 0);
  const allStars = () => [...save.stars].reduce((a, b) => a + Number(b), 0);
  spot = save.level;

  document.body.insertAdjacentHTML("beforeend", `
    <div id="panel" hidden><div id="goals"></div><div id="meter" role="img"><div id="fill"></div></div></div>
    <div id="bar" hidden>
      <button id="map" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l5-7 5 2 4-9"/><circle cx="5" cy="19" r="1.500"/><circle cx="10" cy="12" r="1.500"/><circle cx="19" cy="5" r="1.500"/></svg>Map</button>
      <button id="pull" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>Pull<b></b></button>
      <button id="meteor" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.500" cy="15.500" r="5.500"/><path d="M13 10l8-7M10 7l5-4M17 14l4-4"/></svg>Meteor<b></b></button>
      <button id="trade" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg>Trade<b></b></button>
      <button id="stir" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-14 5.300M4 12a8 8 0 0 1 14-5.300M18 2.500v4.500h-4.500M6 21.500V17h4.500"/></svg>Stir<b></b></button>
    </div>
    <p id="tip" role="status" hidden></p>
    <div id="veil" hidden></div>`);

  /* ---------- places on the screen ---------- */
  const wide = () => window.innerWidth >= window.innerHeight * 1.3;
  function layout() {
    dpr = canvasScale();
    skies.clear();
    if (!level) return;
    const cells = level.mask.map((m, i) => i).filter((i) => level.mask[i]), xs = cells.map(xOf), ys = cells.map(yOf);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1, px = kit.px;
    const top = (wide() ? 18 : 164) * px, low = (wide() ? 18 : 92) * px, side = (wide() ? 184 : 9) * px;
    const s = Math.min((kit.W - side * 2) / (x1 - x0), (kit.H - top - low) / (y1 - y0), 74);
    area = { s, x: (kit.W - (x1 + x0) * s) / 2, y: top + (kit.H - top - low - (y1 + y0) * s) / 2 };
    findAims();
  }
  const canvasScale = () => $("game").width / kit.W; // canvas pixels per game unit
  const cx = (x) => area.x + (x + 0.5) * area.s, cy = (y) => area.y + (y + 0.5) * area.s;
  function cellAt(x, y) {
    const u = Math.floor((x - area.x) / area.s), v = Math.floor((y - area.y) / area.s), i = at(u, v);
    return u >= 0 && v >= 0 && u < N && v < N && level.mask[i] ? i : -1;
  }
  const findAims = () => { aims = [...$("goals").children].map((el) => { const r = el.getBoundingClientRect(); return { x: (r.left + 24) * kit.px, y: (r.top + r.height / 2) * kit.px }; }); };

  /* ---------- the cards ---------- */
  function card(html, buttons) {
    const veil = $("veil");
    veil.innerHTML = `<section class="card" role="dialog" aria-modal="true" aria-labelledby="card-title">${html}<div class="row"></div></section>`;
    for (const [text, run, go] of buttons) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = text; if (go) b.className = "go";
      b.onclick = () => { closeCard(); run(); };
      veil.querySelector(".row").append(b);
    }
    veil.hidden = false;
    $("tip").hidden = true;
    veil.querySelector(".go").focus({ preventScroll: true });
    return veil;
  }
  function closeCard() { $("veil").hidden = true; $("veil").replaceChildren(); window.focus(); }
  for (const id of ["veil", "bar"]) $(id).addEventListener("keydown", (e) => {
    if (e.key === "Escape" && id === "veil") { e.stopPropagation(); if (mode === "map") closeCard(); return; }
    if (["Space", "Enter"].includes(e.code)) e.stopPropagation(); // the buttons use these themselves
    if (id !== "veil") return;
    if (e.code.startsWith("Arrow")) e.stopPropagation();
    if (e.key === "Tab") { // stay inside the card
      const all = [...$("veil").querySelectorAll("button")], k = all.indexOf(document.activeElement);
      e.preventDefault(); all[(k + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  });
  const goalName = (g) => ({ planet: NAMES[g.kind], dust: "stardust", rock: "rocks", ice: "frozen planets", probe: "probes" })[g.type];
  const amount = (n, g) => `${n} ${n === 1 ? goalName(g).replace(/s$/, "") : goalName(g)}`;
  const goalPicture = (g) => ({ planet: g.kind, dust: "dust1", rock: "rock1", ice: "ice1", probe: "probe" })[g.type];
  function rate(veil, count) { veil.querySelector(".rate").append(...[1, 2, 3].map((k) => Planets.icon(k <= count ? "mark" : "blank", 50))); veil.querySelector(".rate").setAttribute("aria-label", `${count} of 3 stars`); }

  function openLevel(n) {
    spot = n;
    level = Levels.get(n);
    const veil = card(`
      <h1 id="card-title">Level ${n}</h1><p>${level.hard ? "Hard level. " : ""}${level.moves} moves</p>
      ${n < save.level ? '<div class="rate" role="img"></div>' : ""}
      <div class="aims"></div>
      ${level.news && n === save.level ? `<p class="new">${NEWS[level.news]}</p>` : n === 1 ? '<p class="new">Swap two neighbours to line up three of the same.</p>' : n === 2 ? '<p class="new">Line up four to make a comet. Try five, a square, or an L as well.</p>' : n === 3 ? '<p class="new">Clear planets to charge Pull. It drags the whole sky to one side.</p>' : ""}`,
    [["Map", showMap], ["Play", begin, true]]);
    if (n < save.level) rate(veil, starsOf(n));
    veil.querySelector(".aims").append(...level.goals.map((g) => {
      const el = document.createElement("div");
      el.append(Planets.icon(goalPicture(g), 32), `${g.n}`); el.setAttribute("role", "img"); el.setAttribute("aria-label", amount(g.n, g));
      return el;
    }));
  }

  function showMap() {
    mode = "map"; level = null; board = null; tool = null; words = []; bits = []; effects = [];
    $("panel").hidden = $("bar").hidden = $("tip").hidden = true;
    scroll = spot * STEP; speed = 0;
    kit.hud(`★ ${allStars()}`, `${save.level > 1 ? `Best score ${kit.best.toLocaleString("en")}` : "Pick a level"}`);
  }

  function begin() {
    mode = "play"; phase = "idle"; moves = level.moves; ending = null; picked = cursor = first = -1; tool = null; hint = null; idle = 0; energy = 0; pulled = 0;
    dying = []; effects = []; bits = []; words = []; old.clear();
    board = Sky.create(level, Math.random);
    // Everything drifts in from above
    board.cells.forEach((c, i) => { if (c.piece && !c.ice) { c.piece.y = yOf(i) - N - 1 - (N - yOf(i)) * 0.25; c.piece.v = 0; } });
    phase = "fall";
    $("panel").hidden = $("bar").hidden = false;
    $("goals").replaceChildren(...level.goals.map((g) => {
      const el = document.createElement("div"), n = document.createElement("span");
      el.className = "goal"; el.append(Planets.icon(goalPicture(g), 26), n);
      return el;
    }));
    $("meter").querySelectorAll("canvas").forEach((c) => c.remove());
    status(); layout();
    note([330, 440, 550]);
  }

  const last = () => level.stars[2] * 1.12;
  const rating = () => 1 + (board.score >= level.stars[1]) + (board.score >= level.stars[2]);
  function status() {
    kit.hud(moves, moves === 1 ? "move left" : "moves left");
    level.goals.forEach((g, k) => {
      const el = $("goals").children[k], left = board.left(g), text = left ? String(left) : "✓", n = el.lastElementChild;
      if (n.textContent !== text) { if (n.textContent) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); } n.textContent = text; }
      el.classList.toggle("met", !left);
      el.setAttribute("role", "img"); el.setAttribute("aria-label", left ? `${amount(left, g)} left` : `${goalName(g)}: done`);
    });
    $("fill").style.width = `${Math.min(100, (board.score / last()) * 100)}%`;
    const marks = $("meter").querySelectorAll("canvas"), got = String(board.score > 0 ? rating() : 0);
    if (!marks.length || $("meter").dataset.got !== got) {
      marks.forEach((m) => m.remove());
      level.stars.slice(1).forEach((s, k) => { const c = Planets.icon(board.score >= s ? "mark" : "unmark", 24); c.style.margin = 0; c.style.left = `${(s / last()) * 100}%`; $("meter").append(c); });
      if (marks.length && got > $("meter").dataset.got && got > 1) note([784, 988, 1318]);
      $("meter").dataset.got = got;
    }
    $("meter").setAttribute("aria-label", `Score ${board.score}`);
    const busy = phase !== "idle" || !!ending, badge = (id, text) => { $(id).querySelector("b").textContent = text; };
    for (const k in save.items) { badge(k, save.items[k]); $(k).disabled = busy || !save.items[k]; $(k).setAttribute("aria-label", `${{ meteor: "Meteor", trade: "Trade", stir: "Stir" }[k]}, ${save.items[k]} left`); }
    const full = energy >= PULL_NEEDS;
    badge("pull", full ? "!" : `${Math.floor((energy / PULL_NEEDS) * 100)}%`); $("pull").disabled = busy || !full;
    $("pull").setAttribute("aria-label", full ? "Gravity pull, ready" : "Gravity pull, charging");
    for (const k of ["pull", "meteor", "trade"]) $(k).setAttribute("aria-pressed", String(tool === k));
    $("tip").hidden = !tool; if (tool) $("tip").textContent = TOOLS[tool];
  }

  /* ---------- sound ---------- */
  const note = (list, gap = 85) => list.forEach((f, k) => setTimeout(() => kit.tone(f, 0.28, "triangle", 0.09), k * gap));
  // A quiet tune that is made up as you play. The galaxy decides its key.
  const CHORDS = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], TUNE = [0, 2, 1, 3, 2, 1, 3, 2];
  function music(dt) {
    if ((beat -= dt) > 0) return;
    beat += 0.34;
    const g = level ? Levels.galaxyOf(level.n) : 0, root = 196 * 2 ** (((g * 5) % 7) / 12), chord = CHORDS[(Math.floor(bar / 8) + g) % 4], step = bar++ % 8;
    if (step === 0) kit.tone((root / 2) * 2 ** (chord[0] / 12), 2.2, "sine", 0.05);
    if (Math.random() < 0.72) kit.tone(root * 2 ** ((chord[TUNE[(step + g) % 8]] + (step === 6 ? 12 : 0)) / 12), 0.8, "sine", 0.028);
  }

  /* ---------- playing ---------- */
  function start(then, move) {
    if (move) moves--;
    if (pulled && move && !--pulled) board.gravity = "down";
    hint = null; idle = 0; picked = -1;
    run(board.wave(then));
  }
  function trySwap(a, b) {
    picked = -1;
    if (phase !== "idle" || b < 0 || !near(a, b)) return;
    const p = board.cells[a].piece, q = board.cells[b].piece;
    if (!p || !q || board.cells[a].ice || board.cells[b].ice) { kit.tone(170, 0.12, "square", 0.04, 120); return; }
    const free = tool === "trade", then = free ? board.trade(a, b) : board.swap(a, b);
    if (then && free) { save.items.trade--; keep(); tool = null; first = -1; }
    swapping = { a, b, p, q, then, free };
    phase = "swap"; time = 0;
    kit.tone(then ? 420 : 240, 0.1, "sine", 0.08, then ? 620 : 160);
    status();
  }
  // Shows one round of clearing
  function run(wave) {
    if (!wave) return settled();
    phase = "clear"; time = 0; work = wave; length = wave.length + (wave.made.length ? 0.3 : 0.2);
    old.clear();
    for (const h of wave.hits) {
      old.set(h.i, h);
      if (h.piece) { dying.push({ ...h, x: h.piece.x, y: h.piece.y, m: wave.made.find((m) => m.from.includes(h.i)) }); energy = Math.min(PULL_NEEDS, energy + 1); }
    }
    for (const f of wave.fires) effects.push({ ...f, age: -f.t });
    if (wave.groups) { const n = Math.min(board.chain - 1, 12); note([392, 494, 587].map((f) => f * 2 ** ((n * 2) / 12)), 45); }
    if (board.chain > 1 && wave.gain && wave.hits.length) {
      const h = wave.hits[Math.floor(wave.hits.length / 2)];
      words.push({ x: cx(xOf(h.i)), y: cy(yOf(h.i)), text: `Chain x${board.chain}`, size: Math.min(34, 19 + board.chain * 2), life: 1 });
    }
  }
  function drop() { board.fall(); for (const c of board.cells) if (c.piece) c.piece.v ??= 0; phase = "fall"; time = 0; }
  function settled() {
    phase = "idle"; old.clear(); idle = 0;
    if (ending === "party") return finish();
    if (board.done()) {
      ending = "party";
      words.push({ x: kit.W / 2, y: cy(3.2), text: "Planet parade!", size: 40, life: 1.9 });
      note([523, 659, 784, 1047, 1319], 100);
      const n = Math.min(PARTY, moves);
      board.score += (moves - n) * 200; moves = 0; tool = null;
      return run(board.wave(board.party(n)));
    }
    if (moves < 1) { ending = "lost"; phase = "wait"; time = 0; return status(); }
    if (!board.moves().length) { if (board.shuffle()) say("No moves left. New places for everyone!"); else { ending = "lost"; phase = "wait"; time = 0; } }
    status();
  }
  const say = (text) => { words.push({ x: kit.W / 2, y: cy(3.5), text, size: 21, life: 1.7 }); kit.tone(300, 0.4, "sine", 0.08, 600); };

  function record() { // for the high score board. The first levels are too short to count there.
    if (board.score <= kit.best) return false;
    const before = kit.best;
    kit.best = board.score; kit.save(BEST, board.score);
    if (level.n >= 5) parent.postMessage({ type: "devneon:score", score: board.score }, location.origin);
    return before > 0;
  }
  function finish() {
    const n = level.n, stars = rating(), before = starsOf(n), fresh = n === save.level;
    let gift = "";
    if (stars > before) save.stars = save.stars.padEnd(n, "0").slice(0, n - 1) + stars + save.stars.slice(n);
    if (fresh) save.level++;
    if ((stars === 3 && before < 3) || (fresh && n % 5 === 0)) { const k = ["meteor", "trade", "stir"][n % 3]; save.items[k]++; gift = { meteor: "a meteor", trade: "a trade", stir: "a stir" }[k]; }
    keep(); status();
    phase = "wait"; ending = "won"; time = 0;
    const best = record(), next = () => { spot = n + 1; const go = () => { showMap(); openLevel(n + 1); }; window.GameAds ? GameAds.between("planet-parade", go) : go(); };
    const veil = card(`
      <h1 id="card-title">Level ${n} complete</h1><div class="rate" role="img"></div>
      <p class="points">${board.score.toLocaleString("en")}</p>
      <p>${best ? "Your best score so far!" : stars < 3 ? `${level.stars[stars].toLocaleString("en")} points give you ${stars + 1} stars.` : "Three stars. Perfect!"}</p>
      ${gift ? `<p class="new">You won ${gift}.</p>` : ""}
      ${fresh && n % Levels.PER_GALAXY === 0 ? `<p class="new">New galaxy: ${Levels.nameOf(Levels.galaxyOf(n + 1))}</p>` : ""}`,
    [["Map", () => { spot = Math.min(save.level, n + 1); showMap(); }], ["Again", begin], ["Next", next, true]]);
    rate(veil, stars);
    note([523, 659, 784].slice(0, stars), 160);
  }
  function lost() {
    phase = "over";
    const n = level.n, left = level.goals.filter((g) => board.left(g)).map((g) => amount(board.left(g), g)).join(", ");
    record();
    kit.tone(330, 0.6, "triangle", 0.1, 150);
    const again = () => { window.GameAds ? GameAds.between("planet-parade", begin) : begin(); };
    card(`<h1 id="card-title">Out of moves</h1><p>Still to go: ${left || "nothing, but no swap is possible"}.</p><p>There are no lives to lose. Try again as often as you like.</p>`, [["Map", () => { spot = n; showMap(); }], ["Try again", again, true]]);
  }

  /* ---------- input ---------- */
  const open = () => !$("veil").hidden;
  function useTool(i, x, y) {
    if (tool === "pull") {
      const u = x - cx(3.5), v = y - cy(3.5);
      return pull(Math.abs(u) > Math.abs(v) ? (u > 0 ? "right" : "left") : v > 0 ? "down" : "up");
    }
    if (i < 0) { tool = null; first = -1; return status(); }
    if (tool === "meteor") {
      const then = board.smash(i);
      if (!then) return;
      save.items.meteor--; keep(); tool = null;
      effects.push({ type: "meteor", i, age: 0 }); kit.tone(700, 0.3, "sawtooth", 0.05, 80); shake = 0.3;
      then.hits[0].t = 0.25;
      return start(then), status();
    }
    if (first >= 0 && near(first, i)) return trySwap(first, i);
    first = i;
  }
  function pull(direction) {
    tool = null; energy = 0; pulled = PULLS;
    effects.push({ type: "pull", direction, age: 0 }); kit.tone(120, 0.6, "sawtooth", 0.06, 320); shake = 0.35;
    start(board.pull(direction)); status();
  }
  function press(x, y) {
    if (open()) return;
    if (mode === "map") {
      if (x === undefined) return openLevel(spot);
      drag = { y, from: scroll, far: 0, x }; speed = 0; return;
    }
    if (phase !== "idle") return;
    idle = 0; hint = null;
    if (x === undefined) { // Space
      if (cursor < 0) cursor = at(3, 3);
      else if (tool && tool !== "pull") useTool(cursor);
      else picked = picked === cursor ? -1 : cursor;
      return;
    }
    cursor = -1;
    const i = cellAt(x, y);
    if (tool === "trade" && i >= 0) { useTool(i, x, y); drag = { i, x, y }; return; }
    if (tool) return useTool(i, x, y);
    if (i < 0) { picked = -1; return; }
    if (picked >= 0 && near(picked, i)) return trySwap(picked, i);
    picked = picked === i ? -1 : i;
    drag = { i, x, y };
    kit.tone(560, 0.05, "sine", 0.04);
  }
  function move(x, y, down) {
    if (!drag || !down) return;
    if (mode === "map") { const d = y - drag.y; drag.far = Math.max(drag.far, Math.abs(d), Math.abs(x - drag.x)); speed = drag.from + d - scroll; scroll = drag.from + d; return; }
    const u = x - drag.x, v = y - drag.y;
    if (Math.max(Math.abs(u), Math.abs(v)) < area.s * 0.38) return;
    const { i } = drag, a = xOf(i) + (Math.abs(u) > Math.abs(v) ? Math.sign(u) : 0), b = yOf(i) + (Math.abs(u) > Math.abs(v) ? 0 : Math.sign(v));
    drag = null;
    if (a >= 0 && b >= 0 && a < N && b < N && level.mask[at(a, b)]) trySwap(i, at(a, b));
  }
  function release() {
    if (mode === "map" && drag && drag.far < 9) {
      let best = 0, d = 40;
      for (let n = Math.max(1, Math.floor(scroll / STEP) - 8); n < scroll / STEP + 8; n++) { const p = node(n), q = Math.hypot(p.x - drag.x, p.y - drag.y); if (q < d) { d = q; best = n; } }
      drag = null;
      if (best && best <= save.level) { kit.tone(520, 0.1, "triangle", 0.08, 780); openLevel(best); }
      else if (best) words.push({ x: node(best).x, y: node(best).y - 30, text: "Not open yet", size: 17, life: 1 });
    }
    drag = null;
  }
  function key(code, down) {
    if (!down || open()) return;
    const name = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[code];
    if (!name) return;
    if (mode === "map") { spot = Math.max(1, Math.min(save.level, spot + (name === "up" || name === "right" ? 1 : -1))); scroll = spot * STEP; speed = 0; return; }
    if (phase !== "idle") return;
    idle = 0; hint = null;
    if (tool === "pull") return pull(name);
    if (cursor < 0) { cursor = at(3, 3); if (level.mask[cursor]) return; }
    const [dx, dy] = DIRS[name];
    let x = xOf(cursor), y = yOf(cursor);
    do { x += dx; y += dy; if (x < 0 || y < 0 || x >= N || y >= N) return; } while (!level.mask[at(x, y)] && picked < 0);
    if (picked >= 0) { const from = picked; if (level.mask[at(x, y)]) { trySwap(from, at(x, y)); if (swapping?.then) cursor = at(x, y); } return; }
    cursor = at(x, y);
  }
  const choose = (k) => { if (phase === "idle") { tool = tool === k ? null : k; first = picked = -1; status(); } };
  for (const k of ["pull", "meteor", "trade"]) $(k).onclick = () => { choose(k); $(k).blur(); window.focus(); };
  $("stir").onclick = () => {
    $("stir").blur();
    if (phase !== "idle" || !save.items.stir) return;
    tool = null;
    if (board.shuffle()) { save.items.stir--; keep(); say("Stirred!"); hint = null; idle = 0; }
    status();
  };
  $("map").onclick = () => {
    $("map").blur();
    if (open() || ending || (phase !== "idle")) return;
    card(`<h1 id="card-title">Leave this level?</h1><p>You start it again next time.</p>`, [["Leave", () => { spot = level.n; showMap(); }], ["Keep playing", () => {}, true]]);
  };
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && tool) { tool = null; first = -1; status(); } });

  /* ---------- every frame ---------- */
  const puff = (x, y, color, n) => { if (!calm.matches) for (let i = 0; i < n && bits.length < 420; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 150; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: area.s * (0.04 + Math.random() * 0.07), life: 1, color }); } };
  function update(dt) {
    clock += dt; shake = Math.max(0, shake - dt);
    if (mode === "map") {
      if (!drag) { scroll += speed; speed *= 0.93; }
      scroll = Math.max(STEP, Math.min((save.level + 14) * STEP, scroll));
    } else if (!document.hidden) music(dt);
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.life -= dt * 1.7; }
    for (const w of words) { w.life -= dt * 0.95; w.y -= 16 * dt; }
    for (const e of effects) e.age += dt;
    bits = bits.filter((b) => b.life > 0); words = words.filter((w) => w.life > 0); effects = effects.filter((e) => e.age < 0.95);
    if (mode !== "play") return;

    time += dt;
    if (phase === "swap") {
      const { a, b, p, q, then } = swapping, t = Math.min(1, time / 0.17), k = then ? t * t * (3 - 2 * t) : Math.sin(t * Math.PI) * 0.45;
      p.x = xOf(a) + (xOf(b) - xOf(a)) * k; p.y = yOf(a) + (yOf(b) - yOf(a)) * k;
      q.x = xOf(b) + (xOf(a) - xOf(b)) * k; q.y = yOf(b) + (yOf(a) - yOf(b)) * k;
      if (t === 1) {
        const { free } = swapping;
        swapping = null; phase = "idle";
        if (then) start(then, !free);
        status();
      }
    } else if (phase === "clear") {
      for (const d of dying) if (!d.popped && time >= d.t) {
        d.popped = true;
        if (!d.m && !d.into) puff(cx(d.x), cy(d.y), COLORS[d.piece.kind] ?? "#fff", 6);
        const g = level.goals.findIndex((q) => q.type === "planet" && q.kind === d.piece.kind);
        if (g >= 0) effects.push({ type: "fly", kind: d.piece.kind, x: cx(d.x), y: cy(d.y), to: g, age: 0 });
      }
      for (const [i, h] of old) if (time >= h.t) {
        old.delete(i);
        if (h.rock) { puff(cx(xOf(i)), cy(yOf(i)), "#b9a08f", 9); kit.tone(130, 0.14, "square", 0.05, 70); }
        else if (h.ice) { puff(cx(xOf(i)), cy(yOf(i)), "#dff7ff", 9); kit.tone(1500, 0.12, "triangle", 0.04, 2100); }
        else if (h.dust) puff(cx(xOf(i)), cy(yOf(i)), "#ff9be0", 4);
      }
      for (const f of work.fires) if (!f.rang && time >= f.t) {
        f.rang = true;
        if (f.type === "row" || f.type === "column") kit.tone(900, 0.3, "sawtooth", 0.035, 220);
        else if (f.type === "ship") kit.tone(300, 0.45, "triangle", 0.08, 1100);
        else if (f.type === "nova") { kit.tone(160, 0.45, "sawtooth", 0.07, 45); shake = 0.25; }
        else { kit.tone(90, 0.8, "sawtooth", 0.07, 420); shake = 0.4; }
      }
      if (time >= length) { status(); drop(); }
    } else if (phase === "fall") {
      let moving = false;
      board.cells.forEach((c, i) => {
        const p = c.piece;
        if (!p) return;
        const x = xOf(i), y = yOf(i), d = Math.hypot(x - p.x, y - p.y);
        if (d < 0.001) return;
        p.v = (p.v || 0) + 46 * dt;
        const step = p.v * dt;
        if (step >= d) { p.x = x; p.y = y; p.v = 0; p.squash = 0.18; } else { p.x += ((x - p.x) / d) * step; p.y += ((y - p.y) / d) * step; moving = true; }
      });
      if (!moving) {
        for (const c of board.cells) if (c.piece) c.piece.v = 0;
        const home = board.land();
        if (home.length) {
          for (const { i } of home) { puff(cx(xOf(i)), cy(yOf(i)), "#ffd23e", 16); words.push({ x: cx(xOf(i)), y: cy(yOf(i)) - 10, text: "Probe home!", size: 21, life: 1.1 }); const g = level.goals.findIndex((q) => q.type === "probe"); if (g >= 0) effects.push({ type: "fly", kind: "probe", x: cx(xOf(i)), y: cy(yOf(i)), to: g, age: 0 }); }
          note([659, 880, 1175]); status(); drop();
        } else run(board.wave());
      }
    } else if (phase === "wait" && ending === "lost" && time > 0.7) lost();
    else if (phase === "idle" && !open() && !tool) {
      idle += dt;
      if (idle > 7 && !hint) hint = board.moves()[0];
    }
    dying = dying.filter((d) => time < d.t + 0.24 || phase !== "clear" ? phase === "clear" : false);
    for (const c of board.cells) if (c.piece?.squash > 0) c.piece.squash -= dt;
  }

  /* ---------- drawing ---------- */
  function sky(ctx, galaxy, alpha = 1) {
    if (!skies.has(galaxy)) { if (skies.size > 3) skies.clear(); const q = Math.min(1, 1100 / Math.max($("game").width, $("game").height)); skies.set(galaxy, Planets.sky(galaxy, $("game").width * q, $("game").height * q)); }
    ctx.globalAlpha = alpha; ctx.drawImage(skies.get(galaxy), 0, 0, kit.W, kit.H); ctx.globalAlpha = 1;
    if (calm.matches) return;
    ctx.fillStyle = "#fff"; // a few stars twinkle, and now and then one falls
    for (let i = 0; i < 14; i++) { ctx.globalAlpha = Math.max(0, Math.sin(clock * (0.8 + (i % 5) * 0.3) + i * 2)) * 0.9; Planets.disc(ctx, ((i * 97.3) % 100) / 100 * kit.W, ((i * 41.7) % 70) / 100 * kit.H, 1.5); ctx.fill(); }
    const t = (clock % 9) / 0.9;
    if (t < 1) { const x = kit.W * (0.2 + 0.5 * t), y = kit.H * (0.08 + 0.16 * t); ctx.globalAlpha = Math.sin(t * Math.PI); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 46, y - 24); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  const text = (ctx, t, x, y, size, color = "#fff", edge = "#1d1147") => {
    ctx.font = `700 ${size}px "Trebuchet MS", "Avenir Next", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = size * 0.26; ctx.strokeText(t, x, y); }
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  };

  // Where a level is on the map
  const node = (n) => ({ x: kit.W / 2 + Math.sin(n * 0.95) * Math.min(120, kit.W * 0.29) + Math.sin(n * 2.3) * 16, y: kit.H * 0.6 - n * STEP + scroll });
  function drawMap(ctx) {
    const middle = Math.max(1, scroll / STEP), g = Levels.galaxyOf(Math.floor(middle)), into = (middle - 1) / Levels.PER_GALAXY - g;
    sky(ctx, g);
    if (into > 0.92) sky(ctx, g + 1, Math.min(1, (into - 0.92) / 0.08));
    const from = Math.max(1, Math.floor(middle - (kit.H * 0.4) / STEP) - 1), to = Math.ceil(middle + (kit.H * 0.6) / STEP) + 1;
    ctx.lineCap = "round";
    for (let n = from; n < to; n++) {
      const a = node(n), b = node(n + 1), done = n < save.level;
      ctx.strokeStyle = done ? "#ffe27a" : "#ffffff66"; ctx.lineWidth = done ? 4 : 3; ctx.setLineDash(done ? [] : [2, 11]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let n = from; n <= to; n++) {
      const p = node(n), now = n === save.level, locked = n > save.level, hard = n > 5 && n % 5 === 0, r = hard ? 29 : 25;
      if (now) { kit.glow(p.x, p.y, 58 + Math.sin(clock * 3) * 5, "255,226,122", 0.75); }
      const light = locked ? "#5b4c96" : hard ? "#ff8aa8" : now ? "#fff3b0" : "#b49bff", dark = locked ? "#2c2160" : hard ? "#c22458" : now ? "#ffab1f" : "#6236d9";
      const fill = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.45, 2, p.x, p.y, r); fill.addColorStop(0, light); fill.addColorStop(1, dark);
      ctx.fillStyle = "#1d1147"; Planets.disc(ctx, p.x, p.y + 2, r + 4); ctx.fill();
      ctx.fillStyle = fill; Planets.disc(ctx, p.x, p.y, r); ctx.fill();
      if (hard) { ctx.strokeStyle = locked ? "#8476bd" : "#ffd23e"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.45, r * 0.42, -0.35, 0.35, Math.PI - 0.35); ctx.stroke(); }
      text(ctx, String(n), p.x, p.y - (hard ? 4 : 0), n > 9999 ? 13 : n > 999 ? 16 : 20, locked ? "#c9bef0" : now ? "#1d1147" : "#fff", null);
      if (n < save.level) for (let k = 0; k < 3; k++) Planets.draw(ctx, k < starsOf(n) ? "mark" : "unmark", p.x + (k - 1) * 17, p.y + r + (k === 1 ? 7 : 3), 17, dpr);
      if (now) Planets.draw(ctx, "ship", p.x + 44, p.y - 14 + Math.sin(clock * 2.4) * 4, 40, dpr);
      if (n === spot && !now) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; Planets.disc(ctx, p.x, p.y, r + 7); ctx.stroke(); }
      if ((n - 1) % Levels.PER_GALAXY === 0) text(ctx, Levels.nameOf(Levels.galaxyOf(n)), kit.W / 2, p.y + (n === 1 ? 66 : 48), 24, "#ffe27a");
    }
    const deep = (wide() ? 100 : 170) * kit.px, veil = ctx.createLinearGradient(0, 0, 0, deep); // keeps the title clear of the levels
    veil.addColorStop(0, "#140b3d"); veil.addColorStop(0.75, "#140b3de6"); veil.addColorStop(1, "#140b3d00"); ctx.fillStyle = veil; ctx.fillRect(0, 0, kit.W, deep);
    text(ctx, "Planet Parade", kit.W / 2, (wide() ? 52 : 112) * kit.px, Math.min(38, kit.W * 0.095));
  }

  function drawBoard(ctx) {
    const { s } = area, cells = board.cells, shut = (i) => (clock * 0.6 + ((i * 37) % 11) * 0.37) % 4 < 0.09;
    // The frame: one shape for the whole board
    for (const [grow, color] of [[0.15, "#a995f0"], [0.1, "#150b3c"]]) {
      ctx.fillStyle = color; ctx.beginPath();
      cells.forEach((c, i) => {
        if (c.hole) return;
        const x = xOf(i), y = yOf(i), on = (u, v) => u >= 0 && v >= 0 && u < N && v < N && level.mask[at(u, v)];
        const round = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => (on(x + u, y) || on(x, y + v) ? 0 : s * 0.28)); // only outer corners
        ctx.roundRect(cx(x) - s * (0.5 + grow), cy(y) - s * (0.5 + grow), s * (1 + grow * 2), s * (1 + grow * 2), round);
      });
      ctx.fill();
    }
    cells.forEach((c, i) => {
      if (c.hole) return;
      const x = cx(xOf(i)), y = cy(yOf(i)), was = old.get(i);
      ctx.fillStyle = (xOf(i) + yOf(i)) % 2 ? "#33256e" : "#3d2e80"; ctx.beginPath(); ctx.roundRect(x - s * 0.47, y - s * 0.47, s * 0.94, s * 0.94, s * 0.17); ctx.fill();
      const dust = was ? was.dust : c.dust;
      if (dust) Planets.draw(ctx, `dust${dust}`, x, y, s, dpr);
    });
    if (level.goals.some((g) => g.type === "probe")) for (const i of board.landing) if (i !== undefined) { // where probes leave
      const x = cx(xOf(i)), y = cy(yOf(i)) + s * (0.36 + Math.sin(clock * 4) * 0.03);
      ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.03); ctx.lineTo(x + s * 0.2, y - s * 0.03); ctx.lineTo(x, y + s * 0.12); ctx.fill();
    }

    ctx.save();
    ctx.beginPath(); // planets show only inside the board
    cells.forEach((c, i) => { if (!c.hole) ctx.rect(cx(xOf(i)) - s * 0.62, cy(yOf(i)) - s * 0.62, s * 1.24, s * 1.24); });
    ctx.clip();
    const fresh = phase === "clear" ? work.made : [];
    const planet = (p, x, y, i, more = {}) => {
      const power = p.power ?? p.look ?? null;
      const name = p.kind === PROBE ? "probe" : p.kind < 0 ? power : p.kind, spin = power === "hole" ? -clock * 1.5 : power === "ship" ? Math.sin(clock * 3) * 0.1 : 0;
      const beatUp = power && !calm.matches ? 1 + Math.sin(clock * 5) * 0.035 : 1, q = p.squash > 0 ? Math.sin((p.squash / 0.18) * Math.PI) * 0.1 : 0;
      Planets.draw(ctx, name, cx(x), cy(y) + q * s * 0.4, s * 0.95, dpr, { power: p.kind < 0 ? null : power, shut: p.kind >= 0 && shut(i), turn: spin, sx: 1 + q, sy: 1 - q, ...more, scale: beatUp * (more.scale ?? 1) });
    };
    cells.forEach((c, i) => {
      const was = old.get(i), p = c.piece, rock = was ? was.rock : c.rock, frozen = was ? was.ice : c.ice, x = cx(xOf(i)), y = cy(yOf(i));
      if (rock) return Planets.draw(ctx, `rock${rock}`, x, y, s * 0.97, dpr);
      const made = fresh.find((m) => m.piece === p);
      if (made) { const k = Math.max(0, Math.min(1, (time - 0.12) / 0.22)); if (k) planet(p, p.x, p.y, i, { scale: k * (1 + Math.sin(k * Math.PI) * 0.35) }); }
      else if (p) {
        const lift = i === picked || i === first, h = hint && (i === hint.a || i === hint.b);
        if (lift) { ctx.strokeStyle = "#fff"; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.roundRect(x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.92, s * 0.2); ctx.stroke(); }
        const other = h ? (i === hint.a ? hint.b : hint.a) : i, push = h ? Math.max(0, Math.sin(clock * 5)) * 0.13 : 0;
        planet(p, p.x + (xOf(other) - xOf(i)) * push, p.y + (yOf(other) - yOf(i)) * push, i, { scale: lift ? 1.08 + Math.sin(clock * 8) * 0.03 : 1 });
      }
      if (frozen) Planets.draw(ctx, `ice${frozen}`, x, y, s * 0.97, dpr);
    });
    for (const d of dying) {
      const k = Math.max(0, Math.min(1, (time - d.t) / 0.2));
      if (k >= 1) continue;
      const to = d.into ?? d.m?.i, q = to === undefined ? 0 : k * k;
      planet(d.piece, d.x + ((to === undefined ? 0 : xOf(to)) - d.x) * q, d.y + ((to === undefined ? 0 : yOf(to)) - d.y) * q, d.i, { scale: to === undefined ? (k < 0.3 ? 1 + k * 0.6 : 1.18 * (1 - (k - 0.3) / 0.7)) : 1 - k * 0.7, turn: d.into === undefined ? 0 : k * 5 });
    }
    ctx.restore();

    if (cursor >= 0) { ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.roundRect(cx(xOf(cursor)) - s * 0.5, cy(yOf(cursor)) - s * 0.5, s, s, s * 0.2); ctx.stroke(); }
    if (pulled || tool === "pull") for (const d of tool === "pull" ? Object.keys(DIRS) : [board.gravity]) {
      const [u, v] = DIRS[d], big = tool === "pull", k = (big ? 2.5 : 3.9) + Math.sin(clock * 5) * 0.12, r = s * (big ? 0.85 : 0.32);
      if (!big && d === "down") continue;
      ctx.save(); ctx.translate(cx(3.5 + u * k), cy(3.5 + v * k)); ctx.rotate(Math.atan2(v, u));
      ctx.fillStyle = big ? "#ffd23e" : "#fff"; ctx.strokeStyle = "#1d1147"; ctx.lineWidth = r * 0.22; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(r * 0.8, 0); ctx.lineTo(-r * 0.2, -r * 0.8); ctx.lineTo(-r * 0.2, -r * 0.3); ctx.lineTo(-r * 0.8, -r * 0.3); ctx.lineTo(-r * 0.8, r * 0.3); ctx.lineTo(-r * 0.2, r * 0.3); ctx.lineTo(-r * 0.2, r * 0.8); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    }
  }

  function drawEffects(ctx) {
    const { s } = area;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const e of effects) {
      if (e.age < 0 || e.type === "fly" || e.type === "ship") continue;
      const x = cx(xOf(e.i ?? 0)), y = cy(yOf(e.i ?? 0)), k = e.age / 0.42;
      if (e.type === "row" || e.type === "column") {
        if (k > 1) continue;
        const across = e.type === "row", go = Math.min(1, k * 1.7) * s * N, w = s * 0.62 * (1 - k);
        const u = across ? x : x + e.shift * s, v = across ? y + e.shift * s : y;
        for (const [q, color] of [[1, "#7fb4ff66"], [0.45, "#ffffffd0"]]) { ctx.fillStyle = color; ctx.beginPath(); across ? ctx.ellipse(u, v, go, w * q, 0, 0, TAU) : ctx.ellipse(u, v, w * q, go, 0, 0, TAU); ctx.fill(); }
      } else if (e.type === "nova" && k < 1) {
        const r = s * (e.wide + 0.9) * Math.sqrt(k);
        kit.glow(x, y, Math.max(1, r * 1.15), "255,190,90", 0.85 * (1 - k)); ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = s * 0.28 * (1 - k); Planets.disc(ctx, x, y, r); ctx.stroke();
      } else if (["hole", "all", "swirl"].includes(e.type) && e.age < 0.9) {
        const q = e.age / 0.9, r = s * (e.type === "all" ? 6 : 3.4) * (1 - q * 0.8);
        kit.glow(x, y, r, "150,90,255", 0.7 * (1 - q)); ctx.lineCap = "round";
        for (let a = 0; a < 5; a++) { ctx.strokeStyle = COLORS[a]; ctx.globalAlpha = 1 - q; ctx.lineWidth = s * 0.07; ctx.beginPath(); for (let j = 0; j < 14; j++) { const t = (a / 5) * TAU + j * 0.16 - clock * 9, d = (r * (j + 2)) / 16; j ? ctx.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d) : ctx.moveTo(x + Math.cos(t) * d, y + Math.sin(t) * d); } ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (e.type === "pull" && k < 1.6) {
        const [u, v] = DIRS[e.direction]; ctx.strokeStyle = `rgba(190,170,255,${0.8 * (1 - k / 1.6)})`; ctx.lineWidth = s * 0.09; ctx.lineCap = "round";
        for (let j = 0; j < N; j++) { const p = -4 + k * 5 + (j % 3) * 0.5, a = 3.5 + (u ? u * p : j - 3.5), b = 3.5 + (v ? v * p : j - 3.5); ctx.beginPath(); ctx.moveTo(cx(a), cy(b)); ctx.lineTo(cx(a + u * 1.7), cy(b + v * 1.7)); ctx.stroke(); }
      } else if (e.type === "meteor") {
        const q = e.age / 0.25;
        if (q < 1) { const a = x + (1 - q) * s * 4, b = y - (1 - q) * s * 6; ctx.strokeStyle = "#ffb02e"; ctx.lineCap = "round"; ctx.lineWidth = s * 0.45; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + s * 0.9, b - s * 1.35); ctx.stroke(); ctx.fillStyle = "#fff"; Planets.disc(ctx, a, b, s * 0.3); ctx.fill(); }
        else if (q < 2.4) kit.glow(x, y, s * 1.5, "255,180,80", (2.4 - q) / 1.4);
      }
    }
    ctx.restore();
    for (const b of bits) { ctx.globalAlpha = Math.min(1, b.life * 1.6); ctx.fillStyle = b.color; Planets.disc(ctx, b.x, b.y, b.r * (0.4 + b.life * 0.6)); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const e of effects) {
      if (e.type === "ship" && e.to >= 0 && e.age >= 0 && e.age < 0.5) {
        const k = e.age / 0.5, x0 = cx(xOf(e.i)), y0 = cy(yOf(e.i)), x1 = cx(xOf(e.to)), y1 = cy(yOf(e.to)), q = k * k * (3 - 2 * k), up = Math.sin(k * Math.PI) * s * 1.3;
        const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q - up, dy = y1 - y0 - Math.cos(k * Math.PI) * s * 4;
        if (!calm.matches && bits.length < 400) bits.push({ x, y, vx: 0, vy: 0, r: s * 0.1, life: 0.6, color: "#ffc24a" });
        Planets.draw(ctx, "ship", x, y, s * (1 + Math.sin(k * Math.PI) * 0.35), dpr, { turn: Math.atan2(dy, x1 - x0 || 0.01) + Math.PI / 2 - 0.6 });
      } else if (e.type === "fly" && aims[e.to] && e.age < 0.5) {
        const k = e.age / 0.5, q = k * k, a = aims[e.to];
        ctx.globalAlpha = 1 - q * 0.4; Planets.draw(ctx, e.kind, e.x + (a.x - e.x) * q + Math.sin(k * Math.PI) * s * 0.7, e.y + (a.y - e.y) * q, s * 0.8, dpr, { scale: 1 - q * 0.5 }); ctx.globalAlpha = 1;
      }
    }
  }

  function draw(ctx) {
    dpr = canvasScale();
    if (mode === "map" || !board) { drawMap(ctx); }
    else {
      sky(ctx, Levels.galaxyOf(level.n));
      ctx.save();
      if (shake && !calm.matches) ctx.translate(Math.sin(clock * 70) * shake * 9, Math.cos(clock * 61) * shake * 9);
      drawBoard(ctx); drawEffects(ctx);
      ctx.restore();
    }
    for (const w of words) { ctx.globalAlpha = Math.min(1, w.life * 2.2); const grow = calm.matches ? 1 : 1 + Math.max(0, w.life - 0.85) * 0.6; ctx.font = `700 ${w.size}px "Trebuchet MS", sans-serif`; const size = Math.min(w.size * grow, (w.size * (kit.W - 24)) / ctx.measureText(w.text).width), half = (ctx.measureText(w.text).width * size) / w.size / 2 + 8; text(ctx, w.text, Math.max(half, Math.min(kit.W - half, w.x)), w.y, size, "#ffe27a"); }
    ctx.globalAlpha = 1;
  }

  kit.hide();
  showMap();
  kit.start();
})();
