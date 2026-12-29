// The jar and the fruit in it: round bodies that roll, stack and join. No drawing here.
// The floor is y = 0, up is negative, and x = 0 is the middle of the jar.
(() => {
  "use strict";
  const STEP = 1 / 240, GRAVITY = 1100, GRIP = 0.35, SOFT = 150;
  const RADII = [13, 18, 24, 30, 37, 45, 54, 64, 76, 90];
  const WIDTH = 300, HEIGHT = 390, LIMIT = 2; // seconds a fruit may stay above the rim

  globalThis.Jar = {
    WIDTH, HEIGHT, LIMIT, RADII,
    // joined(x, y, kind) is told about every pair that joins. kind is the one they were.
    create(joined) {
      const half = WIDTH / 2;
      let fruit = [], spare = 0;

      const add = (kind, x, y, more) => {
        const b = { kind, x, y, r: RADII[kind], vx: 0, vy: 0, a: 0, spin: 0, age: 0, high: 0, ...more };
        fruit.push(b);
        return b;
      };

      // Moves a (and b, unless it is a wall) apart along the normal, then adds grip so they roll.
      function push(a, b, nx, ny, deep) {
        const wa = 1 / (a.r * a.r), wb = b ? 1 / (b.r * b.r) : 0, sum = wa + wb;
        a.x -= nx * deep * wa / sum; a.y -= ny * deep * wa / sum;
        if (b) { b.x += nx * deep * wb / sum; b.y += ny * deep * wb / sum; }
        const tx = -ny, ty = nx;
        let slip = (a.x - a.ox) * tx + (a.y - a.oy) * ty + (a.a - a.oa) * a.r;
        if (b) slip -= (b.x - b.ox) * tx + (b.y - b.oy) * ty - (b.a - b.oa) * b.r;
        const most = deep * GRIP, fix = Math.max(-most, Math.min(most, slip / 3)) / sum;
        a.x -= tx * fix * wa; a.y -= ty * fix * wa; a.a -= (2 * fix * wa) / a.r;
        if (b) { b.x += tx * fix * wb; b.y += ty * fix * wb; b.a -= (2 * fix * wb) / b.r; }
      }

      function step() {
        for (const b of fruit) {
          b.age += STEP;
          b.r = Math.min(RADII[b.kind], b.r + STEP * 110); // a joined fruit swells up instead of popping in
          b.vy += GRAVITY * STEP;
          b.ox = b.x; b.oy = b.y; b.oa = b.a;
          b.x += b.vx * STEP; b.y += b.vy * STEP; b.a += b.spin * STEP;
          b.top = Math.max(SOFT, Math.hypot(b.vx, b.vy));
        }
        const pairs = [];
        for (let round = 0; round < 3; round++) {
          for (let i = 0; i < fruit.length; i++) for (let j = i + 1; j < fruit.length; j++) {
            const a = fruit[i], b = fruit[j], dx = b.x - a.x, dy = b.y - a.y, far = a.r + b.r, d2 = dx * dx + dy * dy;
            if (d2 > (far + 0.5) ** 2) continue;
            if (!round && a.kind === b.kind) pairs.push([a, b]);
            const d = Math.sqrt(d2) || 0.01;
            if (d < far) push(a, b, d2 ? dx / d : 0, d2 ? dy / d : 1, far - d);
          }
          for (const b of fruit) {
            if (b.y + b.r > 0) push(b, null, 0, 1, b.y + b.r);
            if (b.x + b.r > half) push(b, null, 1, 0, b.x + b.r - half);
            if (b.x - b.r < -half) push(b, null, -1, 0, b.r - half - b.x);
          }
        }
        for (const b of fruit) {
          b.vx = ((b.x - b.ox) / STEP) * 0.999; b.vy = ((b.y - b.oy) / STEP) * 0.999; b.spin = ((b.a - b.oa) / STEP) * 0.995;
          const v = Math.hypot(b.vx, b.vy); // a crowded fruit is moved aside, never fired out of the jar
          if (v > b.top) { b.vx *= b.top / v; b.vy *= b.top / v; }
          b.high = b.age > 1 && b.y - b.r < -HEIGHT ? b.high + STEP : 0;
        }
        for (const [a, b] of pairs) {
          if (a.gone || b.gone) continue;
          a.gone = b.gone = true;
          const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
          if (a.kind + 1 < RADII.length) add(a.kind + 1, x, y, { r: a.r, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, a: a.a, age: 0.5 });
          joined(x, y, a.kind);
        }
        if (pairs.length) fruit = fruit.filter((b) => !b.gone);
      }

      return {
        add,
        get fruit() { return fruit; },
        update(dt) { for (spare += dt; spare >= STEP; spare -= STEP) step(); },
        shake() { for (const b of fruit) { b.vx += (Math.random() - 0.5) * 620; b.vy -= 150 + Math.random() * 270; } },
        // 0 is safe, 1 means the jar is too full
        danger: () => fruit.reduce((m, b) => Math.max(m, b.high / LIMIT), 0),
      };
    },
  };
})();
