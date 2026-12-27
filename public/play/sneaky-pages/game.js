// Sneaky Pages: the engine. It draws a page, handles taps, drags and keys, and keeps progress.
// The puzzles themselves are in levels.js.
(() => {
  "use strict";
  const LEVELS = window.SNEAKY_LEVELS;
  const $ = (id) => document.getElementById(id);
  const svg = $("scene"), card = $("card"), note = $("note");
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Storage can throw in private windows or when site data is blocked.
  const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* play on without saving */ } };
  const MUTE = "devneon-games:muted";
  const solved = new Set((load("sneaky-pages:solved") || "").split(",").filter(Boolean).map(Number).filter((n) => n < LEVELS.length));
  let reached = clamp(Number(load("sneaky-pages:reached")) || 0, 0, LEVELS.length - 1);

  /* ---------- sound ---------- */
  let muted = load(MUTE) === "1", audio;
  function tone(freq, length = 0.12, type = "triangle", volume = 0.1, delay = 0) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (muted || !Audio) return;
    audio = audio || new Audio();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  }
  function showMute(off = muted) {
    $("mute").setAttribute("aria-pressed", String(off));
    $("mute").setAttribute("aria-label", off ? "Sound is off" : "Sound is on");
    window.GameAds?.sound(!muted);
  }
  function toggleMute() {
    // One page is solved with this button. It must not change the player's own setting.
    if (level.quiet && !over) { showMute(true); return level.quiet(); }
    muted = !muted;
    save(MUTE, muted ? "1" : "0");
    showMute();
  }

  /* ---------- a page ---------- */
  let now = 0, over = false, items = new Map(), timers = [], level = {}, held = null, noteTimer;

  function say(text, ms = 2600) {
    clearTimeout(noteTimer);
    note.textContent = text;
    if (text) noteTimer = setTimeout(() => { note.textContent = ""; }, ms);
  }

  function group(markup, parent = svg, className = "") {
    const g = document.createElementNS(NS, "g");
    if (className) g.setAttribute("class", className);
    g.innerHTML = markup;
    parent.append(g);
    return g;
  }

  // Something the player can touch. Options: label, drag, tap, down, move, drop, pull, nudge, rub.
  function item(x, y, markup, options = {}) {
    const g = group(markup, options.parent, `item ${options.drag || options.pull || options.rub ? "drag" : ""}`);
    const it = {
      x, y, rot: 0, home: [x, y], g, ...options,
      set(nx = it.x, ny = it.y, rot = it.rot) {
        it.x = nx; it.y = ny; it.rot = rot;
        g.style.transform = `translate(${nx}px, ${ny}px) rotate(${rot}deg)`;
        return it;
      },
      glide(nx, ny, rot, slow) { g.classList.add("glide"); g.classList.toggle("slow", !!slow); return it.set(nx, ny, rot); },
      back() { return it.glide(...it.home); },
      front() { g.parentNode.append(g); },
      near: (ox, oy, r) => Math.hypot(it.x - ox, it.y - oy) < r,
    };
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", options.label || "Thing");
    items.set(g, it);
    return it.set();
  }

  function ask(lines, loose) {
    const g = group("", svg, "ask");
    const found = {};
    lines.forEach((line, row) => {
      const y = 28 + row * 28;
      const words = line.split(" ").map((w) => {
        const t = document.createElementNS(NS, "text");
        t.textContent = w;
        g.append(t);
        return { w, t, width: t.getComputedTextLength() };
      });
      const space = (i) => (!words[i + 1] || words[i + 1].w === "." ? 0 : 6.5); // no gap before a loose full stop
      let x = 180 - words.reduce((sum, w, i) => sum + w.width + space(i), 0) / 2;
      for (const [i, { w, t, width }] of words.entries()) {
        if (w === loose) {
          t.remove();
          found.word = { x: x + width / 2, y, w };
        } else { t.setAttribute("x", x); t.setAttribute("y", y); }
        x += width + space(i);
      }
      found.end = { x: x + 3, y: y + 6 };
    });
    return found;
  }

  const kit = {
    group, item, say, tone, clamp,
    later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; },
    wrong(text, it) {
      if (over) return;
      say(text);
      tone(170, 0.2, "square", 0.05);
      if (it) { it.g.classList.remove("wrong"); void it.g.getBoundingClientRect(); it.g.classList.add("wrong"); }
    },
    win(wait = 900) {
      if (over) return;
      over = true;
      say("");
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "triangle", 0.11, i * 0.09));
      solved.add(now);
      reached = Math.max(reached, Math.min(now + 1, LEVELS.length - 1));
      save("sneaky-pages:solved", [...solved].join(","));
      save("sneaky-pages:reached", reached);
      kit.later(() => group('<path class="tick" d="M110 250l50 55 95-125"/>'), wait - 450);
      kit.later(showSolved, wait + 450);
    },
  };

  function open(n) {
    timers.forEach(clearTimeout);
    timers = [];
    items = new Map();
    held = null;
    over = false;
    now = n;
    svg.replaceChildren();
    closeCard();
    say("");
    const L = LEVELS[n];
    level = {};
    $("number").textContent = `Page ${n + 1}`;
    showMute();
    level = L.build(kit, ask(L.ask, L.loose)) || {};
  }

  /* ---------- cards ---------- */
  function showCard(html, actions) {
    card.innerHTML = html;
    card.hidden = false;
    for (const [selector, run] of Object.entries(actions)) card.querySelectorAll(selector).forEach((b) => b.addEventListener("click", () => run(b)));
    (card.querySelector(".go") || card.querySelector("button")).focus({ preventScroll: true });
  }
  function closeCard() { card.hidden = true; card.replaceChildren(); }
  function next(n) {
    if (window.GameAds?.waiting) return;
    if (window.GameAds) window.GameAds.between("sneaky-pages", () => open(n));
    else open(n);
  }
  function showSolved() {
    const last = now === LEVELS.length - 1;
    const left = LEVELS.findIndex((_, i) => !solved.has(i));
    const done = LEVELS[now].done;
    if (!last) return showCard(`<h2 id="cardTitle">Solved!</h2><p>${done}</p><div class="row"><button class="go" type="button">Next page</button></div>`, { ".go": () => next(now + 1) });
    const text = left < 0 ? `You solved all ${LEVELS.length} pages. Nobody can trick you now.` : `You solved ${solved.size} of ${LEVELS.length} pages. Go back for the ones you skipped.`;
    showCard(`<h2 id="cardTitle">The end!</h2><p>${text}</p><div class="row"><button class="go" type="button">${left < 0 ? "Play again" : "Skipped page"}</button></div>`, { ".go": () => next(Math.max(left, 0)) });
  }
  function showHint() {
    if (over) return;
    const last = now === LEVELS.length - 1;
    showCard(`<h2 id="cardTitle">Hint</h2><p>${LEVELS[now].hint}</p><div class="row">${last ? "" : '<button class="skip" type="button">Skip page</button>'}<button class="go" type="button">Got it</button></div>`, {
      ".go": closeCard,
      ".skip": () => { reached = Math.max(reached, now + 1); save("sneaky-pages:reached", reached); next(now + 1); },
    });
  }
  function showPages() {
    if (over) return;
    const cells = LEVELS.map((_, i) => `<button type="button" data-n="${i}" class="${solved.has(i) ? "solved" : ""} ${i === now ? "now" : ""}" ${i > reached && !solved.has(i) ? "disabled" : ""} aria-label="Page ${i + 1}${solved.has(i) ? ", solved" : ""}">${i + 1}</button>`).join("");
    showCard(`<h2 id="cardTitle">Pages</h2><div class="pages">${cells}</div><div class="row"><button class="go" type="button">Close</button></div>`, { ".go": closeCard, "[data-n]": (b) => open(Number(b.dataset.n)) });
  }

  /* ---------- input ---------- */
  const at = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  const busy = () => over || !card.hidden;
  const place = (it, x, y) => { it.g.classList.remove("glide"); it.set(clamp(x, 15, 345), clamp(y, 20, 455)); it.move?.(it); };

  svg.addEventListener("pointerdown", (e) => {
    window.focus();
    if (held || busy()) return;
    const it = items.get(e.target.closest?.(".item"));
    if (!it) return;
    e.preventDefault();
    const [x, y] = at(e);
    held = { it, id: e.pointerId, x, y, ox: it.x, oy: it.y, lx: x, ly: y, moved: false };
    try { svg.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    it.down?.(it);
  });
  svg.addEventListener("pointermove", (e) => {
    if (!held || e.pointerId !== held.id || busy()) return;
    const { it } = held, [x, y] = at(e);
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < 6) return;
    held.moved = true;
    it.g.classList.add("held");
    if (it.pull) it.pull(x, y, x - held.x, y - held.y);
    else if (it.rub) it.rub(Math.hypot(x - held.lx, y - held.ly));
    else if (it.drag) place(it, held.ox + x - held.x, held.oy + y - held.y);
    held.lx = x; held.ly = y;
  });
  function letGo(e) {
    if (!held || e.pointerId !== held.id) return;
    const { it, moved } = held;
    held = null;
    it.g.classList.remove("held");
    if (busy()) return;
    if (moved) it.drop?.(it);
    else if (e.type === "pointerup") it.tap?.(it);
  }
  svg.addEventListener("pointerup", letGo);
  svg.addEventListener("pointercancel", letGo);

  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && !card.hidden && !over) return closeCard();
    if (e.code === "KeyM" && !e.repeat) return toggleMute();
    const it = items.get(document.activeElement);
    if (ARROWS[e.key] || e.code === "Space") e.preventDefault(); // stop the page from scrolling
    if (!it || busy()) {
      if (e.code === "Space" && !e.repeat && document.activeElement.tagName === "BUTTON") document.activeElement.click();
      return;
    }
    if (ARROWS[e.key]) {
      const [dx, dy] = ARROWS[e.key];
      if (it.nudge) it.nudge(dx, dy);
      else if (it.drag) { place(it, it.x + dx * 15, it.y + dy * 15); it.carried = true; }
    } else if ((e.code === "Space" || e.key === "Enter") && !e.repeat) {
      if (it.carried || it.nudge) { it.carried = false; it.drop?.(it); }
      else if (it.rub) it.rub(150);
      else { it.down?.(it); it.tap?.(it); }
    }
  });

  $("mute").addEventListener("click", toggleMute);
  $("hint").addEventListener("click", showHint);
  $("menu").addEventListener("click", showPages);
  $("again").addEventListener("click", () => { if (!over) open(now); });

  const first = LEVELS.findIndex((_, i) => !solved.has(i) && i >= reached);
  open(first < 0 ? 0 : first);
})();
