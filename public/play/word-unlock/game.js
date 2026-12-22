// Word Unlock — a word game by Dev Neon.
// Put the scrambled letters in order before time runs out.
(() => {
  "use strict";

  const WORDS = {
    Animals: "FROG DUCK TIGER ZEBRA PANDA CAMEL RABBIT MONKEY GIRAFFE DOLPHIN PENGUIN HAMSTER ELEPHANT KANGAROO SQUIRREL",
    Food: "PIZZA HONEY MANGO CHEESE BURGER COOKIE BANANA CARROT POTATO TOMATO GARLIC PANCAKE COCONUT PUMPKIN SANDWICH BROCCOLI",
    Space: "COMET ORBIT ROCKET GALAXY SATURN JUPITER ECLIPSE ASTEROID",
    Technology: "ROBOT PIXEL MOUSE LAPTOP CAMERA BATTERY BROWSER KEYBOARD INTERNET SOFTWARE",
    Sports: "GOLF RUGBY TENNIS HOCKEY BOXING KARATE CRICKET CYCLING FOOTBALL SWIMMING",
    Nature: "RIVER BEACH ISLAND JUNGLE VOLCANO THUNDER RAINBOW GLACIER MOUNTAIN",
    Home: "SOFA CHAIR WINDOW PILLOW CARPET MIRROR KITCHEN BLANKET CURTAIN BATHROOM",
    Music: "DRUM HARP PIANO FLUTE GUITAR VIOLIN MELODY RHYTHM TRUMPET CONCERT",
  };
  const ALL = Object.entries(WORDS).flatMap(([group, list]) => list.split(" ").map((word) => ({ group, word })));
  const START_TIME = 45, MAX_TIME = 60, SKIP_COST = 5;

  let state = "ready", current, tiles, picked, score, time, used, shake = 0, flash = 0, buttons = [];

  const kit = Arcade({
    id: "word-unlock",
    label: "Word Unlock game. Type or tap the scrambled letters in the right order. Backspace removes a letter.",
    update, draw, press, type,
  });

  function reset() {
    score = 0; time = START_TIME; used = new Set();
    nextWord();
    status();
  }

  const solved = () => used.size - 1;

  function nextWord() {
    // Words get longer: 4–5 letters first, then 6, then 7–8.
    const n = used.size;
    const [min, max] = n < 5 ? [4, 5] : n < 11 ? [5, 6] : n < 18 ? [6, 7] : [6, 8];
    let pool = ALL.filter((w) => !used.has(w.word) && w.word.length >= min && w.word.length <= max);
    if (!pool.length) pool = ALL.filter((w) => !used.has(w.word));
    if (!pool.length) { used.clear(); pool = ALL; }
    current = pool[Math.floor(Math.random() * pool.length)];
    used.add(current.word);
    const letters = [...current.word];
    do {
      for (let i = letters.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [letters[i], letters[j]] = [letters[j], letters[i]];
      }
    } while (letters.join("") === current.word);
    tiles = letters.map((ch) => ({ ch, used: false }));
    picked = [];
  }

  const status = () => kit.hud(score, `${Math.max(0, Math.ceil(time))}s left · best ${kit.best}`);

  function start() {
    if (state === "over") {
      if (!kit.canRestart()) return;
      reset();
    }
    state = "play";
    kit.hide();
    kit.tone(440, 0.15, "triangle", 0.1, 660);
  }

  function press(x, y) {
    if (state !== "play") return start();
    if (x === undefined) return; // Space and Enter only start the game
    const hit = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    hit?.action();
  }

  function type(k) {
    if (state !== "play") return;
    if (k === "Backspace") return undo();
    const tile = tiles.find((t) => !t.used && t.ch === k.toUpperCase());
    if (tile) pick(tile);
  }

  function pick(tile) {
    if (tile.used) return;
    tile.used = true;
    picked.push(tile);
    kit.tone(320 + picked.length * 40, 0.07, "triangle", 0.08);
    if (picked.length < tiles.length) return;
    if (picked.map((t) => t.ch).join("") === current.word) {
      const points = current.word.length - 3;
      score += points;
      time = Math.min(MAX_TIME, time + 3 + current.word.length * 0.5);
      flash = 1;
      kit.label(kit.W / 2, kit.H * 0.27, `${current.word} +${points}`);
      kit.burst(kit.W / 2, kit.H * 0.36, kit.neon, 24);
      kit.tone(660, 0.25, "sine", 0.12, 990);
      nextWord();
    } else {
      shake = 1;
      kit.tone(180, 0.2, "sawtooth", 0.06, 120);
      for (const t of tiles) t.used = false;
      picked = [];
    }
    status();
  }

  function undo() {
    const tile = picked.pop();
    if (tile) tile.used = false;
  }

  function skip() {
    kit.label(kit.W / 2, kit.H * 0.27, `It was ${current.word}`);
    time -= SKIP_COST;
    nextWord();
    status();
  }

  function update(dt) {
    shake = Math.max(0, shake - dt * 3);
    flash = Math.max(0, flash - dt * 2);
    if (state !== "play") return;
    const before = Math.ceil(time);
    time -= dt;
    if (Math.ceil(time) !== before) status();
    if (time <= 0) {
      state = "over";
      kit.end(score, `Time is up. The last word was ${current.word}.`);
    }
  }

  function box(ctx, x, y, s, ch, fill, ink, edge) {
    ctx.beginPath();
    ctx.roundRect(x, y, s, s, 8);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) { ctx.lineWidth = 2; ctx.strokeStyle = edge; ctx.stroke(); }
    if (!ch) return;
    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round(s * 0.54)}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillText(ch, x + s / 2, y + s / 2 + s * 0.03);
  }

  function draw(ctx) {
    buttons = [];
    const mid = kit.W / 2, n = tiles.length;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = "600 22px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillStyle = "#ffd45c";
    ctx.fillText(current.group, mid, kit.H * 0.21);

    // Answer slots
    const slot = Math.min(46, (Math.min(kit.W, 460) - 24) / n - 6), row = n * (slot + 6) - 6;
    const wobble = Math.sin(shake * 28) * shake * 9;
    for (let i = 0; i < n; i++) {
      const edge = shake > 0 ? kit.rust : flash > 0 ? kit.neon : "rgba(250,250,247,0.35)";
      box(ctx, mid - row / 2 + i * (slot + 6) + wobble, kit.H * 0.31, slot, picked[i]?.ch, "rgba(250,250,247,0.06)", kit.paper, edge);
    }

    // Letter tiles, at most four in a row so they stay easy to tap
    const cols = n > 6 ? 4 : 3, size = 70, gap = 12;
    tiles.forEach((t, i) => {
      const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols);
      const x = mid - (inRow * (size + gap) - gap) / 2 + (i % cols) * (size + gap), y = kit.H * 0.44 + r * (size + gap);
      ctx.globalAlpha = t.used ? 0.2 : 1;
      box(ctx, x, y, size, t.ch, "#ffd45c", "#2b2204");
      ctx.globalAlpha = 1;
      if (!t.used) buttons.push({ x, y, w: size, h: size, action: () => pick(t) });
    });

    if (state === "play") {
      const y = kit.H * 0.44 + 2 * (size + gap) + 14, w = 128, h = 48;
      [["Undo", undo], [`Skip -${SKIP_COST}s`, skip]].forEach(([text, action], i) => {
        const x = mid + (i ? 6 : -w - 6);
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fillStyle = "rgba(250,250,247,0.12)";
        ctx.fill();
        ctx.fillStyle = kit.paper;
        ctx.font = "600 16px ui-monospace, Menlo, Consolas, monospace";
        ctx.fillText(text, x + w / 2, y + h / 2 + 1);
        buttons.push({ x, y, w, h, action });
      });
    }

    ctx.fillStyle = time < 10 ? kit.rust : "#ffd45c";
    ctx.fillRect(0, 0, kit.W * Math.max(0, Math.min(time / MAX_TIME, 1)), 5);
  }

  reset();
  kit.show("Word Unlock", "Tap or type the letters in the right order. Each word fits the topic.", "Tap or press Space to start");
  kit.start();
})();
