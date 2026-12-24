// Shared helpers for the storybook puzzle games: round buttons and short chimes.
(() => {
  "use strict";
  globalThis.Cozy = {
    // Buttons drawn on the canvas, placed under the score line. Positions are in game units.
    buttons(kit, list, dark) {
      const place = () => list.map((b, i) => ({ ...b, x: kit.W - (32 + i * 50) * kit.px, y: 84 * kit.px, r: 21 * kit.px }));
      return {
        draw(ctx) {
          for (const b of place()) {
            ctx.globalAlpha = b.on && !b.on() ? 0.4 : 1;
            ctx.fillStyle = dark;
            kit.circle(b.x, b.y, b.r);
            ctx.fill();
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.scale(kit.px, kit.px);
            ctx.strokeStyle = ctx.fillStyle = "#fff";
            ctx.lineWidth = 3;
            ctx.lineCap = ctx.lineJoin = "round";
            ctx.beginPath();
            if (b.icon === "again") { ctx.arc(0, 0, 8, 0.6, 5.4); ctx.moveTo(6, -12); ctx.lineTo(5.6, -6); ctx.lineTo(-0.5, -6.5); }
            else { ctx.moveTo(-4, -9); ctx.lineTo(-9, -4); ctx.lineTo(-4, 1); ctx.moveTo(-9, -4); ctx.lineTo(3, -4); ctx.arc(3, 2, 6, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-3, 8); }
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        },
        // Runs the button under a tap. Returns true when there was one.
        press(x, y) {
          if (x === undefined) return false;
          const b = place().find((b) => (b.x - x) ** 2 + (b.y - y) ** 2 < (b.r + 3 * kit.px) ** 2);
          b?.run();
          return !!b;
        },
      };
    },
    chime(kit, notes) { notes.forEach((n, i) => setTimeout(() => kit.tone(n, 0.3, "triangle", 0.11), i * 90)); },
  };
})();
