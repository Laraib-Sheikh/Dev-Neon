// Apex Loop — a top-down time attack by Dev Neon.
// The car accelerates by itself. Steer through the gates to win back time.
(() => {
  "use strict";

  const POINTS = 480; // samples around the track
  const GATES = 8;
  const ROAD = 64; // half the road's width
  const START_TIME = 9, MAX_TIME = 12;

  let state = "ready", track, path, car, steer = 0, held = 0, score, time, gate, marks;

  const kit = Arcade({
    id: "apex-loop",
    label: "Apex Loop racing game. Steer with the left and right arrow keys, or hold the left or right side of the screen.",
    update, draw, press, move, release, key,
  });

  // A loop whose distance from the centre varies, so it can never cross itself.
  function buildTrack() {
    let radii = Array.from({ length: 11 }, () => 430 + Math.random() * 420);
    radii = radii.map((r, i) => r * 0.6 + (radii.at(i - 1) + radii[(i + 1) % radii.length]) * 0.2);
    const knots = radii.map((r, i) => { const a = (i / radii.length) * kit.TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const n = knots.length, dense = [];
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => knots[(i + d + n) % n]);
      for (let s = 0; s < 80; s++) {
        const t = s / 80; // Catmull-Rom curve through the knots
        dense.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)));
      }
    }
    // Resample evenly, so gates and progress are spaced by distance.
    const lengths = [0];
    for (let i = 1; i <= dense.length; i++) {
      const a = dense[i - 1], b = dense[i % dense.length];
      lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = lengths[dense.length];
    track = [];
    for (let i = 0, j = 0; i < POINTS; i++) {
      const want = (i / POINTS) * total;
      while (lengths[j + 1] < want) j++;
      track.push(dense[j % dense.length]);
    }
    path = new Path2D();
    track.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
  }

  const direction = (i) => {
    const a = track[(i - 3 + POINTS) % POINTS], b = track[(i + 3) % POINTS];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const gateIndex = (g) => ((g + 1) * (POINTS / GATES)) % POINTS;

  function reset() {
    buildTrack();
    const heading = direction(0);
    car = { x: track[0][0], y: track[0][1], heading, vx: 0, vy: 0, at: 0, off: false };
    score = 0; time = START_TIME; gate = 0; marks = [];
    status();
  }

  const status = () => kit.hud(score, `${Math.max(time, 0).toFixed(1)}s left · best ${kit.best}`);

  function press(x) {
    if (state === "play") {
      if (x !== undefined) steer = x < kit.W / 2 ? -1 : 1;
      return;
    }
    if (state === "over") {
      if (!kit.canRestart()) return;
      reset();
    }
    state = "play";
    kit.hide();
    kit.tone(220, 0.3, "sawtooth", 0.05, 440);
  }
  function move(x, _y, down) { if (down && state === "play") steer = x < kit.W / 2 ? -1 : 1; }
  function release() { steer = 0; }
  function key(code, down) {
    const dir = code === "ArrowLeft" ? -1 : code === "ArrowRight" ? 1 : 0;
    if (!code) held = 0;
    else if (dir && down) held = dir;
    else if (dir && held === dir) held = 0;
  }

  function update(dt) {
    if (state !== "play") return;
    time -= dt;

    // Find the nearest road point close to the last one.
    let best = Infinity, near = car.at;
    for (let d = -14; d <= 26; d++) {
      const i = (car.at + d + POINTS) % POINTS;
      const gap = Math.hypot(track[i][0] - car.x, track[i][1] - car.y);
      if (gap < best) { best = gap; near = i; }
    }
    car.at = near;
    car.off = best > ROAD;

    const lap = Math.floor(score / GATES);
    const top = car.off ? 130 : Math.min(330 + lap * 12, 410);
    const speed = Math.hypot(car.vx, car.vy);
    car.heading += (steer || held) * 3 * Math.min(speed / 150, 1) * dt;
    const next = speed + Math.sign(top - speed) * Math.min(Math.abs(top - speed), (speed > top ? 520 : 260) * dt);
    // Tyres pull the car towards where it points; the delay is the drift.
    const grip = 1 - Math.exp(-6 * dt);
    const dx = car.vx + (Math.cos(car.heading) * next - car.vx) * grip;
    const dy = car.vy + (Math.sin(car.heading) * next - car.vy) * grip;
    const size = Math.hypot(dx, dy) || 1;
    const keep = Math.max(size, Math.min(next, speed + 260 * dt) * 0.97);
    car.vx = (dx / size) * keep;
    car.vy = (dy / size) * keep;
    car.x += car.vx * dt;
    car.y += car.vy * dt;

    const slide = Math.abs(Math.sin(Math.atan2(car.vy, car.vx) - car.heading));
    if (slide > 0.2 && speed > 160) {
      marks.push([car.x, car.y]);
      if (marks.length > 260) marks.shift();
    }

    const target = track[gateIndex(gate)];
    if (Math.hypot(target[0] - car.x, target[1] - car.y) < ROAD + 14) {
      gate = (gate + 1) % GATES;
      score++;
      time = Math.min(MAX_TIME, time + Math.max(0.9, 2.3 - score * 0.025));
      kit.tone(score % GATES ? 560 : 740, 0.14, "sine", 0.1, 840);
      if (score % GATES === 0) kit.label(kit.W / 2, kit.H * 0.36, `Lap ${score / GATES} complete`);
    }
    status();
    if (time <= 0) {
      state = "over";
      kit.end(score, "Out of time. Stay on the road: grass slows you down.");
    }
  }

  function draw(ctx) {
    ctx.save();
    ctx.translate(kit.W / 2 - car.x - car.vx * 0.28, kit.H * 0.52 - car.y - car.vy * 0.28);

    // Ground dots make speed visible away from the road.
    ctx.fillStyle = "rgba(255,138,76,0.2)";
    const gap = 70, left = car.x + car.vx * 0.28 - kit.W / 2, top = car.y + car.vy * 0.28 - kit.H * 0.52;
    for (let y = Math.floor(top / gap) * gap; y < top + kit.H; y += gap)
      for (let x = Math.floor(left / gap) * gap; x < left + kit.W; x += gap) ctx.fillRect(x, y, 3, 3);

    ctx.lineJoin = "round";
    for (const [width, color] of [[ROAD * 2 + 10, kit.rust], [ROAD * 2, "#1b2a26"]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(path);
    }
    ctx.setLineDash([22, 30]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(250,250,247,0.22)";
    ctx.stroke(path);
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(0,0,0,0.5)";
    for (const [x, y] of marks) ctx.fillRect(x - 3, y - 3, 6, 6);

    for (let k = 1; k >= 0; k--) {
      const i = gateIndex((gate + k) % GATES), a = direction(i) + Math.PI / 2;
      const [x, y] = track[i], cx = Math.cos(a) * ROAD, cy = Math.sin(a) * ROAD;
      ctx.globalAlpha = k ? 0.35 : 1;
      ctx.lineWidth = 7;
      ctx.strokeStyle = kit.neon;
      ctx.beginPath();
      ctx.moveTo(x - cx, y - cy);
      ctx.lineTo(x + cx, y + cy);
      ctx.stroke();
      ctx.fillStyle = kit.paper;
      for (const s of [-1, 1]) { kit.circle(x + cx * s, y + cy * s, 8); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    ctx.translate(car.x, car.y);
    // Arrow ahead of the car shows which way the road turns next.
    const ahead = track[(car.at + 26) % POINTS];
    ctx.save();
    ctx.rotate(Math.atan2(ahead[1] - car.y, ahead[0] - car.x));
    ctx.fillStyle = "rgba(59,227,180,0.85)";
    ctx.beginPath();
    ctx.moveTo(58, 0); ctx.lineTo(44, -9); ctx.lineTo(44, 9);
    ctx.fill();
    ctx.restore();

    ctx.rotate(car.heading);
    ctx.fillStyle = "#050a08";
    for (const [x, y] of [[-12, -12], [7, -12], [-12, 8], [7, 8]]) ctx.fillRect(x, y, 8, 4);
    ctx.fillStyle = car.off ? "#b9c7c1" : kit.paper;
    ctx.beginPath();
    ctx.roundRect(-17, -9, 34, 18, 6);
    ctx.fill();
    ctx.fillStyle = kit.rust;
    ctx.fillRect(-15, -3, 30, 6);
    ctx.fillStyle = "#12211c";
    ctx.beginPath();
    ctx.roundRect(-3, -7, 10, 14, 3);
    ctx.fill();
    ctx.restore();

    // Time bar along the top edge.
    ctx.fillStyle = time < 3 ? kit.rust : kit.neon;
    ctx.fillRect(0, 0, kit.W * Math.max(0, Math.min(time / MAX_TIME, 1)), 5);
  }

  reset();
  kit.show("Apex Loop", "Hold the left or right side to steer, or use the arrow keys. Gates add time.", "Tap or press Space to start");
  kit.start();
})();
