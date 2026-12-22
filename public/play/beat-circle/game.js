// Beat Circle — a rhythm game by Dev Neon.
// Tap each note as the line passes it. Finished rings keep playing, so you build a song.
(() => {
  "use strict";

  const STEPS = 16;
  const LIVES = 5;
  const VIOLET = "#c9a2ff";
  const KEEP = 3; // finished rings that keep playing
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  const VOICES = [
    { name: "Drum", color: "#ff8a4c", play: () => kit.tone(150, 0.2, "sine", 0.3, 45) },
    { name: "Bass", color: "#5cd6f0", play: (n) => kit.tone(131 * 2 ** (SCALE[n % 5] / 12), 0.3, "triangle", 0.2) },
    { name: "Keys", color: "#c9a2ff", play: (n) => kit.tone(262 * 2 ** (SCALE[n] / 12), 0.35, "sine", 0.13) },
    { name: "Bells", color: "#ffd45c", play: (n) => kit.tone(523 * 2 ** (SCALE[n] / 12), 0.25, "triangle", 0.07) },
  ];

  let state = "ready", pos = 0, layers, base, round, score, lives, missed, pulse = 0, hurt = 0;

  const kit = Arcade({
    id: "beat-circle",
    label: "Beat Circle rhythm game. Tap or press Space when the turning line reaches a note.",
    update, draw, press, key,
  });

  const speed = () => STEPS / Math.max(2.2, 4 - round * 0.1); // steps per second
  // How early or late a tap may be, in steps. Gets stricter: 0.13 s down to 0.08 s.
  const reachOf = () => Math.max(0.08, 0.13 - round * 0.003) * speed();
  const current = () => layers[layers.length - 1];
  const listening = () => pos < base + STEPS;

  // A ring first plays by itself for one turn. After that the player taps it.
  function addLayer() {
    const count = Math.min(3 + Math.floor(round / 2), 7), gap = count < 5 ? 3 : 2, steps = [];
    while (steps.length < count) {
      const s = Math.floor(Math.random() * STEPS);
      if (steps.every((o) => Math.min((s - o + STEPS) % STEPS, (o - s + STEPS) % STEPS) >= gap)) steps.push(s);
      else if (Math.random() < 0.02) steps.length = 0; // no room left: try again
    }
    base = Math.ceil(pos / STEPS) * STEPS;
    layers.push({
      voice: VOICES[round % VOICES.length],
      done: false,
      notes: steps.sort((a, b) => a - b).map((step) => ({ step, pitch: Math.floor(Math.random() * SCALE.length), lit: false, due: base + STEPS + step, flash: 0 })),
    });
    if (layers.length > KEEP + 1) layers.shift();
    missed = false;
  }

  const status = () => kit.hud(score, `Ring ${round + 1} · ${lives} ${lives === 1 ? "life" : "lives"} · best ${kit.best}`);

  function reset() {
    pos = 0; round = 0; score = 0; lives = LIVES; layers = [];
    addLayer();
    status();
  }

  function press() {
    if (state !== "play") {
      reset();
      state = "play";
      return kit.hide();
    }
    if (listening() && pos < base + STEPS - reachOf()) return; // taps while listening are free
    const layer = current(), reach = reachOf();
    if (layer.done) return;
    let best = null;
    for (const n of layer.notes) if (!n.lit && Math.abs(n.due - pos) <= reach && (!best || Math.abs(n.due - pos) < Math.abs(best.due - pos))) best = n;
    if (!best) {
      // Tapping along with a note that is already lit is fine.
      const at = pos % STEPS;
      if (layer.notes.some((n) => n.lit && Math.min((at - n.step + STEPS) % STEPS, (n.step - at + STEPS) % STEPS) <= reach)) return;
      return miss("Off beat");
    }
    best.lit = true;
    best.flash = 1;
    score++;
    layer.voice.play(best.pitch);
    kit.burst(...place(layer, best.step), layer.voice.color, 10);
    if (layer.notes.every((n) => n.lit)) {
      layer.done = true;
      round++;
      if (!missed) {
        score += 2;
        lives = Math.min(LIVES, lives + 1);
        kit.label(kit.W / 2, middle()[1] - radius() - 22, "Perfect ring +2");
      }
      addLayer();
    }
    status();
  }

  function key(code, down) { if (down && code === "ArrowUp") press(); }

  function miss(text) {
    lives--;
    missed = true;
    hurt = 1;
    kit.tone(160, 0.2, "sawtooth", 0.06, 80);
    kit.label(kit.W / 2, middle()[1] - radius() - 22, text);
    status();
    if (lives > 0) return;
    state = "over";
    kit.end(score, `You built ${round} ${round === 1 ? "ring" : "rings"}. Tap when the line touches a note.`);
  }

  const middle = () => [kit.W / 2, kit.H * 0.5];
  const radius = () => Math.min(kit.W * 0.5 - 30, kit.H * 0.5 - 110 * Math.min(kit.px, 1), 200);
  const ring = (layer) => radius() * (1 - (layers.length - 1 - layers.indexOf(layer)) * 0.22);
  function place(layer, step) {
    const a = (step / STEPS) * kit.TAU - Math.PI / 2, r = ring(layer), [x, y] = middle();
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  }

  function update(dt) {
    pulse = Math.max(0, pulse - dt * 4);
    hurt = Math.max(0, hurt - dt * 3);
    for (const l of layers) for (const n of l.notes) n.flash = Math.max(0, n.flash - dt * 3);
    if (state !== "play") return;
    const before = pos;
    pos += speed() * dt;
    for (let s = Math.floor(before) + 1; s <= Math.floor(pos); s++) step(s);
    const reach = reachOf();
    for (const n of current().notes) if (!n.lit && pos > n.due + reach) {
      n.due += STEPS;
      miss("Missed");
      if (state !== "play") return;
    }
  }

  // Plays everything that sounds on this step.
  function step(s) {
    const at = s % STEPS;
    if (at % 4 === 0) { pulse = 1; kit.tone(at ? 1200 : 1600, 0.03, "square", 0.018); }
    for (const l of layers) {
      const intro = l === current() && s >= base && s < base + STEPS;
      for (const n of l.notes) if (n.step === at && (l.done || intro)) { n.flash = 1; l.voice.play(n.pitch); }
    }
  }

  function draw(ctx) {
    const [x, y] = middle(), now = current(), r = radius();
    kit.glow(x, y, r * 0.45, hurt > 0 ? "255,138,76" : "201,162,255", 0.18 + pulse * 0.14 + hurt * 0.3);

    for (const l of layers) {
      const active = l === now, lr = ring(l);
      ctx.globalAlpha = active ? 1 : 0.55;
      ctx.lineWidth = active ? 4 : 2;
      ctx.strokeStyle = active ? "rgba(250,250,247,0.28)" : l.voice.color;
      kit.circle(x, y, lr);
      ctx.stroke();
      for (const n of l.notes) {
        const [nx, ny] = place(l, n.step);
        if (n.flash > 0) kit.glow(nx, ny, 34, "250,250,247", n.flash * 0.5);
        kit.circle(nx, ny, (active ? 13 : 6) + n.flash * 4);
        ctx.fillStyle = active && !n.lit ? "#1a1228" : l.voice.color;
        ctx.fill();
        if (active) { ctx.lineWidth = 4; ctx.strokeStyle = l.voice.color; ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1;

    const a = (pos / STEPS) * kit.TAU - Math.PI / 2, wait = state === "play" && listening();
    ctx.strokeStyle = wait ? "rgba(250,250,247,0.45)" : kit.paper;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24);
    ctx.lineTo(x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18));
    ctx.stroke();

    if (state !== "play") return;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = wait ? kit.paper : now.voice.color;
    ctx.font = "600 17px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText(wait ? "Listen" : "Tap", x, y - 8);
    ctx.font = "600 12px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillStyle = "rgba(250,250,247,0.7)";
    ctx.fillText(now.voice.name, x, y + 13);
  }

  reset();
  kit.show("Beat Circle", "Listen once, then tap each note as the line reaches it. Turn your sound on.", "Tap or press Space to start");
  kit.start();
})();
