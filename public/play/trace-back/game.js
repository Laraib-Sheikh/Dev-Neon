// Trace Back — a memory game by Dev Neon.
// Watch a signal walk across the grid, then walk the same path from memory.
(() => {
  "use strict";

  const LIVES = 3;
  const CYAN = "#5cd6f0";
  const GAP = 8;

  let state = "ready", size, route, step, lives, score, clock, shown, wrong = null, board;

  const kit = Arcade({
    id: "trace-back",
    label: "Trace Back memory game. Watch the path, then repeat it with taps or the arrow keys.",
    update, draw, press, key, resize: layout,
  });

  const same = (a, b) => a && b && a.x === b.x && a.y === b.y;
  const pace = () => Math.max(0.24, 0.5 - score * 0.016); // seconds per step while watching

  function layout() {
    if (!size) return;
    const top = 84 * kit.px, free = kit.H - top - 100 * kit.px;
    const cell = Math.min((kit.W - 24) / size, free / size, 110);
    board = { cell, x: (kit.W - cell * size) / 2, y: top + (free - cell * size) / 2 };
  }

  function newRoute() {
    size = score < 4 ? 4 : score < 10 ? 5 : 6;
    layout();
    const length = Math.min(4 + Math.floor(score * 0.75), Math.floor(size * size * 0.6));
    // Random walk that never revisits a tile; try again if it gets stuck.
    do {
      route = [{ x: Math.floor(Math.random() * size), y: Math.floor(Math.random() * size) }];
      while (route.length < length) {
        const last = route[route.length - 1];
        const free = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .map(([dx, dy]) => ({ x: last.x + dx, y: last.y + dy }))
          .filter((c) => c.x >= 0 && c.y >= 0 && c.x < size && c.y < size && !route.some((r) => same(r, c)));
        if (!free.length) break;
        route.push(free[Math.floor(Math.random() * free.length)]);
      }
    } while (route.length < length);
    watch();
  }

  function watch() {
    state = "watch";
    clock = -0.5;
    shown = -1;
    step = 0;
    wrong = null;
    kit.show("", "Watch the path", "");
  }

  const status = () => kit.hud(score, `${lives} ${lives === 1 ? "life" : "lives"} · best ${kit.best}`);

  function reset() { score = 0; lives = LIVES; newRoute(); status(); }

  function press(x, y) {
    if (state === "ready" || (state === "over" && kit.canRestart())) return reset();
    if (state !== "walk" || x === undefined) return;
    const cell = { x: Math.floor((x - board.x) / board.cell), y: Math.floor((y - board.y) / board.cell) };
    if (cell.x < 0 || cell.y < 0 || cell.x >= size || cell.y >= size || same(cell, route[step])) return;
    go(cell);
  }

  function key(code, down) {
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    if (!down || !d || state !== "walk") return;
    const cell = { x: route[step].x + d[0], y: route[step].y + d[1] };
    if (cell.x < 0 || cell.y < 0 || cell.x >= size || cell.y >= size) return;
    go(cell);
  }

  const note = (i) => 260 * Math.pow(2, [0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5) * 0.5);

  function go(cell) {
    kit.hide();
    if (same(cell, route[step + 1])) {
      step++;
      kit.tone(note(step), 0.16, "sine", 0.12);
      if (step === route.length - 1) {
        score++;
        state = "good";
        clock = 0;
        status();
        for (const c of route) kit.burst(...centre(c), CYAN, 4);
        kit.show("", "Correct", "");
      }
      return;
    }
    wrong = cell;
    lives--;
    status();
    kit.tone(170, 0.3, "sawtooth", 0.07, 90);
    if (lives === 0) {
      state = "over";
      kit.end(score, `You remembered paths up to ${route.length - (score ? 1 : 0)} tiles long.`);
    } else {
      state = "miss";
      clock = 0;
      kit.show("", "Not that tile. Watch again.", "");
    }
  }

  function update(dt) {
    clock += dt;
    if (state === "watch") {
      const i = Math.floor(clock / pace());
      if (clock >= 0 && i > shown && i < route.length) {
        shown = i;
        kit.tone(note(i), pace() * 0.8, "sine", 0.1);
      }
      if (i >= route.length + 1) {
        state = "walk";
        kit.show("", "Your turn: repeat the path", "Tap the tiles or use the arrow keys");
      }
    } else if (state === "good" && clock > 0.9) newRoute();
    else if (state === "miss" && clock > 1.1) watch();
  }

  const centre = (c) => [board.x + (c.x + 0.5) * board.cell, board.y + (c.y + 0.5) * board.cell];

  function trail(ctx, count) {
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = board.cell * 0.12;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    route.slice(0, count).forEach((c, i) => (i ? ctx.lineTo(...centre(c)) : ctx.moveTo(...centre(c))));
    ctx.stroke();
  }

  function draw(ctx) {
    const { cell } = board;
    // How much of the route is visible right now.
    const visible = state === "watch" ? shown + 1 : state === "ready" ? 0 : state === "walk" ? step + 1 : route.length;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = route.findIndex((c) => c.x === x && c.y === y);
      const on = at >= 0 && at < visible;
      const head = on && at === visible - 1;
      const miss = wrong && wrong.x === x && wrong.y === y && state !== "walk" && state !== "watch";
      ctx.beginPath();
      ctx.roundRect(board.x + x * cell + GAP / 2, board.y + y * cell + GAP / 2, cell - GAP, cell - GAP, 10);
      ctx.fillStyle = miss ? kit.rust : head ? CYAN : on ? "rgba(92,214,240,0.34)" : "rgba(250,250,247,0.08)";
      ctx.fill();
    }
    if (visible > 1) trail(ctx, visible);
    if (visible > 0) {
      const [x, y] = centre(route[visible - 1]);
      kit.glow(x, y, cell * 0.6, "92,214,240", 0.5);
      kit.circle(x, y, cell * 0.15);
      ctx.fillStyle = kit.paper;
      ctx.fill();
      const [sx, sy] = centre(route[0]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = kit.paper;
      kit.circle(sx, sy, cell * 0.22);
      ctx.stroke();
    }
  }

  score = 0; lives = LIVES;
  newRoute();
  state = "ready";
  status();
  kit.show("Trace Back", "Watch the path cross the grid, then repeat it from memory.", "Tap or press Space to start");
  kit.start();
})();
