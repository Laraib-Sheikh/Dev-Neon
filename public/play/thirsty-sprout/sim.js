// The rules of Thirsty Sprout, without any drawing. The level checker uses this file too.
(() => {
  "use strict";
  const W = 340, H = 440, DROPS = 70, EVERY = 8;

  // level: tap [x, y], pot [x, y] (middle of the top edge), need (drops), ink (longest line),
  // walls [[ax, ay, bx, by], ...], hot [[x, y, r], ...] stones that turn water to steam
  globalThis.SproutSim = function SproutSim(level) {
    const line = Drops.line, [px, py] = level.pot;
    const lines = [
      line(px - 34, py, px - 27, py + 56, 3), line(px - 27, py + 56, px + 27, py + 56, 3), line(px + 27, py + 56, px + 34, py, 3),
      ...level.walls.map((w) => line(...w, 5, { wall: true })),
      ...level.hot.map(([x, y, r]) => line(x, y, x, y, r, { hot: true })),
    ];
    const world = Drops.create(lines);
    const sim = { W, H, world, lines, state: "play", steps: 0, sent: 0, filled: 0, events: [], need: level.need };

    // points: the line the player drew, as [x, y] pairs
    sim.draw = (points) => {
      for (let i = 1; i < points.length; i++) lines.push(line(...points[i - 1], ...points[i], 3, { ink: true }));
    };
    const hit = (b, l) => { if (l.hot && !b.gone) { b.gone = true; sim.events.push(["steam", b.x, b.y]); } };
    sim.step = () => {
      if (sim.steps % EVERY === 0 && sim.sent < DROPS) {
        // A tiny left and right wobble keeps the stream natural, and is always the same.
        world.add({ x: level.tap[0] + ((sim.sent * 7) % 5) - 2, y: level.tap[1], vy: 330, r: 5, kind: "water" });
        sim.sent++;
      }
      sim.steps++;
      world.step(null, hit);
      let n = 0;
      for (const b of world.balls) {
        if (b.y > H + 20 || b.x < -20 || b.x > W + 20) b.gone = true;
        else if (b.y > py + 2 && b.y < py + 56 && b.x > px - 32 && b.x < px + 32) n++;
      }
      sim.filled = n;
      if (sim.state !== "play") return;
      if (n >= level.need) sim.full = (sim.full || 0) + 1; else sim.full = 0;
      if (sim.full > 50) sim.state = "won";
      else if (sim.sent >= DROPS) {
        sim.quiet = world.speed() < 20 ? (sim.quiet || 0) + 1 : 0;
        if (sim.quiet > 90 || sim.steps > 2600) sim.state = "dry";
      }
    };
    return sim;
  };
})();
