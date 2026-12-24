// Simple 2D physics for drops, stones and rolling characters against solid lines.
// Fixed steps and no random numbers: the same moves always give the same result,
// which is how the levels were checked to be winnable.
(() => {
  "use strict";
  const STEP = 1 / 240, GRAVITY = 1000, TOP_SPEED = 620;

  globalThis.Drops = {
    STEP,
    // balls: {x, y, r, kind, mass?}  lines: {ax, ay, bx, by, r, off?, kind?}
    create(lines = []) {
      const balls = [];
      let widest = 0;
      return {
        balls, lines,
        add(ball) {
          widest = Math.max(widest, ball.r);
          balls.push({ vx: 0, vy: 0, mass: 1, turn: 0, ...ball });
          return balls[balls.length - 1];
        },
        // touch(a, b) and hit(ball, line) are told about every contact.
        step(touch, hit) {
          for (let i = balls.length - 1; i >= 0; i--) if (balls[i].gone) balls.splice(i, 1);
          for (const b of balls) {
            b.vy += GRAVITY * STEP;
            const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy), k = v > TOP_SPEED ? TOP_SPEED / v : 1;
            b.ox = b.x; b.oy = b.y;
            b.fall = b.vy;
            b.x += b.vx * k * STEP;
            b.y += b.vy * k * STEP;
          }
          // Sorted left to right, so only near neighbours are compared.
          for (let i = 1; i < balls.length; i++) {
            const b = balls[i];
            let j = i - 1;
            while (j >= 0 && balls[j].x > b.x) { balls[j + 1] = balls[j]; j--; }
            balls[j + 1] = b;
          }
          for (let round = 0; round < 2; round++) {
            for (let i = 0; i < balls.length; i++) {
              const a = balls[i];
              for (let j = i + 1; j < balls.length && balls[j].x - a.x < a.r + widest + 2; j++) {
                const b = balls[j], dx = b.x - a.x, dy = b.y - a.y, far = a.r + b.r, d2 = dx * dx + dy * dy;
                if (d2 >= far * far || a.gone || b.gone) continue;
                if (touch) touch(a, b);
                const d = Math.sqrt(d2) || 0.01, push = (far - d) / d / (a.mass + b.mass);
                a.x -= dx * push * b.mass; a.y -= dy * push * b.mass;
                b.x += dx * push * a.mass; b.y += dy * push * a.mass;
              }
            }
            for (const b of balls) for (const l of lines) {
              if (l.off) continue;
              const far = b.r + l.r;
              if (b.x + far < l.x0 || b.x - far > l.x1 || b.y + far < l.y0 || b.y - far > l.y1) continue;
              const lx = l.bx - l.ax, ly = l.by - l.ay;
              const t = Math.max(0, Math.min(1, ((b.x - l.ax) * lx + (b.y - l.ay) * ly) / (lx * lx + ly * ly || 1)));
              const dx = b.x - l.ax - lx * t, dy = b.y - l.ay - ly * t, d2 = dx * dx + dy * dy;
              if (d2 >= far * far) continue;
              const d = Math.sqrt(d2) || 0.01;
              b.x += (dx / d) * (far - d); b.y += (dy / d) * (far - d);
              if (hit) hit(b, l);
            }
          }
          for (const b of balls) {
            b.vx = ((b.x - b.ox) / STEP) * 0.9985;
            b.vy = ((b.y - b.oy) / STEP) * 0.9985;
            b.turn += (b.x - b.ox) / b.r;
          }
        },
        speed: () => balls.reduce((m, b) => Math.max(m, Math.abs(b.vx) + Math.abs(b.vy)), 0),
      };
    },
    line(ax, ay, bx, by, r, more) {
      return { ax, ay, bx, by, r, x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by), ...more };
    },
  };
})();
