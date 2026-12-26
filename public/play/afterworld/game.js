// AFTERWORLD: menus, input, sound and saving. The rules are in sim.js and the 3D view is in world.js.
import * as S from "./sim.js";
import { makeWorld, lotSpot, PITCH } from "./world.js";

const $ = (id) => document.getElementById(id);
const TOUCH = matchMedia("(pointer: coarse)").matches, KEY = "devneon-games:afterworld", MUTE = "devneon-games:muted", LOOK = "devneon-games:afterworld-quality";
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* play on without saving */ } };
const num = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}k` : Math.floor(n).toLocaleString("en"));
const signed = (n) => `${n < -0.05 ? "−" : "+"}${Math.abs(n) < 10 ? Math.abs(n).toFixed(1) : num(Math.abs(n))}`;
const cost = (p) => [p.coins && `${num(p.coins)} coins`, p.goods && `${num(p.goods)} goods`].filter(Boolean).join(", ");

let city = null, playing = false, tool = null, open = null, world, stats, eraSeen = 0;
try { const c = JSON.parse(read(KEY)); if (S.valid(c)) city = c; } catch { /* a broken save starts a new city */ }
const returning = !!city;
city ??= S.newCity(Date.now());

/* ---------- sound ---------- */
let audio, out, muted = read(MUTE) === "1";
function wake() {
  if (audio) return audio.resume();
  try {
    audio = new AudioContext(); out = audio.createGain(); out.gain.value = muted ? 0 : 1; out.connect(audio.destination);
    const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() - 0.5) * 0.03; d[i] = v * Math.min(1, i / 9000, (d.length - i) / 9000); }
    const s = audio.createBufferSource(), g = audio.createGain(), swell = audio.createOscillator(), depth = audio.createGain(); // wind and distant surf
    s.buffer = b; s.loop = true; g.gain.value = 0.3; swell.frequency.value = 0.09; depth.gain.value = 0.14; swell.connect(depth).connect(g.gain); s.connect(g).connect(out); s.start(); swell.start();
  } catch { audio = null; }
}
function note(f, at = 0, long = 0.25, loud = 0.1, type = "sine") {
  if (!audio || muted) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0004, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.05);
}
const sound = { tap: () => note(520, 0, 0.08, 0.05), no: () => note(150, 0, 0.18, 0.08, "triangle"), build: () => { note(92, 0, 0.3, 0.22, "triangle"); note(330, 0.09, 0.3, 0.07); note(494, 0.17, 0.45, 0.07); }, win: () => [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.1, 0.7, 0.08)) };
function setMuted(v) { muted = v; write(MUTE, v ? "1" : "0"); if (out) out.gain.value = v ? 0 : 1; window.GameAds?.sound(!v); if (open === "menu") show("menu"); }

/* ---------- messages ---------- */
let toastEnd;
function say(text, long = 2600) { $("toast").textContent = text; $("toast").classList.add("on"); clearTimeout(toastEnd); toastEnd = setTimeout(() => $("toast").classList.remove("on"), long); }
const save = () => { if (!playing) return; city.seen = Date.now(); write(KEY, JSON.stringify(city)); };
function result(problem, done) { if (problem) { sound.no(); say(problem); return false; } if (done) say(done); hud(); return true; }

/* ---------- top bar, goals and build bar ---------- */
function text(id, v, bad = false) { const e = $(id); if (e.textContent !== v) e.textContent = v; e.classList.toggle("bad", bad); }
function hud() {
  stats = S.report(city, Date.now());
  text("people", num(city.people)); text("peopleMore", `/ ${num(stats.cap)}`); text("coins", num(city.coins)); text("coinsMore", `${signed(stats.coinsIn)}/min`);
  const f = stats.foodIn - stats.eats; text("food", num(city.food), city.food < 15); text("foodMore", `${signed(f)}/min`, f < 0); text("goods", num(city.goods)); text("goodsMore", `${signed(stats.goodsIn)}/min`);
  text("power", `${Math.round(stats.uses)}/${Math.round(stats.makes)}`, stats.uses > stats.makes); text("happy", `${Math.round(stats.happy)}%`, stats.happy < 45);
  const g = S.GOALS[city.goal]; text("goalText", g ? g.text : `${S.ERAS[S.era(city)][1]} of ${num(city.people)}`); text("goalHint", g ? g.hint : "The new world is yours to shape.");
  for (const b of $("shop").children) {
    const k = b.dataset.kind, K = S.KINDS[k], p = S.price(city, k), ok = S.unlocked(city, k), had = K.only && S.count(city, k);
    b.classList.toggle("on", tool === k); b.setAttribute("aria-pressed", tool === k); b.classList.toggle("locked", !ok || !!had); b.classList.toggle("poor", ok && !had && !S.afford(city, p));
    const t = had ? "Built" : ok ? `${num(p.coins)}${p.goods ? ` + ${num(p.goods)}` : ""}` : `${num(K.unlock)} people`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
  }
}
for (const [k, K] of Object.entries(S.KINDS)) {
  const b = document.createElement("button"), n = document.createElement("b"); b.type = "button"; b.dataset.kind = k; b.title = K.about; n.textContent = K.name; b.append(n, document.createElement("small"));
  b.onclick = () => { sound.tap(); choose(tool === k ? null : k); }; $("shop").append(b);
}
function choose(k) {
  if (k && !S.unlocked(city, k)) return result(`${S.KINDS[k].name}: needs ${num(S.KINDS[k].unlock)} people`);
  if (k && S.KINDS[k].only && S.count(city, k)) return result("You can only have one");
  tool = k; if (k) { shut(); say(`${S.KINDS[k].about} ${TOUCH ? "Tap" : "Click"} an empty lot.`); }
  world.showEmpty(city, !!k); world.mark(); hud();
}

/* ---------- side panel ---------- */
const el = (tag, content, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; if (content != null) e.textContent = content; return e; };
let P, spot = null;
const button = (label, fn, { main, off, on } = {}) => { const b = el("button", label, main ? "main" : on ? "on" : ""); b.type = "button"; b.disabled = !!off; b.onclick = fn; P.append(b); return b; };
const table = (rows) => { const d = el("dl"); for (const [a, b] of rows) d.append(el("dt", a), el("dd", b)); P.append(d); };
function shut() { open = null; spot = null; $("panel").hidden = true; world?.mark(); for (const b of $("tools").children) b.classList.remove("on"); }
function show(name, where = spot) {
  const top = open === name ? $("panel").scrollTop : 0; open = name; spot = where; P = $("panel"); P.hidden = false; P.replaceChildren(); PANELS[name](); P.scrollTop = top;
  const x = el("button", "×", "shut"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.onclick = shut; P.append(x);
  for (const b of $("tools").children) b.classList.toggle("on", { world: "world", rule: "rule", more: "menu" }[b.id] === name);
}
const LABELS = { cap: "Room for people", jobs: "Jobs", food: "Food a minute", coins: "Coins a minute", goods: "Goods a minute", makes: "Electricity made", joy: "Happiness", store: "Extra storage" };
const facts = (K, l) => [...Object.entries(LABELS).filter(([k]) => K[k]?.[l]).map(([k, t]) => [t, num(K[k][l])]), ...(K.power[l] ? [["Electricity used", num(K.power[l])]] : [])];
const PANELS = {
  lot() {
    const b = spot.lot, K = S.KINDS[b.kind], next = b.level < K.levels.length;
    P.append(el("h2", K.levels[b.level - 1]), el("p", K.about)); table(facts(K, b.level - 1));
    if (next) {
      const p = S.price(city, b.kind, b.level + 1); P.append(el("h3", `Next: ${K.levels[b.level]}`)); table(facts(K, b.level));
      const early = S.era(city) < b.level; if (early) P.append(el("p", `Available when you reach ${S.ERAS[b.level][0]} people.`));
      button(`Upgrade for ${cost(p)}`, () => { if (result(S.upgrade(city, b))) { sound.build(); world.raise(city, b); show("lot"); goals(); save(); } }, { main: true, off: early });
    } else P.append(el("p", "This building is fully upgraded."));
    let sure = false; const back = Math.round(S.price(city, b.kind, b.level).coins * 0.4);
    const rm = button("Remove", () => { if (!sure) { sure = true; rm.textContent = `Remove and get ${num(back)} coins?`; return; } S.clearLot(city, b); world.puff(...lotSpot(b.i, b.j, b.k), 20); world.rebuild(city); shut(); hud(); save(); });
  },
  land() {
    const p = S.landPrice(city); P.append(el("h2", "Open land"), el("p", "Room for four more buildings, with streets around them.")); table([["Price", cost(p)], ["You have", `${num(city.coins)} coins`]]);
    button("Claim this land", () => { const { i, j } = spot; if (result(S.claim(city, i, j), "The land is yours")) { sound.build(); shut(); world.rebuild(city); world.showEmpty(city, !!tool); goals(); save(); } }, { main: true, off: !S.afford(city, p) });
  },
  world() {
    const now = Date.now(), e = S.eventFor(now), left = S.weekEnds(now) - now, need = e.amount * Math.max(1, S.era(city)), done = city.week === S.weekOf(now);
    P.append(el("h2", e.name), el("p", `${e.text} This event is the same for every player and ends in ${left > 1728e5 ? `${Math.floor(left / 864e5)} days` : `${Math.ceil(left / 36e5)} hours`}.`));
    button(done ? "You helped this week" : `Help the world: give ${num(need)} ${e.ask}`, () => { if (result(S.helpWorld(city, now), "Your people are proud")) { sound.win(); show("world"); save(); } }, { main: !done, off: done || city[e.ask] < need });
    const rank = [...S.NEIGHBOURS.map((n) => [n.name, S.neighbour(city, n, now).people]), ["Your city", Math.floor(city.people)]].sort((a, b) => b[1] - a[1]);
    P.append(el("h3", "Largest cities")); table(rank.map(([n, p], i) => [`${i + 1}. ${n}`, `${num(p)} people`]));
    P.append(el("p", "Neighbour cities are run by the computer. Prices change every hour."));
    for (const n of S.NEIGHBOURS) {
      const o = S.neighbour(city, n, now), t = city.ties[n.id], box = el("div", null, "city"), h = el("h3", n.name), m = el("meter"); h.append(el("span", t.ally ? "Ally" : `Trust ${Math.round(t.trust)}`)); m.max = 100; m.value = t.trust; m.setAttribute("aria-label", `Trust with ${n.name}`); box.append(h, el("p", n.about), m); P.append(box); const main = P; P = box;
      button(`Give ${num(o.give)} ${n.wants}, get ${num(o.get)} ${n.sells}`, () => { if (result(S.trade(city, n, Date.now()), `${n.name} sent ${num(o.get)} ${n.sells}`)) { sound.tap(); goals(); show("world"); save(); } }, { off: city[n.wants] < o.give });
      if (!t.ally) { button(`Send a gift: ${S.giftPrice(city)} coins`, () => { if (result(S.gift(city, n), "They liked it. Trust went up.")) { sound.tap(); show("world"); save(); } }, { off: city.coins < S.giftPrice(city) || t.trust >= 100 }); if (t.trust >= 60) button("Form an alliance", () => { if (result(S.ally(city, n), `${n.name} is now your ally. Everything works 5% better.`)) { sound.win(); goals(); show("world"); save(); } }, { main: true }); }
      P = main;
    }
  },
  rule() {
    const hall = S.count(city, "hall"), r = stats; P.append(el("h2", S.ERAS[S.era(city)][1])); const nextEra = S.ERAS[S.era(city) + 1]; if (nextEra) P.append(el("p", `${nextEra[1]} at ${num(nextEra[0])} people.`));
    table([["Homes filled", `${Math.round((city.people / Math.max(1, r.cap)) * 100)}%`], ["Jobs filled", `${Math.round(r.staff * 100)}%`], ["Electricity", `${Math.round(r.lit * 100)}%`], ["Tax a minute", `${num(r.tax)} coins`], ["Storage for food and goods", num(r.store)], ["Allies", String(S.allies(city))]]);
    const tips = [r.staff < 0.85 && "There are more jobs than workers. Build homes.", r.lit < 1 && "The city needs more electricity.", r.foodIn < r.eats && "People eat more than your farms grow.", r.happy < 55 && "Parks, lower taxes and enough jobs make people happier.", city.people > r.target - 1 && r.staff >= 0.85 && "Homes are full. Build or upgrade homes to grow."].filter(Boolean); if (tips.length) { const u = el("ul"); tips.forEach((t) => u.append(el("li", t))); P.append(u); }
    P.append(el("h3", "Tax")); S.TAXES.forEach(([n], i) => button(n, () => { city.tax = i; hud(); show("rule"); save(); }, { on: city.tax === i }));
    P.append(el("h3", "Government")); if (!hall) return P.append(el("p", S.GOVERNMENTS.none.about));
    for (const [k, g] of Object.entries(S.GOVERNMENTS)) if (k !== "none") { button(g.name, () => { city.gov = k; say(g.about); hud(); show("rule"); save(); }, { on: city.gov === k }); P.append(el("p", g.about)); }
  },
  menu() {
    P.append(el("h2", "Menu"), el("p", "Your city is saved in this browser. It keeps growing while you are away."));
    P.append(el("h3", "Sound")); button(muted ? "Sound off" : "Sound on", () => setMuted(!muted));
    P.append(el("h3", "Picture quality")); [["Auto", -1], ["Fast", 0], ["High", 1], ["Ultra", 2]].forEach(([n, q]) => button(n, () => { write(LOOK, q); setLook(q); show("menu"); }, { on: q < 0 ? world.auto : !world.auto && world.level === q }));
    P.append(el("h3", "Controls"), el("p", TOUCH ? "Drag to move. Pinch to zoom and twist to turn." : "Drag or W A S D to move, scroll to zoom, right-drag or Q and E to turn. Keys 1 to 8 choose a building. F for full screen, M for sound."));
    P.append(el("h3", "Start again")); let sure = false; const b = button("New city", () => { if (!sure) { sure = true; b.textContent = "Delete this city and start again?"; return; } city = S.newCity(Date.now()); eraSeen = 0; save(); world.rebuild(city); choose(null); shut(); $("matter").hidden = true; say("A new beginning"); });
  },
  away() {
    const a = spot, h = a.minutes / 60; P.append(el("h2", "While you were away"), el("p", `You were gone for ${h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${Math.floor(h)} ${Math.floor(h) === 1 ? "hour" : "hours"}` : `${Math.round(a.minutes)} minutes`}. Your city carried on.`));
    table(Object.entries(a.gained).filter(([, v]) => v).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), signed(v)])); if (a.stories.length) { const u = el("ul"); a.stories.forEach((s) => u.append(el("li", s))); P.append(u); }
    button("Continue", shut, { main: true });
  },
};
$("world").onclick = () => (open === "world" ? shut() : (choose(null), show("world", null))); $("rule").onclick = () => (open === "rule" ? shut() : (choose(null), show("rule", null))); $("more").onclick = () => (open === "menu" ? shut() : (choose(null), show("menu", null)));

/* ---------- goals and council matters ---------- */
function goals() {
  let g; while ((g = S.checkGoal(city))) { sound.win(); say(`${g.text}: done. You receive ${Object.entries(g.gift).map(([k, v]) => `${num(v)} ${k}`).join(" and ")}.`, 4200); }
  const e = S.era(city); if (e > eraSeen) { eraSeen = e; sound.win(); say(`Your ${S.ERAS[e - 1][1].toLowerCase()} is now a ${S.ERAS[e][1].toLowerCase()}`, 4200); }
  hud();
}
function matter() {
  const m = S.MATTERS[city.matter]; $("matter").hidden = !m; if (!m) return; $("matterText").textContent = m.text;
  for (const [id, [label, change]] of [["matterA", m.a], ["matterB", m.b]]) { const b = $(id), what = Object.entries(change).map(([k, v]) => `${v > 0 ? "+" : "−"}${Math.abs(v)} ${k === "joy" ? "happiness" : k}`).join(", "); b.textContent = what ? `${label} (${what})` : label; b.disabled = !S.canApply(city, change); b.onclick = () => { sound.tap(); S.apply(city, change); city.matter = -1; city.matterIn = 200 + Math.random() * 160; matter(); hud(); save(); }; }
}

/* ---------- pointing, touching and keys ---------- */
const canvas = $("view"), down = new Map(), keys = new Set(); let moved = 0, pinch = null;
function tap(x, y) {
  const t = world.lotUnder(x, y, city); if (!t) { shut(); return; }
  if (S.owns(city, t.i, t.j)) {
    if (!t.lot && t.onLot === false) return shut();
    if (tool) {
      if (t.lot) return choose(null), show("lot", t), world.mark([t.i, t.j, t.k]);
      if (!result(S.build(city, t.i, t.j, t.k, tool))) return; sound.build(); world.raise(city, city.lots.at(-1));
      if (S.KINDS[tool].only) choose(null); else world.showEmpty(city, true); goals(); save(); return;
    }
    if (t.lot) { sound.tap(); show("lot", t); world.mark([t.i, t.j, t.k]); } else { shut(); world.mark([t.i, t.j, t.k]); say("Choose a building below, then this lot."); }
  } else if (world.claimable(city, t.i, t.j)) { sound.tap(); if (tool) choose(null); show("land", t); world.mark(null, [t.i, t.j]); } else { shut(); say("Claim the land next to your city first."); }
}
const pan = (dx, dy) => { const v = world.view, k = (v.far * 1.25) / innerHeight, s = Math.sin(v.yaw), c = Math.cos(v.yaw), f = 1 / Math.max(0.45, Math.sin(v.pitch)); v.x -= dx * k * c + dy * k * f * s; v.z -= -dx * k * s + dy * k * f * c; };
canvas.addEventListener("pointerdown", (e) => { if (!playing) return; canvas.setPointerCapture(e.pointerId); if (!down.size) moved = 0; down.set(e.pointerId, { x: e.clientX, y: e.clientY, turn: e.button > 0 }); pinch = null; });
canvas.addEventListener("pointermove", (e) => {
  if (!playing) return; const p = down.get(e.pointerId);
  if (!p) { if (!TOUCH && !open) { const t = world.lotUnder(e.clientX, e.clientY, city); if (t && S.owns(city, t.i, t.j) && t.onLot !== false) world.mark([t.i, t.j, t.k]); else if (t && !tool && world.claimable(city, t.i, t.j)) world.mark(null, [t.i, t.j]); else world.mark(); } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (down.size === 1) { if (moved > 7) p.turn ? ((world.view.yaw -= dx * 0.006), (world.view.pitch += dy * 0.005)) : pan(dx, dy); return; }
  const [a, b] = [...down.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = Math.atan2(a.y - b.y, a.x - b.x), y = (a.y + b.y) / 2; moved = 99;
  if (pinch) { let q = r - pinch.r; if (q > Math.PI) q -= 6.28319; if (q < -Math.PI) q += 6.28319; world.view.far *= pinch.d / Math.max(20, d); world.view.yaw += q; world.view.pitch += (y - pinch.y) * 0.004; } pinch = { d: Math.max(20, d), r, y };
});
const lift = (e) => { const p = down.get(e.pointerId); if (!p) return; down.delete(e.pointerId); pinch = null; if (e.type === "pointerup" && !down.size && moved <= 7 && !p.turn) tap(e.clientX, e.clientY); };
canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift); addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (playing) world.view.far *= Math.exp(clampWheel(e.deltaY) * 0.0012); }, { passive: false }); const clampWheel = (v) => Math.min(Math.max(v, -240), 240);
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === "KeyM" && !e.repeat) return setMuted(!muted);
  if (e.code === "KeyF" && !e.repeat) return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  if (!playing) return; if (e.code === "Escape") { choose(null); shut(); }
  const n = /^Digit([1-8])$/.exec(e.code); if (n) { const k = Object.keys(S.KINDS)[n[1] - 1]; choose(tool === k ? null : k); }
  if (e.code.startsWith("Arrow")) e.preventDefault(); keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => { keys.clear(); down.clear(); });
function steer(dt) { const on = (...k) => k.some((c) => keys.has(c)), s = 620 * dt; const x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"), y = on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp"); if (x || y) pan(-x * s, -y * s); if (on("KeyQ")) world.view.yaw -= dt * 1.4; if (on("KeyE")) world.view.yaw += dt * 1.4; }

/* ---------- running ---------- */
function setLook(q) { world.auto = q < 0; world.quality(q < 0 ? world.best : q); }
let last = 0, tick = 0, keep = 0, seen = true;
new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(canvas); // stop drawing when scrolled out of view
function loop(t) {
  requestAnimationFrame(loop);
  if (!seen) { if (t - last < 500) return; last = t; if (playing) { S.step(city, 0.5 / 60, Date.now()); } return; }
  if ((!playing || world.best < 2) && t - last < 30) return; // 30 pictures a second keeps laptops and phones cool
  const dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t;
  if (playing) {
    steer(dt); tick += dt; keep += dt;
    if (tick >= 0.5) {
      S.step(city, tick / 60, Date.now()); if (city.matter < 0 && (city.matterIn -= tick) <= 0) { city.matter = Math.floor(Math.random() * S.MATTERS.length); matter(); } else if (city.matter >= 0) for (const [id, k] of [["matterA", "a"], ["matterB", "b"]]) $(id).disabled = !S.canApply(city, S.MATTERS[city.matter][k][1]);
      tick = 0; goals();
    }
    if (keep > 5) { keep = 0; save(); }
  } else world.view.yaw += dt * 0.02;
  world.frame(dt, city.people, S.eventFor(Date.now()).mod.power ?? 1);
}
function comeBack() { const a = S.catchUp(city, Date.now()); if (!a) return; if (a.fresh.length) world.rebuild(city); choose(null); show("away", a); goals(); save(); }
document.addEventListener("visibilitychange", () => { if (!playing) return; if (document.hidden) { save(); audio?.suspend(); } else { audio?.resume(); comeBack(); } }); addEventListener("pagehide", save);
addEventListener("resize", () => world?.resize());

$("play").onclick = () => {
  wake(); $("menu").hidden = true; $("hud").hidden = false; playing = true; eraSeen = S.era(city); Object.assign(world.view, { yaw: 0.62, pitch: 0.62, far: innerWidth < innerHeight ? 135 : 120, x: 0, z: 0 }); if (city.land.length === 4) { world.view.x = -PITCH / 2; world.view.z = -PITCH / 2; }
  matter(); hud(); if (returning) comeBack(); save(); $("play").blur();
};
try {
  world = await makeWorld(canvas, { touch: TOUCH, progress: (p) => { $("play").textContent = `Loading ${Math.round(p * 100)}%`; } });
  const q = read(LOOK); if (q !== null && [-1, 0, 1, 2].includes(+q)) setLook(+q); world.onLevel = () => { if (open === "menu") show("menu"); };
  world.rebuild(city); Object.assign(world.view, { x: -PITCH / 2, z: -PITCH / 2, yaw: 0.35, pitch: 0.3, far: 150 }); world.snap(); await world.warm(); requestAnimationFrame(loop);
  $("play").disabled = false; $("play").textContent = returning ? "Return to your city" : "Begin"; $("note").textContent = "Free to play. Your city is saved in this browser and keeps growing while you are away.";
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.afterworld = { world, S, get city() { return city; }, set city(c) { city = c; world.rebuild(c); hud(); }, step: (dt) => world.frame(dt, city.people) }; // for testing
} catch (e) {
  console.error(e); $("menuText").textContent = "Afterworld needs WebGL 2 for its 3D graphics, and this browser could not start it. Try the latest Chrome, Edge, Firefox or Safari, or turn on hardware acceleration."; $("play").hidden = true;
}
