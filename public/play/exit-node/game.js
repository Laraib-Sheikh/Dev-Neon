// Exit Node — a one-button platform game by Dev Neon.
// The robot walks by itself and turns at walls. You only decide when it jumps.
(() => {
  "use strict";

  // # wall, ^ spikes, o data bit, S start, E exit. Every level is 12 tiles wide
  // and was checked by a solver: it can always be finished.
  const LEVELS = [
    [
      "############",
      "#          #",
      "#          #",
      "#          #",
      "#     o    #",
      "#          #",
      "#S   ^   E #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#      E o #",
      "#     ######",
      "#          #",
      "# ####     #",
      "#S    o^   #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#    o     #",
      "#          #",
      "#S       E #",
      "####  ######",
      "####  ######",
      "####^^######",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#        oE#",
      "#     ######",
      "#          #",
      "######     #",
      "#S o    ^  #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#      E  ^#",
      "#     ######",
      "# o        #",
      "# ####     #",
      "#        o #",
      "#     ######",
      "#S   ^     #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#       E^o#",
      "#      #####",
      "#  o       #",
      "######     #",
      "#          #",
      "#    ####  #",
      "#S     ^   #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#         E#",
      "#       ####",
      "#^         #",
      "######     #",
      "#       o^ #",
      "#      #####",
      "#   o      #",
      "#####      #",
      "#S       o #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#    E     #",
      "#    ###   #",
      "#   o      #",
      "#####      #",
      "#          #",
      "#     ######",
      "# o        #",
      "# ###      #",
      "#S   ^  o^ #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#      E   #",
      "#     ######",
      "#^         #",
      "######     #",
      "#         o#",
      "#      #####",
      "#          #",
      "#####      #",
      "#    o     #",
      "#    ##### #",
      "#S  o^  ^  #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#   E      #",
      "#  ###     #",
      "#        ^ #",
      "#      #####",
      "#^         #",
      "######     #",
      "#          #",
      "#    ##### #",
      "#          #",
      "#  ##      #",
      "#S o o ^  o#",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#     Eo o #",
      "#     ######",
      "#  ^       #",
      "#####      #",
      "#          #",
      "#      #####",
      "#          #",
      "#####      #",
      "#      o^  #",
      "#     ######",
      "#          #",
      "#   ##     #",
      "#S  ^      #",
      "############",
    ],
    [
      "############",
      "#          #",
      "#          #",
      "#^ Eo      #",
      "#####      #",
      "#     o    #",
      "#     ######",
      "#^o        #",
      "#####      #",
      "#          #",
      "#     ######",
      "#          #",
      "#####      #",
      "#          #",
      "#     ######",
      "#S   ^     #",
      "############",
    ],
  ];

  const T = 30; // tile size
  const PW = 18, PH = 22; // robot size
  const WALK = 112, GRAVITY = 1050, JUMP = 382;
  const STEP = 1 / 120;
  const LEVEL_KEY = "exit-node:level";
  const PINK = "#ff7a96";

  let state = "ready", level, map, bits, bot, exit, start, tries, spare = 0, clock = 0, view = { x: 0, y: 0, s: 1 };

  const kit = Arcade({
    id: "exit-node",
    label: "Exit Node platform game. The robot walks by itself. Tap or press Space to jump.",
    update, draw, press, key, resize: layout,
  });

  function layout() {
    if (!map) return;
    const top = 76 * kit.px, free = kit.H - top - 90 * kit.px;
    const s = Math.min((kit.W - 16) / (12 * T), free / (map.length * T), 1.5);
    view = { s, x: (kit.W - 12 * T * s) / 2, y: top + (free - map.length * T * s) / 2 };
  }

  function load(n) {
    level = n;
    tries = 1;
    map = LEVELS[n - 1].map((row) => [...row]);
    map.forEach((row, y) => row.forEach((c, x) => {
      if (c === "S") start = { x: x * T + (T - PW) / 2, y: (y + 1) * T - PH };
      if (c === "E") exit = { x: x * T, y: y * T };
    }));
    spawn();
    layout();
    status();
  }

  function spawn() {
    bits = [];
    map.forEach((row, y) => row.forEach((c, x) => { if (c === "o") bits.push({ x: x * T + T / 2, y: y * T + T / 2, got: false }); }));
    bot = { ...start, vy: 0, dir: 1, ground: true, coyote: 0, want: 0 };
  }

  const status = () => kit.hud(level, `of ${LEVELS.length} · try ${tries}`);
  const solid = (x, y) => map[Math.floor(y / T)]?.[Math.floor(x / T)] === "#";
  const blocked = (x, y) => solid(x, y) || solid(x + PW - 0.01, y) || solid(x, y + PH - 0.01) || solid(x + PW - 0.01, y + PH - 0.01);
  const open = () => bits.every((b) => b.got);

  function press() {
    if (state === "ready") { state = "play"; kit.hide(); return kit.tone(440, 0.15, "triangle", 0.1, 660); }
    if (state === "won") {
      load(level === LEVELS.length ? 1 : level + 1);
      state = "play";
      return kit.hide();
    }
    if (state === "play") bot.want = 0.12; // remembers a tap made just before landing
  }

  function key(code, down) { if (down && code === "ArrowUp" && state === "play") press(); }

  // One fixed step, so jumps are identical on every screen. Returns what happened.
  function tick() {
    bot.coyote = bot.ground ? 0.07 : bot.coyote - STEP;
    bot.want -= STEP;
    if (bot.want > 0 && bot.coyote > 0) {
      bot.vy = -JUMP;
      bot.want = bot.coyote = 0;
      bot.ground = false;
      kit.tone(330, 0.14, "triangle", 0.08, 620);
    }
    const nx = bot.x + bot.dir * WALK * STEP;
    if (blocked(nx, bot.y)) bot.dir *= -1;
    else bot.x = nx;

    bot.vy = Math.min(bot.vy + GRAVITY * STEP, 620);
    const ny = bot.y + bot.vy * STEP;
    if (blocked(bot.x, ny)) {
      bot.ground = bot.vy > 0;
      if (bot.ground) bot.y = Math.floor((ny + PH) / T) * T - PH;
      bot.vy = 0;
    } else { bot.y = ny; bot.ground = false; }

    const cx = bot.x + PW / 2, cy = bot.y + PH / 2;
    for (const b of bits) if (!b.got && Math.hypot(b.x - cx, b.y - cy) < 21) { b.got = true; gotBit(b); }
    // Spikes only hurt well inside the tile, to keep near misses fair.
    const feet = bot.y + PH - 3;
    for (const x of [bot.x + 4, bot.x + PW - 4]) if (map[Math.floor(feet / T)]?.[Math.floor(x / T)] === "^" && feet % T > 14) return "dead";
    if (open() && Math.abs(exit.x + T / 2 - cx) < 12 && Math.abs(exit.y + T / 2 - cy) < 16) return "won";
    return "";
  }

  const screen = (x, y) => [view.x + x * view.s, view.y + y * view.s];

  function gotBit(b) {
    kit.burst(...screen(b.x, b.y), kit.neon, 10);
    kit.tone(open() ? 880 : 660, 0.15, "sine", 0.11, open() ? 1320 : 880);
  }

  function update(dt) {
    clock += dt;
    if (state !== "play") return;
    spare += dt;
    while (spare >= STEP) {
      spare -= STEP;
      const result = tick();
      if (result === "dead") {
        kit.burst(...screen(bot.x + PW / 2, bot.y + PH / 2), PINK, 26);
        kit.tone(220, 0.3, "sawtooth", 0.07, 70);
        tries++;
        spawn();
        status();
      } else if (result === "won") {
        state = "won";
        kit.levelDone();
        const last = level === LEVELS.length;
        kit.save(LEVEL_KEY, last ? 1 : level + 1);
        kit.burst(...screen(exit.x + T / 2, exit.y + T / 2), kit.neon, 40);
        kit.tone(523, 0.4, "sine", 0.13, 1046);
        kit.show("", last ? "Every level complete" : `Level ${level} complete`, last ? "Tap or press Space to play again" : "Tap or press Space for the next level");
        return;
      }
    }
  }

  function draw(ctx) {
    ctx.translate(view.x, view.y);
    ctx.scale(view.s, view.s);
    map.forEach((row, y) => row.forEach((c, x) => {
      const px = x * T, py = y * T;
      if (c === "#") {
        ctx.fillStyle = "#4a2433";
        ctx.fillRect(px, py, T + 0.5, T + 0.5);
        if (map[y - 1] && map[y - 1][x] !== "#") { ctx.fillStyle = PINK; ctx.fillRect(px, py, T + 0.5, 4); }
      } else if (c === "^") {
        ctx.fillStyle = kit.paper;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) { ctx.moveTo(px + i * 10, py + T); ctx.lineTo(px + i * 10 + 5, py + 13); ctx.lineTo(px + i * 10 + 10, py + T); }
        ctx.fill();
      }
    }));

    const ready = open();
    if (ready) kit.glow(exit.x + T / 2, exit.y + T / 2, 34, "59,227,180", 0.5);
    ctx.beginPath();
    ctx.roundRect(exit.x + 4, exit.y + 1, T - 8, T - 1, [9, 9, 0, 0]);
    ctx.fillStyle = ready ? kit.neon : "rgba(250,250,247,0.12)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ready ? kit.paper : "rgba(250,250,247,0.5)";
    ctx.stroke();

    ctx.fillStyle = kit.neon;
    for (const b of bits) if (!b.got) {
      ctx.save();
      ctx.translate(b.x, b.y + Math.sin(clock * 4 + b.x) * 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }

    if (state === "won") return;
    ctx.translate(bot.x + PW / 2, bot.y);
    ctx.scale(bot.dir, 1);
    const stride = bot.ground && state === "play" ? Math.sin(clock * 18) * 3 : 0;
    ctx.fillStyle = "#c9d8d1";
    ctx.fillRect(-7, PH - 5, 5, 5 - Math.max(stride, 0));
    ctx.fillRect(2, PH - 5, 5, 5 + Math.min(stride, 0));
    ctx.fillStyle = kit.paper;
    ctx.beginPath();
    ctx.roundRect(-PW / 2, 0, PW, PH - 5, 5);
    ctx.fill();
    ctx.fillStyle = "#12211c";
    ctx.beginPath();
    ctx.roundRect(-3, 4, 11, 7, 3);
    ctx.fill();
    ctx.fillStyle = kit.neon;
    ctx.fillRect(3, 6, 3, 3);
  }

  const saved = Math.floor(Number(kit.load(LEVEL_KEY)));
  load(saved >= 1 && saved <= LEVELS.length ? saved : 1);
  kit.show("", "Collect the green bits, then reach the door", "Tap or press Space to start and jump");
  kit.start();
})();
