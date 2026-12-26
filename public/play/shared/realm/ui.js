// Menus, input, sound, saving and the game loop for the realistic 3D strategy games.
import { makeWorld } from "./world.js";
import { makePointer } from "../pointer.js";
export const $ = (id) => document.getElementById(id);
const TOUCH = matchMedia("(pointer: coarse)").matches, MUTE = "devneon-games:muted";
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* play on without saving */ } };
export const num = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}k` : Math.floor(n + 1e-6).toLocaleString("en"));
export const signed = (n) => `${n < -0.05 ? "−" : "+"}${Math.abs(n) < 10 ? Math.abs(n).toFixed(1) : num(Math.abs(n))}`;
export const el = (tag, content, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; if (content != null) e.textContent = content; return e; };
export function text(id, v, bad = false) { const e = typeof id === "string" ? $(id) : id; v = String(v); if (e.textContent !== v) e.textContent = v; e.classList.toggle("bad", bad); }

/* game: id, name, begin, again, saved, keys, touchHelp, bar [[id, title, svg]], tools [[label, panel]], shop [[id, name, about]], goals, fresh(), valid(s), world options */
export function makeUI(game) {
  const KEY = `devneon-games:${game.id}`, LOOK = `${KEY}-quality`; let state = null, playing = false, open = null, spot = null, tool = null, world, P, returning = false;
  try { const s = JSON.parse(read(KEY)); if (s && game.valid(s)) { state = s; returning = true; } } catch { /* a broken save starts again */ }
  state ??= game.fresh();

  /* the page */
  const hud = el("div"); hud.id = "hud"; hud.hidden = true;
  hud.innerHTML = `<div id="labels"></div><div id="dark"></div><ul id="bar">${game.bar.map(([id, title, svg]) => `<li title="${title}"><svg viewBox="0 0 24 24" id="${id}Icon">${svg}</svg><i>${title}</i><b id="${id}"></b><small id="${id}More"></small></li>`).join("")}</ul><div id="goal"><p id="goalText"></p><p id="goalHint"></p></div><div id="tools"></div><p id="toast" role="status"></p><div id="panel" hidden></div>${game.shop ? '<div id="shop"></div>' : ""}<button id="leave" type="button" hidden>Stop riding</button>`;
  $("menu").before(hud);
  for (const [label, panel] of [...game.tools, ["Menu", "menu"]]) { const b = el("button", label); b.type = "button"; b.dataset.panel = panel; b.onclick = () => (open === panel ? shut() : (choose(null), show(panel, null))); $("tools").append(b); }

  /* sound */
  let audio, out, bed, muted = read(MUTE) === "1";
  function wake() {
    if (audio) return audio.resume();
    try {
      audio = new AudioContext(); out = audio.createGain(); out.gain.value = muted ? 0 : 1; out.connect(audio.destination);
      const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() - 0.5) * 0.03; d[i] = v * Math.min(1, i / 9000, (d.length - i) / 9000); }
      const s = audio.createBufferSource(), swell = audio.createOscillator(), depth = audio.createGain(); bed = audio.createGain(); // wind
      s.buffer = b; s.loop = true; bed.gain.value = 0.28; swell.frequency.value = 0.09; depth.gain.value = 0.12; swell.connect(depth).connect(bed.gain); s.connect(bed).connect(out); s.start(); swell.start();
    } catch { audio = null; }
  }
  function note(f, at = 0, long = 0.25, loud = 0.1, type = "sine") { if (!audio || muted) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0004, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05); }
  const sound = { note, tap: () => note(520, 0, 0.08, 0.05), no: () => note(150, 0, 0.18, 0.08, "triangle"), build: () => { note(92, 0, 0.3, 0.22, "triangle"); note(330, 0.09, 0.3, 0.07); note(494, 0.17, 0.45, 0.07); }, win: () => [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.1, 0.7, 0.08)), coin: () => { note(880, 0, 0.12, 0.05); note(1175, 0.07, 0.25, 0.05); }, warn: () => { note(233, 0, 0.35, 0.09, "triangle"); note(196, 0.22, 0.5, 0.09, "triangle"); }, wind: (v) => { if (bed) bed.gain.setTargetAtTime(v, audio.currentTime, 1.5); } };
  function setMuted(v) { muted = v; write(MUTE, v ? "1" : "0"); if (out) out.gain.value = v ? 0 : 1; window.GameAds?.sound(!v); if (open === "menu") show("menu"); }

  /* messages, saving and goals */
  let toastEnd;
  function say(t, long = 2800) { $("toast").textContent = t; $("toast").classList.add("on"); clearTimeout(toastEnd); toastEnd = setTimeout(() => $("toast").classList.remove("on"), long); }
  const save = () => { if (!playing) return; state.seen = Date.now(); state.hour = world.hour; write(KEY, JSON.stringify(state)); };
  function result(problem, done) { if (problem) { sound.no(); say(problem); return false; } if (done) say(done); refresh(); return true; }
  function refresh() {
    let g; while ((g = game.goals[state.goal]) && g.done(state)) { state.goal++; g.give?.(state); sound.win(); say(`${g.text}: done.${g.gift ? ` You receive ${g.gift}.` : ""}`, 4200); }
    text("goalText", g ? g.text : game.finished(state)[0]); text("goalHint", g ? g.hint : game.finished(state)[1]); ui.hud(state);
    if (game.shop) for (const b of $("shop").children) { const s = ui.item(b.dataset.id, state); b.classList.toggle("on", tool === b.dataset.id); b.setAttribute("aria-pressed", tool === b.dataset.id); b.hidden = !!s.hidden; b.classList.toggle("locked", !!s.locked); b.classList.toggle("poor", !!s.poor && !s.locked); text(b.lastChild, s.text); }
  }
  if (game.shop) for (const [id, name, about] of game.shop) { const b = el("button"); b.type = "button"; b.dataset.id = id; b.title = about; b.append(el("b", name), el("small", "")); b.onclick = () => { sound.tap(); choose(tool === id ? null : id); }; $("shop").append(b); }
  function choose(id) {
    if (id) { const s = ui.item(id, state); if (s.hidden) return; if (s.locked) return result(s.locked); }
    if (tool === id) return; tool = id; if (id) shut(); ui.chosen(id); refresh();
  }

  /* side panel */
  const add = (...e) => P.append(...e);
  const button = (label, fn, { main, off, on, to } = {}) => { const b = el("button", label, main ? "main" : on ? "on" : ""); b.type = "button"; b.disabled = !!off; b.onclick = fn; (to ?? P).append(b); return b; };
  const sure = (label, ask, fn) => { let yes = false; const b = button(label, () => { if (!yes) { yes = true; b.textContent = ask; return; } fn(); }); return b; };
  const table = (rows) => { const d = el("dl"); for (const [a, b] of rows) d.append(el("dt", a), el("dd", b)); add(d); };
  function shut() { const was = open; open = null; spot = null; $("panel").hidden = true; for (const b of $("tools").children) b.classList.remove("on"); if (was) ui.closed?.(was); }
  function show(name, where = spot) {
    const top = open === name ? $("panel").scrollTop : 0; if (open && open !== name) ui.closed?.(open); open = name; spot = where; P = $("panel"); P.hidden = false; P.replaceChildren(); panels[name](where); P.scrollTop = top;
    const x = el("button", "×", "shut"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = shut; add(x); for (const b of $("tools").children) b.classList.toggle("on", b.dataset.panel === name);
  }
  const panels = {
    menu() {
      add(el("h2", "How to play")); const how = el("ol"); game.how.forEach((h) => how.append(el("li", h))); add(how, el("p", `${game.saved} is saved in this browser and carries on while you are away.`), el("h3", "Sound")); button(muted ? "Sound off" : "Sound on", () => setMuted(!muted));
      add(el("h3", "Picture quality")); [["Auto", -1], ["Fast", 0], ["High", 1], ["Ultra", 2]].forEach(([n, q]) => button(n, () => { write(LOOK, q); look(q); show("menu"); }, { on: q < 0 ? world.auto : !world.auto && world.level === q }));
      add(el("h3", "Controls"), el("p", TOUCH ? `Drag to move. Pinch to zoom and twist to turn. ${game.touchHelp ?? ""}` : `Drag or W A S D to move, scroll to zoom, right-drag or Q and E to turn. ${game.keys ?? ""} F for full screen, M for sound.`));
      add(el("h3", "Start again")); sure("New game", "Delete this game and start again?", () => { state = game.fresh(); choose(null); shut(); ui.restart(state); save(); refresh(); say("A new beginning"); });
    },
    away(a) { const h = a.seconds / 3600; add(el("h2", "While you were away"), el("p", `You were gone for ${h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${Math.floor(h)} ${Math.floor(h) === 1 ? "hour" : "hours"}` : `${Math.round(a.seconds / 60)} ${Math.round(a.seconds / 60) === 1 ? "minute" : "minutes"}`}. ${a.text}`)); table(a.rows); button("Continue", shut, { main: true }); },
  };

  /* labels that float over places in the world */
  const tags = new Map();
  function labels(list) { // id, name, sub, at [x, y, z], look, tap
    const seen = new Set(); for (const l of list) {
      seen.add(l.id); let t = tags.get(l.id); if (!t) { const b = el("button"); b.type = "button"; b.dataset.id = l.id; b.append(el("span"), el("small")); b.onclick = () => { if (playing) { sound.tap(); t.tap(); } }; $("labels").append(b); tags.set(l.id, (t = { b })); }
      Object.assign(t, l); text(t.b.firstChild, l.name); text(t.b.lastChild, l.sub ?? ""); t.b.lastChild.hidden = !l.sub; if (t.b.className !== (l.look ?? "")) t.b.className = l.look ?? "";
    }
    for (const [id, t] of tags) if (!seen.has(id)) { t.b.remove(); tags.delete(id); }
  }
  function float() { for (const t of tags.values()) { const p = world.onScreen(...(typeof t.at === "function" ? t.at() : t.at)), ok = p && p.x > -60 && p.x < innerWidth + 60 && p.y > -20 && p.y < innerHeight + 40; t.b.style.visibility = ok ? "" : "hidden"; if (ok) { t.b.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`; t.b.style.zIndex = Math.max(1, 5000 - Math.round(p.d)); } } }

  /* pointing, touching and keys */
  const canvas = $("view"), down = new Map(), keys = new Set(); let moved = 0, pinch = null;
  const pan = (dx, dy) => { const v = world.view, k = (v.far * 1.25) / innerHeight, s = Math.sin(v.yaw), c = Math.cos(v.yaw), f = 1 / Math.max(0.45, Math.sin(v.pitch)); v.x -= dx * k * c + dy * k * f * s; v.z -= -dx * k * s + dy * k * f * c; };
  canvas.addEventListener("pointerdown", (e) => { if (!playing) return; canvas.setPointerCapture(e.pointerId); if (!down.size) moved = 0; down.set(e.pointerId, { x: e.clientX, y: e.clientY, turn: e.button > 0 }); pinch = null; });
  canvas.addEventListener("pointermove", (e) => {
    if (!playing) return; const p = down.get(e.pointerId); if (!p) { if (!TOUCH) ui.hover?.(e.clientX, e.clientY); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (world.ride) return;
    if (down.size === 1) { if (moved > 7) p.turn ? ((world.view.yaw -= dx * 0.006), (world.view.pitch += dy * 0.005)) : pan(dx, dy); return; }
    const [a, b] = [...down.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = Math.atan2(a.y - b.y, a.x - b.x), y = (a.y + b.y) / 2; moved = 99;
    if (pinch) { let q = r - pinch.r; if (q > Math.PI) q -= 6.28319; if (q < -Math.PI) q += 6.28319; world.view.far *= pinch.d / Math.max(20, d); world.view.yaw += q; world.view.pitch += (y - pinch.y) * 0.004; } pinch = { d: Math.max(20, d), r, y };
  });
  const lift = (e) => { const p = down.get(e.pointerId); if (!p) return; down.delete(e.pointerId); pinch = null; if (e.type === "pointerup" && !down.size && moved <= 7 && !p.turn && !world.ride) ui.tap(e.clientX, e.clientY); };
  canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift); addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("wheel", (e) => { if ($("panel").contains(e.target) || (game.shop && $("shop").contains(e.target))) return; e.preventDefault(); if (playing) world.view.far *= Math.exp(Math.min(Math.max(e.deltaY, -240), 240) * 0.0012); }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
    if (e.code === "KeyF" && !e.repeat) return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
    if (!playing) return; if (e.code === "Escape") { ride(null); choose(null); shut(); }
    const n = /^Digit(\d)$/.exec(e.code); if (n && game.shop) { const s = game.shop[(+n[1] + 9) % 10]; if (s) choose(tool === s[0] ? null : s[0]); }
    if (e.code.startsWith("Arrow")) e.preventDefault(); keys.add(e.code);
  });
  addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => { keys.clear(); down.clear(); });
  function steer(dt) { const on = (...k) => k.some((c) => keys.has(c)), s = 620 * dt, x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"), y = on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp"); if (x || y) pan(-x * s, -y * s); if (on("KeyQ")) world.view.yaw -= dt * 1.4; if (on("KeyE")) world.view.yaw += dt * 1.4; }
  function ride(f, label = "Stop riding") { world.ride = f; document.body.classList.toggle("riding", !!f); $("leave").hidden = !f; $("leave").textContent = label; if (f) shut(); else $("dark").classList.remove("on"); }
  $("leave").onclick = () => ride(null);

  /* running */
  const point = makePointer(() => ui.next(state));
  function look(q) { world.auto = q < 0; world.quality(q < 0 ? world.best : q); }
  let last = 0, tick = 0, keep = 0, seen = true; new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(canvas);
  function loop(t) {
    requestAnimationFrame(loop);
    if (!seen) { if (t - last < 500) return; last = t; if (playing) ui.step(state, 0.5); return; } // no drawing when scrolled out of view
    if ((!playing || world.best < 2) && t - last < 30) return; // 30 pictures a second keeps laptops and phones cool
    const dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; turn(dt);
  }
  function turn(dt) {
    if (playing) { steer(dt); tick += dt; keep += dt; if (tick >= 0.5) { ui.step(state, tick); tick = 0; refresh(); } if (keep > 5) { keep = 0; save(); } } else world.view.yaw += dt * 0.02;
    world.frame(dt, (d) => ui.draw(state, d, playing)); if (playing) { float(); point(); }
  }
  function comeBack() { const s = (Date.now() - (state.seen ?? Date.now())) / 1000; state.seen = Date.now(); if (s < 60) return; const a = ui.away(state, Math.min(s, 8 * 3600)); ui.restart(state, true); choose(null); if (state.goal) show("away", { seconds: s, ...a }); refresh(); save(); }
  document.addEventListener("visibilitychange", () => { if (!playing) return; if (document.hidden) { save(); audio?.suspend(); } else { audio?.resume(); comeBack(); } }); addEventListener("pagehide", save); addEventListener("resize", () => world?.resize());

  const ui = {
    TOUCH, panels, sound, say, save, result, refresh, choose, add, button, sure, table, shut, show, labels, ride, get state() { return state; }, get world() { return world; }, get tool() { return tool; }, get open() { return open; }, get spot() { return spot; }, get playing() { return playing; },
    // The game sets these: ready(world), restart(state), step(state, seconds), draw(state, dt), hud(state), tap(x, y), away(state, seconds)
    next: () => null, chosen() {}, tap() {}, draw() {}, step() {}, hud() {},
    async start() {
      $("play").onclick = () => { wake(); $("menu").hidden = true; hud.hidden = false; playing = true; Object.assign(world.view, game.opening(state, innerWidth < innerHeight)); refresh(); if (returning) comeBack(); save(); $("play").blur(); };
      try {
        world = await makeWorld(canvas, { touch: TOUCH, progress: (p) => { $("play").textContent = `Loading ${Math.round(p * 100)}%`; }, ...game.world });
        const q = read(LOOK); if (q !== null && [-1, 0, 1, 2].includes(+q)) look(+q); world.onLevel = () => { if (open === "menu") show("menu"); };
        world.setHour(state.hour ?? 9.2); ui.ready(world); ui.restart(state); Object.assign(world.view, game.title); world.snap(); await world.warm(); requestAnimationFrame(loop);
        $("play").disabled = false; $("play").textContent = returning ? game.again : game.begin; $("note").textContent = `Free to play. ${game.saved} is saved in this browser and carries on while you are away.`;
        if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.realm = { ui, world, turn, get state() { return state; }, set state(s) { state = s; ui.restart(s); refresh(); } }; // for testing
      } catch (e) { console.error(e); $("menuText").textContent = `${game.name} needs WebGL 2 for its 3D graphics, and this browser could not start it. Try the latest Chrome, Edge, Firefox or Safari, or turn on hardware acceleration.`; $("play").hidden = true; }
    },
  };
  return ui;
}
