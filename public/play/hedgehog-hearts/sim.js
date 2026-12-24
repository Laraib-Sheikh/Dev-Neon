// The rules of Hedgehog Hearts, without any drawing. The level checker uses this file too.
(() => {
  "use strict";
  const CW = 104, CH = 92; // one chamber
  const WALL = 4, PIN = 4;

  // A level is text, one group per floor, top to bottom, then the burrow at the bottom.
  // Each floor has three chambers of three letters: what is inside, the floor, the right side.
  //   inside: . empty, w water, e embers, b boulder, h hedgehog
  //   floor:  p pin, x solid, o open, l slopes left, r slopes right
  //   side:   x wall, p pin, o open
  // The burrow letter says where the second hedgehog waits: l, c or r.
  globalThis.HeartSim = function HeartSim(text) {
    const parts = text.split(" "), rows = parts.slice(0, -1), spot = parts[parts.length - 1];
    const line = Drops.line, W = CW * 3, H = CH * rows.length + 112;
    const lines = [line(0, 0, W, 0, WALL), line(0, 0, 0, H, WALL), line(W, 0, W, H, WALL)];
    const pins = [];
    const addPin = (ax, ay, bx, by, head) => { const l = line(ax, ay, bx, by, PIN, { pin: true, head }); lines.push(l); pins.push(l); };
    const world = Drops.create(lines);
    const sim = { W, H, world, lines, pins, state: "play", steps: 0, hogs: [], events: [] };

    rows.forEach((row, r) => {
      const top = r * CH, low = top + CH;
      for (let c = 0; c < 3; c++) {
        const [inside, floor, side] = row.slice(c * 3, c * 3 + 3), x = c * CW, mid = x + CW / 2;
        if (floor === "x") lines.push(line(x, low, x + CW, low, WALL));
        if (floor === "p") addPin(x + 6, low, x + CW - 6, low, c === 2 ? 1 : 0);
        if (floor === "l") lines.push(line(x + CW, low - 30, x, low, WALL));
        if (floor === "r") lines.push(line(x, low - 30, x + CW, low, WALL));
        if (c < 2 && side === "x") lines.push(line(x + CW, top, x + CW, low, WALL));
        if (c < 2 && side === "p") addPin(x + CW, top + 6, x + CW, low - 6, 0);
        const lift = floor === "l" || floor === "r" ? 20 : 0;
        if (inside === "w" || inside === "e") {
          for (let i = 0; i < 24; i++) world.add({ x: x + 16 + (i % 6) * 14.2 + (((i / 6) | 0) % 2) * 1.5, y: low - 13 - lift - ((i / 6) | 0) * 13, r: 6.4, kind: inside === "w" ? "water" : "ember" });
        }
        if (inside === "b") world.add({ x: mid, y: low - 26 - lift, r: 19, kind: "boulder", mass: 14 });
        if (inside === "h") sim.hogs.push(world.add({ x: mid, y: low - 23 - lift, r: 17, kind: "hog", mass: 5 }));
      }
    });

    // Move a handle to the other end when it would sit on top of another one.
    const handle = (l) => (l.head ? [l.bx, l.by] : [l.ax, l.ay]);
    const clash = (l) => pins.some((o) => { const [x, y] = handle(l), [u, v] = handle(o); return o !== l && (x - u) ** 2 + (y - v) ** 2 < 400; });
    for (const l of pins) if (clash(l)) { l.head = 1 - l.head; if (clash(l)) l.head = 1 - l.head; }

    // The burrow: its floor slopes down to the waiting hedgehog.
    const at = { l: 34, c: W / 2, r: W - 34 }[spot], base = H - 8;
    lines.push(line(0, base - (at / W) * 74, at - 20, base, WALL), line(at - 20, base, at + 20, base, WALL), line(at + 20, base, W, base - ((W - at) / W) * 74, WALL));
    sim.hogs.push(world.add({ x: at, y: base - 22, r: 17, kind: "hog", mass: 5, waiting: true }));

    const cool = (e) => { e.kind = "stone"; e.wet = sim.steps; };
    const lose = (hog, why) => { if (sim.state === "play") { sim.state = why; sim.victim = hog; } };
    function pair(a, b, p, q) {
      if (a.kind === p && b.kind === q) return [a, b];
      if (b.kind === p && a.kind === q) return [b, a];
    }
    function touch(a, b) {
      let m;
      if ((m = pair(a, b, "water", "ember"))) { m[0].gone = true; cool(m[1]); sim.events.push(["steam", m[1].x, m[1].y]); }
      // Cooling spreads through a heap of embers.
      else if ((m = pair(a, b, "stone", "ember"))) { if (sim.steps - m[0].wet > 14 && sim.steps - m[0].wet < 60) { cool(m[1]); sim.events.push(["steam", m[1].x, m[1].y]); } }
      else if ((m = pair(a, b, "hog", "ember"))) lose(m[0], "burnt");
      else if ((m = pair(a, b, "hog", "boulder"))) { if (m[1].fall > 190 && m[1].y < m[0].y - 14) lose(m[0], "crushed"); }
      else if (a.kind === "hog" && b.kind === "hog" && sim.state === "play") sim.state = "won";
    }

    sim.step = () => { sim.steps++; world.step(touch); };
    sim.pull = (i) => {
      const pin = pins[i];
      if (!pin || pin.off || sim.state !== "play") return false;
      pin.off = true;
      sim.quiet = 0;
      return true;
    };
    // True once nothing has moved for a moment.
    sim.resting = () => {
      sim.quiet = world.speed() < 16 ? (sim.quiet || 0) + 1 : 0;
      return sim.quiet > 60;
    };
    return sim;
  };
})();
