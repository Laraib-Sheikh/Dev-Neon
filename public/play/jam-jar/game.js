// Jam Jar — drop fruit in a jar, join equal ones and do not let it overflow. By Dev Neon.
(() => {
  "use strict";
  const { WIDTH, HEIGHT, RADII } = Jar, BIGGEST = RADII.length - 1;
  const WAIT = 0.5, CHAIN = 0.9, JAM = 100; // seconds between drops, seconds to chain, points for a jar of jam

  let state = "ready", jar, score = 0, now = 0, next = 0, aim = 0, wait = 0, held = false, shakes = 0, chain = 0, chainLeft = 0, wobble = 0, clock = 0, drops = 0;
  const keys = {};

  const kit = Arcade({
    id: "jam-jar",
    label: "Jam Jar fruit game. Move with the mouse, a finger or the left and right arrow keys, and drop with Space. Arrow up shakes the jar.",
    labelColor: "#6b2f2a", // white does not show on the light wall
    store: Cloud("jam-jar"), // the best score and the sound setting live in the site's database
    update, draw, press, move, release, key,
  });
  const pick = () => Math.floor(Math.random() * 5);
  // The jar stands on the shelf. Tall screens leave room under it for the list of fruits.
  const spare = () => Math.min(70, Math.max(0, (kit.H - 640) / 2));
  const place = () => ({ x: kit.W / 2, y: kit.H - 30 - spare() });
  const hold = (x) => { const most = WIDTH / 2 - RADII[now]; aim = Math.max(-most, Math.min(most, x)); };
  const button = () => ({ x: kit.W - 118 * kit.px, y: 66 * kit.px, w: 100 * kit.px, h: 40 * kit.px });

  function start() {
    jar = Jar.create(joined);
    score = chain = wait = drops = 0; shakes = 2; now = pick(); next = pick(); held = false; aim = 0;
    state = "play";
    kit.hide();
    kit.hud(0);
  }

  function joined(x, y, kind) {
    chain = chainLeft > 0 ? chain + 1 : 1; chainLeft = CHAIN;
    const jam = kind === BIGGEST, gain = (jam ? JAM : ((kind + 1) * (kind + 2)) / 2) + (chain - 1) * 2, at = place();
    score += gain;
    kit.hud(score);
    kit.burst(at.x + x, at.y + y, Fruit.KINDS[kind].color, 8 + kind * 2);
    kit.label(at.x + x, at.y + y - 12, jam ? `A jar of jam! +${gain}` : chain > 1 ? `+${gain}  x${chain}` : `+${gain}`);
    const note = 300 * 2 ** (Math.min(chain - 1 + kind, 16) / 12);
    kit.tone(note, 0.16, "triangle", 0.12, note * 1.5);
    if (jam || kind + 1 >= BIGGEST - 1) {
      shakes++;
      Cozy.chime(kit, [523, 659, 784, 1046]);
      if (!jam) kit.label(at.x, at.y - HEIGHT - 40, "+1 shake");
    }
  }

  function drop() {
    if (state !== "play" || wait > 0) return;
    jar.add(now, aim, -HEIGHT - RADII[now] - 14, { vy: 120, a: (Math.random() - 0.5) * 0.4 });
    kit.tone(260, 0.09, "sine", 0.09, 150);
    now = next; next = pick(); wait = WAIT; drops++;
    hold(aim);
  }

  function shake() {
    if (state !== "play" || shakes < 1 || !jar.fruit.length) return;
    shakes--; wobble = 0.5;
    jar.shake();
    kit.tone(110, 0.3, "sawtooth", 0.07, 70);
  }

  // A finger drops the fruit when it lifts, so there is time to aim. Space drops at once.
  function press(x, y) {
    if (state !== "play") return start();
    if (x === undefined) return drop();
    const b = button();
    if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return shake();
    held = true;
    hold(x - place().x);
  }
  function move(x) { if (state === "play") hold(x - place().x); }
  function release() { if (held) { held = false; drop(); } }
  function key(code, down) {
    if (!code) { for (const k in keys) keys[k] = false; return; }
    if (code === "ArrowUp" && down && !keys[code]) shake();
    keys[code] = down;
  }

  function update(dt) {
    clock += dt; wait -= dt; chainLeft -= dt; wobble = Math.max(0, wobble - dt);
    if (state !== "play") return;
    const turn = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (turn) hold(aim + turn * 270 * dt);
    jar.update(dt);
    if (jar.danger() >= 1) { state = "over"; held = false; kit.end(score, `The jar is too full. You dropped ${drops} fruits.`); }
  }

  function draw(ctx) {
    const at = place(), px = kit.px, danger = jar.danger(), low = jar.fruit.reduce((m, b) => (b.age > 1 ? Math.min(m, b.y - b.r) : m), 0) < -HEIGHT + 60;
    Fruit.room(ctx, kit.W, kit.H, at.y + 9);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.sin(wobble * 50) * wobble * 0.03);
    Fruit.jarBack(ctx, 0, 0, WIDTH, HEIGHT);
    if (low || danger) {
      ctx.strokeStyle = danger ? (Math.floor(clock * 6) % 2 ? "#e0303a" : "#e0303a66") : "#e0303a66";
      ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.beginPath(); ctx.moveTo(-WIDTH / 2, -HEIGHT); ctx.lineTo(WIDTH / 2, -HEIGHT); ctx.stroke(); ctx.setLineDash([]);
    }
    if (state === "play") {
      const r = RADII[now], y = -HEIGHT - r - 14;
      ctx.fillStyle = "#6b2f2a22"; ctx.fillRect(aim - 1.5, y + r, 3, -y - r);
      if (wait <= 0) Fruit.draw(ctx, now, aim, y, r); else Fruit.draw(ctx, now, aim, y, r * Math.max(0.05, 1 - wait / WAIT));
    }
    for (const b of jar.fruit) Fruit.draw(ctx, b.kind, b.x, b.y, b.r, b.a, b.high > 0 || state === "over" ? 1 : b.r < RADII[b.kind] ? 2 : 0);
    Fruit.jarFront(ctx, 0, 0, WIDTH, HEIGHT);
    ctx.restore();

    // What comes next
    ctx.fillStyle = "#6b2f2a"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = `700 ${14 * px}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.fillText("Next", kit.W / 2, 28 * px);
    Fruit.draw(ctx, next, kit.W / 2, 56 * px, (10 + next * 2.2) * px);

    const b = button();
    ctx.globalAlpha = shakes ? 1 : 0.45;
    ctx.fillStyle = "#6b2f2a"; Fruit.box(ctx, b.x, b.y, b.w, b.h, b.h / 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(`Shake  ${shakes}`, b.x + b.w / 2, b.y + b.h / 2);
    ctx.globalAlpha = 1;

    // The order of the fruits: beside the jar on wide screens, under it on tall ones
    if (kit.W > 640) RADII.forEach((_, i) => {
      const y = at.y - 24 - i * 38;
      Fruit.draw(ctx, i, at.x + WIDTH / 2 + 60, y, 9 + i * 0.9);
      ctx.fillStyle = "#6b2f2a"; ctx.textAlign = "left"; ctx.font = '700 13px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(Fruit.KINDS[i].name, at.x + WIDTH / 2 + 86, y);
    });
    else if (spare() > 25) RADII.forEach((_, i) => Fruit.draw(ctx, i, at.x + (i - 4.5) * 33, at.y + 22 + (kit.H - at.y - 22) / 2, 8 + i * 0.7));
  }

  start();
  state = "ready";
  [[8, -60, -90], [6, 76, -54], [4, 100, -145], [3, 20, -190]].forEach(([k, x, y]) => jar.add(k, x, y));
  kit.hud(0);
  kit.show("Jam Jar", "Drop fruit into the jar. Two of the same join into a bigger one. Do not let the jar overflow.", "Tap to start");
  kit.start();
})();
