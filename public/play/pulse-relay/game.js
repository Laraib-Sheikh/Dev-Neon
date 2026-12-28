// Pulse Relay — an original one-button arcade game by Dev Neon.
// The signal orbits a node. Launch it along the tangent to reach the next node
// before the current one runs out of power.
(() => {
  "use strict";

  const NEON = "#3be3b4";
  const RUST = "#ff8a4c";
  const PAPER = "#fafaf7";
  const BEST_KEY = "pulse-relay:best";
  const MUTE_KEY = "pulse-relay:muted";
  const TAU = Math.PI * 2;

  // Difficulty: every value eases from `start` to `end` over the first 40 points.
  const TUNING = {
    ring: { start: 52, end: 34 }, // node radius
    spin: { start: 2.5, end: 4 }, // orbit speed, rad/s
    power: { start: 6.5, end: 3.2 }, // seconds before a node dies
  };
  const FLY_SPEED = 560;
  const SIDE_LIMIT = 260; // how far off-centre the signal can drift
  const GUIDE_UNTIL = 8; // the aiming guide fades out by this score

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const ui = Object.fromEntries(
    ["score", "best", "mute", "message", "title", "detail", "action"].map((id) => [id, document.getElementById(id)])
  );
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Storage can throw in private windows or when site data is blocked.
  const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* play on without saving */ } };

  let W = 400, H = 640, scale = 1, dpr = 1;
  let state = "ready"; // ready | orbit | fly | over
  let nodes, pulse, trail, sparks, labels, score, streak, camY, clock, overAt;
  let best = Number(load(BEST_KEY)) || 0;
  let muted = load(MUTE_KEY) === "1";

  /* ---------- sound ---------- */
  let audio;
  function tone(freq, length, type = "sine", volume = 0.12, slideTo = freq) {
    if (muted) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio = audio || new Audio();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  /* ---------- world ---------- */
  const tuned = (key) => {
    const { start, end } = TUNING[key];
    return start + (end - start) * Math.min(score / 40, 1);
  };

  function addNode() {
    const last = nodes[nodes.length - 1];
    // Always place the next node to a clearly different side, but within reach.
    const x = Math.max(-130, Math.min(130, last.x + (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 110)));
    const moves = score >= 12 && Math.random() < 0.45;
    nodes.push({
      baseX: x, x, y: last.y - (165 + Math.random() * 45), r: tuned("ring"),
      sway: moves ? 22 + Math.random() * 18 : 0, phase: Math.random() * TAU, power: 1,
    });
  }

  function reset() {
    score = 0; streak = 0; clock = 0;
    nodes = [{ baseX: 0, x: 0, y: 0, r: TUNING.ring.start, sway: 0, phase: 0, power: 1 }];
    while (nodes.length < 4) addNode();
    pulse = { x: 0, y: 0, angle: Math.PI * 0.5, dir: 1, vx: 0, vy: 0, flown: 0 };
    trail = []; sparks = []; labels = [];
    camY = 0;
    state = "ready";
    placeOnOrbit();
    ui.score.textContent = "0";
    ui.best.textContent = `Best ${best}`;
  }

  function placeOnOrbit() {
    const n = nodes[0];
    pulse.x = n.x + Math.cos(pulse.angle) * n.r;
    pulse.y = n.y + Math.sin(pulse.angle) * n.r;
  }

  const tangent = () => ({
    x: -Math.sin(pulse.angle) * pulse.dir,
    y: Math.cos(pulse.angle) * pulse.dir,
  });

  function burst(x, y, color, count) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, v = 50 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
    }
  }

  function showMessage(title, detail, action) {
    ui.title.textContent = title;
    ui.detail.textContent = detail;
    ui.action.textContent = action;
    ui.message.hidden = false;
  }

  function press() {
    if (state === "over") {
      // Short pause so a late tap does not skip the result.
      if (performance.now() - overAt > 450) {
        window.GameAds.between("pulse-relay", () => {
          reset();
          showMessage("Pulse Relay", "Release the signal when the dotted line points at the next node.", "Tap or press Space to launch");
        });
      }
      return;
    }
    if (state === "fly") return;
    ui.message.hidden = true;
    const t = tangent();
    pulse.vx = t.x * FLY_SPEED;
    pulse.vy = t.y * FLY_SPEED;
    pulse.flown = 0;
    state = "fly";
    tone(320, 0.14, "triangle", 0.1, 640);
  }

  function capture(index) {
    const n = nodes[index];
    const dx = pulse.x - n.x, dy = pulse.y - n.y;
    // Cross product: which way round we enter, and how close to dead-centre we aimed.
    const cross = dx * pulse.vy - dy * pulse.vx;
    const direct = Math.abs(cross) / FLY_SPEED < n.r * 0.35;
    pulse.dir = cross >= 0 ? 1 : -1;
    pulse.angle = Math.atan2(dy, dx);

    streak = direct ? streak + 1 : 0;
    const points = index + Math.min(streak, 3);
    score += points;
    ui.score.textContent = score;

    if (index > 1) labels.push({ x: n.x, y: n.y - n.r - 16, text: `Node skipped +${points}`, life: 1 });
    else if (direct) labels.push({ x: n.x, y: n.y - n.r - 16, text: `Direct hit +${points}`, life: 1 });

    nodes.splice(0, index);
    while (nodes.length < 4) addNode();
    placeOnOrbit();
    burst(pulse.x, pulse.y, direct ? RUST : NEON, direct ? 18 : 9);
    state = "orbit";
    const note = 440 * Math.pow(2, [0, 3, 5, 7][Math.min(streak, 3)] / 12);
    tone(note, 0.18, "sine", 0.14);
  }

  function gameOver(reason) {
    state = "over";
    overAt = performance.now();
    const record = score > best;
    if (record) { best = score; save(BEST_KEY, String(best)); }
    parent.postMessage({ type: "devneon:score", score: score }, location.origin); // for the high score board
    ui.best.textContent = `Best ${best}`;
    burst(pulse.x, pulse.y, RUST, 30);
    tone(240, 0.45, "sawtooth", 0.07, 60);
    showMessage(record ? `New best: ${score}` : `Score: ${score}`, reason, "Tap or press Space to play again");
  }

  /* ---------- update ---------- */
  function update(dt) {
    clock += dt;
    for (const n of nodes) n.x = n.baseX + (n.sway ? Math.sin(clock * 1.3 + n.phase) * n.sway : 0);

    if (state === "ready" || state === "orbit") {
      pulse.angle += pulse.dir * tuned("spin") * dt;
      placeOnOrbit();
      if (state === "orbit") {
        nodes[0].power -= dt / tuned("power");
        if (nodes[0].power <= 0) gameOver("The node ran out of power. Launch before its ring empties.");
      }
    } else if (state === "fly") {
      pulse.x += pulse.vx * dt;
      pulse.y += pulse.vy * dt;
      pulse.flown += dt;
      const hit = nodes.findIndex((n, i) => i > 0 && Math.hypot(pulse.x - n.x, pulse.y - n.y) <= n.r);
      if (hit > 0) capture(hit);
      else if (Math.abs(pulse.x) > SIDE_LIMIT || pulse.y > camY + H * 0.42 || pulse.flown > 1.3) {
        gameOver("Signal lost. Wait for the next node to line up, then launch.");
      }
    }

    if (state !== "over") {
      trail.push({ x: pulse.x, y: pulse.y });
      if (trail.length > 22) trail.shift();
    } else trail.shift();

    // Keep the current node in the lower part of the screen.
    camY += (nodes[0].y - camY) * Math.min(1, dt * 6);

    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.9; }
    for (const l of labels) { l.y -= 26 * dt; l.life -= dt * 1.1; }
    sparks = sparks.filter((s) => s.life > 0);
    labels = labels.filter((l) => l.life > 0);
  }

  /* ---------- draw ---------- */
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }

  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.fillStyle = "#08110e";
    ctx.fillRect(0, 0, W, H);

    // World origin: horizontally centred, current node at 58% of the height.
    ctx.translate(W / 2, H * 0.58 - camY);
    const top = camY - H * 0.58, bottom = camY + H * 0.42;

    // Dot grid, aligned to the world so movement is visible.
    ctx.fillStyle = "rgba(59,227,180,0.13)";
    const gap = 40;
    for (let y = Math.floor(top / gap) * gap; y < bottom; y += gap)
      for (let x = -Math.ceil(W / 2 / gap) * gap; x <= W / 2; x += gap) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);

    // Links between upcoming nodes.
    ctx.strokeStyle = "rgba(59,227,180,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    nodes.forEach((n, i) => (i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y)));
    ctx.stroke();

    nodes.forEach((n, i) => {
      const current = i === 0, next = i === 1;
      ctx.globalAlpha = current || next ? 1 : 0.4;
      circle(n.x, n.y, n.r);
      ctx.fillStyle = next ? "rgba(59,227,180,0.09)" : "rgba(59,227,180,0.03)";
      ctx.fill();
      ctx.lineWidth = next ? 2 : 1.5;
      ctx.strokeStyle = next ? NEON : "rgba(59,227,180,0.3)";
      ctx.stroke();
      if (current) {
        // Remaining power, as an arc that empties.
        const low = n.power < 0.35;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r - 9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(n.power, 0));
        ctx.lineWidth = 4;
        ctx.strokeStyle = low ? RUST : NEON;
        ctx.stroke();
      }
      circle(n.x, n.y, 5);
      ctx.fillStyle = current ? PAPER : NEON;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // Aiming guide for new players.
    const guide = 1 - score / GUIDE_UNTIL;
    if ((state === "ready" || state === "orbit") && guide > 0) {
      const t = tangent();
      ctx.setLineDash([3, 9]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = `rgba(250,250,247,${0.65 * guide})`;
      ctx.beginPath();
      ctx.moveTo(pulse.x + t.x * 14, pulse.y + t.y * 14);
      ctx.lineTo(pulse.x + t.x * 190, pulse.y + t.y * 190);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const hot = streak > 0 ? RUST : NEON;
    ctx.lineCap = "round";
    for (let i = 1; i < trail.length; i++) {
      ctx.globalAlpha = (i / trail.length) * 0.75;
      ctx.strokeStyle = hot;
      ctx.lineWidth = (i / trail.length) * 7;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    ctx.globalAlpha = 1;

    if (state !== "over") {
      const glow = ctx.createRadialGradient(pulse.x, pulse.y, 0, pulse.x, pulse.y, 24);
      glow.addColorStop(0, streak > 0 ? "rgba(255,138,76,0.6)" : "rgba(59,227,180,0.6)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      circle(pulse.x, pulse.y, 24);
      ctx.fill();
      ctx.fillStyle = PAPER;
      circle(pulse.x, pulse.y, 6);
      ctx.fill();
    }

    for (const s of sparks) {
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    }
    ctx.font = "600 14px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = PAPER;
    for (const l of labels) { ctx.globalAlpha = Math.min(1, l.life * 2); ctx.fillText(l.text, l.x, l.y); }
    ctx.globalAlpha = 1;
  }

  /* ---------- setup ---------- */
  function resize() {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    // At least 380 x 640 world units are always visible.
    scale = Math.min(h / 640, w / 380);
    W = w / scale;
    H = h / scale;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function setMuted(value) {
    muted = value;
    window.GameAds.sound(!muted);
    save(MUTE_KEY, muted ? "1" : "0");
    ui.mute.textContent = muted ? "Sound off" : "Sound on";
    ui.mute.setAttribute("aria-pressed", String(muted));
  }

  canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); window.focus(); press(); });
  ui.mute.addEventListener("click", () => { setMuted(!muted); ui.mute.blur(); });
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
    if (e.target === ui.mute) return; // let Space and Enter work the button
    if (["Space", "Enter", "ArrowUp"].includes(e.code)) {
      e.preventDefault(); // stop the page from scrolling
      if (!e.repeat) press();
    }
  });
  window.addEventListener("resize", resize);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); // also stops jumps after a tab switch
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  setMuted(muted);
  resize();
  reset();
  requestAnimationFrame(frame);
})();
