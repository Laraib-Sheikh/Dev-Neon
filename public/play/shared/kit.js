// Small shared toolkit for Dev Neon canvas games: screen, input, sound, HUD, saving.
// A page needs only this script and its own game.js.
(() => {
  "use strict";

  const COLORS = { night: "#08110e", neon: "#3be3b4", rust: "#ff8a4c", paper: "#fafaf7" };
  const TAU = Math.PI * 2;
  const MUTE_KEY = "devneon-games:muted";

  // Storage can throw in private windows or when site data is blocked.
  const browserLoad = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const browserSave = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* play on without saving */ } };

  // A game may bring its own `store` (see cloud.js). Then nothing of it is kept in the browser.
  window.Arcade = function Arcade(game) {
    const load = game.store?.load ?? browserLoad, save = game.store?.save ?? browserSave;
    document.body.insertAdjacentHTML("beforeend", `
      <canvas id="game" role="img"></canvas>
      <div id="hud">
        <div><div id="score">0</div><div id="best"></div></div>
        <button id="mute" type="button"></button>
      </div>
      <div id="message" aria-live="polite"><p id="title"></p><p id="detail"></p><p id="action"></p></div>`);
    const $ = (id) => document.getElementById(id);
    const canvas = $("game");
    const ctx = canvas.getContext("2d");
    canvas.setAttribute("aria-label", game.label);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bestKey = `${game.id}:best`;

    let scale = 1, dpr = 1, muted = load(MUTE_KEY) === "1", audio, endedAt = 0, ended = false;
    let sparks = [], labels = [];

    const kit = {
      ...COLORS, TAU, ctx, load, save, W: 380, H: 640,
      px: 1, // game units per CSS pixel
      best: Number(load(bestKey)) || 0,

      hud(score, sub) {
        $("score").textContent = score;
        $("best").textContent = sub ?? `Best ${kit.best}`;
      },
      show(title, detail, action) {
        $("title").textContent = title;
        $("detail").textContent = detail;
        $("action").textContent = action;
        $("message").hidden = false;
      },
      hide() { $("message").hidden = true; },

      // Ends a run: saves a new best and shows the result.
      end(score, reason) {
        kit.levelDone();
        const before = kit.best, record = score > before;
        if (record) { kit.best = score; save(bestKey, score); }
        // For the high score board. With its own store, the game also says which score there was to beat.
        parent.postMessage({ type: "devneon:score", score: score, ...(game.store && { best: before }) }, location.origin);
        kit.hud(score);
        kit.tone(240, 0.45, "sawtooth", 0.07, 60);
        kit.show(record ? `New best: ${score}` : `Score: ${score}`, reason, "Tap or press Space to play again");
      },
      // Marks a natural break: the next tap may show an ad, then continues.
      levelDone() { ended = true; endedAt = performance.now(); },
      // Short pause so a late tap does not skip the result.
      canRestart: () => performance.now() - endedAt > 450,

      tone(freq, length, type = "sine", volume = 0.12, slideTo = freq) {
        if (muted) return;
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio = audio || new Audio();
        if (audio.state === "suspended") audio.resume();
        const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + length);
      },

      burst(x, y, color, count) {
        if (calm.matches) return;
        for (let i = 0; i < count; i++) {
          const a = Math.random() * TAU, v = 40 + Math.random() * 180;
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
        }
      },
      label(x, y, text) { labels.push({ x, y, text, life: 1 }); },

      circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); },
      glow(x, y, r, rgb, strength = 0.6) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${strength})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        kit.circle(x, y, r);
        ctx.fill();
      },
      start() {
        setMuted(muted);
        resize();
        requestAnimationFrame(frame);
        game.store?.ready.then(() => {
          kit.best = Math.max(kit.best, Number(load(bestKey)) || 0);
          setMuted(load(MUTE_KEY) === "1");
          if (/^Best /.test($("best").textContent)) $("best").textContent = `Best ${kit.best}`;
        });
      },
    };

    function resize() {
      const w = window.innerWidth || 1, h = window.innerHeight || 1;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = Math.min(h / 640, w / 380); // at least 380 x 640 units are always visible
      kit.px = 1 / scale;
      kit.W = w / scale;
      kit.H = h / scale;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      game.resize?.();
    }

    function setMuted(value) {
      muted = value;
      window.GameAds?.sound(!muted);
      save(MUTE_KEY, muted ? "1" : "0");
      $("mute").textContent = muted ? "Sound off" : "Sound on";
      $("mute").setAttribute("aria-pressed", String(muted));
    }

    /* ---------- input ---------- */
    function press(...point) {
      if (!ended) return game.press?.(...point);
      if (!kit.canRestart() || window.GameAds?.waiting) return;
      const resume = () => { ended = false; game.press?.(); };
      if (window.GameAds) window.GameAds.between(game.id, resume);
      else resume();
    }
    const at = (e) => [e.clientX / scale, e.clientY / scale];
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      window.focus();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      press(...at(e));
    });
    canvas.addEventListener("pointermove", (e) => game.move?.(...at(e), e.buttons > 0));
    for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => game.release?.());
    window.addEventListener("blur", () => { game.release?.(); game.key?.("", false); });
    $("mute").addEventListener("click", () => { setMuted(!muted); $("mute").blur(); });

    window.addEventListener("keydown", (e) => {
      // Games that take typed letters get them all, so M is not a shortcut there.
      if (game.type && !e.ctrlKey && !e.metaKey && !e.altKey && (/^[a-z]$/i.test(e.key) || e.key === "Backspace")) {
        e.preventDefault();
        return game.type(e.key);
      }
      if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
      if (e.target === $("mute")) return; // let Space and Enter work the button
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault(); // stop the page from scrolling
        if (!e.repeat) press();
      } else if (e.code.startsWith("Arrow")) {
        e.preventDefault();
        game.key?.(e.code, true);
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space" || e.code === "Enter") game.release?.();
      else if (e.code.startsWith("Arrow")) game.key?.(e.code, false);
    });
    window.addEventListener("resize", resize);

    /* ---------- loop ---------- */
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30); // also stops jumps after a tab switch
      last = now;
      game.update(dt);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.9; }
      for (const l of labels) { l.y -= 26 * dt; l.life -= dt * 1.1; }
      sparks = sparks.filter((s) => s.life > 0);
      labels = labels.filter((l) => l.life > 0);

      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.night;
      ctx.fillRect(0, 0, kit.W, kit.H);
      ctx.save();
      game.draw(ctx);
      ctx.restore();

      for (const s of sparks) {
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      }
      ctx.textBaseline = "alphabetic";
      ctx.font = "600 14px ui-monospace, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = game.labelColor ?? COLORS.paper;
      for (const l of labels) { ctx.globalAlpha = Math.min(1, l.life * 2); ctx.fillText(l.text, l.x, l.y); }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    return kit;
  };
})();
